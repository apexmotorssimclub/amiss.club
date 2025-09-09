export const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'https://amsim.club';
export const AC_API_BASE = process.env.NEXT_PUBLIC_AC_API_BASE || 'https://amsim.club';
export const AC_LIVE_PROXY_BASE = process.env.NEXT_PUBLIC_AC_LIVE_PROXY_BASE || 'http://5.188.158.134:8081';

export type SessionItem = {
  session_id: number;
  session_type: number;
  date: string;
  server_id: number;
  track_id: string;
  is_wet_session: number;
  participants: number;
  time_penalty_sum: number;
  track_name?: string;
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
  const res = await fetch(`${API_BASE}/api/acc/sessions?${query.toString()}`);
  return (await res.json()) as { items: SessionItem[]; total?: number };
}

export async function fetchSession(id: number): Promise<SessionDetails> {
  const res = await fetch(`${API_BASE}/api/acc/sessions/${id}`);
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
  const res = await fetch(`${API_BASE}/api/acc/leaderboard/global?${query.toString()}`);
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
  const res = await fetch(`${API_BASE}/api/acc/leaderboard/by-track?${query.toString()}`);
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
  lap_number?: number;
  lap_time: string;
  lap_time_ms: number;
  is_valid: number;
  is_pit_lap?: boolean;
  race_position_on_lap: number;
  sectors: Array<{ sector: number; time: string; time_ms: number }>;
};

export async function fetchDriverLaps(sessionId: number, resultsPlaceDriverId: number): Promise<{ items: DriverLap[] }> {
  const res = await fetch(`${API_BASE}/api/acc/sessions/${sessionId}/laps/${resultsPlaceDriverId}`);
  return (await res.json()) as { items: DriverLap[] };
}

export type DriverComparisonData = {
  name: string;
  guid: string;
  best_valid_lap: string;
  best_valid_lap_ms: number;
  average_valid_lap: string;
  average_valid_lap_ms: number;
  theoretical_best: string;
  theoretical_best_ms: number;
  best_sectors: {
    s1: string;
    s1_ms: number;
    s2: string;
    s2_ms: number;
    s3: string;
    s3_ms: number;
  };
  valid_laps: number;
  total_laps: number;
  valid_percentage: number;
  pit_stops: number;
  pit_time_ms: number;
};

