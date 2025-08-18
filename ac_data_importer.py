#!/usr/bin/env python3
"""
ASSETTO CORSA DATA IMPORTER
Импортер JSON файлов AC в SQLite базу данных

Использование:
python ac_data_importer.py --json-dir /path/to/json/files --db-path ac_results.db
"""

import json
import sqlite3
import argparse
import os
import logging
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Any, Optional
import hashlib
import re
import unicodedata

# Настройка логирования
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class ACDataImporter:
    def __init__(self, db_path: str):
        self.db_path = db_path
        self.conn = None
        self.init_database()

    # --- Helpers for driver name hygiene ---
    @staticmethod
    def _normalize_whitespace(text: str) -> str:
        return re.sub(r"\s+", " ", text).strip()

    @staticmethod
    def _clean_driver_name(raw_name: str) -> Optional[str]:
        if raw_name is None:
            return None
        name = unicodedata.normalize("NFKC", str(raw_name))
        name = ACDataImporter._normalize_whitespace(name)
        if len(name) == 0:
            return None

        # Generic/placeholder names we should treat as low-quality
        generic_set = {
            "player", "unknown", "unnamed", "noname", "no name",
            "n/a", "-", "?", "!", "null", "none", "0"
        }
        if name.lower() in generic_set:
            return None

        # Collapse repeated punctuation/spaces
        name = re.sub(r"\s{2,}", " ", name)
        name = re.sub(r"\s*[,;]+\s*", ", ", name)  # normalize commas

        # Very short tokens are suspicious
        if len(name) < 3:
            return None

        return name

    @staticmethod
    def _is_generic_name(name: Optional[str]) -> bool:
        if not name:
            return True
        return ACDataImporter._clean_driver_name(name) is None
    
    def init_database(self):
        """Инициализация базы данных"""
        self.conn = sqlite3.connect(self.db_path)
        self.conn.execute("PRAGMA foreign_keys = ON")
        
        # Проверяем, существует ли уже таблица ac_sessions
        cursor = self.conn.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='ac_sessions'"
        )
        if cursor.fetchone() is None:
            # База данных пустая, создаем схему
            schema_path = Path(__file__).parent / "ac_database_schema.sql"
            if schema_path.exists():
                with open(schema_path, 'r', encoding='utf-8') as f:
                    schema = f.read()
                    self.conn.executescript(schema)
                logger.info("Database schema created")
            else:
                logger.error(f"Schema file not found: {schema_path}")
                raise FileNotFoundError("Database schema file not found")
        else:
            logger.info("Database already exists, using existing schema")
    
    def import_json_file(self, json_path: str) -> bool:
        """Импорт одного JSON файла"""
        try:
            logger.info(f"Importing {json_path}")
            
            with open(json_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
            
            # Проверяем, не импортировали ли уже этот файл
            session_file = Path(json_path).stem
            if self.session_exists(session_file):
                logger.info(f"Session {session_file} already imported, skipping")
                return True
            
            # Импортируем данные
            session_id = self.import_session(data, session_file, json_path)
            if session_id:
                # Извлекаем server_id из пути к файлу
                server_id = os.path.basename(os.path.dirname(json_path))
                self.import_drivers(data, server_id)
                self.import_cars(data, session_id)
                # Передаем тип сессии для правильной сортировки результатов
                session_type = data.get("Type", "").upper()
                self.import_results(data, session_id, session_type)
                self.import_laps(data, session_id)
                self.import_events(data, session_id)
                self.import_penalties(data, session_id)
                
                self.conn.commit()
                logger.info(f"Successfully imported {json_path}")
                return True
            
        except Exception as e:
            logger.error(f"Error importing {json_path}: {e}")
            self.conn.rollback()
            return False
    
    def session_exists(self, session_file: str) -> bool:
        """Проверка существования сессии"""
        cursor = self.conn.execute(
            "SELECT 1 FROM ac_sessions WHERE session_file = ?",
            (session_file,)
        )
        return cursor.fetchone() is not None
    
    def import_session(self, data: Dict, session_file: str, file_path: str) -> Optional[int]:
        """Импорт основной информации о сессии"""
        try:
            # Извлекаем данные сессии
            track_name = data.get("TrackName", "")
            track_config = data.get("TrackConfig", "")
            session_type = data.get("Type", "")
            date = data.get("Date", "")
            event_name = data.get("EventName", "")
            championship_id = data.get("ChampionshipID", "")
            race_weekend_id = data.get("RaceWeekendID", "")
            version = data.get("Version", 7)
            
            # SessionConfig
            session_config = data.get("SessionConfig", {})
            session_type_id = session_config.get("session_type", 0)
            session_name = session_config.get("name", "")
            time_minutes = session_config.get("time", 0)
            laps = session_config.get("laps", 0)
            wait_time = session_config.get("wait_time", 0)
            visibility_mode = session_config.get("visibility_mode", 0)
            qualifying_type = session_config.get("qualifying_type", 0)
            count_out_lap = session_config.get("count_out_lap", False)
            disable_push_to_pass = session_config.get("disable_push_to_pass", False)
            
            # Извлекаем server_id из пути к файлу
            server_id = os.path.basename(os.path.dirname(file_path))
            
            cursor = self.conn.execute("""
                INSERT INTO ac_sessions (
                    server_id, session_file, track_name, track_config, session_type, date,
                    event_name, championship_id, race_weekend_id, version,
                    session_type_id, session_name, time_minutes, laps, wait_time,
                    visibility_mode, qualifying_type, count_out_lap, disable_push_to_pass
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                server_id, session_file, track_name, track_config, session_type, date,
                event_name, championship_id, race_weekend_id, version,
                session_type_id, session_name, time_minutes, laps, wait_time,
                visibility_mode, qualifying_type, count_out_lap, disable_push_to_pass
            ))
            
            return cursor.lastrowid
            
        except Exception as e:
            logger.error(f"Error importing session: {e}")
            return None
    
    def import_drivers(self, data: Dict, server_id: str):
        """Импорт информации о пилотах (детерминированно и безопасно).

        - GUID: Driver.Guid, если пусто — берем первый из Driver.SteamGuidList
        - Имя: сохраняем аккуратно очищенное имя при первом появлении GUID
        - Если в БД у GUID хранится только *генерик* (например, "Player"), а сейчас пришло
          нормальное имя, то обновляем на нормальное
        """
        cars = data.get("Cars", [])
        
        for car in cars:
            driver = car.get("Driver", {})
            guid = driver.get("Guid")
            if not guid:
                steam_guid_list = driver.get("SteamGuidList") or []
                if isinstance(steam_guid_list, list) and len(steam_guid_list) > 0:
                    guid = steam_guid_list[0]
            guid = guid or ""
            raw_name = driver.get("Name", "")
            cleaned_name = self._clean_driver_name(raw_name)
            # Если имя после чистки None, но есть сырое — сохраним как есть для консистентности
            # (но не будем им заменять нормальные имена позже)
            name_to_store = cleaned_name if cleaned_name is not None else (str(raw_name).strip() or "Player")
            nation = driver.get("Nation", "")
            team = driver.get("Team", "")
            class_id = driver.get("ClassID", "")
            
            if not guid or not name_to_store:
                continue
            
            # Проверяем, есть ли уже такой пилот (нужно также знать текущее имя)
            cursor = self.conn.execute(
                "SELECT driver_id, name FROM ac_drivers WHERE guid = ?", (guid,)
            )
            
            existing = cursor.fetchone()
            if not existing:
                # Создаем нового пилота — фиксируем первое адекватное имя (или сырое, если иного нет)
                self.conn.execute("""
                    INSERT INTO ac_drivers (guid, name, nation, team, class_id)
                    VALUES (?, ?, ?, ?, ?)
                """, (guid, name_to_store, nation, team, class_id))
            else:
                driver_id, current_name = existing
                # Если в БД лежит generic/пустое имя, а сейчас пришло нормальное — обновим
                if self._is_generic_name(current_name) and cleaned_name:
                    self.conn.execute(
                        "UPDATE ac_drivers SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE driver_id = ?",
                        (cleaned_name, driver_id),
                    )
    
    def import_cars(self, data: Dict, session_id: int):
        """Импорт машин в сессии"""
        cars = data.get("Cars", [])
        
        # Один CarId может появляться несколько раз с разными пилотами (смена пилот/тачка).
        # Храним car_number+driver_id уникально чтобы не дублировать запись точь-в-точь.
        unique_pairs = set()
        
        for car in cars:
            car_number = car.get("CarId", 0)
            ballast_kg = car.get("BallastKG", 0)
            car_model = car.get("Model", "")
            restrictor = car.get("Restrictor", 0)
            skin = car.get("Skin", "")
            class_id = car.get("ClassID", "")
            min_ping = car.get("MinPing", 0)
            max_ping = car.get("MaxPing", 0)
            
            # Получаем driver_id
            driver = car.get("Driver", {})
            driver_guid = driver.get("Guid", "")
            
            cursor = self.conn.execute(
                "SELECT driver_id FROM ac_drivers WHERE guid = ?", (driver_guid,)
            )
            driver_row = cursor.fetchone()
            if not driver_row:
                continue
            driver_id = driver_row[0]

            pair_key = (car_number, driver_id)
            if pair_key in unique_pairs:
                continue
            unique_pairs.add(pair_key)
            
            self.conn.execute("""
                INSERT INTO ac_cars (
                    session_id, car_number, driver_id, car_model, ballast_kg,
                    restrictor, skin, class_id, min_ping, max_ping
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                session_id, car_number, driver_id, car_model, ballast_kg,
                restrictor, skin, class_id, min_ping, max_ping
            ))
    
    def _sorted_results(self, raw_results: List[Dict], session_type: str) -> List[Dict]:
        """Возвращает список результатов, отсортированный по корректному критерию."""
        if not raw_results:
            return []

        st = session_type.upper()

        def best_lap_safe(r):
            bl = r.get("BestLap", 0) or 999999999
            if bl == 0:
                bl = 999999999
            return bl

        if st in {"RACE", "RACE2", "R"}:
            # Для гонок сортируем: сначала по количеству кругов (больше = лучше), потом по времени с штрафами (меньше = лучше)
            def race_sort_key(r):
                num_laps = r.get("NumLaps", 0) or 0
                total_time = r.get("TotalTime", 0) or 999999999
                # Штрафы в наносекундах, конвертируем в миллисекунды
                penalty_time_ns = r.get("PenaltyTime", 0) or 0
                penalty_time_ms = penalty_time_ns / 1000000  # наносекунды -> миллисекунды
                final_time = total_time + penalty_time_ms
                # Инвертируем количество кругов (больше кругов = меньше значение для сортировки)
                return (-num_laps, final_time)
            key_fn = race_sort_key
        else:  # PRACTICE / QUALIFY / HOTLAP / TIME_ATTACK
            key_fn = best_lap_safe

        return sorted(raw_results, key=key_fn)

    def import_results(self, data: Dict, session_id: int, session_type: str):
        """Импорт результатов с учётом типа сессии (Practice/Qualify vs Race)."""
        raw_results = data.get("Result", [])
        results = self._sorted_results(raw_results, session_type)

        if not results:
            return

        # Для расчёта отставаний берём базовое значение
        is_race = session_type.upper() in {"RACE", "RACE2", "R"}
        leader_metric = results[0].get("TotalTime", 0) if is_race else results[0].get("BestLap", 0)

        for position, result in enumerate(results, 1):
            car_number = result.get("CarId", 0)
            best_lap_ms = result.get("BestLap", 0)
            total_time_ms = result.get("TotalTime", 0)
            num_laps = result.get("NumLaps", 0)
            grid_position = result.get("GridPosition", 0)
            has_penalty = result.get("HasPenalty", False)
            # Штрафы приходят в наносекундах, конвертируем в миллисекунды
            penalty_time_ns = result.get("PenaltyTime", 0) or 0
            penalty_time_ms = penalty_time_ns / 1000000 if penalty_time_ns else 0
            lap_penalty = result.get("LapPenalty", 0)
            disqualified = result.get("Disqualified", False)
            
            # Получаем car_id и driver_id
            # Получаем driver по GUID из Result (точнее)
            driver_guid_res = result.get("DriverGuid", "")
            driver_id = None
            if driver_guid_res:
                cur = self.conn.execute("SELECT driver_id FROM ac_drivers WHERE guid = ?", (driver_guid_res,))
                row = cur.fetchone()
                if row:
                    driver_id = row[0]

            # Если не нашли через GUID, fallback к первой машине
            cursor = self.conn.execute("""
                SELECT car_id, driver_id FROM ac_cars 
                WHERE session_id = ? AND car_number = ? LIMIT 1""", (session_id, car_number))
            car_row = cursor.fetchone()
            if not car_row:
                continue
            car_id = car_row[0]
            if driver_id is None:
                driver_id = car_row[1]

            # Вычисляем отставания
            gap_to_leader_ms = 0
            gap_to_next_ms = 0
            positions_gained = grid_position - position if grid_position > 0 else 0

            if position == 1:
                gap_to_leader_ms = 0
            else:
                if is_race:
                    metric = total_time_ms
                    leader_val = leader_metric
                    prev_val = results[position-2].get("TotalTime", 0)
                else:
                    metric = best_lap_ms
                    leader_val = leader_metric
                    prev_val = results[position-2].get("BestLap", 0)

                if metric and leader_val:
                    gap_to_leader_ms = metric - leader_val
                if metric and prev_val:
                    gap_to_next_ms = metric - prev_val
            
            self.conn.execute("""
                INSERT INTO ac_results (
                    session_id, car_id, driver_id, position, best_lap_ms,
                    total_time_ms, num_laps, grid_position, has_penalty,
                    penalty_time_ms, lap_penalty, disqualified,
                    gap_to_leader_ms, gap_to_next_ms, positions_gained
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                session_id, car_id, driver_id, position, best_lap_ms,
                total_time_ms, num_laps, grid_position, has_penalty,
                penalty_time_ms, lap_penalty, disqualified,
                gap_to_leader_ms, gap_to_next_ms, positions_gained
            ))
    
    def import_laps(self, data: Dict, session_id: int):
        """Импорт детальных кругов"""
        laps = data.get("Laps", [])
        
        # Группируем круги по машинам для подсчёта номеров кругов
        car_lap_counts = {}
        
        for lap in laps:
            car_number = lap.get("CarId", 0)
            
            # Получаем car_id и driver_id
            cursor = self.conn.execute("""
                SELECT car_id, driver_id FROM ac_cars 
                WHERE session_id = ? AND car_number = ?
            """, (session_id, car_number))
            
            car_row = cursor.fetchone()
            if not car_row:
                continue
                
            car_id, driver_id = car_row
            
            # Больше НЕ обновляем имя пилота из лап
            
            # Подсчитываем номер круга
            if car_id not in car_lap_counts:
                car_lap_counts[car_id] = 0
            car_lap_counts[car_id] += 1
            lap_number = car_lap_counts[car_id]
            
            # Извлекаем данные круга
            lap_time_ms = lap.get("LapTime", 0)
            sectors = lap.get("Sectors", [0, 0, 0])
            sector_1_ms = sectors[0] if len(sectors) > 0 else 0
            sector_2_ms = sectors[1] if len(sectors) > 1 else 0
            sector_3_ms = sectors[2] if len(sectors) > 2 else 0
            cuts = lap.get("Cuts", 0)
            tyre = lap.get("Tyre", "")
            timestamp = lap.get("Timestamp", 0)
            contributed_to_fastest = lap.get("ContributedToFastestLap", False)
            
            # Погодные условия
            conditions = lap.get("Conditions", {})
            ambient_temp = conditions.get("Ambient", 0)
            road_temp = conditions.get("Road", 0)
            grip = conditions.get("Grip", 1.0)
            wind_speed = conditions.get("WindSpeed", 0)
            wind_direction = conditions.get("WindDirection", 0)
            rain_intensity = conditions.get("RainIntensity", 0)
            rain_wetness = conditions.get("RainWetness", 0)
            rain_water = conditions.get("RainWater", 0)
            
            # Флаги валидности
            # Круг валиден если: нет срезок, время > 0, и все 3 сектора заполнены
            has_all_sectors = sector_1_ms > 0 and sector_2_ms > 0 and sector_3_ms > 0
            is_valid = cuts == 0 and lap_time_ms > 0 and has_all_sectors
            
            self.conn.execute("""
                INSERT INTO ac_laps (
                    session_id, car_id, driver_id, lap_number, lap_time_ms,
                    sector_1_ms, sector_2_ms, sector_3_ms, cuts, tyre, timestamp,
                    contributed_to_fastest, ambient_temp, road_temp, grip,
                    wind_speed, wind_direction, rain_intensity, rain_wetness,
                    rain_water, is_valid
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                session_id, car_id, driver_id, lap_number, lap_time_ms,
                sector_1_ms, sector_2_ms, sector_3_ms, cuts, tyre, timestamp,
                contributed_to_fastest, ambient_temp, road_temp, grip,
                wind_speed, wind_direction, rain_intensity, rain_wetness,
                rain_water, is_valid
            ))
    
    def import_events(self, data: Dict, session_id: int):
        """Импорт инцидентов"""
        events = data.get("Events", [])
        
        # Проверяем что events не None
        if events is None:
            events = []
        
        for event in events:
            car_number = event.get("CarId", 0)
            other_car_number = event.get("OtherCarId")
            event_type = event.get("Type", "")
            impact_speed = event.get("ImpactSpeed", 0.0)
            timestamp = event.get("Timestamp", 0)
            after_session_end = event.get("AfterSessionEnd", False)
            
            # Позиции
            world_pos = event.get("WorldPosition", {})
            world_position_x = world_pos.get("X", 0.0)
            world_position_y = world_pos.get("Y", 0.0)
            world_position_z = world_pos.get("Z", 0.0)
            
            rel_pos = event.get("RelPosition", {})
            rel_position_x = rel_pos.get("X", 0.0)
            rel_position_y = rel_pos.get("Y", 0.0)
            rel_position_z = rel_pos.get("Z", 0.0)
            
            # Получаем car_id и driver_id
            cursor = self.conn.execute("""
                SELECT car_id, driver_id FROM ac_cars 
                WHERE session_id = ? AND car_number = ?
            """, (session_id, car_number))
            
            car_row = cursor.fetchone()
            if not car_row:
                continue
                
            car_id, driver_id = car_row
            
            # Больше НЕ обновляем имя пилота из событий
            
            # Получаем other_car_id и other_driver_id если есть
            other_car_id = None
            other_driver_id = None
            if other_car_number is not None:
                cursor = self.conn.execute("""
                    SELECT car_id, driver_id FROM ac_cars 
                    WHERE session_id = ? AND car_number = ?
                """, (session_id, other_car_number))
                
                other_car_row = cursor.fetchone()
                if other_car_row:
                    other_car_id, other_driver_id = other_car_row
            
            # Определяем серьёзность по скорости удара
            severity = "LOW"
            if impact_speed > 10:
                severity = "HIGH"
            elif impact_speed > 5:
                severity = "MEDIUM"
            
            self.conn.execute("""
                INSERT INTO ac_events (
                    session_id, car_id, driver_id, other_car_id, other_driver_id,
                    event_type, impact_speed, timestamp, world_position_x,
                    world_position_y, world_position_z, rel_position_x,
                    rel_position_y, rel_position_z, after_session_end, severity
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                session_id, car_id, driver_id, other_car_id, other_driver_id,
                event_type, impact_speed, timestamp, world_position_x,
                world_position_y, world_position_z, rel_position_x,
                rel_position_y, rel_position_z, after_session_end, severity
            ))
    
    def import_penalties(self, data: Dict, session_id: int):
        """Импорт штрафов"""
        penalties = data.get("Penalties")
        if not penalties:
            return
            
        # Здесь будет логика импорта штрафов когда появятся примеры
        # В текущих файлах penalties = null
        pass
    
    def close(self):
        """Закрытие соединения с БД"""
        if self.conn:
            self.conn.close()

def main():
    parser = argparse.ArgumentParser(description='Import AC JSON files to database')
    parser.add_argument('--json-dir', required=True, help='Directory with JSON files')
    parser.add_argument('--db-path', default='ac_results.db', help='Path to SQLite database')
    parser.add_argument('--pattern', default='*.json', help='File pattern to match')
    
    args = parser.parse_args()
    
    if not os.path.exists(args.json_dir):
        logger.error(f"JSON directory not found: {args.json_dir}")
        return
    
    # Инициализируем импортер
    importer = ACDataImporter(args.db_path)
    
    try:
        # Ищем JSON файлы (рекурсивно)
        json_files = list(Path(args.json_dir).rglob(args.pattern))
        
        if not json_files:
            logger.warning(f"No JSON files found in {args.json_dir}")
            return
        
        logger.info(f"Found {len(json_files)} JSON files to import")
        
        success_count = 0
        for json_file in json_files:
            # Пропускаем entrylist файлы
            if 'entrylist' in json_file.name.lower():
                logger.info(f"Skipping entrylist file: {json_file}")
                continue
                
            if importer.import_json_file(str(json_file)):
                success_count += 1
        
        logger.info(f"Successfully imported {success_count}/{len(json_files)} files")
        
    finally:
        importer.close()

if __name__ == "__main__":
    main()
