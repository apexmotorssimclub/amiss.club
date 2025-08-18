-- ===============================================
-- ASSETTO CORSA DATABASE SCHEMA
-- Максимально детализированная схема для анализа
-- ===============================================

-- 1. СЕССИИ (главная таблица)
CREATE TABLE ac_sessions (
    session_id INTEGER PRIMARY KEY AUTOINCREMENT,
    server_id TEXT NOT NULL,            -- "SERVER_00", "SERVER_01", "SERVER_02", "SERVER_03"
    session_file TEXT UNIQUE NOT NULL,  -- "2025_8_11_20_59_RACE"
    track_name TEXT NOT NULL,           -- "fort_groznyi"
    track_config TEXT,                  -- "" или конфигурация
    session_type TEXT NOT NULL,         -- "RACE", "QUALIFY", "PRACTICE"
    date TEXT NOT NULL,                 -- ISO формат "2025-08-11T20:59:00+03:00"
    event_name TEXT,                    -- "RSKG DIVISION A Race 1"
    championship_id TEXT,               -- ID чемпионата
    race_weekend_id TEXT,               -- ID гоночного уик-энда
    version INTEGER DEFAULT 7,          -- версия формата JSON
    
    -- Конфигурация сессии
    session_type_id INTEGER,            -- 1=Practice, 2=Qualify, 3=Race
    session_name TEXT,                  -- "Race", "Qualifying", "Practice"
    time_minutes INTEGER DEFAULT 0,     -- время сессии (0 = по кругам)
    laps INTEGER DEFAULT 0,             -- количество кругов (0 = по времени)
    wait_time INTEGER DEFAULT 0,        -- время ожидания в секундах
    visibility_mode INTEGER DEFAULT 0,  -- режим видимости
    qualifying_type INTEGER DEFAULT 0,  -- тип квалификации
    count_out_lap BOOLEAN DEFAULT FALSE,-- считать выездной круг
    disable_push_to_pass BOOLEAN DEFAULT FALSE, -- отключить push-to-pass
    
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. ПИЛОТЫ
CREATE TABLE ac_drivers (
    driver_id INTEGER PRIMARY KEY AUTOINCREMENT,
    guid TEXT UNIQUE NOT NULL,          -- Steam ID "76561199028933363"
    name TEXT NOT NULL,                 -- "Egor Simonov" (имя из JSON)
    nation TEXT,                        -- "RUS", "BLR", etc.
    team TEXT,                          -- "Elbrus Motorsport"
    class_id TEXT,                      -- UUID класса
    
    -- Статистика (будет обновляться)
    total_races INTEGER DEFAULT 0,
    total_wins INTEGER DEFAULT 0,
    total_podiums INTEGER DEFAULT 0,
    best_lap_time INTEGER,              -- лучший круг в мс
    best_lap_track TEXT,                -- трасса лучшего круга
    
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. МАШИНЫ В СЕССИИ
CREATE TABLE ac_cars (
    car_id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    car_number INTEGER NOT NULL,        -- CarId из JSON
    driver_id INTEGER NOT NULL,
    car_model TEXT NOT NULL,            -- "fw_audi_rs3_tcr_2024"
    ballast_kg INTEGER DEFAULT 0,       -- балласт в кг
    restrictor INTEGER DEFAULT 0,       -- ограничитель
    skin TEXT,                          -- "121_vallers"
    class_id TEXT,                      -- UUID класса
    min_ping INTEGER,                   -- минимальный пинг
    max_ping INTEGER,                   -- максимальный пинг
    
    FOREIGN KEY (session_id) REFERENCES ac_sessions(session_id),
    FOREIGN KEY (driver_id) REFERENCES ac_drivers(driver_id),
    UNIQUE(session_id, car_number, driver_id)
);

-- 4. РЕЗУЛЬТАТЫ СЕССИЙ
CREATE TABLE ac_results (
    result_id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    car_id INTEGER NOT NULL,
    driver_id INTEGER NOT NULL,
    position INTEGER NOT NULL,          -- финишная позиция
    best_lap_ms INTEGER,                -- лучший круг в мс
    total_time_ms INTEGER,              -- общее время (только гонки)
    num_laps INTEGER DEFAULT 0,         -- количество кругов
    grid_position INTEGER,              -- стартовая позиция
    has_penalty BOOLEAN DEFAULT FALSE,  -- есть штраф
    penalty_time_ms INTEGER DEFAULT 0,  -- время штрафа в мс
    lap_penalty INTEGER DEFAULT 0,      -- штрафные круги
    disqualified BOOLEAN DEFAULT FALSE, -- дисквалификация
    
    -- Дополнительная статистика
    gap_to_leader_ms INTEGER,           -- отставание от лидера
    gap_to_next_ms INTEGER,             -- отставание от следующего
    positions_gained INTEGER,           -- позиций выиграно/потеряно
    
    FOREIGN KEY (session_id) REFERENCES ac_sessions(session_id),
    FOREIGN KEY (car_id) REFERENCES ac_cars(car_id),
    FOREIGN KEY (driver_id) REFERENCES ac_drivers(driver_id),
    UNIQUE(session_id, position)
);

-- 5. ДЕТАЛЬНЫЕ КРУГИ
CREATE TABLE ac_laps (
    lap_id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    car_id INTEGER NOT NULL,
    driver_id INTEGER NOT NULL,
    lap_number INTEGER NOT NULL,        -- номер круга (вычисляется)
    lap_time_ms INTEGER NOT NULL,       -- время круга в мс
    sector_1_ms INTEGER,                -- сектор 1 в мс
    sector_2_ms INTEGER,                -- сектор 2 в мс
    sector_3_ms INTEGER,                -- сектор 3 в мс
    cuts INTEGER DEFAULT 0,             -- количество срезок
    tyre TEXT,                          -- тип резины "S", "M", "H"
    timestamp INTEGER NOT NULL,         -- unix timestamp
    contributed_to_fastest BOOLEAN DEFAULT FALSE, -- способствовал быстрейшему кругу
    
    -- Погодные условия
    ambient_temp INTEGER,               -- температура воздуха
    road_temp INTEGER,                  -- температура трассы
    grip REAL,                          -- сцепление (0.0-1.0)
    wind_speed INTEGER,                 -- скорость ветра
    wind_direction INTEGER,             -- направление ветра (градусы)
    rain_intensity INTEGER DEFAULT 0,   -- интенсивность дождя
    rain_wetness INTEGER DEFAULT 0,     -- влажность трассы
    rain_water INTEGER DEFAULT 0,       -- количество воды
    
    -- Флаги для анализа
    is_valid BOOLEAN DEFAULT TRUE,      -- валидный круг
    is_personal_best BOOLEAN DEFAULT FALSE, -- личный лучший
    is_session_best BOOLEAN DEFAULT FALSE,  -- лучший в сессии
    sector_1_best BOOLEAN DEFAULT FALSE,    -- лучший 1й сектор
    sector_2_best BOOLEAN DEFAULT FALSE,    -- лучший 2й сектор  
    sector_3_best BOOLEAN DEFAULT FALSE,    -- лучший 3й сектор
    
    FOREIGN KEY (session_id) REFERENCES ac_sessions(session_id),
    FOREIGN KEY (car_id) REFERENCES ac_cars(car_id),
    FOREIGN KEY (driver_id) REFERENCES ac_drivers(driver_id)
);

-- 6. ИНЦИДЕНТЫ И АВАРИИ
CREATE TABLE ac_events (
    event_id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    car_id INTEGER NOT NULL,
    driver_id INTEGER NOT NULL,
    other_car_id INTEGER,               -- вторая машина (если есть)
    other_driver_id INTEGER,            -- второй пилот (если есть)
    event_type TEXT NOT NULL,           -- "COLLISION_WITH_CAR", "COLLISION_WITH_ENV", etc.
    impact_speed REAL,                  -- скорость удара
    timestamp INTEGER NOT NULL,         -- unix timestamp
    
    -- Позиция в мире
    world_position_x REAL,
    world_position_y REAL, 
    world_position_z REAL,
    
    -- Относительная позиция
    rel_position_x REAL,
    rel_position_y REAL,
    rel_position_z REAL,
    
    after_session_end BOOLEAN DEFAULT FALSE, -- после окончания сессии
    
    -- Дополнительные поля для анализа
    lap_number INTEGER,                 -- на каком круге произошло
    sector INTEGER,                     -- в каком секторе (1,2,3)
    severity TEXT,                      -- "LOW", "MEDIUM", "HIGH" (по скорости)
    
    FOREIGN KEY (session_id) REFERENCES ac_sessions(session_id),
    FOREIGN KEY (car_id) REFERENCES ac_cars(car_id),
    FOREIGN KEY (driver_id) REFERENCES ac_drivers(driver_id),
    FOREIGN KEY (other_car_id) REFERENCES ac_cars(car_id),
    FOREIGN KEY (other_driver_id) REFERENCES ac_drivers(driver_id)
);

-- 7. ШТРАФЫ
CREATE TABLE ac_penalties (
    penalty_id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    car_id INTEGER NOT NULL,
    driver_id INTEGER NOT NULL,
    penalty_type TEXT NOT NULL,         -- тип штрафа
    penalty_time_ms INTEGER DEFAULT 0,  -- время штрафа в мс
    penalty_laps INTEGER DEFAULT 0,     -- штрафные круги
    reason TEXT,                        -- причина штрафа
    lap_number INTEGER,                 -- на каком круге назначен
    timestamp INTEGER,                  -- когда назначен
    
    FOREIGN KEY (session_id) REFERENCES ac_sessions(session_id),
    FOREIGN KEY (car_id) REFERENCES ac_cars(car_id),
    FOREIGN KEY (driver_id) REFERENCES ac_drivers(driver_id)
);

-- 8. СТАТИСТИКА ПО ТРАССАМ
CREATE TABLE ac_track_stats (
    track_stat_id INTEGER PRIMARY KEY AUTOINCREMENT,
    track_name TEXT NOT NULL,
    driver_id INTEGER NOT NULL,
    
    -- Общая статистика
    total_sessions INTEGER DEFAULT 0,
    total_laps INTEGER DEFAULT 0,
    best_lap_ms INTEGER,
    average_lap_ms INTEGER,
    
    -- По типам сессий
    practice_sessions INTEGER DEFAULT 0,
    qualify_sessions INTEGER DEFAULT 0,
    race_sessions INTEGER DEFAULT 0,
    
    -- Результаты
    wins INTEGER DEFAULT 0,
    podiums INTEGER DEFAULT 0,
    points INTEGER DEFAULT 0,
    
    -- Инциденты
    total_incidents INTEGER DEFAULT 0,
    caused_incidents INTEGER DEFAULT 0,
    
    last_updated DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (driver_id) REFERENCES ac_drivers(driver_id),
    UNIQUE(track_name, driver_id)
);

-- 9. СТАТИСТИКА ПРОТИВОСТОЯНИЙ
CREATE TABLE ac_driver_battles (
    battle_id INTEGER PRIMARY KEY AUTOINCREMENT,
    driver_1_id INTEGER NOT NULL,
    driver_2_id INTEGER NOT NULL,
    
    -- Общие встречи
    total_meetings INTEGER DEFAULT 0,
    same_session_count INTEGER DEFAULT 0,
    
    -- Результаты противостояний
    driver_1_wins INTEGER DEFAULT 0,
    driver_2_wins INTEGER DEFAULT 0,
    draws INTEGER DEFAULT 0,
    
    -- Инциденты между пилотами
    total_incidents INTEGER DEFAULT 0,
    driver_1_caused INTEGER DEFAULT 0,
    driver_2_caused INTEGER DEFAULT 0,
    
    -- Средние отрывы
    avg_gap_ms INTEGER DEFAULT 0,
    closest_gap_ms INTEGER DEFAULT 999999999,
    
    last_meeting DATETIME,
    
    FOREIGN KEY (driver_1_id) REFERENCES ac_drivers(driver_id),
    FOREIGN KEY (driver_2_id) REFERENCES ac_drivers(driver_id),
    UNIQUE(driver_1_id, driver_2_id)
);

-- 10. РЕЙТИНГИ ПИЛОТОВ
CREATE TABLE ac_driver_ratings (
    rating_id INTEGER PRIMARY KEY AUTOINCREMENT,
    driver_id INTEGER NOT NULL,
    season TEXT,                        -- "2025" или "2025-Q1"
    
    -- Основные рейтинги
    overall_rating REAL DEFAULT 1000,   -- общий рейтинг (ELO-подобный)
    pace_rating REAL DEFAULT 1000,      -- рейтинг скорости
    consistency_rating REAL DEFAULT 1000, -- рейтинг стабильности
    safety_rating REAL DEFAULT 1000,    -- рейтинг безопасности
    
    -- Компоненты рейтинга
    avg_position REAL,
    avg_gap_to_leader_ms INTEGER,
    consistency_score REAL,             -- стандартное отклонение времён
    incident_rate REAL,                 -- инцидентов на круг
    
    -- Статистика
    total_points INTEGER DEFAULT 0,
    races_completed INTEGER DEFAULT 0,
    
    last_updated DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (driver_id) REFERENCES ac_drivers(driver_id),
    UNIQUE(driver_id, season)
);

-- ===============================================
-- ИНДЕКСЫ ДЛЯ ПРОИЗВОДИТЕЛЬНОСТИ
-- ===============================================

-- Основные поисковые индексы
CREATE INDEX idx_sessions_date ON ac_sessions(date);
CREATE INDEX idx_sessions_track ON ac_sessions(track_name);
CREATE INDEX idx_sessions_type ON ac_sessions(session_type);

CREATE INDEX idx_drivers_guid ON ac_drivers(guid);
CREATE INDEX idx_drivers_name ON ac_drivers(name);

CREATE INDEX idx_cars_session ON ac_cars(session_id);
CREATE INDEX idx_cars_driver ON ac_cars(driver_id);

CREATE INDEX idx_results_session ON ac_results(session_id);
CREATE INDEX idx_results_driver ON ac_results(driver_id);
CREATE INDEX idx_results_position ON ac_results(position);

CREATE INDEX idx_laps_session ON ac_laps(session_id);
CREATE INDEX idx_laps_driver ON ac_laps(driver_id);
CREATE INDEX idx_laps_time ON ac_laps(lap_time_ms);
CREATE INDEX idx_laps_timestamp ON ac_laps(timestamp);

CREATE INDEX idx_events_session ON ac_events(session_id);
CREATE INDEX idx_events_driver ON ac_events(driver_id);
CREATE INDEX idx_events_type ON ac_events(event_type);
CREATE INDEX idx_events_timestamp ON ac_events(timestamp);

-- Композитные индексы для сложных запросов
CREATE INDEX idx_laps_session_driver ON ac_laps(session_id, driver_id);
CREATE INDEX idx_results_driver_position ON ac_results(driver_id, position);
CREATE INDEX idx_events_drivers ON ac_events(driver_id, other_driver_id);

-- ===============================================
-- ТРИГГЕРЫ ДЛЯ АВТОМАТИЧЕСКОГО ОБНОВЛЕНИЯ СТАТИСТИКИ
-- ===============================================

-- Обновление статистики пилота при добавлении результата
CREATE TRIGGER update_driver_stats_after_result
AFTER INSERT ON ac_results
BEGIN
    -- Обновляем общую статистику пилота
    UPDATE ac_drivers 
    SET 
        total_races = total_races + 1,
        total_wins = CASE WHEN NEW.position = 1 THEN total_wins + 1 ELSE total_wins END,
        total_podiums = CASE WHEN NEW.position <= 3 THEN total_podiums + 1 ELSE total_podiums END,
        updated_at = CURRENT_TIMESTAMP
    WHERE driver_id = NEW.driver_id;
    
    -- Обновляем лучший круг если нужно
    UPDATE ac_drivers 
    SET 
        best_lap_time = NEW.best_lap_ms,
        best_lap_track = (SELECT track_name FROM ac_sessions WHERE session_id = NEW.session_id)
    WHERE driver_id = NEW.driver_id 
    AND (best_lap_time IS NULL OR NEW.best_lap_ms < best_lap_time);
END;

-- Обновление флагов лучших кругов и секторов
CREATE TRIGGER update_lap_flags_after_insert
AFTER INSERT ON ac_laps
BEGIN
    -- Проверяем лучший круг в сессии
    UPDATE ac_laps 
    SET is_session_best = CASE 
        WHEN lap_time_ms = (
            SELECT MIN(lap_time_ms) 
            FROM ac_laps 
            WHERE session_id = NEW.session_id AND is_valid = TRUE
        ) THEN TRUE 
        ELSE FALSE 
    END
    WHERE session_id = NEW.session_id;
    
    -- Проверяем лучшие сектора в сессии
    UPDATE ac_laps 
    SET 
        sector_1_best = CASE WHEN sector_1_ms = (SELECT MIN(sector_1_ms) FROM ac_laps WHERE session_id = NEW.session_id) THEN TRUE ELSE FALSE END,
        sector_2_best = CASE WHEN sector_2_ms = (SELECT MIN(sector_2_ms) FROM ac_laps WHERE session_id = NEW.session_id) THEN TRUE ELSE FALSE END,
        sector_3_best = CASE WHEN sector_3_ms = (SELECT MIN(sector_3_ms) FROM ac_laps WHERE session_id = NEW.session_id) THEN TRUE ELSE FALSE END
    WHERE session_id = NEW.session_id;
END;

-- ===============================================
-- ПРЕДСТАВЛЕНИЯ ДЛЯ БЫСТРОГО ДОСТУПА К ДАННЫМ
-- ===============================================

-- Лидерборд по лучшим кругам
CREATE VIEW v_ac_leaderboard AS
SELECT 
    d.driver_id,
    d.name as driver_name,
    d.nation,
    d.team,
    s.track_name,
    c.car_model,
    MIN(l.lap_time_ms) as best_lap_ms,
    s.date as session_date,
    s.session_id
FROM ac_laps l
JOIN ac_drivers d ON l.driver_id = d.driver_id
JOIN ac_sessions s ON l.session_id = s.session_id  
JOIN ac_cars c ON l.car_id = c.car_id
WHERE l.is_valid = TRUE
GROUP BY d.driver_id, s.track_name, c.car_model
ORDER BY best_lap_ms ASC;

-- Статистика инцидентов по пилотам
CREATE VIEW v_ac_incident_stats AS
SELECT 
    d.driver_id,
    d.name as driver_name,
    COUNT(*) as total_incidents,
    AVG(e.impact_speed) as avg_impact_speed,
    COUNT(CASE WHEN e.event_type = 'COLLISION_WITH_CAR' THEN 1 END) as car_collisions,
    COUNT(CASE WHEN e.other_driver_id IS NOT NULL THEN 1 END) as incidents_with_others
FROM ac_events e
JOIN ac_drivers d ON e.driver_id = d.driver_id
GROUP BY d.driver_id, d.name
ORDER BY total_incidents DESC;

-- Сводка результатов по сессиям
CREATE VIEW v_ac_session_results AS
SELECT 
    s.session_id,
    s.track_name,
    s.session_type,
    s.date,
    s.event_name,
    r.position,
    d.name as driver_name,
    d.team,
    c.car_model,
    r.best_lap_ms,
    r.total_time_ms,
    r.num_laps,
    r.grid_position,
    (r.grid_position - r.position) as positions_gained
FROM ac_results r
JOIN ac_sessions s ON r.session_id = s.session_id
JOIN ac_drivers d ON r.driver_id = d.driver_id
JOIN ac_cars c ON r.car_id = c.car_id
ORDER BY s.date DESC, r.position ASC;
