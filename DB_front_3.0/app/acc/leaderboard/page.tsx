
'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { fetchLeaderboardByTrack, fetchLeaderboardGlobal, fetchSessionsFilters, fetchCalendar, type LeaderboardRow } from '@/app/lib/api';
import Navigation from '../../components/Navigation';

// Map id → человекочитаемое название + флаг
const TRACK_MAP: Record<string, { name: string; flag: string }> = {
  monza: { name: 'Монца', flag: '🇮🇹' },
  zolder: { name: 'Золдер', flag: '🇧🇪' },
  'brands-hatch': { name: 'Брендс‑Хэтч', flag: '🇬🇧' },
  brands_hatch: { name: 'Брендс‑Хэтч', flag: '🇬🇧' },
  silverstone: { name: 'Сильверстоун', flag: '🇬🇧' },
  paul_ricard: { name: 'Поль‑Рикар', flag: '🇫🇷' },
  misano: { name: 'Мизано', flag: '🇮🇹' },
  spa: { name: 'Спа‑Франкоршам', flag: '🇧🇪' },
  nurburgring: { name: 'Нюрбургринг', flag: '🇩🇪' },
  barcelona: { name: 'Барселона', flag: '🇪🇸' },
  hungaroring: { name: 'Хунгароринг', flag: '🇭🇺' },
  zandvoort: { name: 'Зандворт', flag: '🇳🇱' },
  kyalami: { name: 'Кьялами', flag: '🇿🇦' },
  mount_panorama: { name: 'Маунт‑Панорама', flag: '🇦🇺' },
  suzuka: { name: 'Судзука', flag: '🇯🇵' },
  laguna_seca: { name: 'Лагуна‑Сека', flag: '🇺🇸' },
  imola: { name: 'Имола', flag: '🇮🇹' },
  oulton_park: { name: 'Оултон‑Парк', flag: '🇬🇧' },
  donington: { name: 'Донингтон', flag: '🇬🇧' },
  snetterton: { name: 'Снеттертон', flag: '🇬🇧' },
  cota: { name: 'COTA', flag: '🇺🇸' },
  indianapolis: { name: 'Индианаполис', flag: '🇺🇸' },
  watkins_glen: { name: 'Уоткинс‑Глен', flag: '🇺🇸' },
  valencia: { name: 'Валенсия', flag: '🇪🇸' },
  nurburgring_24h: { name: 'Нюрбургринг 24ч', flag: '🇩🇪' },
  red_bull_ring: { name: 'Ред‑Булл‑Ринг', flag: '🇦🇹' },
};

function humanTrack(trackId?: string) {
  if (!trackId) return '—';
  const key = trackId.toLowerCase();
  const entry = TRACK_MAP[key];
  if (entry) return `${entry.name} ${entry.flag}`;
  // Fallback: prettify id like "paul_ricard" → "Paul Ricard"
  const pretty = key.replace(/[-_]+/g, ' ').split(' ').map(w => w ? w[0].toUpperCase() + w.slice(1) : '').join(' ');
  return pretty;
}

