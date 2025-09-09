'use client';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { fetchACLeaderboard, fetchACFilters, humanACTrack, humanACCar, AC_TRACK_MAP, getTrackCountryByName } from '@/app/lib/api';
import Navigation from '../../components/Navigation';

export default function ACLeaderboard() {
  const [selectedTrack, setSelectedTrack] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    car: '',
    dateRange: ''
  });
  const [leaderboardData, setLeaderboardData] = useState([]);
  const [tracks, setTracks] = useState([]);
  const [availableCars, setAvailableCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);

  // Load filters and initial data
  useEffect(() => {
    loadFilters();
  }, []);

  // Reset to first page when track or filters change
  useEffect(() => {
    setPage(1);
  }, [selectedTrack, filters.search, filters.car, filters.dateRange]);

  // Load leaderboard when track, filters, or page/limit change
  useEffect(() => {
    if (selectedTrack) {
      loadLeaderboard();
    }
  }, [selectedTrack, filters, page, limit]);

  const loadFilters = async () => {
    try {
      console.log('Loading filters...'); // DEBUG
      
      const filtersData = await fetchACFilters();
      console.log('Filters response:', filtersData); // DEBUG
      
      if (!filtersData || !filtersData.tracks || !Array.isArray(filtersData.tracks)) {
        console.error('Invalid filters response format:', filtersData);
        // Fallback: добавляем базовые данные при ошибке
        setTracks([
          { id: 'fort_groznyi', name: 'Форт Грозный', sessions: 0 }
        ]);
        setAvailableCars(['fw_cupra_tcr_2024', 'fw_audi_rs3_tcr_2024']);
        setSelectedTrack('fort_groznyi');
        return;
      }
      
      // Формируем список треков с реальным количеством сессий и пилотов
      const tracksWithData = filtersData.tracks.map(track => ({
        id: track.id,
        name: humanACTrack(track.id),
        sessions: track.sessions,
        drivers: track.drivers
      }));
      
      console.log('Found tracks:', tracksWithData); // DEBUG
      console.log('Found cars:', filtersData.car_models); // DEBUG
      
      setTracks(tracksWithData);
      setAvailableCars(filtersData.car_models);
      
      if (tracksWithData.length > 0 && !selectedTrack) {
        setSelectedTrack(tracksWithData[0].id);
      }
    } catch (error) {
      console.error('Error loading filters:', error);
      // Fallback: добавляем базовые данные при ошибке
      setTracks([
        { id: 'fort_groznyi', name: 'Форт Грозный', sessions: 0 },
        { id: 'kazan_ring', name: 'Казань Ринг', sessions: 0 },
        { id: 'moscow_raceway', name: 'Moscow Raceway', sessions: 0 }
      ]);
      setAvailableCars([
        'fw_cupra_tcr_2024',
        'fw_audi_rs3_tcr_2024', 
        'fw_honda_civic_tcr_2024'
      ]);
      if (!selectedTrack) {
        setSelectedTrack('fort_groznyi');
      }
    } finally {
      setLoading(false);
    }
  };

  const loadLeaderboard = async () => {
    if (!selectedTrack) return;
    
    setLoading(true);
    try {
      const params = {
        track_name: selectedTrack,
        search: filters.search || undefined,
        car_model: filters.car || undefined,
        limit,
        offset: (page - 1) * limit
      };

      // Add date filter
      if (filters.dateRange) {
        const now = new Date();
        let dateFrom;
        switch (filters.dateRange) {
          case 'today':
            dateFrom = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            break;
          case '7days':
            dateFrom = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            break;
          case '30days':
            dateFrom = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            break;
          case '90days':
            dateFrom = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
            break;
        }
        if (dateFrom) {
          params.date_from = dateFrom.toISOString().split('T')[0];
        }
      }

      const response = await fetchACLeaderboard(params);
      console.log('Leaderboard response:', response); // DEBUG
      
      if (!response || !response.items || !Array.isArray(response.items)) {
        console.error('Invalid leaderboard response format:', response);
        setLeaderboardData([]);
        setTotal(0);
        return;
      }
      
      setLeaderboardData(response.items);
      setTotal(response.total || 0);
    } catch (error) {
      console.error('Error loading leaderboard:', error);
      setLeaderboardData([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  const currentTrack = tracks.find(t => t.id === selectedTrack);

  // Format time helper
  const formatLapTime = (ms) => {
    if (!ms || ms <= 0) return '-';
    const minutes = Math.floor(ms / 60000);
    const seconds = ((ms % 60000) / 1000).toFixed(3);
    return `${minutes}:${seconds.padStart(6, '0')}`;
  };

  // Format date helper
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  // Process leaderboard data
  const currentData = leaderboardData.map((entry, index) => {
    const bestTime = leaderboardData[0]?.best_lap_ms || 0;
    const gap = index === 0 ? '-' : `+${formatLapTime(entry.best_lap_ms - bestTime).replace(/^\d+:/, '')}`;
    
    return {
      position: index + 1,
      driver: entry.driver_name,
      car: humanACCar(entry.car_model),
      time: formatLapTime(entry.best_lap_ms),
      gap: gap,
      date: formatDate(entry.session_date),
      sessionId: entry.session_id,
      nation: entry.nation,
      team: entry.team
    };
  });

  const clearFilters = () => {
    setFilters({
      search: '',
      car: '',
      dateRange: ''
    });
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const scrollTracks = (direction) => {
    try {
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
      <Navigation />

      <div className="max-w-full mx-auto px-4 py-8">
        {/* Заголовок */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Лидерборд Assetto Corsa</h1>
          <p className="text-gray-400">Лучшие времена по трассам</p>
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
            {tracks.map((track) => (
              <div
                key={track.id}
                onClick={() => setSelectedTrack(track.id)}
                className={`flex-shrink-0 w-64 p-4 rounded-xl border-2 transition-all cursor-pointer ${
                  selectedTrack === track.id
                    ? 'border-red-500 bg-red-900/30'
                    : 'border-gray-600 hover:border-red-400 bg-gray-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-white">{track.name}</h3>
                    <p className="text-sm text-gray-400 mb-2">
                      {AC_TRACK_MAP[track.id]?.country || getTrackCountryByName(track.id).country}
                    </p>
                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      <div className="flex items-center space-x-1">
                        <i className="ri-flag-line w-4 h-4 flex items-center justify-center"></i>
                        <span>{track.sessions}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <i className="ri-user-line w-4 h-4 flex items-center justify-center"></i>
                        <span>{track.drivers || 0}</span>
                      </div>
                    </div>
                  </div>
                  {selectedTrack === track.id && (
                    <div className="flex-shrink-0">
                      <div className="w-6 h-6 bg-red-500 rounded-lg flex items-center justify-center">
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
              className="text-red-400 hover:text-red-300 text-sm font-medium whitespace-nowrap cursor-pointer"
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
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  placeholder="Поиск по пилоту..."
                  className="w-full pl-10 pr-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                />
              </div>
            </div>

            {/* Машина */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Машина</label>
              <div className="relative">
                <select
                  value={filters.car}
                  onChange={(e) => handleFilterChange('car', e.target.value)}
                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 appearance-none pr-10"
                >
                  <option value="">Все машины</option>
                  {availableCars.map(carModel => (
                    <option key={carModel} value={carModel}>
                      {humanACCar(carModel)}
                    </option>
                  ))}
                </select>
                <i className="ri-arrow-down-s-line absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none"></i>
              </div>
            </div>

            {/* Период */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">За период</label>
              <div className="relative">
                <select
                  value={filters.dateRange}
                  onChange={(e) => handleFilterChange('dateRange', e.target.value)}
                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 appearance-none pr-10"
                >
                  <option value="">За все время</option>
                  <option value="today">За сегодня</option>
                  <option value="7days">За 7 дней</option>
                  <option value="30days">За 30 дней</option>
                  <option value="90days">За 90 дней</option>
                </select>
                <i className="ri-arrow-down-s-line absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none"></i>
              </div>
            </div>

            {/* Статистика */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2 invisible">&nbsp;</label>
              <div className="relative">
                <select disabled className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white pr-10 appearance-none cursor-default">
                  <option>{`Найдено записей — ${loading ? '...' : total}`}</option>
                </select>
                <i className="ri-check-line pointer-events-none opacity-0 absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4"></i>
              </div>
            </div>
          </div>
        </div>



        {/* Таблица лидеров */}
        <div className="bg-gray-800 rounded-xl shadow-2xl overflow-hidden border border-gray-700">
          <div className="px-6 py-4 bg-red-600 text-white">
            <h3 className="text-xl font-semibold flex items-center">
              <span>Таблица лидеров</span>
              {currentTrack && (
                <>
                  <span className="mx-3">{currentTrack.name}</span>
                  <span className="text-2xl">{getTrackCountryByName(currentTrack.id).flag}</span>
                </>
              )}
              {(filters.search || filters.car || filters.dateRange) && (
                <span className="ml-2 text-sm font-normal opacity-90">
                  (отфильтровано: {currentData.length})
                </span>
              )}
            </h3>
          </div>

          {loading ? (
            <div className="px-6 py-12 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mx-auto mb-4"></div>
              <p className="text-gray-400">Загрузка данных...</p>
            </div>
          ) : currentData.length > 0 ? (
            <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-700">
                  <tr>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Позиция</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Пилот</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Машина</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Время</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Гап до лидера</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Дата</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Сессия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {currentData.map((entry, index) => (
                    <tr key={index} className={`hover:bg-gray-700 ${entry.position === 1 ? 'bg-yellow-900/20' : ''}`}>
                      <td className="px-4 py-4 whitespace-nowrap text-center">
                        <div className="flex items-center justify-center">
                          {entry.position === 1 && <span className="text-xl mr-2">🏆</span>}
                          {entry.position === 2 && <span className="text-xl mr-2">🥈</span>}
                          {entry.position === 3 && <span className="text-xl mr-2">🥉</span>}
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
                        <div className="text-sm font-mono font-bold text-red-400">{entry.time}</div>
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
                          href={`/ac/race-history/${entry.sessionId}`}
                          className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded-md text-xs transition-colors whitespace-nowrap cursor-pointer inline-flex items-center space-x-1"
                        >
                          <i className="ri-external-link-line w-3 h-3 flex items-center justify-center"></i>
                          <span>Перейти</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Pagination */}
            <div className="px-6 py-4 bg-gray-800 border-t border-gray-700 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="text-sm text-gray-400">
                {total > 0 ? (
                  <span>
                    Показано {Math.min((page - 1) * limit + 1, total)}–{Math.min(page * limit, total)} из {total}
                  </span>
                ) : (
                  <span>Нет данных</span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <label className="text-sm text-gray-300">На странице</label>
                <div className="relative">
                  <select
                    value={limit}
                    onChange={(e) => { setPage(1); setLimit(Number(e.target.value)); }}
                    className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 appearance-none pr-8"
                  >
                  {[10, 25, 50, 100].map(v => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
                <i className="ri-arrow-down-s-line absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none"></i>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className={`px-3 py-1 rounded-md border ${page === 1 ? 'border-gray-700 text-gray-600' : 'border-gray-600 text-gray-200 hover:bg-gray-700'} cursor-pointer`}
                  >
                    Назад
                  </button>
                  <span className="text-sm text-gray-400">Стр. {page} из {Math.max(1, Math.ceil((total || 0) / (limit || 1)))}</span>
                  <button
                    onClick={() => setPage(p => (p * limit >= (total || 0) ? p : p + 1))}
                    disabled={page * limit >= (total || 0)}
                    className={`px-3 py-1 rounded-md border ${(page * limit >= (total || 0)) ? 'border-gray-700 text-gray-600' : 'border-gray-600 text-gray-200 hover:bg-gray-700'} cursor-pointer`}
                  >
                    Вперед
                  </button>
                </div>
              </div>
            </div>
            </>
          ) : (
            <div className="px-6 py-12 text-center">
              <i className="ri-search-line text-4xl text-gray-400 mb-4 w-16 h-16 flex items-center justify-center mx-auto"></i>
              <h3 className="text-lg font-medium text-white mb-2">Ничего не найдено</h3>
              <p className="text-gray-400 mb-4">Попробуйте изменить критерии поиска или выбрать другую трассу</p>
              <button
                onClick={clearFilters}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                Сбросить фильтры
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
