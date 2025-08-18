'use client';
import Link from 'next/link';
import Navigation from '../components/Navigation';
import { useMemo, useState } from 'react';

export default function Calendar() {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [filters, setFilters] = useState({
    simulator: '',
    eventType: '',
    division: ''
  });
  const [openEventId, setOpenEventId] = useState<number | null>(null);

  const months = [
    'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
  ];

  // Полный календарь 2025 (сжатые заголовки; описание в модальном окне)
  const rawEvents = [
    // Март
    { id: 101, title: 'РСКГ 2025 Туринг Дивизион А', date: '2025-03-10', time: '18:00', type: 'AC', eventType: 'РСКГ', division: 'Дивизион А', championship: 'AMSC - РСКГ 2025 Туринг Дивизион А AC', track: 'Сочи Автодром', description: 'Этап чемпионата РСКГ Дивизион А', participants: 20, status: 'completed' },
    { id: 102, title: 'РСКГ 2025 Туринг Дивизион Б', date: '2025-03-11', time: '18:00', type: 'AC', eventType: 'РСКГ', division: 'Дивизион Б', championship: 'AMSC - РСКГ 2025 Туринг Дивизион Б AC', track: 'Сочи Автодром', description: 'Этап чемпионата РСКГ Дивизион Б', participants: 30, status: 'completed' },
    // Апрель
    { id: 103, title: 'РСКГ 2025 Туринг Дивизион А', date: '2025-04-28', time: '18:00', type: 'AC', eventType: 'РСКГ', division: 'Дивизион А', championship: 'AMSC - РСКГ 2025 Туринг Дивизион А AC', track: 'Москов Рэйсвей', description: 'Этап чемпионата РСКГ Дивизион А', participants: 20, status: 'completed' },
    { id: 104, title: 'РСКГ 2025 Туринг Дивизион Б', date: '2025-04-29', time: '18:00', type: 'AC', eventType: 'РСКГ', division: 'Дивизион Б', championship: 'AMSC - РСКГ 2025 Туринг Дивизион Б AC', track: 'Москов Рэйсвей', description: 'Этап чемпионата РСКГ Дивизион Б', participants: 30, status: 'completed' },
    // Май
    { id: 105, title: 'GT3 2025', date: '2025-05-22', time: '18:00', type: 'ACC', eventType: 'Тайм Атака', division: null, championship: 'AMSC TIME ATTACK 2025 ACC', track: 'Brands Hatch', description: 'Индивидуальные заезды на лучшее время', participants: 100, status: 'completed' },
    // Июнь
    { id: 106, title: 'TIME ATTACK 2025', date: '2025-06-05', time: '18:00', type: 'ACC', eventType: 'Тайм Атака', division: null, championship: 'AMSC TIME ATTACK 2025 ACC', track: 'COTA', description: 'Индивидуальные заезды на лучшее время', participants: 100, status: 'completed' },
    { id: 107, title: 'РСКГ 2025 Туринг Дивизион Б', date: '2025-06-10', time: '18:00', type: 'AC', eventType: 'РСКГ', division: 'Дивизион Б', championship: 'AMSC - РСКГ 2025 Туринг Дивизион Б AC', track: 'Казань Ринг', description: 'Этап чемпионата РСКГ Дивизион Б', participants: 30, status: 'completed' },
    { id: 108, title: 'TIME ATTACK 2025', date: '2025-06-19', time: '18:00', type: 'ACC', eventType: 'Тайм Атака', division: null, championship: 'AMSC TIME ATTACK 2025 ACC', track: 'Imola', description: 'Индивидуальные заезды на лучшее время', participants: 100, status: 'completed' },
    { id: 109, title: 'GT3 2025', date: '2025-06-26', time: '18:00', type: 'ACC', eventType: 'GT3', division: null, championship: 'AMSC GT3 2025 ACC', track: 'Imola', description: 'Командный и индивидуальный чемпионат GT3', participants: 50, status: 'completed' },
    { id: 110, title: 'РСКГ 2025 Туринг Дивизион А', date: '2025-06-30', time: '18:00', type: 'AC', eventType: 'РСКГ', division: 'Дивизион А', championship: 'AMSC - РСКГ 2025 Туринг Дивизион А AC', track: 'Казань Ринг', description: 'Этап чемпионата РСКГ Дивизион А', participants: 20, status: 'completed' },
    // Июль
    { id: 111, title: 'TIME ATTACK 2025', date: '2025-07-03', time: '18:00', type: 'ACC', eventType: 'Тайм Атака', division: null, championship: 'AMSC TIME ATTACK 2025 ACC', track: 'Barcelona', description: 'Индивидуальные заезды на лучшее время', participants: 100, status: 'completed' },
    { id: 112, title: 'GT3 2025', date: '2025-07-10', time: '20:00', type: 'ACC', eventType: 'GT3', division: null, championship: 'AMSC GT3 2025 ACC', track: 'Barcelona', description: 'Командный и индивидуальный чемпионат GT3', participants: 50, status: 'completed' },
    { id: 113, title: 'TIME ATTACK 2025', date: '2025-07-17', time: '18:00', type: 'ACC', eventType: 'Тайм Атака', division: null, championship: 'AMSC TIME ATTACK 2025 ACC', track: 'Red Bull Ring', description: 'Индивидуальные заезды на лучшее время', participants: 100, status: 'completed' },
    { id: 114, title: 'TIME ATTACK 2025', date: '2025-07-31', time: '18:00', type: 'ACC', eventType: 'Тайм Атака', division: null, championship: 'AMSC TIME ATTACK 2025 ACC', track: 'Paul Ricard', description: 'Индивидуальные заезды на лучшее время', participants: 100, status: 'upcoming' },
    // Август
    { id: 115, title: 'GT3 2025', date: '2025-08-07', time: '20:00', type: 'ACC', eventType: 'GT3', division: null, championship: 'AMSC GT3 2025 ACC', track: 'Paul Ricard', description: 'Командный и индивидуальный чемпионат GT3', participants: 50, status: 'upcoming' },
    { id: 116, title: 'РСКГ 2025 Туринг Дивизион А', date: '2025-08-11', time: '18:00', type: 'AC', eventType: 'РСКГ', division: 'Дивизион А', championship: 'AMSC - РСКГ 2025 Туринг Дивизион А AC', track: 'Крепость Грозный', description: 'Этап чемпионата РСКГ Дивизион А', participants: 20, status: 'upcoming' },
    { id: 117, title: 'РСКГ 2025 Туринг Дивизион Б', date: '2025-08-12', time: '18:00', type: 'AC', eventType: 'РСКГ', division: 'Дивизион Б', championship: 'AMSC - РСКГ 2025 Туринг Дивизион Б AC', track: 'Крепость Грозный', description: 'Этап чемпионата РСКГ Дивизион Б', participants: 30, status: 'upcoming' },
    // Сентябрь
    { id: 118, title: 'TIME ATTACK 2025', date: '2025-09-04', time: '18:00', type: 'ACC', eventType: 'Тайм Атака', division: null, championship: 'AMSC TIME ATTACK 2025 ACC', track: 'Indianapolis', description: 'Индивидуальные заезды на лучшее время', participants: 100, status: 'upcoming' },
    { id: 119, title: 'GT3 2025', date: '2025-09-11', time: '20:00', type: 'ACC', eventType: 'GT3', division: null, championship: 'AMSC GT3 2025 ACC', track: 'COTA', description: 'Командный и индивидуальный чемпионат GT3', participants: 50, status: 'upcoming' },
    { id: 120, title: 'РСКГ 2025 Туринг Дивизион А', date: '2025-09-15', time: '18:00', type: 'AC', eventType: 'РСКГ', division: 'Дивизион А', championship: 'AMSC - РСКГ 2025 Туринг Дивизион А AC', track: 'НРинг', description: 'Этап чемпионата РСКГ Дивизион А', participants: 20, status: 'upcoming' },
    { id: 121, title: 'РСКГ 2025 Туринг Дивизион Б', date: '2025-09-16', time: '18:00', type: 'AC', eventType: 'РСКГ', division: 'Дивизион Б', championship: 'AMSC - РСКГ 2025 Туринг Дивизион Б AC', track: 'НРинг', description: 'Этап чемпионата РСКГ Дивизион Б', participants: 30, status: 'upcoming' },
    { id: 122, title: 'TIME ATTACK 2025', date: '2025-09-25', time: '18:00', type: 'ACC', eventType: 'Тайм Атака', division: null, championship: 'AMSC TIME ATTACK 2025 ACC', track: 'Suzuka', description: 'Индивидуальные заезды на лучшее время', participants: 100, status: 'upcoming' },
    // Октябрь
    { id: 123, title: 'GT3 2025', date: '2025-10-02', time: '20:00', type: 'ACC', eventType: 'GT3', division: null, championship: 'AMSC GT3 2025 ACC', track: 'Brands Hatch', description: 'Командный и индивидуальный чемпионат GT3', participants: 50, status: 'upcoming' },
    { id: 124, title: 'TIME ATTACK 2025', date: '2025-10-09', time: '18:00', type: 'ACC', eventType: 'Тайм Атака', division: null, championship: 'AMSC TIME ATTACK 2025 ACC', track: 'Spa-Francorchamps', description: 'Индивидуальные заезды на лучшее время', participants: 100, status: 'upcoming' },
    { id: 125, title: 'TIME ATTACK 2025', date: '2025-10-23', time: '18:00', type: 'ACC', eventType: 'Тайм Атака', division: null, championship: 'AMSC TIME ATTACK 2025 ACC', track: 'Monza', description: 'Индивидуальные заезды на лучшее время', participants: 100, status: 'upcoming' },
    { id: 126, title: 'GT3 2025', date: '2025-10-30', time: '20:00', type: 'ACC', eventType: 'GT3', division: null, championship: 'AMSC GT3 2025 ACC', track: 'Monza', description: 'Командный и индивидуальный чемпионат GT3', participants: 50, status: 'upcoming' },
    // Ноябрь
    { id: 127, title: 'GT3 2025', date: '2025-11-13', time: '20:00', type: 'ACC', eventType: 'GT3', division: null, championship: 'AMSC GT3 2025 ACC', track: 'Red Bull Ring', description: 'Командный и индивидуальный чемпионат GT3', participants: 50, status: 'upcoming' },
    { id: 128, title: 'РСКГ 2025 Туринг Дивизион А', date: '2025-11-17', time: '18:00', type: 'AC', eventType: 'РСКГ', division: 'Дивизион А', championship: 'AMSC - РСКГ 2025 Туринг Дивизион А AC', track: 'Смоленское Кольцо', description: 'Этап чемпионата РСКГ Дивизион А', participants: 20, status: 'upcoming' },
    { id: 129, title: 'РСКГ 2025 Туринг Дивизион Б', date: '2025-11-18', time: '18:00', type: 'AC', eventType: 'РСКГ', division: 'Дивизион Б', championship: 'AMSC - РСКГ 2025 Туринг Дивизион Б AC', track: 'Смоленское Кольцо', description: 'Этап чемпионата РСКГ Дивизион Б', participants: 30, status: 'upcoming' },
    // Декабрь
    { id: 130, title: 'GT3 2025', date: '2025-12-04', time: '20:00', type: 'ACC', eventType: 'GT3', division: null, championship: 'AMSC GT3 2025 ACC', track: 'Spa-Francorchamps', description: 'Командный и индивидуальный чемпионат GT3', participants: 50, status: 'upcoming' },
    { id: 131, title: 'РСКГ 2025 Туринг Дивизион А', date: '2025-12-15', time: '18:00', type: 'AC', eventType: 'РСКГ', division: 'Дивизион А', championship: 'AMSC - РСКГ 2025 Туринг Дивизион А AC', track: 'Игора Драйв', description: 'Этап чемпионата РСКГ Дивизион А', participants: 20, status: 'upcoming' }
  ];

  const events = useMemo(() => {
    const now = new Date();
    return rawEvents.map((e) => {
      const start = new Date(`${e.date}T${e.time}:00`);
      const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
      let status: 'upcoming' | 'live' | 'completed';
      if (now < start) status = 'upcoming';
      else if (now >= start && now <= end) status = 'live';
      else status = 'completed';
      return { ...e, status };
    });
  }, []);

  const SERIES_INFO: Record<string, { description: string; contacts?: string; channel?: string; prizes?: string; participants?: string }> = {
    'AMSC TIME ATTACK 2025 ACC': {
      description: 'Индивидуальные заезды на лучшее время по трассам сезона. Регистрация на каждый этап отдельно.',
      contacts: '@amsimclub_team',
      channel: 'https://yoklmnracing.ru/c/442',
      prizes: 'Кубки по итогу сезона',
      participants: 'До 100 на этап'
    },
    'AMSC GT3 2025 ACC': {
      description: 'Командный и индивидуальный чемпионат GT3.',
      contacts: '@amsimclub_team',
      channel: 'https://yoklmnracing.ru/c/396',
      prizes: 'Кубки и сертификаты на каждом этапе',
      participants: 'До 50'
    },
    'AMSC - РСКГ 2025 Туринг Дивизион А AC': {
      description: 'Серия туринговых гонок на платформе AC. Дивизион А.',
      contacts: '@amsimclub_team',
      channel: 'https://yoklmnracing.ru/c/403',
      prizes: 'Кубки, медали и сертификаты',
      participants: '20'
    },
    'AMSC - РСКГ 2025 Туринг Дивизион Б AC': {
      description: 'Серия туринговых гонок на платформе AC. Дивизион Б.',
      contacts: '@amsimclub_team',
      channel: 'https://yoklmnracing.ru/c/422',
      prizes: 'Медали',
      participants: '30'
    }
  };

  const getEventTypeColor = (type) => {
    switch (type) {
      case 'AC': return 'bg-red-900/30 text-red-400 border border-red-700';
      case 'ACC': return 'bg-blue-900/30 text-blue-400 border border-blue-700';
      default: return 'bg-gray-700/30 text-gray-400 border border-gray-600';
    }
  };

  const getEventTypeColorTag = (eventType) => {
    switch (eventType) {
      case 'Спринт': return 'bg-blue-900/30 text-blue-400 border border-blue-700';
      case 'Эндюренс': return 'bg-purple-900/30 text-purple-400 border border-purple-700';
      case 'Тайм Атака': return 'bg-orange-900/30 text-orange-400 border border-orange-700';
      default: return 'bg-gray-700/30 text-gray-400 border border-gray-600';
    }
  };

  const getDivisionColor = (division) => {
    switch (division) {
      case 'Дивизион А': return 'bg-yellow-900/30 text-yellow-400 border border-yellow-700';
      case 'Дивизион Б': return 'bg-amber-900/30 text-amber-400 border border-amber-700';
      default: return 'bg-gray-700/30 text-gray-400 border border-gray-600';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'upcoming': return 'text-blue-400';
      case 'completed': return 'text-gray-400';
      case 'live': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'upcoming': return 'Предстоящее';
      case 'completed': return 'Завершено';
      case 'live': return 'В эфире';
      default: return 'Неизвестно';
    }
  };

  // Apply filters
  const applyFilters = (eventsList) => {
    return eventsList.filter(event => {
      // Month/Year filter
      const eventDate = new Date(event.date);
      if (eventDate.getMonth() + 1 !== selectedMonth || eventDate.getFullYear() !== selectedYear) {
        return false;
      }

      // Simulator filter
      if (filters.simulator && event.type !== filters.simulator) return false;

      // Event type filter
      if (filters.eventType && event.eventType !== filters.eventType) return false;

      // Division filter
      if (filters.division) {
        if (filters.division === 'Без дивизиона' && event.division !== null) return false;
        if (filters.division !== 'Без дивизиона' && event.division !== filters.division) return false;
      }

      return true;
    });
  };

  const filteredEvents = applyFilters(events);
  const upcomingEvents = events.filter(e => e.status === 'upcoming').slice(0, 3);
  const openEvent = useMemo(() => events.find(e => e.id === openEventId) || null, [openEventId]);

  const clearFilters = () => {
    setFilters({
      simulator: '',
      eventType: '',
      division: ''
    });
  };

  const generateGoogleCalendarLink = (event) => {
    const startDate = new Date(`${event.date}T${event.time}:00`);
    const endDate = new Date(startDate.getTime() + 2 * 60 * 60 * 1000); // 2 часа

    const formatDate = (date) => {
      return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    };

    const details = [
      event.description || '',
      '',
      `Трасса: ${event.track}`,
      `Участников: ${event.participants}`,
      `Тип: ${event.eventType}`,
      `Чемпионат: ${event.championship}`,
      event.division ? `Дивизион: ${event.division}` : null,
    ].filter(Boolean).join('\n');

    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: event.title,
      dates: `${formatDate(startDate)}/${formatDate(endDate)}`,
      details,
      location: event.track
    });

    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  };

  function Body() {
  return (
    <div className="min-h-screen bg-gray-900">
      <Navigation />

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Заголовок */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Календарь событий</h1>
          <p className="text-gray-400">Все предстоящие гонки, турниры и мероприятия</p>
        </div>

        {/* Ближайшие события */}
        <div className="bg-gray-800 rounded-xl shadow-2xl p-6 mb-8 border border-gray-700">
          <h2 className="text-2xl font-semibold mb-6 text-white">Ближайшие события</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {upcomingEvents.map((event) => (
              <div 
                key={event.id} 
                className="border-2 border-purple-700 rounded-lg p-6 bg-purple-900/30 hover:shadow-2xl transition-shadow h-full flex flex-col overflow-hidden"
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex space-x-2">
                    <span className={`px-3 py-1 text-sm font-semibold rounded-lg inline-flex items-center justify-center text-center ${getEventTypeColor(event.type)}`}>
                      {event.type}
                    </span>
                    <span className={`px-2 py-1 text-xs font-semibold rounded-lg inline-flex items-center justify-center text-center ${getEventTypeColorTag(event.eventType)}`}>
                      {event.eventType}
                    </span>
                  </div>
                  <span className={`text-sm font-medium ${getStatusColor(event.status)}`}>
                    {getStatusText(event.status)}
                  </span>
                </div>
                
                {event.division && (
                  <div className="mb-3">
                    <span className={`px-2 py-1 text-xs font-semibold rounded-lg inline-flex items-center justify-center text-center ${getDivisionColor(event.division)}`}>
                      {event.division}
                    </span>
                  </div>
                )}
                
                <h3 className="font-bold text-lg mb-2 text-white">{event.title}</h3>
                <div className="space-y-2 text-sm text-gray-400 mb-4">
                  <div className="flex items-center">
                    <i className="ri-calendar-line mr-2 w-4 h-4 flex items-center justify-center"></i>
                    {event.date} в {event.time}
                  </div>
                  <div className="flex items-center">
                    <i className="ri-map-pin-line mr-2 w-4 h-4 flex items-center justify-center"></i>
                    {event.track}
                  </div>
                  <div className="flex items-center">
                    <i className="ri-user-line mr-2 w-4 h-4 flex items-center justify-center"></i>
                    {event.participants} участников
                  </div>
                  <div className="flex items-center">
                    <i className="ri-trophy-line mr-2 w-4 h-4 flex items-center justify-center"></i>
                    {event.championship}
                  </div>
                </div>
                <p className="text-sm text-gray-300 mb-4">{event.description}</p>
                <div className="mt-auto pt-4">
                {event.status === 'upcoming' && (
                    <div className="flex flex-col gap-2">
                  <a
                    href={generateGoogleCalendarLink(event)}
                    target="_blank"
                    rel="noopener noreferrer"
                        className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer inline-flex items-center justify-center space-x-1 w-full"
                      >
                        <i className="ri-calendar-event-line w-4 h-4"></i>
                        <span>В календарь</span>
                      </a>
                      <button
                        onClick={() => setOpenEventId(event.id)}
                        className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer inline-flex items-center justify-center space-x-1 border border-gray-600 w-full"
                      >
                        <i className="ri-information-line w-4 h-4"></i>
                        <span>Подробнее</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Фильтры */}
          <div className="lg:col-span-1">
            <div className="bg-gray-800 rounded-xl shadow-2xl p-6 sticky top-8 border border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-white">Фильтры</h3>
                <button
                  onClick={clearFilters}
                  className="text-purple-400 hover:text-purple-300 text-sm font-medium whitespace-nowrap cursor-pointer"
                >
                  Сбросить все
                </button>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Месяц</label>
                  <div className="relative">
                  <select 
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white pr-10 appearance-none"
                  >
                    {months.map((month, index) => (
                      <option key={index} value={index + 1} className="bg-gray-700">{month}</option>
                    ))}
                  </select>
                    <i className="ri-arrow-down-s-line pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 flex items-center justify-center"></i>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Год</label>
                  <div className="relative">
                  <select 
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white pr-10 appearance-none"
                  >
                    <option value={2024} className="bg-gray-700">2024</option>
                    <option value={2025} className="bg-gray-700">2025</option>
                  </select>
                    <i className="ri-arrow-down-s-line pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 flex items-center justify-center"></i>
                  </div>
                </div>

                {/* Симулятор */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Симулятор</label>
                  <div className="relative">
                  <select
                    value={filters.simulator}
                    onChange={(e) => setFilters({...filters, simulator: e.target.value})}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white pr-10 appearance-none"
                  >
                    <option value="" className="bg-gray-700">Все симуляторы</option>
                    <option value="AC" className="bg-gray-700">Assetto Corsa</option>
                    <option value="ACC" className="bg-gray-700">Assetto Corsa Competizione</option>
                  </select>
                    <i className="ri-arrow-down-s-line pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 flex items-center justify-center"></i>
                  </div>
                </div>

                {/* Тип события */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Тип события</label>
                  <div className="relative">
                  <select
                    value={filters.eventType}
                    onChange={(e) => setFilters({...filters, eventType: e.target.value})}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white pr-10 appearance-none"
                  >
                    <option value="" className="bg-gray-700">Все типы</option>
                    <option value="Спринт" className="bg-gray-700">Спринт</option>
                    <option value="Эндюренс" className="bg-gray-700">Эндюренс</option>
                    <option value="Тайм Атака" className="bg-gray-700">Тайм Атака</option>
                  </select>
                    <i className="ri-arrow-down-s-line pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 flex items-center justify-center"></i>
                  </div>
                </div>

                {/* Дивизион РСКГ */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Дивизион РСКГ</label>
                  <div className="relative">
                  <select
                    value={filters.division}
                    onChange={(e) => setFilters({...filters, division: e.target.value})}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white pr-10 appearance-none"
                  >
                    <option value="" className="bg-gray-700">Все дивизионы</option>
                    <option value="Дивизион А" className="bg-gray-700">Дивизион А</option>
                    <option value="Дивизион Б" className="bg-gray-700">Дивизион Б</option>
                    <option value="Без дивизиона" className="bg-gray-700">Без дивизиона</option>
                  </select>
                    <i className="ri-arrow-down-s-line pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 flex items-center justify-center"></i>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-gray-700">
                <h4 className="font-semibold mb-3 text-white">Статистика</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Всего событий:</span>
                    <span className="font-medium text-white">{events.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Найдено:</span>
                    <span className="font-medium text-purple-400">{filteredEvents.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">AC события:</span>
                    <span className="font-medium text-red-400">{events.filter(e => e.type === 'AC').length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">ACC события:</span>
                    <span className="font-medium text-green-400">{events.filter(e => e.type === 'ACC').length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">РСКГ события:</span>
                    <span className="font-medium text-yellow-400">{events.filter(e => e.championship === 'РСКГ').length}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Список событий */}
          <div className="lg:col-span-2">
            <div className="bg-gray-800 rounded-xl shadow-2xl overflow-hidden border border-gray-700">
              <div className="px-6 py-4 bg-purple-600 text-white">
                <h3 className="text-xl font-semibold">
                  События за {months[selectedMonth - 1]} {selectedYear}
                  {(filters.simulator || filters.eventType || filters.division) && ` (отфильтровано: ${filteredEvents.length})`}
                </h3>
              </div>
              
              {filteredEvents.length > 0 ? (
                <div className="divide-y divide-gray-700">
                  {filteredEvents.map((event) => (
                    <div key={event.id} className="p-6 hover:bg-gray-700 transition-colors">
                      <div className="flex flex-col md:flex-row md:items-center justify-between mb-3">
                        <div className="flex items-center space-x-3 mb-2 md:mb-0 flex-wrap gap-2">
                          <span className={`px-3 py-1 text-sm font-semibold rounded-lg ${getEventTypeColor(event.type)}`}>
                            {event.type}
                          </span>
                          <span className={`px-2 py-1 text-xs font-semibold rounded-lg ${getEventTypeColorTag(event.eventType)}`}>
                            {event.eventType}
                          </span>
                          {event.division && (
                            <span className={`px-2 py-1 text-xs font-semibold rounded-lg ${getDivisionColor(event.division)}`}>
                              {event.division}
                            </span>
                          )}
                          <h4 className="font-bold text-lg text-white">{event.title}</h4>
                        </div>
                        <span className={`text-sm font-medium ${getStatusColor(event.status)}`}>
                          {getStatusText(event.status)}
                        </span>
                      </div>
                      
                      <div className="grid md:grid-cols-4 gap-4 mb-3">
                        <div className="flex items-center text-sm text-gray-400">
                          <i className="ri-calendar-line mr-2 w-4 h-4 flex items-center justify-center"></i>
                          {event.date} в {event.time}
                        </div>
                        <div className="flex items-center text-sm text-gray-400">
                          <i className="ri-map-pin-line mr-2 w-4 h-4 flex items-center justify-center"></i>
                          {event.track}
                        </div>
                        <div className="flex items-center text-sm text-gray-400">
                          <i className="ri-user-line mr-2 w-4 h-4 flex items-center justify-center"></i>
                          {event.participants} участников
                        </div>
                        <div className="flex items-center text-sm text-gray-400">
                          <i className="ri-trophy-line mr-2 w-4 h-4 flex items-center justify-center"></i>
                          {event.championship}
                        </div>
                      </div>
                      
                      <p className="text-gray-300 mb-4">{event.description}</p>
                      
                      {event.status === 'upcoming' && (
                        <div className="flex flex-col gap-2">
                        <a
                          href={generateGoogleCalendarLink(event)}
                          target="_blank"
                          rel="noopener noreferrer"
                            className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer inline-flex items-center justify-center space-x-1 w-full"
                          >
                            <i className="ri-calendar-event-line w-4 h-4"></i>
                            <span>В календарь</span>
                          </a>
                          <button
                            onClick={() => setOpenEventId(event.id)}
                            className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer inline-flex items-center justify-center space-x-1 border border-gray-600 w-full"
                          >
                            <i className="ri-information-line w-4 h-4"></i>
                            <span>Подробнее</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="px-6 py-12 text-center">
                  <i className="ri-calendar-line text-4xl text-gray-400 mb-4 w-16 h-16 flex items-center justify-center mx-auto"></i>
                  <h3 className="text-lg font-medium text-white mb-2">Нет событий</h3>
                  <p className="text-gray-400 mb-4">
                    {(filters.simulator || filters.eventType || filters.division) 
                      ? 'Попробуйте изменить фильтры или выбрать другой месяц'
                      : 'В выбранном месяце нет запланированных событий'
                    }
                  </p>
                  {(filters.simulator || filters.eventType || filters.division) && (
                    <button
                      onClick={clearFilters}
                      className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Сбросить фильтры
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Подробности */}
      {openEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/70" onClick={() => setOpenEventId(null)}></div>
          <div className="relative bg-gray-800 border border-gray-700 rounded-xl shadow-2xl max-w-2xl w-full mx-4 p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-2xl font-bold text-white mb-1">{openEvent.title}</h3>
                <div className="text-gray-400 text-sm">{openEvent.championship}</div>
              </div>
              <button onClick={() => setOpenEventId(null)} className="text-gray-400 hover:text-white cursor-pointer">
                <i className="ri-close-line text-2xl"></i>
              </button>
            </div>
            <div className="grid md:grid-cols-2 gap-4 mb-4">
              <div className="space-y-2 text-sm text-gray-300">
                <div className="flex items-center gap-2"><i className="ri-calendar-2-line"></i><span>{openEvent.date} в {openEvent.time}</span></div>
                <div className="flex items-center gap-2"><i className="ri-map-pin-line"></i><span>{openEvent.track}</span></div>
                <div className="flex items-center gap-2"><i className="ri-user-line"></i><span>{openEvent.participants} участников</span></div>
                <div className="flex items-center gap-2"><i className="ri-trophy-line"></i><span>{openEvent.type} • {openEvent.eventType}</span></div>
              </div>
              <div className="space-y-2 text-sm text-gray-300">
                <div>{SERIES_INFO[openEvent.championship]?.description}</div>
                {SERIES_INFO[openEvent.championship]?.contacts && (
                  <div className="flex items-center gap-2"><i className="ri-contacts-book-2-line"></i><span>Контакты: <a href={`https://t.me/${SERIES_INFO[openEvent.championship]?.contacts.replace('@', '')}`} target="_blank" className="text-blue-400 hover:text-blue-300">{SERIES_INFO[openEvent.championship]?.contacts}</a></span></div>
                )}
                {SERIES_INFO[openEvent.championship]?.channel && (
                  <div className="flex items-center gap-2"><i className="ri-external-link-line"></i><a href={SERIES_INFO[openEvent.championship]?.channel} target="_blank" className="text-blue-400 hover:text-blue-300">Страница чемпионата</a></div>
                )}
                {SERIES_INFO[openEvent.championship]?.prizes && (
                  <div className="flex items-center gap-2"><i className="ri-medal-line"></i><span>{SERIES_INFO[openEvent.championship]?.prizes}</span></div>
                )}
              </div>
            </div>
            <div className="mb-4">
              <h4 className="text-white font-semibold mb-2">Все этапы серии</h4>
              <div className="max-h-60 overflow-auto rounded-lg border border-gray-700">
                {(events.filter(e => e.championship === openEvent.championship).sort((a,b) => a.date.localeCompare(b.date))).map(ep => (
                  <div key={ep.id} className="flex items-center justify-between px-3 py-2 text-sm border-b border-gray-700 last:border-0">
                    <div className="text-gray-300 flex items-center gap-2"><i className="ri-calendar-event-line"></i><span>{ep.date} • {ep.track}</span></div>
                    <div className="text-gray-400">{ep.time}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <a href={generateGoogleCalendarLink(openEvent)} target="_blank" rel="noopener noreferrer" className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-sm inline-flex items-center gap-2 cursor-pointer">
                <i className="ri-google-line"></i>В календарь
              </a>
              <button onClick={() => setOpenEventId(null)} className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-2 rounded-lg text-sm cursor-pointer">Закрыть</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
  }
  return <Body />;
}