export default function ACCLeaderboard() {
  const [selectedTrack, setSelectedTrack] = useState('monza');
  const [filters, setFilters] = useState({
    search: '',
    car: '',
    dateRange: ''
  });
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [total, setTotal] = useState<number | undefined>(undefined);
  const [page, setPage] = useState(1);
  const pageSize = 50;
  const [leaderNs, setLeaderNs] = useState<number | undefined>(undefined);
  const [tracks, setTracks] = useState<Array<{ id: string; name: string; sessions: number; drivers: number }>>([]);
  const [trackStats, setTrackStats] = useState<Record<string, { best?: string; total?: number }>>({});
  const [allowedTrackIds, setAllowedTrackIds] = useState<Set<string>>(new Set());

  // Load available tracks + lazy stats (best lap, total participants)
  useEffect(() => {
    const loadTracks = async () => {
      try {
        const filtersRes = await fetchSessionsFilters();
        const tracksList = (filtersRes.tracks || []).map((track: any) => ({
          id: track.track_id,
          name: humanTrack(track.track_id),
          sessions: track.count || 0,
          drivers: 0 // Will be populated below
        }));
        
        // Fetch per-track stats in parallel (best lap + total drivers)
        const statsEntries = await Promise.all(
          tracksList.map(async (track) => {
            try {
              const r = await fetchLeaderboardByTrack({ track_id: track.id, limit: 1, offset: 0 });
              const best = r.items?.[0]?.best_lap;
              return [track.id, { best: best, total: r.total || 0 }] as const;
            } catch {
              return [track.id, { best: undefined, total: 0 }] as const;
            }
          })
        );
        const stats = Object.fromEntries(statsEntries);
        
        // Update tracks with driver counts from stats
        const tracksWithDrivers = tracksList.map(track => ({
          ...track,
          drivers: stats[track.id]?.total || 0
        }));
        
        setTracks(tracksWithDrivers);
        setTrackStats(stats);
      } catch (e) {
        console.error('Failed to load tracks for carousel', e);
      }
    };
    loadTracks();
  }, []);

  // Resolve calendar → allowed track ids
  useEffect(() => {
    const normalize = (s: string) => s.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
    const ALIASES: Record<string, string[]> = {
      monza: ['monza', 'монца'],
      zolder: ['zolder', 'золдер'],
      brands_hatch: ['brands hatch', 'brands-hatch', 'брендс', 'брендс хэтч'],
      silverstone: ['silverstone', 'сильверстоун'],
      paul_ricard: ['paul ricard', 'поль рикар', 'ricard'],
      misano: ['misano', 'мизано'],
      spa: ['spa', 'spa francorchamps', 'спа'],
      nurburgring: ['nurburgring', 'нюрбургринг'],
      barcelona: ['barcelona', 'барселона'],
      hungaroring: ['hungaroring', 'хунгароринг'],
      zandvoort: ['zandvoort', 'зандворт'],
      kyalami: ['kyalami', 'кьялами'],
      mount_panorama: ['mount panorama', 'bathurst', 'маунт панорама'],
      suzuka: ['suzuka', 'судзука'],
      laguna_seca: ['laguna seca', 'лагуна сека'],
      imola: ['imola', 'имола'],
      oulton_park: ['oulton park', 'оултон парк'],
      donington: ['donington', 'донингтон'],
      snetterton: ['snetterton', 'снеттертон'],
      cota: ['cota', 'circuit of the americas'],
      indianapolis: ['indianapolis'],
      watkins_glen: ['watkins glen', 'уоткинс глен'],
      valencia: ['valencia', 'валенсия'],
      nurburgring_24h: ['nurburgring 24h', 'nordschleife', 'нюрбургринг 24'],
      red_bull_ring: ['red bull ring', 'spielberg', 'ред булл ринг'],
    };

    const guessId = (trackText: string): string | null => {
      const n = normalize(trackText);
      // direct id match
      if (TRACK_MAP[n]) return n;
      for (const [id, list] of Object.entries(ALIASES)) {
        for (const alias of list) {
          const a = normalize(alias);
          if (n.includes(a)) return id;
        }
      }
      return null;
    };

    const run = async () => {
      try {
        const res = await fetchCalendar();
        const ids = new Set<string>();
        for (const ev of res.items || []) {
          if (ev.track) {
            const id = guessId(ev.track);
            if (id) ids.add(id);
          }
        }
        setAllowedTrackIds(ids);
      } catch (e) {
        console.error('Failed to load calendar', e);
      }
    };
    run();
  }, []);

  useEffect(() => {
    const load = async () => {
      const common = { limit: pageSize, offset: (page - 1) * pageSize };
      if (selectedTrack) {
        const res = await fetchLeaderboardByTrack({ track_id: selectedTrack, ...common });
        setRows(res.items || []);
        setTotal(res.total);
        try {
          const lead = await fetchLeaderboardByTrack({ track_id: selectedTrack, limit: 1, offset: 0 });
          const best = lead.items?.[0]?.best_lap_ns;
          if (best) setLeaderNs(best as number);
        } catch {}
      } else {
        const res = await fetchLeaderboardGlobal(common);
        setRows(res.items || []);
        setTotal(res.total);
      }
    };
    load();
  }, [selectedTrack, page]);

  const displayedTracks = tracks.filter(t => allowedTrackIds.size ? allowedTrackIds.has(t.id) : true);
  const currentTrack = displayedTracks.find(t => t.id === selectedTrack) || displayedTracks[0] || tracks[0];
  const currentTrackId = currentTrack?.id || selectedTrack;
  const rawData = rows || [];
  const rowsWithRank = rawData.map((r, i) => ({ ...(r as any), _rank: (page - 1) * pageSize + i + 1 }));

  // Filter functions
  const getDateFilter = (dateRange) => {
    const now = new Date();
    switch (dateRange) {
      case '1day':
        return new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000);
      case '7days':
        return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      case '30days':
        return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      case '90days':
        return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      default:
        return null;
    }
  };

  // Apply filters
  const filteredData = rowsWithRank.filter(entry => {
    // Search filter
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      const matchesDriver = entry.name.toLowerCase().includes(searchLower);
      const carName = (entry as any).car || (entry as any).car_model || (entry as any).carModel || '';
      const matchesCar = carName.toLowerCase().includes(searchLower);
      
      if (!matchesDriver && !matchesCar) return false;
    }

    // Car filter
    if (filters.car) {
      const carName = ((entry as any).car || (entry as any).car_model || (entry as any).carModel || '').toLowerCase();
      if (!carName.includes(filters.car.toLowerCase())) return false;
    }

    // Date range filter
    if (filters.dateRange) {
      const filterDate = getDateFilter(filters.dateRange);
      if (filterDate) {
        const entryDate = new Date(entry.date);
        if (entryDate < filterDate) return false;
      }
    }

    return true;
  });

  // Helpers to format ms → mm:ss.mmm
  const formatMs = (ns: number) => {
    const ms = Math.round(ns / 1_000_000);
    const m = Math.floor(ms / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const mm = String(m).padStart(2, '0');
    const ss = String(s).padStart(2, '0');
    const mmm = String(ms % 1000).padStart(3, '0');
    return `${mm}:${ss}.${mmm}`;
  };

  // Re-calculate positions for filtered data (robust to missing fields)
  const gridLeaderNs = leaderNs ?? rowsWithRank[0]?.best_lap_ns ?? 0;
  const currentData = filteredData.map((entry, index) => {
    const ns = entry.best_lap_ns ?? 0;
    const timeStr = entry.best_lap ?? (ns ? formatMs(ns) : '—');
    const carName = (entry as any).car || (entry as any).car_model || (entry as any).carModel || (entry as any).car_model_id || '—';
    const date = (entry as any).date || (entry as any).session_date || (entry as any).created_at || '—';
    const sessionId = (entry as any).session_id || (entry as any).sessionId || (entry as any).session_result_id;
    let gapStr = '-';
    if (gridLeaderNs && ns) {
      const base = formatMs(ns - gridLeaderNs);
      const pretty = base.startsWith('00:') ? base.slice(3) : base; // drop leading minutes when 00
      gapStr = `+${pretty}`;
    }
    return {
    ...entry,
      position: (entry as any)._rank ?? ((page - 1) * pageSize + index + 1),
      time: timeStr,
      driver: entry.name,
      car: carName,
      date,
      sessionId,
      gap: gapStr,
    } as any;
  });

  const clearFilters = () => {
    setFilters({
      search: '',
      car: '',
      dateRange: ''
    });
  };

  /** Scroll the track carousel.
   *  The function now safely checks for the existence of `window` (SSR safety) and
   *  reports any unexpected errors without breaking the UI.
   */
  const scrollTracks = (direction: 'left' | 'right') => {
    try {
      if (typeof window === 'undefined') return; // SSR guard
      const container = document.getElementById('tracks-carousel');
      if (!container) return;
      const scrollAmount = 300;
      container.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    } catch (err) {
      console.error('Failed to scroll tracks carousel:', err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Навигация */}
      <Navigation />

      <div className="max-w-full mx-auto px-4 py-8">
        {/* Заголовок */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Лидерборд Assetto Corsa Competizione</h1>
          <p className="text-gray-400">Лучшие времена по трассам GT3</p>
        </div>

        {/* Карусель трасс */}
        <div className="bg-gray-800 rounded-xl shadow-2xl p-6 mb-8 border border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-white">Выберите трассу</h2>
            <div className="flex space-x-2">
              <button
                onClick={() => scrollTracks('left')}
                className="p-2 rounded-lg bg-gray-700 hover:bg-gray-600 transition-colors cursor-pointer"
              >
                <i className="ri-arrow-left-s-line w-5 h-5 flex items-center justify-center text-gray-300"></i>
              </button>
              <button
                onClick={() => scrollTracks('right')}
                className="p-2 rounded-lg bg-gray-700 hover:bg-gray-600 transition-colors cursor-pointer"
              >
                <i className="ri-arrow-right-s-line w-5 h-5 flex items-center justify-center text-gray-300"></i>
              </button>
            </div>
          </div>

          <div
            id="tracks-carousel"
            className="flex space-x-4 overflow-x-auto scrollbar-hide scroll-smooth pb-2"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {displayedTracks.map((track) => (
              <div
                key={track.id}
                onClick={() => setSelectedTrack(track.id)}
                className={`flex-shrink-0 w-64 p-4 rounded-xl border-2 transition-all cursor-pointer ${
                  selectedTrack === track.id
                    ? 'border-green-500 bg-green-900/30'
                    : 'border-gray-600 hover:border-green-400 bg-gray-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-white">{humanTrack(track.id)}</h3>
                    {(track.country || track.length) ? (
                      <p className="text-sm text-gray-400 mb-2">{[track.country, track.length].filter(Boolean).join(' • ')}</p>
                    ) : (
                      <div className="h-5"></div>
                    )}
                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      <div className="flex items-center space-x-1">
                        <i className="ri-flag-line w-4 h-4 flex items-center justify-center"></i>
                        <span>{track.sessions}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <i className="ri-user-line w-4 h-4 flex items-center justify-center"></i>
                        <span>{track.drivers}</span>
                      </div>
                    </div>
                  </div>
                  {selectedTrack === track.id && (
                    <div className="flex-shrink-0">
                      <div className="w-6 h-6 bg-green-500 rounded-lg flex items-center justify-center">
                        <i className="ri-check-line text-white w-4 h-4 flex items-center justify-center"></i>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Фильтры */}
        <div className="bg-gray-800 rounded-xl shadow-2xl p-6 mb-8 border border-gray-700">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-white">Фильтры лидерборда</h3>
            <button
              onClick={clearFilters}
              className="text-green-400 hover:text-green-300 text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              Сбросить все
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Поиск */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Поиск по пилоту / машине
              </label>
              <div className="relative">
                <i className="ri-search-line absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 flex items-center justify-center"></i>
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => setFilters({...filters, search: e.target.value})}
                  placeholder="Дмитрий, BMW..."
                  className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                />
              </div>
            </div>

            {/* Машина */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">GT3 Машина</label>
              <div className="relative">
              <select
                value={filters.car}
                onChange={(e) => setFilters({...filters, car: e.target.value})}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 pr-10 appearance-none"
              >
                <option value="">Все GT3</option>
                  <option value="AMR">AMR V8 Vantage (2019)</option>
                  <option value="Audi">Audi R8 LMS</option>
                  <option value="Audi">Audi R8 LMS Evo II</option>
                  <option value="Bentley">Bentley Continental GT3</option>
                <option value="BMW">BMW M6 GT3</option>
                  <option value="BMW">BMW M4 GT3</option>
                <option value="Ferrari">Ferrari 488 GT3</option>
                  <option value="Ferrari">Ferrari 488 GT3 Evo</option>
                  <option value="Ferrari">Ferrari 296 GT3</option>
                  <option value="Honda">Honda NSX GT3</option>
                  <option value="Honda">Honda NSX GT3 Evo</option>
                  <option value="Lamborghini">Lamborghini Huracan GT3</option>
                  <option value="Lamborghini">Lamborghini Huracan GT3 Evo</option>
                  <option value="Lamborghini">Lamborghini Huracan GT3 Evo2</option>
                  <option value="Lexus">Lexus RC F GT3</option>
                  <option value="McLaren">McLaren 650S GT3</option>
                  <option value="McLaren">McLaren 720S GT3</option>
                  <option value="McLaren">McLaren 720S GT3 Evo 2023</option>
                  <option value="Mercedes">Mercedes-AMG GT3</option>
                  <option value="Mercedes">Mercedes-AMG GT3 2020</option>
                  <option value="Nissan">Nissan GT-R Nismo GT3</option>
                <option value="Porsche">Porsche 911 GT3 R</option>
                  <option value="Porsche">Porsche 911 II GT3 R (2019)</option>
                  <option value="Porsche">Porsche 911 (992) GT3 R</option>
                  <option value="Jaguar">Jaguar G3</option>
                  <option value="Ford">Ford Mustang GT3</option>
              </select>
                <i className="ri-arrow-down-s-line pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 flex items-center justify-center"></i>
              </div>
            </div>

            {/* Период */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">За период</label>
              <div className="relative">
              <select
                value={filters.dateRange}
                onChange={(e) => setFilters({...filters, dateRange: e.target.value})}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 pr-10 appearance-none"
              >
                <option value="">За все время</option>
                  <option value="1day">За 1 день</option>
                <option value="7days">За 7 дней</option>
                <option value="30days">За 30 дней</option>
                <option value="90days">За 90 дней</option>
              </select>
                <i className="ri-arrow-down-s-line pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 flex items-center justify-center"></i>
              </div>
            </div>

            {/* Статистика */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2 invisible">&nbsp;</label>
              <div className="relative">
                <select disabled className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white pr-10 appearance-none cursor-default">
                  <option>{`Найдено записей — ${typeof total === 'number' ? total : rows.length}`}</option>
                </select>
                <i className="ri-check-line pointer-events-none opacity-0 absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4"></i>
              </div>
            </div>
          </div>
        </div>

        {/* Информация о трассе скрыта по просьбе пользователя */}

        {/* Таблица лидеров */}
        <div className="bg-gray-800 rounded-xl shadow-2xl overflow-hidden border border-gray-700">
          <div className="px-6 py-4 bg-green-600 text-white">
            <h3 className="text-xl font-semibold">
              Таблица лидеров - {humanTrack(currentTrackId)}
              {(filters.search || filters.car || filters.dateRange) && ` (отфильтровано: ${currentData.length})`}
            </h3>
          </div>

          {currentData.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-700">
                  <tr>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Позиция</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Пилот</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">GT3 Машина</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Время</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Гап до лидера</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Дата</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Сессия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {currentData.map((entry, index) => {
                    const rowBg = entry.position === 1
                      ? 'bg-yellow-500/15'
                      : entry.position === 2
                        ? 'bg-gray-300/10'
                        : entry.position === 3
                          ? 'bg-amber-700/10'
                          : '';
                    return (
                      <tr key={index} className={`hover:bg-gray-700 ${rowBg}`}>
                        <td className="px-4 py-4 whitespace-nowrap text-center">
                          <div className="flex items-center justify-center">
                            {entry.position === 1 && <i className="ri-trophy-fill text-yellow-400 mr-2 w-5 h-5 flex items-center justify-center"></i>}
                            {entry.position === 2 && <i className="ri-medal-line text-gray-300 mr-2 w-5 h-5 flex items-center justify-center"></i>}
                            {entry.position === 3 && <i className="ri-medal-line text-amber-500 mr-2 w-5 h-5 flex items-center justify-center"></i>}
                          <span className="text-lg font-semibold text-white">{entry.position}</span>
                        </div>
                      </td>
                        <td className="px-4 py-4 whitespace-nowrap text-center">
                        <div className="text-sm font-medium text-white">{entry.driver}</div>
                      </td>
                        <td className="px-4 py-4 whitespace-nowrap text-center">
                        <div className="text-sm text-gray-300">{entry.car}</div>
                      </td>
                        <td className="px-4 py-4 whitespace-nowrap text-center">
                        <div className="text-sm font-mono font-bold text-green-400">{entry.time}</div>
                      </td>
                        <td className="px-4 py-4 whitespace-nowrap text-center">
                        <div className={`text-sm font-medium ${entry.gap === '-' ? 'text-green-400' : 'text-gray-300'}`}>
                          {entry.gap}
                        </div>
                      </td>
                        <td className="px-4 py-4 whitespace-nowrap text-center">
                        <div className="text-sm text-gray-400">{entry.date}</div>
                      </td>
                        <td className="px-4 py-4 whitespace-nowrap text-center">
                        <Link
                          href={`/acc/race-history/${entry.sessionId}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded-md text-xs transition-colors whitespace-nowrap cursor-pointer inline-flex items-center space-x-1"
                        >
                          <i className="ri-external-link-line w-3 h-3 flex items-center justify-center"></i>
                          <span>Перейти</span>
                        </Link>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
              {/* Пагинация */}
              <div className="flex items-center justify-between px-6 py-4 border-t border-gray-700">
                <div className="text-sm text-gray-400">Показано: {currentData.length}{typeof total === 'number' ? ` / ${total}` : ''}</div>
                <div className="space-x-2">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className={`px-3 py-1 rounded-md text-sm ${page === 1 ? 'bg-gray-700 text-gray-500' : 'bg-gray-700 hover:bg-gray-600 text-white'} cursor-pointer`}
                  >Назад</button>
                  <button
                    onClick={() => setPage(p => p + 1)}
                    disabled={typeof total === 'number' && page * pageSize >= total}
                    className={`px-3 py-1 rounded-md text-sm ${(typeof total === 'number' && page * pageSize >= total) ? 'bg-gray-700 text-gray-500' : 'bg-gray-700 hover:bg-gray-600 text-white'} cursor-pointer`}
                  >Вперед</button>
                </div>
              </div>
            </div>
          ) : (
            <div className="px-6 py-12 text-center">
              <i className="ri-search-line text-4xl text-gray-400 mb-4 w-16 h-16 flex items-center justify-center mx-auto"></i>
              <h3 className="text-lg font-medium text-white mb-2">Ничего не найдено</h3>
              <p className="text-gray-400 mb-4">Попробуйте изменить критерии поиска или выбрать другую трассу</p>
              <button
                onClick={clearFilters}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                Сбросить фильтры
              </button>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  );
}
