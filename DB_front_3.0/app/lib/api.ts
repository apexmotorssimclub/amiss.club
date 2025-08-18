export const API_BASE = (typeof window !== 'undefined' ? (window as any).API_BASE : process.env.NEXT_PUBLIC_API_BASE) || 'http://127.0.0.1:8000';
export const AC_API_BASE = (typeof window !== 'undefined' ? (window as any).AC_API_BASE : process.env.NEXT_PUBLIC_AC_API_BASE) || 'http://127.0.0.1:8000';

export type SessionItem = {
  id: number;
  session_type: number;
  date: string;
  server_id: number;
  track_id: string;
  is_wet_session: number;
  places: number;
  time_penalty_sum: number;
};

export type SessionDetails = {
  session: {
    id: number;
    session_type: number;
    date: string;
    server_id: number;
    track_id: string;
    track_layout_id: string | null;
    championship_id: string;
    is_wet_session: number;
  };
  places: Array<{
    id: number;
    uuid: string;
    team: string;
    car_model_id: string;
    car_model: string;
    class: string;
    race_number: number;
    position: number;
    total_race_time: number;
    time_penalty: number;
    disqualified: number;
    ballast?: number;
  }>;
  drivers: Array<{
    id: number;
    results_place_id: number;
    guid: string;
    name: string;
    is_player: number;
  }>;
};

export function formatDate(dt: string) {
  const [y, m, d] = dt.split(' ')[0].split('-');
  const time = dt.split(' ')[1] || '';
  return `${d}.${m}.${y} ${time}`;
}

export function sessionTypeName(t: number) {
  // ACC session types: 0 = Practice, 1 = Qualifying, 2 = Race
  const map: Record<number, string> = { 0: 'Свободная практика', 1: 'Квалификация', 2: 'Гонка' };
  return map[t] ?? String(t);
}

export async function fetchSessions(params: {
  limit?: number;
  offset?: number;
  track_id?: string;
  session_type?: number;
  server_id?: number;
  date_from?: string;
  date_to?: string;
  search?: string;
} = {}): Promise<{ items: SessionItem[]; total?: number }> {
  const query = new URLSearchParams();
  const { limit = 50, offset = 0, track_id, session_type, server_id, date_from, date_to, search } = params;
  query.set('limit', String(limit));
  query.set('offset', String(offset));
  if (track_id) query.set('track_id', track_id);
  if (typeof session_type === 'number') query.set('session_type', String(session_type));
  if (typeof server_id === 'number') query.set('server_id', String(server_id));
  if (date_from) query.set('date_from', date_from);
  if (date_to) query.set('date_to', date_to);
  if (search) query.set('search', search);
  const res = await fetch(`${API_BASE}/api/sessions?${query.toString()}`);
  return (await res.json()) as { items: SessionItem[]; total?: number };
}

export async function fetchSession(id: number): Promise<SessionDetails> {
  const res = await fetch(`${API_BASE}/api/sessions/${id}`);
  return (await res.json()) as SessionDetails;
}

export type LeaderboardRow = {
  guid: string;
  name: string;
  best_lap_ns: number;
  best_lap_ms?: number;
  best_lap?: string;
  track_id?: string;
  car_model?: string;
  date?: string;
  session_id?: number;
};

export async function fetchLeaderboardGlobal(params: {
  limit?: number;
  offset?: number;
  sort_by?: 'best_lap_ns' | 'name';
  order?: 'asc' | 'desc';
  driver_name?: string;
  session_type?: number;
  date_from?: string;
  date_to?: string;
} = {}): Promise<{ items: LeaderboardRow[]; total?: number }> {
  const query = new URLSearchParams();
  const { limit = 100, offset = 0, sort_by, order, driver_name, session_type, date_from, date_to } = params;
  query.set('limit', String(limit));
  query.set('offset', String(offset));
  if (sort_by) query.set('sort_by', sort_by);
  if (order) query.set('order', order);
  if (driver_name) query.set('driver_name', driver_name);
  if (typeof session_type === 'number') query.set('session_type', String(session_type));
  if (date_from) query.set('date_from', date_from);
  if (date_to) query.set('date_to', date_to);
  const res = await fetch(`${API_BASE}/api/leaderboard/global?${query.toString()}`);
  return (await res.json()) as { items: LeaderboardRow[]; total?: number };
}

