
'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { fetchSessions, fetchSessionsFilters, formatDate, sessionTypeName, type SessionItem } from '@/app/lib/api';
import Navigation from '../../components/Navigation';
const TRACK_MAP: Record<string, { name: string; flag: string }> = {
  monza: { name: 'Монца', flag: '🇮🇹' },
  zolder: { name: 'Золдер', flag: '🇧🇪' },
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
  mount_panorama: { name: 'Батерст (Маунт‑Панорама)', flag: '🇦🇺' },
  suzuka: { name: 'Судзука', flag: '🇯🇵' },
  laguna_seca: { name: 'Лагуна‑Сека', flag: '🇺🇸' },
  imola: { name: 'Имола', flag: '🇮🇹' },
  oulton_park: { name: 'Оултон‑Парк', flag: '🇬🇧' },
  donington: { name: 'Донингтон‑Парк', flag: '🇬🇧' },
  snetterton: { name: 'Снеттертон', flag: '🇬🇧' },
  cota: { name: 'Остин (COTA)', flag: '🇺🇸' },
  indianapolis: { name: 'Индианаполис', flag: '🇺🇸' },
  watkins_glen: { name: 'Уоткинс‑Глен', flag: '🇺🇸' },
  valencia: { name: 'Валенсия', flag: '🇪🇸' },
  nurburgring_24h: { name: 'Нюрбургринг 24ч', flag: '🇩🇪' },
  red_bull_ring: { name: 'Ред Булл Ринг', flag: '🇦🇹' },
};

function humanTrack(trackId?: string) {
  if (!trackId) return '—';
  const key = trackId.toLowerCase().replace(/[-\s]+/g, '_');
  const entry = TRACK_MAP[key];
  if (entry) return `${entry.name} ${entry.flag}`;
  // Capitalize fallback
  return trackId.charAt(0).toUpperCase() + trackId.slice(1);
}

function humanServer(serverId?: number) {
  if (serverId === undefined || serverId === null) return '—';
  return `AMSC #${serverId + 1}`;
}

