
'use client';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { fetchACSessions, fetchACFilters, humanACTrack, humanACCar, acSessionTypeName, formatDate, type ACSessionItem, type ACFilters } from '@/app/lib/api';
import Navigation from '../../components/Navigation';

export default function ACRaceHistory() {
  const [sessions, setSessions] = useState<ACSessionItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState({
    search: '',
    track_name: '',
    session_type: '',
    car_model: '',
    date_range: ''
  });
  const [availableFilters, setAvailableFilters] = useState<ACFilters | null>(null);

  const itemsPerPage = 20;

  useEffect(() => {
    loadSessions();
  }, [currentPage, filters]);

  useEffect(() => {
    loadFilters();
  }, []);

  const loadFilters = async () => {
    try {
      const filters = await fetchACFilters();
      setAvailableFilters(filters);
    } catch (error) {
      console.error('Error loading filters:', error);
    }
  };

  const loadSessions = async () => {
    setLoading(true);
    try {
      const offset = (currentPage - 1) * itemsPerPage;
      
      // Подготавливаем параметры
      const params: any = {
        limit: itemsPerPage,
        offset,
      };

      if (filters.search) params.search = filters.search;
      if (filters.track_name) params.track_name = filters.track_name;
      if (filters.session_type) params.session_type = filters.session_type;
      if (filters.car_model) params.car_model = filters.car_model;
      
      // Обработка диапазона дат
      if (filters.date_range) {
        const today = new Date();
        const todayStr = today.toISOString().split('T')[0];
        
        switch (filters.date_range) {
          case 'today':
            params.date_from = todayStr;
            params.date_to = todayStr;
            break;
          case 'week':
            const weekAgo = new Date(today);
            weekAgo.setDate(weekAgo.getDate() - 7);
            params.date_from = weekAgo.toISOString().split('T')[0];
            params.date_to = todayStr;
            break;
          case 'month':
            const monthAgo = new Date(today);
            monthAgo.setMonth(monthAgo.getMonth() - 1);
            params.date_from = monthAgo.toISOString().split('T')[0];
            params.date_to = todayStr;
            break;
        }
      }

      const result = await fetchACSessions(params);
      setSessions(result.items || []);
      setTotal(result.total || 0);
    } catch (error) {
      console.error('Error loading sessions:', error);
      setSessions([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1); // Reset to first page when filtering
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      track_name: '',
      session_type: '',
      car_model: '',
      date_range: ''
    });
    setCurrentPage(1);
  };

  const getSessionTypeColor = (type: string) => {
    switch (type) {
      case 'RACE': return 'bg-red-900/30 text-red-400 border border-red-700';
      case 'QUALIFY': return 'bg-yellow-900/30 text-yellow-400 border border-yellow-700';
      case 'PRACTICE': return 'bg-blue-900/30 text-blue-400 border border-blue-700';
      default: return 'bg-gray-700/30 text-gray-400 border border-gray-600';
    }
  };

  const totalPages = Math.ceil(total / itemsPerPage);

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Навигация */}
      <Navigation />

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Заголовок */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">История заездов Assetto Corsa</h1>
          <p className="text-gray-400">Все проведённые сессии и их результаты</p>
        </div>

        {/* Фильтры */}
        <div className="bg-gray-800 rounded-xl shadow-2xl p-6 mb-8 border border-gray-700">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-white">Фильтры поиска</h3>
            <button
              onClick={clearFilters}
              className="text-red-400 hover:text-red-300 text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              Сбросить все
            </button>
          </div>

          <div className="flex flex-wrap items-end gap-6 justify-between">
            {/* Поиск */}
            <div className="flex-1 min-w-56 max-w-72">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Поиск по пилоту / машине / ID
              </label>
              <div className="relative">
                <i className="ri-search-line absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 flex items-center justify-center"></i>
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  placeholder="Поиск по пилоту, машине..."
                  className="w-full pl-10 pr-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                />
              </div>
            </div>

            {/* Трасса */}
            <div className="flex-1 min-w-44 max-w-52">
              <label className="block text-sm font-medium text-gray-300 mb-2">Трасса</label>
              <div className="relative">
                <select
                  value={filters.track_name}
                  onChange={(e) => handleFilterChange('track_name', e.target.value)}
                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 appearance-none pr-10"
                >
                  <option value="">Все трассы</option>
                  {availableFilters?.tracks.map(track => (
                    <option key={track.id} value={track.id}>{humanACTrack(track.id)}</option>
                  ))}
                </select>
                <i className="ri-arrow-down-s-line absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none"></i>
              </div>
            </div>

            {/* Тип сессии */}
            <div className="flex-1 min-w-36 max-w-44">
              <label className="block text-sm font-medium text-gray-300 mb-2">Тип сессии</label>
              <div className="relative">
                <select
                  value={filters.session_type}
                  onChange={(e) => handleFilterChange('session_type', e.target.value)}
                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 appearance-none pr-10"
                >
                  <option value="">Все типы</option>
                  {availableFilters?.session_types.map(type => (
                    <option key={type} value={type}>{acSessionTypeName(type)}</option>
                  ))}
                </select>
                <i className="ri-arrow-down-s-line absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none"></i>
              </div>
            </div>

            {/* Автомобиль */}
            <div className="flex-1 min-w-40 max-w-48">
              <label className="block text-sm font-medium text-gray-300 mb-2">Автомобиль</label>
              <div className="relative">
                <select
                  value={filters.car_model}
                  onChange={(e) => handleFilterChange('car_model', e.target.value)}
                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 appearance-none pr-10"
                >
                  <option value="">Все авто</option>
                  {availableFilters?.car_models.map(car => (
                    <option key={car} value={car}>{humanACCar(car)}</option>
                  ))}
                </select>
                <i className="ri-arrow-down-s-line absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none"></i>
              </div>
            </div>

            {/* Дата */}
            <div className="flex-1 min-w-32 max-w-40">
              <label className="block text-sm font-medium text-gray-300 mb-2">Дата</label>
              <div className="relative">
                <select
                  value={filters.date_range}
                  onChange={(e) => handleFilterChange('date_range', e.target.value)}
                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 appearance-none pr-10"
                >
                  <option value="">Все даты</option>
                  <option value="today">За сегодня</option>
                  <option value="week">За неделю</option>
                  <option value="month">За месяц</option>
                </select>
                <i className="ri-arrow-down-s-line absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none"></i>
              </div>
            </div>

            {/* Статистика - такой же высоты как фильтры */}
            <div className="min-w-36">
              <label className="block text-sm font-medium text-gray-300 mb-2">Найдено сессий</label>
              <div className="bg-red-900/30 px-4 py-3 rounded-lg border border-red-700 h-12 flex items-center justify-center">
                <div className="text-xl font-bold text-red-400">{total}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Таблица истории */}
        <div className="bg-gray-800 rounded-xl shadow-2xl overflow-hidden border border-gray-700">
          <div className="px-6 py-4 bg-red-600 text-white">
            <h3 className="text-xl font-semibold">
              История заездов AC {total > 0 && `(${total} сессий)`}
            </h3>
          </div>
          
          {loading ? (
            <div className="px-6 py-12 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mx-auto mb-4"></div>
              <p className="text-gray-400">Загрузка сессий...</p>
            </div>
          ) : sessions.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full table-fixed">
                <thead className="bg-gray-700">
                  <tr>
                    <th className="w-12 px-2 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">№</th>
                    <th className="w-48 px-3 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Событие</th>
                    <th className="w-40 px-3 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Трасса</th>
                    <th className="w-24 px-2 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Тип</th>
                    <th className="w-24 px-2 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Дата</th>
                    <th className="w-16 px-2 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Игроки</th>
                    <th className="w-32 px-3 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Лучший круг</th>
                    <th className="w-16 px-2 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {sessions.map((session, index) => (
                    <tr key={session.session_id} className="hover:bg-gray-700">
                      <td className="px-2 py-3 text-center">
                        <div className="text-sm font-bold text-white">{(currentPage - 1) * itemsPerPage + index + 1}</div>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <div className="text-xs text-gray-300 truncate" title={session.event_name || 'Тестовая сессия'}>
                          {session.event_name || 'Тестовая сессия'}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <div className="text-xs text-white truncate">{humanACTrack(session.track_name)}</div>
                      </td>
                      <td className="px-2 py-3 text-center">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-lg ${getSessionTypeColor(session.session_type)}`}>
                          {session.session_type === 'RACE' ? 'Race' : session.session_type === 'QUALIFY' ? 'Qualify' : 'Practice'}
                        </span>
                      </td>
                      <td className="px-2 py-3 text-center">
                        <div className="text-xs text-gray-400">
                          {new Date(session.date).toLocaleDateString('ru-RU', { 
                            day: '2-digit', 
                            month: '2-digit',
                            year: '2-digit'
                          })}
                          <br />
                          {new Date(session.date).toLocaleTimeString('ru-RU', { 
                            hour: '2-digit', 
                            minute: '2-digit'
                          })}
                        </div>
                      </td>
                      <td className="px-2 py-3 text-center">
                        <div className="text-sm text-gray-300">{session.participants}</div>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <div className="text-xs text-yellow-400">
                          {session.best_lap_ms ? `${(session.best_lap_ms / 1000 / 60).toFixed(0)}:${((session.best_lap_ms / 1000) % 60).toFixed(3).padStart(6, '0')}` : '-'}
                        </div>
                        <div className="text-xs text-gray-500 truncate" title={session.best_lap_driver || ''}>
                          {session.best_lap_driver || ''}
                        </div>
                      </td>
                      <td className="px-2 py-3 text-center">
                        <Link
                          href={`/ac/race-history/${session.session_id}`}
                          className="inline-flex items-center justify-center w-8 h-8 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                          title="Подробности сессии"
                        >
                          <i className="ri-eye-line text-sm"></i>
                        </Link>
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
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                Сбросить фильтры
              </button>
            </div>
          )}
        </div>

        {/* Пагинация */}
        {totalPages > 1 && (
          <div className="bg-gray-800 rounded-xl shadow-2xl p-6 mt-8 border border-gray-700">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-400">
                Страница {currentPage} из {totalPages} (всего {total} сессий)
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-2 bg-gray-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-600 transition-colors"
                >
                  <i className="ri-arrow-left-line"></i>
                </button>
                
                {/* Номера страниц */}
                {(() => {
                  const pages = [];
                  const startPage = Math.max(1, currentPage - 2);
                  const endPage = Math.min(totalPages, startPage + 4);
                  
                  for (let i = startPage; i <= endPage; i++) {
                    pages.push(
                      <button
                        key={`page-${i}`}
                        onClick={() => setCurrentPage(i)}
                        className={`px-3 py-2 rounded-lg transition-colors ${
                          i === currentPage
                            ? 'bg-red-600 text-white'
                            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                        }`}
                      >
                        {i}
                      </button>
                    );
                  }
                  return pages;
                })()}
                
                <button
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-2 bg-gray-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-600 transition-colors"
                >
                  <i className="ri-arrow-right-line"></i>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