export async function fetchLeaderboardByTrack(params: {
  track_id: string;
  limit?: number;
  offset?: number;
  sort_by?: 'best_lap_ns' | 'name';
  order?: 'asc' | 'desc';
  driver_name?: string;
  session_type?: number;
  date_from?: string;
  date_to?: string;
}): Promise<{ items: LeaderboardRow[]; total?: number }> {
  const query = new URLSearchParams();
  const { track_id, limit = 50, offset = 0, sort_by, order, driver_name, session_type, date_from, date_to } = params;
  query.set('track_id', track_id);
  // Backend expects per-track pagination param names
  query.set('limit_per_track', String(limit));
  query.set('offset_per_track', String(offset));
  if (sort_by) query.set('sort_by', sort_by);
  if (order) query.set('order', order);
  if (driver_name) query.set('driver_name', driver_name);
  if (typeof session_type === 'number') query.set('session_type', String(session_type));
  if (date_from) query.set('date_from', date_from);
  if (date_to) query.set('date_to', date_to);
  const res = await fetch(`${API_BASE}/api/leaderboard/by-track?${query.toString()}`);
  const raw = await res.json();
  // Backend может возвращать { items: [...] } или { [track_id]: [...] }
  let items: LeaderboardRow[] = [];
  if (raw && Array.isArray(raw.items)) {
    items = raw.items as LeaderboardRow[];
  } else if (raw && typeof raw === 'object') {
    if (raw[track_id] && Array.isArray(raw[track_id])) items = raw[track_id] as LeaderboardRow[];
    else {
      const firstKey = Object.keys(raw)[0];
      if (firstKey && Array.isArray(raw[firstKey])) items = raw[firstKey] as LeaderboardRow[];
    }
  }
  return { items, total: (raw && raw.total) || items.length } as { items: LeaderboardRow[]; total?: number };
}

export type DriverLap = {
  lap: number;
  lap_time: string;
  lap_time_ms: number;
  is_valid: number;
  race_position_on_lap: number;
  sectors: Array<{ time: string; time_ms: number; is_valid: number }>;
};

export async function fetchDriverLaps(sessionId: number, resultsPlaceDriverId: number): Promise<{ items: DriverLap[] }> {
  const res = await fetch(`${API_BASE}/api/sessions/${sessionId}/laps/${resultsPlaceDriverId}`);
  return (await res.json()) as { items: DriverLap[] };
}

export type CalendarEvent = {
  id: number;
  title: string;
  date: string;
  time: string;
  track: string;
  type: string;
  description: string;
  participants: number;
  status: string;
};

export async function fetchCalendar(): Promise<{ items: CalendarEvent[] }> {
  const res = await fetch(`${API_BASE}/api/calendar`);
  return (await res.json()) as { items: CalendarEvent[] };
}

export type SessionsFilters = {
  tracks: { track_id: string; count: number }[];
  servers: { server_id: number; count: number }[];
  session_types: { session_type: number; count: number }[];
};

export async function fetchSessionsFilters(params: { date_from?: string; date_to?: string } = {}): Promise<SessionsFilters> {
  const query = new URLSearchParams();
  if (params.date_from) query.set('date_from', params.date_from);
  if (params.date_to) query.set('date_to', params.date_to);
  const res = await fetch(`${API_BASE}/api/sessions/filters?${query.toString()}`);
  return (await res.json()) as SessionsFilters;
}

// ===============================================
// ASSETTO CORSA TYPES & FUNCTIONS
// ===============================================

export type ACSessionItem = {
  session_id: number;
  session_file: string;
  track_name: string;
  session_type: string;
  date: string;
  event_name: string;
  participants: number;
  best_lap_ms: number;
  best_lap_driver: string;
};