export async function fetchDriversComparison(
  sessionId: number, 
  driverAGuid: string, 
  driverBGuid: string
): Promise<Record<string, DriverComparisonData>> {
  const res = await fetch(`${API_BASE}/api/acc/sessions/${sessionId}/drivers/compare?driver_a_guid=${driverAGuid}&driver_b_guid=${driverBGuid}`);
  return (await res.json()) as Record<string, DriverComparisonData>;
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
  const res = await fetch(`${API_BASE}/api/acc/calendar`);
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
  const res = await fetch(`${API_BASE}/api/acc/sessions/filters?${query.toString()}`);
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

// ===============================================
// AC LIVE TIMING TYPES & FUNCTIONS
// ===============================================

export type ACLiveDriver = {
  DriverName: string;
  DriverGUID: string;
  TeamName?: string;
  RaceNumber?: number;
  CarName: string;
  Tyres: string;
  Position: number;
  IsInPits: boolean;
  BlueFlag: boolean;
  NumPits?: number;
  NumLongPits?: number;
  NumLaps: number;
  BestLap: number; // в миллисекундах
  LastLap: number; // в миллисекундах
  // Дополнительные поля из leaderboard API
  DeltaToBest?: number;
  DeltaToSelf?: number;
  Split?: string;
  DRSActive?: boolean;
  Ping?: number;
  TopSpeedThisLap?: number;
  TopSpeedBestLap?: number;
  LastLapCompletedTime?: string;
  ConnectedTime?: string;
  LastSeen?: string;
  // Структура из leaderboard API
  CarInfo?: {
    DriverName: string;
    DriverGUID: string;
    CarName: string;
    CarModel: string;
    Tyres: string;
    RaceNumber: number;
    TeamName: string;
    DriverInitials: string;
  };
  Cars?: {
    [carModel: string]: {
      BestLap: number;
      LastLap: number;
      NumLaps: number;
      TopSpeedThisLap: number;
      TopSpeedBestLap: number;
      LastLapCompletedTime?: string;
      CurrentLapSplits?: {
        [sector: string]: {
          SplitIndex: number;
          SplitTime: number;
          Cuts: number;
          IsDriversBest: boolean;
          IsBest: boolean;
        };
      };
      BestLapSplits?: {
        [sector: string]: {
          SplitIndex: number;
          SplitTime: number;
          Cuts: number;
          IsDriversBest: boolean;
          IsBest: boolean;
        };
      };
      BestSplits?: {
        [sector: string]: {
          SplitIndex: number;
          SplitTime: number;
          Cuts: number;
          IsDriversBest: boolean;
          IsBest: boolean;
        };
      };
    };
  };
  StatusBytes?: number;
  HasCompletedSession?: boolean;
};

export type ACLiveSession = {
  Version: number;
  SessionIndex: number;
  CurrentSessionIndex: number;
  SessionCount: number;
  ServerName: string;
  Track: string;
  TrackConfig: string;
  Name: string;
  Type: number;
  Time: number;
  Laps: number;
  WaitTime: number;
  AmbientTemp: number;
  RoadTemp: number;
  WeatherGraphics: string;
  ElapsedMilliseconds: number;
  VisibilityMode: number;
  EventType: number;
  ConnectedDrivers: ACLiveDriver[] | null;
  DisconnectedDrivers: ACLiveDriver[] | null;
};

export type ACLiveTimingResponse = {
  server: number;
  timestamp: string;
  data: ACLiveSession;
  offline?: boolean;
  last_successful_update?: string;
};

export type ACServerStatus = {
  ok: boolean;
  version: string;
  uptime: string;
  event_in_progress: boolean;
  num_connected_drivers: number;
  server_name: string;
  last_check: string;
};

export type ACServerStatusResponse = {
  [server: number]: ACServerStatus;
};

// Функция форматирования времени из наносекунд
export function formatLapTime(ns: number): string {
  if (!ns || ns <= 0) return "—";
  
  // Конвертируем наносекунды в миллисекунды
  const ms = Math.floor(ns / 1000000);
  
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const milliseconds = ms % 1000;
  
  return `${minutes}:${seconds.toString().padStart(2, '0')}.${milliseconds.toString().padStart(3, '0')}`;
}

// Функция форматирования дельты
export function formatDelta(ms: number): string {
  if (!ms || ms === 0) return "—";
  
  const sign = ms > 0 ? "+" : "";
  const absMs = Math.abs(ms);
  const seconds = Math.floor(absMs / 1000);
  const milliseconds = absMs % 1000;
  
  return `${sign}${seconds}.${milliseconds.toString().padStart(3, '0')}`;
}

// Функция форматирования времени сессии
export function formatSessionTime(elapsedMs: number): string {
  if (!elapsedMs || elapsedMs <= 0) return "00:00";
  
  const totalSeconds = Math.floor(elapsedMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  } else {
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
}

// Функция форматирования оставшегося времени сессии
export function formatRemainingTime(elapsedMs: number, totalTimeMinutes: number): string {
  if (!totalTimeMinutes || totalTimeMinutes <= 0) return "∞";
  
  const totalMs = totalTimeMinutes * 60 * 1000;
  const remainingMs = totalMs - elapsedMs;
  
  if (remainingMs <= 0) return "00:00";
  
  const totalSeconds = Math.floor(remainingMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  } else {
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
}

// Функция получения названия погоды
export function getWeatherName(weatherGraphics: string): string {
  const weatherMap: Record<string, string> = {
    '0_clear': 'Ясно',
    '1_light_clouds': 'Легкая облачность',
    '2_clouds': 'Облачно',
    '3_clear': 'Ясно',
    '3_heavy_clouds': 'Сильная облачность',
    '4_light_rain': 'Легкий дождь',
    '5_light_clouds': 'Легкая облачность',
    '6_rain': 'Дождь',
    '7_heavy_rain': 'Сильный дождь',
    '8_storm': 'Гроза',
    '9_fog': 'Туман',
    '10_mist': 'Дымка'
  };
  
  return weatherMap[weatherGraphics] || weatherGraphics;
}

// Функция получения информации о ветре (на основе погоды)
export function getWindInfo(weatherGraphics: string): { speed: string; direction: string } {
  const windMap: Record<string, { speed: string; direction: string }> = {
    '0_clear': { speed: '5-10 км/ч', direction: 'С-В' },
    '1_light_clouds': { speed: '8-12 км/ч', direction: 'В' },
    '2_clouds': { speed: '10-15 км/ч', direction: 'Ю-В' },
    '3_clear': { speed: '5-10 км/ч', direction: 'С-В' },
    '3_heavy_clouds': { speed: '12-18 км/ч', direction: 'Ю' },
    '4_light_rain': { speed: '15-20 км/ч', direction: 'Ю-З' },
    '5_light_clouds': { speed: '8-12 км/ч', direction: 'З' },
    '6_rain': { speed: '18-25 км/ч', direction: 'С-З' },
    '7_heavy_rain': { speed: '20-30 км/ч', direction: 'С' },
    '8_storm': { speed: '25-35 км/ч', direction: 'С-В' },
    '9_fog': { speed: '3-8 км/ч', direction: 'С' },
    '10_mist': { speed: '5-10 км/ч', direction: 'В' }
  };
  
  return windMap[weatherGraphics] || { speed: '8-12 км/ч', direction: 'С-В' };
}

// Функция получения иконки погоды
export function getWeatherIcon(weatherGraphics: string): string {
  const iconMap: Record<string, string> = {
    '0_clear': '☀️',
    '1_light_clouds': '🌤️',
    '2_clouds': '⛅',
    '3_heavy_clouds': '☁️',
    '4_light_rain': '🌦️',
    '5_light_clouds': '🌤️',
    '6_rain': '🌧️',
    '7_heavy_rain': '⛈️',
    '8_storm': '⛈️',
    '9_fog': '🌫️',
    '10_mist': '🌫️'
  };
  
  return iconMap[weatherGraphics] || '🌤️';
}

// Функция получения названия типа сессии
export function getSessionTypeName(type: number): string {
  const typeMap: Record<number, string> = {
    0: 'Квалификация',
    1: 'Практика',
    2: 'Гонка',
    3: 'Хотлап',
    4: 'Тайм-атак'
  };
  
  return typeMap[type] || `Тип ${type}`;
}

// Функция получения лучшего времени сессии (включая офлайн пилотов)
export function getSessionBestTime(connectedDrivers: ACLiveDriver[], disconnectedDrivers: ACLiveDriver[]): { time: number; driver: string } | null {
  let bestTime = Infinity;
  let bestDriver = '';
  
  // Функция для проверки лучшего времени пилота
  const checkDriverBestTime = (driver: ACLiveDriver) => {
    // Проверяем BestLap в корне объекта
    if (driver.BestLap && driver.BestLap > 0 && driver.BestLap < bestTime) {
      bestTime = driver.BestLap;
      bestDriver = driver.DriverName;
    }
    
    // Проверяем BestLap в Cars (основной источник)
    if (driver.Cars) {
      Object.values(driver.Cars).forEach((carData: any) => {
        if (carData.BestLap && carData.BestLap > 0 && carData.BestLap < bestTime) {
          bestTime = carData.BestLap;
          bestDriver = driver.DriverName;
        }
      });
    }
  };
  
  // Проверяем подключенных пилотов
  if (connectedDrivers) {
    connectedDrivers.forEach(checkDriverBestTime);
  }
  
  // Проверяем отключенных пилотов
  if (disconnectedDrivers) {
    disconnectedDrivers.forEach(checkDriverBestTime);
  }
  
  return bestTime !== Infinity ? { time: bestTime, driver: bestDriver } : null;
}

// Получение live timing данных
export async function fetchACLiveTiming(server: number): Promise<ACLiveTimingResponse> {
  const res = await fetch(`${AC_LIVE_PROXY_BASE}/ac/live/basic?server=${server}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch live timing for server ${server}: ${res.status}`);
  }
  return (await res.json()) as ACLiveTimingResponse;
}

// Получение статуса серверов
export async function fetchACServerStatus(server?: number): Promise<ACServerStatusResponse | ACServerStatus> {
  const url = server !== undefined 
    ? `${AC_LIVE_PROXY_BASE}/ac/live/status?server=${server}`
    : `${AC_LIVE_PROXY_BASE}/ac/live/status`;
  
  console.log('🌐 API: Запрос статуса серверов:', url);
  
  const res = await fetch(url);
  if (!res.ok) {
    console.error('❌ API: Ошибка запроса статуса:', res.status, res.statusText);
    throw new Error(`Failed to fetch server status: ${res.status}`);
  }
  
  const data = (await res.json()) as ACServerStatusResponse | ACServerStatus;
  console.log('✅ API: Статусы получены:', data);
  return data;
}

// Получение расширенных данных live timing
export async function fetchACLiveLeaderboard(server: number): Promise<ACLiveTimingResponse> {
  try {
    const url = `${AC_LIVE_PROXY_BASE}/ac/live/leaderboard?server=${server}`;
    console.log('🌐 API: Запрос лидерборда для сервера', server, ':', url);
    
    const res = await fetch(url);
    if (!res.ok) {
      console.error('❌ API: Ошибка запроса лидерборда:', res.status, res.statusText);
      throw new Error(`Failed to fetch live leaderboard for server ${server}: ${res.status}`);
    }
    
    const data = await res.json() as ACLiveTimingResponse;
    console.log('✅ API: Лидерборд получен для сервера', server, ':', data);
    
    // Нормализуем данные драйверов
    if (data.data?.ConnectedDrivers) {
      data.data.ConnectedDrivers = data.data.ConnectedDrivers.map(normalizeDriverData);
    }
    
    if (data.data?.DisconnectedDrivers) {
      data.data.DisconnectedDrivers = data.data.DisconnectedDrivers.map(normalizeDriverData);
    }
    
    return data;
  } catch (error) {
    console.error('❌ API: Ошибка в fetchACLiveLeaderboard для сервера', server, ':', error);
    throw error;
  }
}

// Типы для календаря событий
export interface ACSEvent {
  uid: string;
  summary: string;
  description: string;
  location: string;
  startDate: Date;
  duration: string;
  url: string;
  entrants: number;
  cars: string[];
}

export interface ACSEventsResponse {
  events: ACSEvent[];
  currentEvent?: ACSEvent;
  nextEvent?: ACSEvent;
}

// Функция для парсинга iCal файла с поддержкой повторяющихся событий
function parseICalContent(content: string): ACSEvent[] {
  const events: ACSEvent[] = [];
  const lines = content.split('\n');
  
  let currentEvent: Partial<ACSEvent> = {};
  let inEvent = false;
  let hasRRule = false;
  let rruleInterval = 7; // По умолчанию каждые 7 дней
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    if (line === 'BEGIN:VEVENT') {
      inEvent = true;
      currentEvent = {};
      hasRRule = false;
      rruleInterval = 7;
    } else if (line === 'END:VEVENT') {
      if (inEvent && currentEvent.uid && currentEvent.summary && currentEvent.startDate) {
        const now = new Date();
        const baseDate = new Date(currentEvent.startDate);
        
        // Если есть RRULE, генерируем будущие события на основе текущей даты
        if (hasRRule) {
          // Вычисляем, сколько недель прошло с базовой даты
          const weeksDiff = Math.floor((now.getTime() - baseDate.getTime()) / (7 * 24 * 60 * 60 * 1000));
          
          // Генерируем события на следующие 30 дней, начиная с текущей недели
          for (let week = 0; week <= 30; week++) {
            const futureDate = new Date(baseDate);
            futureDate.setDate(futureDate.getDate() + ((weeksDiff + week) * rruleInterval));
            
            // Добавляем только будущие события
            if (futureDate > now) {
              const futureEvent: ACSEvent = {
                ...currentEvent as ACSEvent,
                uid: `${currentEvent.uid}_${week}`,
                startDate: futureDate
              };
              events.push(futureEvent);
            }
          }
        } else {
          // Если нет RRULE, добавляем только если событие в будущем
          if (baseDate > now) {
            events.push(currentEvent as ACSEvent);
          }
        }
      }
      inEvent = false;
    } else if (inEvent) {
      const [key, ...valueParts] = line.split(':');
      const value = valueParts.join(':');
      
      switch (key) {
        case 'UID':
          currentEvent.uid = value;
          break;
        case 'SUMMARY':
          currentEvent.summary = value;
          break;
        case 'DESCRIPTION':
          // Парсим описание для получения количества участников и машин
          const desc = value.replace(/\\n/g, '\n');
          const lines = desc.split('\n');
          currentEvent.description = lines[0] || '';
          
          // Извлекаем количество участников
          const entrantsMatch = desc.match(/(\d+)\s+entrants/);
          if (entrantsMatch) {
            currentEvent.entrants = parseInt(entrantsMatch[1]);
          }
          
          // Извлекаем список машин
          const carsMatch = desc.match(/in:\s*(.+)$/);
          if (carsMatch) {
            currentEvent.cars = carsMatch[1].split(', ').map(car => car.trim());
          }
          break;
        case 'LOCATION':
          currentEvent.location = value;
          break;
        case 'DTSTART':
          // Парсим дату в формате 20250606T210000Z
          const dateStr = value.replace(/(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/, '$1-$2-$3T$4:$5:$6Z');
          currentEvent.startDate = new Date(dateStr);
          break;
        case 'DURATION':
          currentEvent.duration = value;
          break;
        case 'URL;VALUE=URI':
          currentEvent.url = value;
          break;
        case 'RRULE':
          hasRRule = true;
          // Парсим интервал повторения
          const intervalMatch = value.match(/INTERVAL=(\d+)/);
          if (intervalMatch) {
            rruleInterval = parseInt(intervalMatch[1]);
          }
          break;
      }
    }
  }
  
  // Сортируем события по дате
  return events.sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
}

// Функция для нормализации данных драйвера из leaderboard API
function normalizeDriverData(driver: any): ACLiveDriver {
  const carInfo = driver.CarInfo || {};
  const carModel = carInfo.CarModel || Object.keys(driver.Cars || {})[0];
  const carData = driver.Cars?.[carModel] || {};
  
  return {
    DriverName: carInfo.DriverName || driver.DriverName || '',
    DriverGUID: carInfo.DriverGUID || driver.DriverGUID || '',
    TeamName: carInfo.TeamName || driver.TeamName || '',
    RaceNumber: carInfo.RaceNumber || driver.RaceNumber || 0,
    CarName: carInfo.CarName || driver.CarName || '',
    Tyres: carInfo.Tyres || driver.Tyres || '',
    Position: driver.Position || 0,
    IsInPits: driver.IsInPits || false,
    BlueFlag: driver.BlueFlag || false,
    NumPits: driver.NumPits || 0,
    NumLongPits: driver.NumLongPits || 0,
    NumLaps: carData.NumLaps || driver.NumLaps || 0,
    BestLap: carData.BestLap || driver.BestLap || 0,
    LastLap: carData.LastLap || driver.LastLap || 0,
    DeltaToBest: driver.DeltaToBest || 0,
    DeltaToSelf: driver.DeltaToSelf || 0,
    Split: driver.Split || '',
    DRSActive: driver.DRSActive || false,
    Ping: driver.Ping || 0,
    TopSpeedThisLap: carData.TopSpeedThisLap || 0,
    TopSpeedBestLap: carData.TopSpeedBestLap || 0,
    LastLapCompletedTime: carData.LastLapCompletedTime || '',
    ConnectedTime: driver.ConnectedTime || '',
    LastSeen: driver.LastSeen || '',
    CarInfo: carInfo,
    Cars: driver.Cars,
    StatusBytes: driver.StatusBytes || 0,
    HasCompletedSession: driver.HasCompletedSession || false
  };
}

// Функция для получения событий из календаря конкретного сервера
export async function fetchACSEvents(serverId: number): Promise<ACSEventsResponse> {
  try {
    // Сначала пробуем через наш прокси
    const proxyResponse = await fetch(`${AC_LIVE_PROXY_BASE}/ac/events?server=${serverId}`);
    if (proxyResponse.ok) {
      const proxyData = await proxyResponse.json();
      if (!proxyData.offline && proxyData.data) {
        // Если прокси работает, используем его данные
        const content = proxyData.data;
        const events = parseICalContent(content);
        
        const now = new Date();
        const currentEvent = events.find(event => {
          const eventStart = new Date(event.startDate);
          const eventEnd = new Date(eventStart.getTime() + 11 * 60 * 60 * 1000); // 11 часов для сервера 2
          return now >= eventStart && now <= eventEnd;
        });
        
        const nextEvent = events.find(event => event.startDate > now);
        
        return {
          events,
          currentEvent,
          nextEvent
        };
      }
    }
    
    // Если прокси не работает, обращаемся напрямую к ACSM
    const response = await fetch(`http://5.188.158.134:8772/events.ics?server=${serverId}`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const content = await response.text();
    const events = parseICalContent(content);
    
    const now = new Date();
    
    // Находим текущее событие (с учетом длительности)
    const currentEvent = events.find(event => {
      const eventStart = new Date(event.startDate);
      // Определяем длительность события (по умолчанию 24 часа, для сервера 2 - 11 часов)
      const duration = event.description?.includes('11h0m0s') ? 11 : 24;
      const eventEnd = new Date(eventStart.getTime() + duration * 60 * 60 * 1000);
      
      return now >= eventStart && now <= eventEnd;
    });
    
    // Находим следующее событие (ближайшее будущее)
    const nextEvent = events.find(event => event.startDate > now);
    
    return {
      events,
      currentEvent,
      nextEvent
    };
  } catch (error) {
    console.error('Error fetching ACS events:', error);
    return {
      events: [],
      currentEvent: undefined,
      nextEvent: undefined
    };
  }
}

// Функция для форматирования даты события
export function formatEventDate(date: Date): string {
  return date.toLocaleDateString('ru-RU', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Moscow'
  });
}

// Функция для получения относительного времени до события
export function getTimeUntilEvent(date: Date): string {
  const now = new Date();
  const diff = date.getTime() - now.getTime();
  
  if (diff < 0) {
    return 'Прошло';
  }
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  
  if (days > 0) {
    return `через ${days} дн. ${hours} ч.`;
  } else if (hours > 0) {
    return `через ${hours} ч. ${minutes} мин.`;
  } else {
    return `через ${minutes} мин.`;
  }
}

// Функция для получения информации о секторах драйвера
export function getDriverSectors(driver: ACLiveDriver) {
  const carModel = driver.CarInfo?.CarModel || Object.keys(driver.Cars || {})[0];
  const carData = driver.Cars?.[carModel];
  
  if (!carData) return null;
  
  const currentSplits = carData.CurrentLapSplits || {};
  const bestSplits = carData.BestSplits || {};
  const bestLapSplits = carData.BestLapSplits || {};
  
  const sectors = [];
  const sectorCount = Math.max(
    Object.keys(currentSplits).length,
    Object.keys(bestSplits).length,
    Object.keys(bestLapSplits).length
  );
  
  for (let i = 0; i < sectorCount; i++) {
    const currentSector = currentSplits[i];
    const bestSector = bestSplits[i];
    const bestLapSector = bestLapSplits[i];
    
    sectors.push({
      index: i + 1,
      current: currentSector ? {
        time: currentSector.SplitTime,
        cuts: currentSector.Cuts,
        isDriversBest: currentSector.IsDriversBest,
        isBest: currentSector.IsBest
      } : null,
      best: bestSector ? {
        time: bestSector.SplitTime,
        cuts: bestSector.Cuts,
        isDriversBest: bestSector.IsDriversBest,
        isBest: bestSector.IsBest
      } : null,
      bestLap: bestLapSector ? {
        time: bestLapSector.SplitTime,
        cuts: bestLapSector.Cuts,
        isDriversBest: bestLapSector.IsDriversBest,
        isBest: bestLapSector.IsBest
      } : null
    });
  }
  
  return sectors;
}

// Функция для определения валидности круга
export function isLapValid(driver: ACLiveDriver): boolean {
  const carModel = driver.CarInfo?.CarModel || Object.keys(driver.Cars || {})[0];
  const carData = driver.Cars?.[carModel];
  
  if (!carData?.CurrentLapSplits) return true;
  
  // Проверяем количество аварий (cuts) в каждом секторе
  const totalCuts = Object.values(carData.CurrentLapSplits).reduce((sum: number, sector: any) => {
    return sum + (sector.Cuts || 0);
  }, 0);
  
  // Круг считается невалидным, если есть слишком много аварий
  return totalCuts < 10; // Порог можно настроить
}

// Функция для получения общего количества аварий
export function getTotalCuts(driver: ACLiveDriver): number {
  const carModel = driver.CarInfo?.CarModel || Object.keys(driver.Cars || {})[0];
  const carData = driver.Cars?.[carModel];
  
  if (!carData?.CurrentLapSplits) return 0;
  
  // Считаем только аварии из текущего круга, если их не слишком много
  const totalCuts = Object.values(carData.CurrentLapSplits).reduce((sum: number, sector: any) => {
    return sum + (sector.Cuts || 0);
  }, 0);
  
  // Если аварий слишком много (больше 50), вероятно это ошибка данных
  return totalCuts > 50 ? 0 : totalCuts;
}

// Функция для форматирования времени сектора
export function formatSectorTime(ns: number): string {
  if (!ns || ns <= 0) return "—";
  
  // Конвертируем наносекунды в миллисекунды
  const ms = Math.floor(ns / 1000000);
  
  const seconds = Math.floor(ms / 1000);
  const milliseconds = ms % 1000;
  
  return `${seconds}.${milliseconds.toString().padStart(3, '0')}`;
}

