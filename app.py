import os
import sqlite3
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import re


DB_PATH = os.getenv("RESULTS_DB", "/Users/andreykuzarev/srws-html/results.db")
AC_DB_PATH = os.getenv("AC_RESULTS_DB", "/Users/andreykuzarev/srws-html/ac_results.db")


def open_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn

def open_ac_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(AC_DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def rows_to_dicts(rows: List[sqlite3.Row]) -> List[Dict[str, Any]]:
    return [dict(r) for r in rows]


app = FastAPI(title="SRWS ACC Results API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # ограничьте доменом прод-сайта при выкладке
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> Dict[str, Any]:
    return {
        "ok": os.path.exists(DB_PATH),
        "db_path": DB_PATH,
    }


@app.get("/api/sessions")
def list_sessions(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    track_id: Optional[str] = Query(None),
    session_type: Optional[int] = Query(None),
    server_id: Optional[int] = Query(None),
    search: Optional[str] = Query(None, description="Search by driver/car/session id"),
    date_from: Optional[str] = Query(None, description="YYYY-MM-DD or full timestamp"),
    date_to: Optional[str] = Query(None, description="YYYY-MM-DD or full timestamp"),
) -> Dict[str, Any]:
    conn = open_connection()
    cur = conn.cursor()
    where = []
    params: List[Any] = []
    if track_id:
        where.append("r.track_id = ?")
        params.append(track_id)
    if session_type is not None:
        where.append("r.session_type = ?")
        params.append(session_type)
    if server_id is not None:
        where.append("r.server_id = ?")
        params.append(server_id)
    if date_from:
        where.append("r.date >= ?")
        params.append(date_from)
    if date_to:
        where.append("r.date <= ?")
        params.append(date_to)
    where_sql_base = ("WHERE " + " AND ".join(where)) if where else ""

    # Optional search condition (by session id, driver name or car model)
    search_clause = ""
    search_params: List[Any] = []
    if search:
        search_like = f"%{search.lower()}%"
        # If purely digits, also try direct session id match
        if search.isdigit():
            search_clause = " AND (CAST(r.id AS TEXT) LIKE ? OR EXISTS (\n                SELECT 1 FROM results_place p\n                JOIN results_place_driver d ON d.results_place_id = p.id\n                WHERE p.session_result_id = r.id\n                  AND (LOWER(d.name) LIKE ? OR LOWER(p.car_model) LIKE ?)\n            ))"
            search_params.extend([f"%{search}%", search_like, search_like])
        else:
            search_clause = " AND EXISTS (\n                SELECT 1 FROM results_place p\n                JOIN results_place_driver d ON d.results_place_id = p.id\n                WHERE p.session_result_id = r.id\n                  AND (LOWER(d.name) LIKE ? OR LOWER(p.car_model) LIKE ?)\n            )"
            search_params.extend([search_like, search_like])

    # Items query
    # Combine WHERE fragments safely (avoid leading AND)
    combined_where = where_sql_base + search_clause
    if not where_sql_base and search and search_clause.startswith(" AND"):
        combined_where = " WHERE" + search_clause[4:]

    sql = f"""
        SELECT r.id, r.session_type, r.date, r.server_id, r.track_id, r.is_wet_session,
               COUNT(p.id) AS places,
               COALESCE(SUM(p.time_penalty), 0) AS time_penalty_sum
        FROM session_result r
        LEFT JOIN results_place p ON p.session_result_id = r.id
        {combined_where}
        GROUP BY r.id
        ORDER BY r.date DESC
        LIMIT ? OFFSET ?
    """
    cur.execute(sql, [*params, *search_params, limit, offset])
    items = rows_to_dicts(cur.fetchall())

    # Total query
    count_sql = f"SELECT COUNT(*) AS total FROM session_result r {combined_where}"
    cur.execute(count_sql, [*params, *search_params])
    row = cur.fetchone()
    total = int(row["total"]) if row else 0
    conn.close()
    return {"items": items, "limit": limit, "offset": offset, "total": total}


@app.get("/api/sessions/filters")
def sessions_filters(
    date_from: Optional[str] = Query(None, description="YYYY-MM-DD or full timestamp"),
    date_to: Optional[str] = Query(None, description="YYYY-MM-DD or full timestamp"),
) -> Dict[str, Any]:
    """Return distinct values for tracks, servers and session types with counts.
    Useful for building dynamic filter dropdowns on the frontend.
    """
    conn = open_connection()
    cur = conn.cursor()
    where = []
    params: List[Any] = []
    if date_from:
        where.append("date >= ?")
        params.append(date_from)
    if date_to:
        where.append("date <= ?")
        params.append(date_to)
    where_sql = ("WHERE " + " AND ".join(where)) if where else ""

    cur.execute(
        f"SELECT track_id, COUNT(*) AS cnt FROM session_result {where_sql} GROUP BY track_id ORDER BY cnt DESC",
        tuple(params),
    )
    tracks = [{"track_id": r[0], "count": int(r[1])} for r in cur.fetchall()]

    cur.execute(
        f"SELECT server_id, COUNT(*) AS cnt FROM session_result {where_sql} GROUP BY server_id ORDER BY cnt DESC",
        tuple(params),
    )
    servers = [{"server_id": int(r[0]), "count": int(r[1])} for r in cur.fetchall()]

    cur.execute(
        f"SELECT session_type, COUNT(*) AS cnt FROM session_result {where_sql} GROUP BY session_type ORDER BY session_type ASC",
        tuple(params),
    )
    session_types = [{"session_type": int(r[0]), "count": int(r[1])} for r in cur.fetchall()]

    conn.close()
    return {"tracks": tracks, "servers": servers, "session_types": session_types}


@app.get("/api/sessions/{session_id}")
def get_session(session_id: int) -> Dict[str, Any]:
    conn = open_connection()
    cur = conn.cursor()
    cur.execute(
        """
        SELECT id, session_type, date, server_id, track_id, track_layout_id,
               championship_id, is_wet_session
        FROM session_result WHERE id = ?
        """,
        (session_id,),
    )
    session = cur.fetchone()
    if not session:
        conn.close()
        return {"error": "not_found"}

    cur.execute(
        """
        SELECT id, uuid, team, car_model_id, car_model, class, race_number,
               position, total_race_time, time_penalty, disqualified, ballast
        FROM results_place
        WHERE session_result_id = ?
        ORDER BY position ASC
        """,
        (session_id,),
    )
    places = rows_to_dicts(cur.fetchall())

    cur.execute(
        """
        SELECT id, results_place_id, guid, name, is_player
        FROM results_place_driver
        WHERE session_result_id = ?
        """,
        (session_id,),
    )
    drivers = rows_to_dicts(cur.fetchall())
    conn.close()

    return {"session": dict(session), "places": places, "drivers": drivers}


def _format_ns(ns: int) -> str:
    # Convert nanoseconds to mm:ss.mmm
    if ns is None:
        return ""
    total_ms = int(ns // 1_000_000)
    minutes = total_ms // 60000
    seconds = (total_ms % 60000) // 1000
    millis = total_ms % 1000
    return f"{minutes:02d}:{seconds:02d}.{millis:03d}"


@app.get("/api/leaderboard/by-track")
def leaderboard_by_track(
    limit_per_track: int = Query(10, ge=1, le=100),
    offset_per_track: int = Query(0, ge=0),
    track_id: Optional[str] = Query(None),
    session_type: Optional[int] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    driver_name: Optional[str] = Query(None, description="substring match, case-insensitive"),
) -> Dict[str, Any]:
    conn = open_connection()
    cur = conn.cursor()
    filters = ["l.is_valid = 1", "l.lap_time > 0"]
    params: List[Any] = []
    if track_id:
        filters.append("r.track_id = ?")
        params.append(track_id)
    if session_type is not None:
        filters.append("r.session_type = ?")
        params.append(session_type)
    if date_from:
        filters.append("r.date >= ?")
        params.append(date_from)
    if date_to:
        filters.append("r.date <= ?")
        params.append(date_to)
    if driver_name:
        filters.append("LOWER(d.name) LIKE ?")
        params.append(f"%{driver_name.lower()}%")
    where_sql = " WHERE " + " AND ".join(filters) if filters else ""

    # Best lap per driver and track with related car model, session id and date
    # rnk_driver picks the best lap per driver on a track
    # rn_track is used for pagination per track
    sql = f"""
        WITH best_per_driver AS (
          SELECT
            r.track_id,
            d.guid,
            d.name,
            p.car_model AS car_model,
            r.id AS session_id,
            r.date AS date,
            l.lap_time AS best_lap_ns,
            ROW_NUMBER() OVER (
              PARTITION BY r.track_id, d.guid
              ORDER BY l.lap_time ASC, r.date DESC
            ) AS rnk_driver
          FROM session_lap l
          JOIN results_place_driver d ON d.id = l.results_place_driver_id
          JOIN results_place p ON p.id = d.results_place_id
          JOIN session_result r ON r.id = l.session_result_id
          {where_sql}
        ), ranked AS (
          SELECT
            track_id,
            guid,
            name,
            car_model,
            session_id,
            date,
            best_lap_ns,
            ROW_NUMBER() OVER (
              PARTITION BY track_id
              ORDER BY best_lap_ns ASC, name ASC
            ) AS rn_track
          FROM best_per_driver
          WHERE rnk_driver = 1
        )
        SELECT track_id, guid, name, car_model, session_id, date, best_lap_ns
        FROM ranked
        WHERE rn_track > ? AND rn_track <= ?
        ORDER BY track_id, best_lap_ns ASC
    """
    params_with_window = [*params, offset_per_track, offset_per_track + limit_per_track]
    cur.execute(sql, params_with_window)
    rows = rows_to_dicts(cur.fetchall())

    # Compute total per track when a specific track is requested
    total: Optional[int] = None
    if track_id:
        count_sql = f"""
            SELECT COUNT(1) AS cnt
            FROM (
              SELECT d.guid
              FROM session_lap l
              JOIN results_place_driver d ON d.id = l.results_place_driver_id
              JOIN session_result r ON r.id = l.session_result_id
              {where_sql}
              GROUP BY r.track_id, d.guid
            ) sub
        """
        cur.execute(count_sql, params)
        cnt_row = cur.fetchone()
        total = int(cnt_row[0]) if cnt_row else 0

    conn.close()

    # Enrich formatting fields
    for r in rows:
        r["best_lap_ms"] = int(int(r["best_lap_ns"]) // 1_000_000)
        r["best_lap"] = _format_ns(int(r["best_lap_ns"]))

    if track_id:
        return {"items": rows, "total": total}

    # Grouped fallback (by track) for compatibility
    grouped: Dict[str, List[Dict[str, Any]]] = {}
    for r in rows:
        grouped.setdefault(r["track_id"], []).append(r)
    return grouped


@app.get("/api/leaderboard/global")
def leaderboard_global(
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    session_type: Optional[int] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    driver_name: Optional[str] = Query(None),
    sort_by: str = Query("best_lap_ns", pattern="^(best_lap_ns|name)$"),
    order: str = Query("asc", pattern="^(asc|desc)$"),
) -> List[Dict[str, Any]]:
    conn = open_connection()
    cur = conn.cursor()
    filters = ["l.is_valid = 1", "l.lap_time > 0"]
    params: List[Any] = []
    if session_type is not None:
        filters.append("r.session_type = ?")
        params.append(session_type)
    if date_from:
        filters.append("r.date >= ?")
        params.append(date_from)
    if date_to:
        filters.append("r.date <= ?")
        params.append(date_to)
    if driver_name:
        filters.append("LOWER(d.name) LIKE ?")
        params.append(f"%{driver_name.lower()}%")
    where_sql = " WHERE " + " AND ".join(filters) if filters else ""
    sql = f"""
        SELECT d.guid, d.name, MIN(l.lap_time) AS best_lap_ns
        FROM session_lap l
        JOIN results_place_driver d ON d.id = l.results_place_driver_id
        JOIN session_result r ON r.id = l.session_result_id
        {where_sql}
        GROUP BY d.guid, d.name
        ORDER BY {"name" if sort_by=="name" else "best_lap_ns"} {order.upper()}, d.guid
        LIMIT ? OFFSET ?
    """
    params.extend([limit, offset])
    cur.execute(sql, params)
    rows = rows_to_dicts(cur.fetchall())
    conn.close()
    for r in rows:
        r["best_lap_ms"] = int(r["best_lap_ns"] // 1_000_000)
        r["best_lap"] = _format_ns(int(r["best_lap_ns"]))
    return rows


@app.get("/api/sessions/{session_id}/laps/{results_place_driver_id}")
def get_driver_laps(session_id: int, results_place_driver_id: int) -> Dict[str, Any]:
    """Return all laps for a specific driver within a session, with sector splits."""
    conn = open_connection()
    cur = conn.cursor()
    cur.execute(
        """
        SELECT id, lap_time, is_valid, num_cuts, race_position_on_lap
        FROM session_lap
        WHERE session_result_id = ? AND results_place_driver_id = ?
        ORDER BY id ASC
        """,
        (session_id, results_place_driver_id),
    )
    lap_rows = cur.fetchall()
    laps: List[Dict[str, Any]] = []
    for idx, lap in enumerate(lap_rows, start=1):
        lap_id = lap["id"]
        cur.execute(
            """
            SELECT sector_time, is_valid, num_cuts
            FROM session_lap_sector
            WHERE session_lap_id = ?
            ORDER BY id ASC
            """,
            (lap_id,),
        )
        sectors = [dict(x) for x in cur.fetchall()]
        lap_time_ns = int(lap["lap_time"]) if lap["lap_time"] is not None else 0
        laps.append(
            {
                "lap": idx,
                "lap_time_ns": lap_time_ns,
                "lap_time_ms": int(lap_time_ns // 1_000_000),
                "lap_time": _format_ns(lap_time_ns),
                "is_valid": int(lap["is_valid"]),
                "num_cuts": int(lap["num_cuts"]),
                "race_position_on_lap": int(lap["race_position_on_lap"]),
                "sectors": [
                    {
                        "time_ns": int(s["sector_time"]),
                        "time_ms": int(int(s["sector_time"]) // 1_000_000),
                        "time": _format_ns(int(s["sector_time"])),
                        "is_valid": int(s["is_valid"]),
                        "num_cuts": int(s["num_cuts"]),
                    }
                    for s in sectors
                ],
            }
        )
    conn.close()
    return {"items": laps}


@app.get("/api/calendar")
def get_calendar_from_ics() -> Dict[str, Any]:
    """Parse amsc-calendar.ics from project root and return events as JSON.
    Only VEVENT entries are returned with date, time and summary/location.
    """
    ics_path = os.path.join(os.path.dirname(__file__), "amsc-calendar.ics")
    if not os.path.exists(ics_path):
        return {"items": []}

    with open(ics_path, "r", encoding="utf-8", errors="ignore") as f:
        content = f.read()

    # Split by VEVENT blocks
    events_raw = re.findall(r"BEGIN:VEVENT([\s\S]*?)END:VEVENT", content, flags=re.MULTILINE)
    items: List[Dict[str, Any]] = []
    for idx, block in enumerate(events_raw, start=1):
        def find(prop: str) -> str:
            m = re.search(prop + r":([^\r\n]+)", block)
            return m.group(1).strip() if m else ""

        summary = find(r"SUMMARY")
        location = find(r"LOCATION")
        dtstart = find(r"DTSTART[^:]*")  # handle DTSTART or DTSTART;TZID=...
        dtend = find(r"DTEND[^:]*")

        # Try to parse basic formats: YYYYMMDD or YYYYMMDDTHHMMSSZ
        date = ""
        time = ""
        if dtstart:
            if "T" in dtstart:
                y = dtstart[0:4]; m = dtstart[4:6]; d = dtstart[6:8]
                hh = dtstart[9:11]; mm = dtstart[11:13]
                date = f"{y}-{m}-{d}"
                time = f"{hh}:{mm}"
            else:
                y = dtstart[0:4]; m = dtstart[4:6]; d = dtstart[6:8]
                date = f"{y}-{m}-{d}"
                time = "00:00"

        items.append({
            "id": idx,
            "title": summary or "Event",
            "date": date,
            "time": time,
            "track": location or "",
            "type": "ACC",
            "description": "",
            "participants": 0,
            "status": "upcoming",
        })

    return {"items": items}


# ===============================================
# ASSETTO CORSA ENDPOINTS
# ===============================================

@app.get("/api/ac/sessions")
def list_ac_sessions(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    track_name: Optional[str] = Query(None),
    session_type: Optional[str] = Query(None),
    car_model: Optional[str] = Query(None),
    server_id: Optional[str] = Query(None, description="Filter by server (SERVER_00, SERVER_01, etc.)"),
    search: Optional[str] = Query(None, description="Search by driver/car"),
    date_from: Optional[str] = Query(None, description="YYYY-MM-DD"),
    date_to: Optional[str] = Query(None, description="YYYY-MM-DD"),
) -> Dict[str, Any]:
    """Список AC сессий с фильтрами и поддержкой серверов"""
    
    with open_ac_connection() as conn:
        # Базовый запрос
        base_query = """
            SELECT 
                s.session_id,
                s.session_file,
                s.track_name,
                s.session_type,
                s.date,
                s.event_name,
                s.server_id,
                COUNT(DISTINCT c.car_id) as participants,
                MIN(l.lap_time_ms) as best_lap_ms,
                (SELECT name FROM ac_drivers d 
                 JOIN ac_laps l2 ON d.driver_id = l2.driver_id 
                 WHERE l2.session_id = s.session_id AND l2.is_valid = 1
                 ORDER BY l2.lap_time_ms ASC LIMIT 1) as best_lap_driver
            FROM ac_sessions s
            LEFT JOIN ac_cars c ON s.session_id = c.session_id
            LEFT JOIN ac_laps l ON s.session_id = l.session_id AND l.is_valid = 1
        """
        
        where_conditions = []
        params = []
        
        if track_name:
            where_conditions.append("s.track_name = ?")
            params.append(track_name)
            
        if session_type:
            where_conditions.append("s.session_type = ?")
            params.append(session_type)
            
        if server_id:
            where_conditions.append("s.server_id = ?")
            params.append(server_id)
            
        if car_model:
            where_conditions.append("""
                EXISTS (
                    SELECT 1 FROM ac_cars c3 
                    WHERE c3.session_id = s.session_id 
                    AND c3.car_model = ?
                )
            """)
            params.append(car_model)
            
        if search:
            where_conditions.append("""
                EXISTS (
                    SELECT 1 FROM ac_drivers d 
                    JOIN ac_cars c2 ON d.driver_id = c2.driver_id 
                    WHERE c2.session_id = s.session_id 
                    AND (d.name LIKE ? OR c2.car_model LIKE ?)
                )
            """)
            search_param = f"%{search}%"
            params.extend([search_param, search_param])
            
        if date_from:
            where_conditions.append("DATE(s.date) >= ?")
            params.append(date_from)
            
        if date_to:
            where_conditions.append("DATE(s.date) <= ?")
            params.append(date_to)
        
        # Строим WHERE клаузулу
        where_clause = ""
        if where_conditions:
            where_clause = "WHERE " + " AND ".join(where_conditions)
        
        # Запрос для подсчёта общего количества
        count_query = f"""
            SELECT COUNT(DISTINCT s.session_id) as total
            FROM ac_sessions s
            LEFT JOIN ac_cars c ON s.session_id = c.session_id
            {where_clause}
        """
        
        # Основной запрос с пагинацией
        main_query = f"""
            {base_query}
            {where_clause}
            GROUP BY s.session_id
            ORDER BY s.date DESC
            LIMIT ? OFFSET ?
        """
        
        # Выполняем запросы
        cur = conn.execute(count_query, params)
        total_result = cur.fetchone()
        total = total_result["total"] if total_result else 0
        
        cur = conn.execute(main_query, params + [limit, offset])
        sessions = rows_to_dicts(cur.fetchall())
        
        return {
            "items": sessions,
            "total": total,
            "limit": limit,
            "offset": offset
        }


@app.get("/api/ac/sessions/{session_id}")
def get_ac_session_details(session_id: int) -> Dict[str, Any]:
    """Детали AC сессии"""
    
    with open_ac_connection() as conn:
        # Основная информация о сессии
        session_query = """
            SELECT * FROM ac_sessions WHERE session_id = ?
        """
        cur = conn.execute(session_query, (session_id,))
        session_row = cur.fetchone()
        
        if not session_row:
            return {"error": "Session not found"}
        
        session = dict(session_row)
        
        # Результаты с информацией о пилотах и машинах
        results_query = """
            SELECT 
                r.*,
                d.name as driver_name,
                d.nation,
                d.team,
                c.car_model,
                c.ballast_kg
            FROM ac_results r
            JOIN ac_drivers d ON r.driver_id = d.driver_id
            JOIN ac_cars c ON r.car_id = c.car_id
            WHERE r.session_id = ?
            ORDER BY r.position ASC
        """
        cur = conn.execute(results_query, (session_id,))
        results = rows_to_dicts(cur.fetchall())
        
        # Статистика сессии
        stats_query = """
            SELECT 
                COUNT(DISTINCT l.driver_id) as total_drivers,
                MAX(l.lap_number) as total_laps,
                COUNT(CASE WHEN l.is_valid = 1 THEN 1 END) as valid_laps,
                MIN(CASE WHEN l.is_valid = 1 THEN l.lap_time_ms END) as fastest_lap_ms,
                MAX(l.lap_time_ms) as slowest_lap_ms,
                AVG(CASE WHEN l.is_valid = 1 THEN l.lap_time_ms END) as avg_lap_ms,
                COUNT(DISTINCT e.event_id) as total_incidents,
                AVG(l.ambient_temp) as avg_ambient_temp,
                AVG(l.road_temp) as avg_road_temp,
                AVG(l.grip) as avg_grip,
                MIN(l.ambient_temp) as min_ambient_temp,
                MAX(l.ambient_temp) as max_ambient_temp,
                MIN(l.road_temp) as min_road_temp,
                MAX(l.road_temp) as max_road_temp,
                AVG(l.wind_speed) as avg_wind_speed,
                AVG(l.rain_intensity) as avg_rain_intensity
            FROM ac_laps l
            LEFT JOIN ac_events e ON l.session_id = e.session_id
            WHERE l.session_id = ?
        """
        cur = conn.execute(stats_query, (session_id,))
        stats = dict(cur.fetchone())
        
        return {
            "session": session,
            "results": results,
            "stats": stats
        }


@app.get("/api/ac/sessions/{session_id}/laps/{driver_id}")
def get_ac_driver_laps(session_id: int, driver_id: int) -> Dict[str, Any]:
    """Детальные круги пилота в сессии"""
    
    with open_ac_connection() as conn:
        laps_query = """
            SELECT 
                l.*,
                d.name as driver_name
            FROM ac_laps l
            JOIN ac_drivers d ON l.driver_id = d.driver_id
            WHERE l.session_id = ? AND l.driver_id = ?
            ORDER BY l.lap_number ASC
        """
        cur = conn.execute(laps_query, (session_id, driver_id))
        laps = rows_to_dicts(cur.fetchall())
        
        return {"items": laps}


@app.get("/api/ac/leaderboard")
def get_ac_leaderboard(
    track_name: Optional[str] = Query(None),
    car_model: Optional[str] = Query(None),
    server_id: Optional[str] = Query(None, description="Filter by server (SERVER_00, SERVER_01, etc.)"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    search: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
) -> Dict[str, Any]:
    """AC лидерборд по лучшим кругам с поддержкой серверов"""
    
    with open_ac_connection() as conn:
        base_query = """
            SELECT 
                l.driver_id,
                d.name as driver_name,
                d.nation,
                d.team,
                s.track_name,
                c.car_model,
                MIN(l.lap_time_ms) as best_lap_ms,
                s.date as session_date,
                s.session_id,
                s.session_type,
                s.server_id
            FROM ac_laps l
            JOIN ac_cars c ON l.car_id = c.car_id
            JOIN ac_drivers d ON c.driver_id = d.driver_id
            JOIN ac_sessions s ON l.session_id = s.session_id
            WHERE l.is_valid = 1
        """
        
        where_conditions = []
        params = []
        
        if track_name:
            where_conditions.append("s.track_name = ?")
            params.append(track_name)
            
        if car_model:
            where_conditions.append("c.car_model = ?")
            params.append(car_model)
            
        if server_id:
            where_conditions.append("s.server_id = ?")
            params.append(server_id)
            
        if search:
            where_conditions.append("d.name LIKE ?")
            params.append(f"%{search}%")
            
        if date_from:
            where_conditions.append("DATE(s.date) >= ?")
            params.append(date_from)
            
        if date_to:
            where_conditions.append("DATE(s.date) <= ?")
            params.append(date_to)
        
        # Добавляем условия
        if where_conditions:
            base_query += " AND " + " AND ".join(where_conditions)
        
        # Группировка и сортировка
        main_query = f"""
            {base_query}
            GROUP BY l.driver_id, s.track_name, c.car_model
            ORDER BY best_lap_ms ASC
            LIMIT ? OFFSET ?
        """
        
        # Подсчёт общего количества
        count_query = f"""
            SELECT COUNT(*) as total FROM (
                {base_query}
                GROUP BY l.driver_id, s.track_name, c.car_model
            )
        """
        
        cur = conn.execute(count_query, params)
        total_result = cur.fetchone()
        total = total_result["total"] if total_result else 0
        
        cur = conn.execute(main_query, params + [limit, offset])
        leaderboard = rows_to_dicts(cur.fetchall())
        
        return {
            "items": leaderboard,
            "total": total,
            "limit": limit,
            "offset": offset
        }


@app.get("/api/ac/drivers/{driver_id}/stats")
def get_ac_driver_stats(driver_id: int) -> Dict[str, Any]:
    """Статистика пилота в AC"""
    
    with open_ac_connection() as conn:
        # Основная информация о пилоте
        driver_query = """
            SELECT * FROM ac_drivers WHERE driver_id = ?
        """
        cur = conn.execute(driver_query, (driver_id,))
        driver_row = cur.fetchone()
        
        if not driver_row:
            return {"error": "Driver not found"}
        
        driver = dict(driver_row)
        
        # Статистика по сессиям
        sessions_stats_query = """
            SELECT 
                COUNT(DISTINCT r.session_id) as total_sessions,
                COUNT(CASE WHEN r.position = 1 THEN 1 END) as wins,
                COUNT(CASE WHEN r.position <= 3 THEN 1 END) as podiums,
                AVG(r.position) as avg_position,
                MIN(r.position) as best_position,
                COUNT(CASE WHEN s.session_type = 'RACE' THEN 1 END) as races,
                COUNT(CASE WHEN s.session_type = 'QUALIFY' THEN 1 END) as qualifyings,
                COUNT(CASE WHEN s.session_type = 'PRACTICE' THEN 1 END) as practices
            FROM ac_results r
            JOIN ac_sessions s ON r.session_id = s.session_id
            WHERE r.driver_id = ?
        """
        cur = conn.execute(sessions_stats_query, (driver_id,))
        sessions_stats = dict(cur.fetchone())
        
        # Статистика по кругам
        laps_stats_query = """
            SELECT 
                COUNT(*) as total_laps,
                COUNT(CASE WHEN is_valid = 1 THEN 1 END) as valid_laps,
                MIN(CASE WHEN is_valid = 1 THEN lap_time_ms END) as best_lap_ms,
                AVG(CASE WHEN is_valid = 1 THEN lap_time_ms END) as avg_lap_ms,
                COUNT(CASE WHEN is_session_best = 1 THEN 1 END) as session_best_laps,
                COUNT(CASE WHEN sector_1_best = 1 THEN 1 END) as best_s1_count,
                COUNT(CASE WHEN sector_2_best = 1 THEN 1 END) as best_s2_count,
                COUNT(CASE WHEN sector_3_best = 1 THEN 1 END) as best_s3_count
            FROM ac_laps
            WHERE driver_id = ?
        """
        cur = conn.execute(laps_stats_query, (driver_id,))
        laps_stats = dict(cur.fetchone())
        
        # Статистика по инцидентам
        incidents_stats_query = """
            SELECT 
                COUNT(*) as total_incidents,
                COUNT(CASE WHEN other_driver_id IS NOT NULL THEN 1 END) as incidents_with_others,
                AVG(impact_speed) as avg_impact_speed,
                MAX(impact_speed) as max_impact_speed,
                COUNT(CASE WHEN severity = 'HIGH' THEN 1 END) as high_severity_incidents
            FROM ac_events
            WHERE driver_id = ?
        """
        cur = conn.execute(incidents_stats_query, (driver_id,))
        incidents_stats = dict(cur.fetchone())
        
        return {
            "driver": driver,
            "sessions": sessions_stats,
            "laps": laps_stats,
            "incidents": incidents_stats
        }


@app.get("/api/ac/events")
def get_ac_events(
    session_id: Optional[int] = Query(None),
    driver_id: Optional[int] = Query(None),
    event_type: Optional[str] = Query(None),
    severity: Optional[str] = Query(None),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
) -> Dict[str, Any]:
    """События/инциденты в AC"""
    
    with open_ac_connection() as conn:
        base_query = """
            SELECT 
                e.*,
                d1.name as driver_name,
                d2.name as other_driver_name,
                s.track_name,
                s.session_type,
                s.date as session_date
            FROM ac_events e
            JOIN ac_drivers d1 ON e.driver_id = d1.driver_id
            LEFT JOIN ac_drivers d2 ON e.other_driver_id = d2.driver_id
            JOIN ac_sessions s ON e.session_id = s.session_id
        """
        
        where_conditions = []
        params = []
        
        if session_id:
            where_conditions.append("e.session_id = ?")
            params.append(session_id)
            
        if driver_id:
            where_conditions.append("(e.driver_id = ? OR e.other_driver_id = ?)")
            params.extend([driver_id, driver_id])
            
        if event_type:
            where_conditions.append("e.event_type = ?")
            params.append(event_type)
            
        if severity:
            where_conditions.append("e.severity = ?")
            params.append(severity)
        
        where_clause = ""
        if where_conditions:
            where_clause = "WHERE " + " AND ".join(where_conditions)
        
        # Подсчёт общего количества
        count_query = f"""
            SELECT COUNT(*) as total FROM ac_events e {where_clause}
        """
        
        # Основной запрос
        main_query = f"""
            {base_query}
            {where_clause}
            ORDER BY e.timestamp DESC
            LIMIT ? OFFSET ?
        """
        
        cur = conn.execute(count_query, params)
        total_result = cur.fetchone()
        total = total_result["total"] if total_result else 0
        
        cur = conn.execute(main_query, params + [limit, offset])
        events = rows_to_dicts(cur.fetchall())
        
        return {
            "items": events,
            "total": total,
            "limit": limit,
            "offset": offset
        }


@app.get("/api/ac/filters")
def get_ac_filters() -> Dict[str, Any]:
    """Получить доступные фильтры для AC"""
    
    with open_ac_connection() as conn:
        # Трассы с количеством сессий и уникальных пилотов
        tracks_query = """
            SELECT 
                s.track_name,
                COUNT(*) as sessions,
                COUNT(DISTINCT d.name) as unique_drivers
            FROM ac_sessions s
            LEFT JOIN ac_results r ON s.session_id = r.session_id
            LEFT JOIN ac_drivers d ON r.driver_id = d.driver_id
            GROUP BY s.track_name
            ORDER BY s.track_name
        """
        cur = conn.execute(tracks_query)
        tracks = [{"id": row["track_name"], "name": row["track_name"], "sessions": row["sessions"], "drivers": row["unique_drivers"]} for row in cur.fetchall()]
        
        # Типы сессий
        session_types_query = """
            SELECT DISTINCT session_type 
            FROM ac_sessions 
            ORDER BY session_type
        """
        cur = conn.execute(session_types_query)
        session_types = [row["session_type"] for row in cur.fetchall()]
        
        # Модели машин
        car_models_query = """
            SELECT DISTINCT car_model 
            FROM ac_cars 
            ORDER BY car_model
        """
        cur = conn.execute(car_models_query)
        car_models = [row["car_model"] for row in cur.fetchall()]
        
        # Серверы
        servers_query = """
            SELECT DISTINCT server_id, COUNT(*) as sessions
            FROM ac_sessions 
            GROUP BY server_id 
            ORDER BY server_id
        """
        cur = conn.execute(servers_query)
        servers = [{"id": row["server_id"], "name": row["server_id"], "sessions": row["sessions"]} for row in cur.fetchall()]
        
        # Типы событий
        event_types_query = """
            SELECT DISTINCT event_type 
            FROM ac_events 
            ORDER BY event_type
        """
        cur = conn.execute(event_types_query)
        event_types = [row["event_type"] for row in cur.fetchall()]
        
        return {
            "tracks": tracks,
            "servers": servers,
            "session_types": session_types,
            "car_models": car_models,
            "event_types": event_types
        }


@app.get("/api/ac/test-fallback")
def test_fallback():
    """Тест автоматического fallback для новых треков/машин"""
    
    test_tracks = [
        "spa_francorchamps",
        "ks_nordschleife_tourist", 
        "tmm_slovakiaring_gp",
        "laguna_seca_raceway",
        "suzuka_circuit",
        "unknown_new_track"
    ]
    
    test_cars = [
        "ks_ferrari_488_gt3",
        "rss_formula_hybrid_2022", 
        "fw_porsche_911_gt3",
        "unknown_new_car"
    ]
    
    return {
        "message": "Test data for frontend fallback testing",
        "test_tracks": test_tracks,
        "test_cars": test_cars
    }