export type ACSessionDetails = {
  session: {
    session_id: number;
    session_file: string;
    track_name: string;
    track_config: string;
    session_type: string;
    date: string;
    event_name: string;
    championship_id: string;
    race_weekend_id: string;
    version: number;
    session_type_id: number;
    session_name: string;
    time_minutes: number;
    laps: number;
    wait_time: number;
    visibility_mode: number;
    qualifying_type: number;
    count_out_lap: boolean;
    disable_push_to_pass: boolean;
  };
  results: Array<{
    result_id: number;
    session_id: number;
    car_id: number;
    driver_id: number;
    position: number;
    best_lap_ms: number;
    total_time_ms: number;
    num_laps: number;
    grid_position: number;
    has_penalty: boolean;
    penalty_time_ms: number;
    lap_penalty: number;
    disqualified: boolean;
    gap_to_leader_ms: number;
    gap_to_next_ms: number;
    positions_gained: number;
    driver_name: string;
    nation: string;
    team: string;
    car_model: string;
    ballast_kg: number;
  }>;
  stats: {
    total_drivers: number;
    total_laps: number;
    valid_laps: number;
    fastest_lap_ms: number;
    slowest_lap_ms: number;
    avg_lap_ms: number;
    total_incidents: number;
  };
};

export type ACLap = {
  lap_id: number;
  session_id: number;
  car_id: number;
  driver_id: number;
  lap_number: number;
  lap_time_ms: number;
  sector_1_ms: number;
  sector_2_ms: number;
  sector_3_ms: number;
  cuts: number;
  tyre: string;
  timestamp: number;
  contributed_to_fastest: boolean;
  ambient_temp: number;
  road_temp: number;
  grip: number;
  wind_speed: number;
  wind_direction: number;
  rain_intensity: number;
  rain_wetness: number;
  rain_water: number;
  is_valid: boolean;
  is_personal_best: boolean;
  is_session_best: boolean;
  sector_1_best: boolean;
  sector_2_best: boolean;
  sector_3_best: boolean;
  driver_name: string;
};

export type ACLeaderboardRow = {
  driver_id: number;
  driver_name: string;
  nation: string;
  team: string;
  track_name: string;
  car_model: string;
  best_lap_ms: number;
  session_date: string;
  session_id: number;
  session_type: string;
};

export type ACEvent = {
  event_id: number;
  session_id: number;
  car_id: number;
  driver_id: number;
  other_car_id: number;
  other_driver_id: number;
  event_type: string;
  impact_speed: number;
  timestamp: number;
  world_position_x: number;
  world_position_y: number;
  world_position_z: number;
  rel_position_x: number;
  rel_position_y: number;
  rel_position_z: number;
  after_session_end: boolean;
  lap_number: number;
  sector: number;
  severity: string;
  driver_name: string;
  other_driver_name: string;
  track_name: string;
  session_type: string;
  session_date: string;
};

export type ACDriverStats = {
  driver: {
    driver_id: number;
    guid: string;
    name: string;
    nation: string;
    team: string;
    class_id: string;
    total_races: number;
    total_wins: number;
    total_podiums: number;
    best_lap_time: number;
    best_lap_track: string;
  };
  sessions: {
    total_sessions: number;
    wins: number;
    podiums: number;
    avg_position: number;
    best_position: number;
    races: number;
    qualifyings: number;
    practices: number;
  };
  laps: {
    total_laps: number;
    valid_laps: number;
    best_lap_ms: number;
    avg_lap_ms: number;
    session_best_laps: number;
    best_s1_count: number;
    best_s2_count: number;
    best_s3_count: number;
  };
  incidents: {
    total_incidents: number;
    incidents_with_others: number;
    avg_impact_speed: number;
    max_impact_speed: number;
    high_severity_incidents: number;
  };
};

export type ACFilters = {
  tracks: Array<{id: string; name: string; sessions: number; drivers: number}>;
  servers: Array<{id: string; name: string; sessions: number}>;
  session_types: string[];
  car_models: string[];
  event_types: string[];
};