export default function ACCRaceHistory() {
  const [filters, setFilters] = useState({
    search: '',
    track: '',
    sessionType: '',
    server: '',
    dateRange: ''
  });
  const [items, setItems] = useState<SessionItem[]>([]);
  const [total, setTotal] = useState<number | undefined>(undefined);
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [tracks, setTracks] = useState<string[]>([]);
  const [servers, setServers] = useState<number[]>([]);
  const [sessionTypes, setSessionTypes] = useState<number[]>([]);

  // Format Date to YYYY-MM-DD for backend query
  const formatDateParam = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      const df = getDateFilter(filters.dateRange);
      const dateFrom = df ? formatDateParam(df) : undefined;
      const res = await fetchSessions({
        limit: pageSize,
        offset: (page - 1) * pageSize,
        track_id: filters.track || undefined,
        session_type: filters.sessionType ? (filters.sessionType === 'Гонка' ? 2 : filters.sessionType === 'Квалификация' ? 1 : 0) : undefined,
        date_from: dateFrom,
        search: filters.search || undefined,
        server_id: filters.server ? parseInt(filters.server, 10) : undefined,
      });
      setItems(res.items || []);
      setTotal(res.total);
    };
    load();
    return () => controller.abort();
  }, [filters.search, filters.track, filters.sessionType, filters.server, filters.dateRange, page]);

  // Load filters (tracks/servers/types) once and when date range changes
  useEffect(() => {
    const loadFilters = async () => {
      const df = getDateFilter(filters.dateRange);
      const f = await fetchSessionsFilters({ date_from: df ? formatDateParam(df) : undefined });
      setTracks(f.tracks.map(t => t.track_id));
      // sort servers ascending by numeric id so it appears #1, #2, #3 ...
      const serversSorted = f.servers.map(s => s.server_id).sort((a,b) => a - b);
      setServers(serversSorted);
      setSessionTypes(f.session_types.map(t => t.session_type));
    };
    loadFilters();
  }, [filters.dateRange]);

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

  const filteredSessions = items;

  const totalPages = useMemo(() => {
    if (!total) return undefined;
    return Math.max(1, Math.ceil(total / pageSize));
  }, [total]);

  const getSessionTypeColor = (type) => {
    switch (type) {
      case 'Гонка': return 'bg-red-900/30 text-red-400 border border-red-700';
      case 'Квалификация': return 'bg-yellow-900/30 text-yellow-400 border border-yellow-700';
      case 'Свободная практика': return 'bg-blue-900/30 text-blue-400 border border-blue-700';
      default: return 'bg-gray-700/30 text-gray-400 border border-gray-600';
    }
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      track: '',
      sessionType: '',
      server: '',
      dateRange: ''
    });
  };

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Навигация */}
      <Navigation />

      <div className="max-w-full mx-auto px-4 py-8">
        {/* Заголовок */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">История заездов ACC</h1>
          <p className="text-gray-400">Все проведённые GT3 сессии и их результаты</p>
        </div>

        {/* Фильтры */}
        <div className="bg-gray-800 rounded-xl shadow-2xl p-6 mb-8 border border-gray-700">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-white">Фильтры поиска</h3>
            <button
              onClick={clearFilters}
              className="text-green-400 hover:text-green-300 text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              Сбросить все
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Поиск */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Поиск по пилоту / машине / ID
              </label>
              <div className="relative">
                <i className="ri-search-line absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 flex items-center justify-center"></i>
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => setFilters({...filters, search: e.target.value})}
                  placeholder="Дмитрий Сидоров, BMW..."
                  className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                />
              </div>
            </div>

            {/* Трасса */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Трасса</label>
              <div className="relative">
                <select
                  value={filters.track}
                  onChange={(e) => setFilters({...filters, track: e.target.value})}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 pr-10 appearance-none"
                >
                  <option value="">Все трассы</option>
                  {tracks.map((t) => (
                    <option key={t} value={t}>{humanTrack(t)}</option>
                  ))}
                </select>
                <i className="ri-arrow-down-s-line pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 flex items-center justify-center"></i>
              </div>
            </div>

            {/* Тип сессии */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Тип сессии</label>
              <div className="relative">
                <select
                  value={filters.sessionType}
                  onChange={(e) => setFilters({...filters, sessionType: e.target.value})}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 pr-10 appearance-none"
                >
                  <option value="">Все типы</option>
                  {sessionTypes.map((t) => (
                    <option key={t} value={sessionTypeName(t)}>{sessionTypeName(t)}</option>
                  ))}
                </select>
                <i className="ri-arrow-down-s-line pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 flex items-center justify-center"></i>
              </div>
            </div>

            {/* Сервер */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Сервер</label>
              <div className="relative">
                <select
                  value={filters.server}
                  onChange={(e) => setFilters({...filters, server: e.target.value})}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 pr-10 appearance-none"
                >
                  <option value="">Все серверы</option>
                  {servers.map((s) => (
                    <option key={s} value={String(s)}>{humanServer(s)}</option>
                  ))}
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

            {/* Найдено сессий (в линию, как input) */}
            <div className="flex items-end">
              <div className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white flex items-center justify-between whitespace-nowrap">
                <span className="text-sm text-gray-300">Найдено сессий:</span>
                <span className="text-xl font-bold text-green-400">{`${filteredSessions.length}/${total ?? filteredSessions.length}`}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Таблица истории */}
        <div className="bg-gray-800 rounded-xl shadow-2xl overflow-hidden border border-gray-700">
          <div className="px-6 py-4 bg-green-600 text-white">
            <h3 className="text-xl font-semibold">
              {`Найдено GT3 сессий: ${filteredSessions.length}/${total ?? filteredSessions.length}`}
            </h3>
          </div>
          
          {filteredSessions.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Session ID</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Сервер</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Трасса</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Тип сессии</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Дата и время</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Игроки</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {filteredSessions.map((session, index) => (
                    <tr key={index} className="hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-mono text-white text-center">{session.session_id}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-300 text-center">{humanServer(session.server_id)}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center justify-center">
                          <span className="text-sm text-white">{humanTrack(session.track_id)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex justify-center">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-lg ${getSessionTypeColor(sessionTypeName(session.session_type))}`}>
                            {sessionTypeName(session.session_type)}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-400 text-center">{formatDate(session.date)}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center justify-center text-sm text-gray-300">
                          <i className="ri-user-line mr-1 w-4 h-4 flex items-center justify-center"></i>
                          {session.participants}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex justify-center">
                          <Link
                            href={`/acc/race-history/${session.session_id}`}
                            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Подробности
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-6 py-12 text-center">
              <i className="ri-search-line text-4xl text-gray-400 mb-4 w-16 h-16 flex items-center justify-center mx-auto"></i>
              <h3 className="text-lg font-medium text-white mb-2">Ничего не найдено</h3>
              <p className="text-gray-400 mb-4">Попробуйте изменить критерии поиска</p>
              <button
                onClick={clearFilters}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                Сбросить фильтры
              </button>
            </div>
          )}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-center gap-2 mt-6">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-2 rounded-md bg-gray-700 text-white disabled:opacity-50 cursor-pointer"
          >
            Назад
          </button>
          <div className="text-gray-300">
            Страница {page}{totalPages ? ` из ${totalPages}` : ''}
          </div>
          <button
            onClick={() => setPage((p) => (totalPages ? Math.min(totalPages, p + 1) : p + 1))}
            disabled={!!totalPages && page >= totalPages}
            className="px-3 py-2 rounded-md bg-gray-700 text-white disabled:opacity-50 cursor-pointer"
          >
            Вперёд
          </button>
        </div>
      </div>
    </div>
  );
}