// AC Track mapping with flags and proper names
export const AC_TRACK_MAP: Record<string, { name: string; flag: string; country: string }> = {
  'fort_groznyi': { name: 'Крепость Грозный', flag: '🇷🇺', country: 'Russia' },
  'sochi_autodrom': { name: 'Сочи Автодром', flag: '🇷🇺', country: 'Russia' },
  'moscow_raceway': { name: 'Moscow Raceway', flag: '🇷🇺', country: 'Russia' },
  'kazan_ring': { name: 'Казань Ринг', flag: '🇷🇺', country: 'Russia' },
  'smolensk_ring': { name: 'Смоленское Кольцо', flag: '🇷🇺', country: 'Russia' },
  'igora_drive': { name: 'Игора Драйв', flag: '🇷🇺', country: 'Russia' },
  'nring_smp': { name: 'НРинг SMP', flag: '🇷🇺', country: 'Russia' },
  'ks_nordschleife': { name: 'Нюрбургринг Нордшляйф', flag: '🇩🇪', country: 'Germany' },
  'tmm_slovakiaring': { name: 'Slovakia Ring', flag: '🇸🇰', country: 'Slovakia' },
  'spa': { name: 'Spa-Francorchamps', flag: '🇧🇪', country: 'Belgium' },
  'monza': { name: 'Autodromo Nazionale Monza', flag: '🇮🇹', country: 'Italy' },
  'silverstone': { name: 'Silverstone Circuit', flag: '🇬🇧', country: 'United Kingdom' },
  'nurburgring': { name: 'Nürburgring', flag: '🇩🇪', country: 'Germany' },
  'brands_hatch': { name: 'Brands Hatch', flag: '🇬🇧', country: 'United Kingdom' },
  'paul_ricard': { name: 'Circuit Paul Ricard', flag: '🇫🇷', country: 'France' },
  'misano': { name: 'Misano World Circuit', flag: '🇮🇹', country: 'Italy' },
  'zolder': { name: 'Circuit Zolder', flag: '🇧🇪', country: 'Belgium' },
  'barcelona': { name: 'Circuit de Barcelona-Catalunya', flag: '🇪🇸', country: 'Spain' },
  'hungaroring': { name: 'Hungaroring', flag: '🇭🇺', country: 'Hungary' },
  'zandvoort': { name: 'Circuit Zandvoort', flag: '🇳🇱', country: 'Netherlands' },
  'kyalami': { name: 'Kyalami Grand Prix Circuit', flag: '🇿🇦', country: 'South Africa' },
  'mount_panorama': { name: 'Mount Panorama', flag: '🇦🇺', country: 'Australia' },
  'suzuka': { name: 'Suzuka Circuit', flag: '🇯🇵', country: 'Japan' },
  'laguna_seca': { name: 'WeatherTech Raceway Laguna Seca', flag: '🇺🇸', country: 'United States' },
  'imola': { name: 'Autodromo Enzo e Dino Ferrari', flag: '🇮🇹', country: 'Italy' },
  'oulton_park': { name: 'Oulton Park', flag: '🇬🇧', country: 'United Kingdom' },
  'donington': { name: 'Donington Park', flag: '🇬🇧', country: 'United Kingdom' },
  'snetterton': { name: 'Snetterton Circuit', flag: '🇬🇧', country: 'United Kingdom' },
  'cota': { name: 'Circuit of the Americas', flag: '🇺🇸', country: 'United States' },
  'indianapolis': { name: 'Indianapolis Motor Speedway', flag: '🇺🇸', country: 'United States' },
  'watkins_glen': { name: 'Watkins Glen International', flag: '🇺🇸', country: 'United States' },
  'valencia': { name: 'Circuit Ricardo Tormo', flag: '🇪🇸', country: 'Spain' },
  'nurburgring_24h': { name: 'Nürburgring 24H', flag: '🇩🇪', country: 'Germany' },
  'red_bull_ring': { name: 'Red Bull Ring', flag: '🇦🇹', country: 'Austria' },
};

// AC Car models mapping
export const AC_CAR_MODELS: Record<string, string> = {
  // TCR Cars
  'fw_audi_rs3_tcr_2024': 'Audi RS3 LMS TCR 2024',
  'fw_cupra_tcr_2024': 'CUPRA Leon Competición TCR 2024',
  'fw_honda_civic_tcr_2024': 'Honda Civic Type R FL5 TCR 2024',
  'fw_elantra_tcr_2024': 'Hyundai Elantra N TCR 2024',
  'fw_clio_cup_5_2024': 'Renault Clio Cup 5 2024',
  'tcr_lada_vesta_sport': 'Lada Vesta Sport TCR',
  't78_i30n_tcr19': 'Hyundai i30 N TCR 2019',
  'tmm_octavia_cup_2019': 'Škoda Octavia Cup 2019',
  
  // GT4 Cars
  'gt4_mercedes_amg': 'Mercedes-AMG GT4',
  'gt4_toyota_supra': 'Toyota GR Supra GT4',
  
  // Touring Cars
  'smp_lada_vesta_touring': 'Lada Vesta Touring',
  'tgm_st_golf': 'Volkswagen Golf GTI',
  
  // LMP Cars
  'rss_lmp1_protech_p91_evo': 'RSS LMP1 Protech P91 Evo',
  'oreca_07_lmu': 'Oreca 07 LMU',
  'rwd_p20_lmp2': 'RWD P20 LMP2',
  
  // GT/GTM Cars
  'rss_gtm_aero_v10_evo2': 'RSS GTM Aero V10 Evo2',
  'rss_gtm_akuro_v6_evo2': 'RSS GTM Akuro V6 Evo2',
  'rss_gtm_bayer_v8': 'RSS GTM Bayer V8',
  'rss_gtm_furiano_96_v6': 'RSS GTM Furiano 96 V6',
  'rss_gtm_hyperion_v8': 'RSS GTM Hyperion V8',
  'rss_gtm_lanzo_v10': 'RSS GTM Lanzo V10',
  'rss_gtm_lanzo_v10_evo2': 'RSS GTM Lanzo V10 Evo2',
  'rss_gtm_lux_v8': 'RSS GTM Lux V8',
  'rss_gtm_mercer_v8': 'RSS GTM Mercer V8',
  'rss_gtm_protech_p92_f6': 'RSS GTM Protech P92 F6',
  'rss_mph_protech_p96_v8': 'RSS MPH Protech P96 V8',
  
  // Other Cars
  'fsr_ligier_jsp320': 'Ligier JS P320',
  'mitjet_audi_2l': 'Mitjet Audi 2L',
};

// Автоматическое определение стран по ключевым словам в названии трека
export function getTrackCountryByName(trackName: string): { flag: string; country: string } {
  if (!trackName || typeof trackName !== 'string') {
    return { flag: '🏁', country: 'Unknown' };
  }
  
  const name = trackName.toLowerCase();
  
  // Российские треки
  if (name.includes('moscow') || name.includes('sochi') || name.includes('kazan') || 
      name.includes('igora') || name.includes('groznyi') || name.includes('smolensk') ||
      name.includes('nring')) {
    return { flag: '🇷🇺', country: 'Russia' };
  }
  
  // Немецкие треки
  if (name.includes('nurburgring') || name.includes('nordschleife') || name.includes('hockenheim')) {
    return { flag: '🇩🇪', country: 'Germany' };
  }
  
  // Итальянские треки
  if (name.includes('monza') || name.includes('imola') || name.includes('misano') || name.includes('mugello')) {
    return { flag: '🇮🇹', country: 'Italy' };
  }
  
  // Британские треки
  if (name.includes('silverstone') || name.includes('brands') || name.includes('donington') || 
      name.includes('oulton') || name.includes('snetterton')) {
    return { flag: '🇬🇧', country: 'United Kingdom' };
  }
  
  // Французские треки
  if (name.includes('paul_ricard') || name.includes('magny') || name.includes('le_mans')) {
    return { flag: '🇫🇷', country: 'France' };
  }
  
  // Испанские треки
  if (name.includes('barcelona') || name.includes('valencia') || name.includes('jerez')) {
    return { flag: '🇪🇸', country: 'Spain' };
  }
  
  // Бельгийские треки
  if (name.includes('spa') || name.includes('zolder')) {
    return { flag: '🇧🇪', country: 'Belgium' };
  }
  
  // Голландские треки
  if (name.includes('zandvoort')) {
    return { flag: '🇳🇱', country: 'Netherlands' };
  }
  
  // Австрийские треки
  if (name.includes('red_bull') || name.includes('spielberg')) {
    return { flag: '🇦🇹', country: 'Austria' };
  }
  
  // Венгерские треки
  if (name.includes('hungaroring')) {
    return { flag: '🇭🇺', country: 'Hungary' };
  }
  
  // Словацкие треки
  if (name.includes('slovakia') || name.includes('slovakiaring')) {
    return { flag: '🇸🇰', country: 'Slovakia' };
  }
  
  // США треки
  if (name.includes('cota') || name.includes('laguna') || name.includes('watkins') || 
      name.includes('indianapolis') || name.includes('road_america')) {
    return { flag: '🇺🇸', country: 'United States' };
  }
  
  // Японские треки
  if (name.includes('suzuka') || name.includes('fuji')) {
    return { flag: '🇯🇵', country: 'Japan' };
  }
  
  // Австралийские треки
  if (name.includes('bathurst') || name.includes('mount_panorama')) {
    return { flag: '🇦🇺', country: 'Australia' };
  }
  
  // Fallback
  return { flag: '🏁', country: 'Unknown' };
}

export function humanACTrack(trackName: string): string {
  // Проверка на валидность входных данных
  if (!trackName || typeof trackName !== 'string') {
    return '🏁 Unknown Track';
  }

  const track = AC_TRACK_MAP[trackName];
  if (track) {
    return `${track.flag} ${track.name}`;
  }
  
  // Автоматический fallback
  const autoCountry = getTrackCountryByName(trackName);
  const humanName = trackName
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
    .replace(/Ks /g, '') // Убираем префикс "Ks"
    .replace(/Tmm /g, '') // Убираем префикс "Tmm"
    .replace(/Smp/g, 'SMP'); // SMP заглавными
  
  return `${autoCountry.flag} ${humanName}`;
}

// Автоматическое улучшение названий машин
function autoFormatCarName(carModel: string): string {
  if (!carModel || typeof carModel !== 'string') {
    return 'Unknown Car';
  }
  
  return carModel
    .split('_')
    .map(word => {
      // Специальные сокращения
      if (word.toLowerCase() === 'tcr') return 'TCR';
      if (word.toLowerCase() === 'gt3') return 'GT3';
      if (word.toLowerCase() === 'gte') return 'GTE';
      if (word.toLowerCase() === 'lmp1') return 'LMP1';
      if (word.toLowerCase() === 'lmp2') return 'LMP2';
      if (word.toLowerCase() === 'fw') return ''; // Убираем префикс fw
      if (word.toLowerCase() === 'ks') return ''; // Убираем префикс ks
      if (word.toLowerCase() === 'rss') return ''; // Убираем префикс rss
      
      // Бренды автомобилей
      if (word.toLowerCase() === 'audi') return 'Audi';
      if (word.toLowerCase() === 'bmw') return 'BMW';
      if (word.toLowerCase() === 'mercedes') return 'Mercedes';
      if (word.toLowerCase() === 'ferrari') return 'Ferrari';
      if (word.toLowerCase() === 'lamborghini') return 'Lamborghini';
      if (word.toLowerCase() === 'porsche') return 'Porsche';
      if (word.toLowerCase() === 'mclaren') return 'McLaren';
      if (word.toLowerCase() === 'honda') return 'Honda';
      if (word.toLowerCase() === 'toyota') return 'Toyota';
      if (word.toLowerCase() === 'nissan') return 'Nissan';
      if (word.toLowerCase() === 'hyundai') return 'Hyundai';
      if (word.toLowerCase() === 'volkswagen') return 'Volkswagen';
      if (word.toLowerCase() === 'cupra') return 'CUPRA';
      if (word.toLowerCase() === 'alpine') return 'Alpine';
      if (word.toLowerCase() === 'bentley') return 'Bentley';
      if (word.toLowerCase() === 'jaguar') return 'Jaguar';
      
      // Модели
      if (word.toLowerCase() === 'rs3') return 'RS3';
      if (word.toLowerCase() === 'civic') return 'Civic';
      if (word.toLowerCase() === 'elantra') return 'Elantra';
      if (word.toLowerCase() === 'leon') return 'León';
      if (word.toLowerCase() === 'competicion') return 'Competición';
      
      // Обычные слова
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .filter(word => word.length > 0) // Убираем пустые строки
    .join(' ')
    .trim();
}

export function humanACCar(carModel: string): string {
  // Проверка на валидность входных данных
  if (!carModel || typeof carModel !== 'string') {
    return 'Unknown Car';
  }

  // Сначала проверяем в маппинге
  const mappedName = AC_CAR_MODELS[carModel];
  if (mappedName) {
    return mappedName;
  }
  
  // Автоматический fallback
  return autoFormatCarName(carModel);
}

export function acSessionTypeName(type: string): string {
  const map: Record<string, string> = {
    'PRACTICE': 'Practice',
    'QUALIFY': 'Qualifying', 
    'RACE': 'Race'
  };
  return map[type] || type;
}

// AC API Functions
export async function fetchACSessions(params: {
  limit?: number;
  offset?: number;
  track_name?: string;
  session_type?: string;
  car_model?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
} = {}): Promise<{ items: ACSessionItem[]; total?: number }> {
  const query = new URLSearchParams();
  const { limit = 50, offset = 0, track_name, session_type, car_model, search, date_from, date_to } = params;
  query.set('limit', String(limit));
  query.set('offset', String(offset));
  if (track_name) query.set('track_name', track_name);
  if (session_type) query.set('session_type', session_type);
  if (car_model) query.set('car_model', car_model);
  if (search) query.set('search', search);
  if (date_from) query.set('date_from', date_from);
  if (date_to) query.set('date_to', date_to);
  const res = await fetch(`${AC_API_BASE}/api/ac/sessions?${query.toString()}`);
  return (await res.json()) as { items: ACSessionItem[]; total?: number };
}

export async function fetchACSession(sessionId: number): Promise<ACSessionDetails> {
  const res = await fetch(`${AC_API_BASE}/api/ac/sessions/${sessionId}`);
  return (await res.json()) as ACSessionDetails;
}

export async function fetchACDriverLaps(sessionId: number, driverId: number): Promise<{ items: ACLap[] }> {
  const res = await fetch(`${AC_API_BASE}/api/ac/sessions/${sessionId}/laps/${driverId}`);
  return (await res.json()) as { items: ACLap[] };
}

export async function fetchACLeaderboard(params: {
  track_name?: string;
  car_model?: string;
  limit?: number;
  offset?: number;
  search?: string;
  date_from?: string;
  date_to?: string;
} = {}): Promise<{ items: ACLeaderboardRow[]; total?: number }> {
  const query = new URLSearchParams();
  const { limit = 50, offset = 0, track_name, car_model, search, date_from, date_to } = params;
  query.set('limit', String(limit));
  query.set('offset', String(offset));
  if (track_name) query.set('track_name', track_name);
  if (car_model) query.set('car_model', car_model);
  if (search) query.set('search', search);
  if (date_from) query.set('date_from', date_from);
  if (date_to) query.set('date_to', date_to);
  console.log('AC_API_BASE:', AC_API_BASE); // DEBUG
  console.log('Fetching:', `${AC_API_BASE}/api/ac/leaderboard?${query.toString()}`); // DEBUG
  
  try {
    const res = await fetch(`${AC_API_BASE}/api/ac/leaderboard?${query.toString()}`);
    console.log('Response status:', res.status); // DEBUG
    
    if (!res.ok) {
      console.error('HTTP error:', res.status, res.statusText);
      return { items: [], total: 0 };
    }
    
    const data = await res.json();
    console.log('Response data:', data); // DEBUG
    return data as { items: ACLeaderboardRow[]; total?: number };
  } catch (error) {
    console.error('Fetch error:', error);
    return { items: [], total: 0 };
  }
}

export async function fetchACEvents(params: {
  session_id?: number;
  driver_id?: number;
  event_type?: string;
  severity?: string;
  limit?: number;
  offset?: number;
} = {}): Promise<{ items: ACEvent[]; total?: number }> {
  const query = new URLSearchParams();
  const { limit = 100, offset = 0, session_id, driver_id, event_type, severity } = params;
  query.set('limit', String(limit));
  query.set('offset', String(offset));
  if (session_id) query.set('session_id', String(session_id));
  if (driver_id) query.set('driver_id', String(driver_id));
  if (event_type) query.set('event_type', event_type);
  if (severity) query.set('severity', severity);
  const res = await fetch(`${AC_API_BASE}/api/ac/events?${query.toString()}`);
  return (await res.json()) as { items: ACEvent[]; total?: number };
}

export async function fetchACDriverStats(driverId: number): Promise<ACDriverStats> {
  const res = await fetch(`${AC_API_BASE}/api/ac/drivers/${driverId}/stats`);
  return (await res.json()) as ACDriverStats;
}

export async function fetchACFilters(): Promise<ACFilters> {
  const res = await fetch(`${AC_API_BASE}/api/ac/filters`);
  return (await res.json()) as ACFilters;
}

