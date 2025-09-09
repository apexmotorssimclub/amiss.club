
'use client';
import Link from 'next/link';
import { useState, useEffect, useMemo } from 'react';
import Navigation from './components/Navigation';

export default function Home() {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  // События из календаря (копируем из calendar/page.tsx)
  const rawEvents = [
    { id: 114, title: 'TIME ATTACK 2025', date: '2025-07-31', time: '18:00', type: 'ACC', eventType: 'Тайм Атака', division: null, championship: 'AMSC TIME ATTACK 2025 ACC', track: 'Paul Ricard', description: 'Индивидуальные заезды на лучшее время', participants: 100 },
    { id: 115, title: 'GT3 2025', date: '2025-08-07', time: '20:00', type: 'ACC', eventType: 'GT3', division: null, championship: 'AMSC GT3 2025 ACC', track: 'Paul Ricard', description: 'Командный и индивидуальный чемпионат GT3', participants: 50 },
    { id: 116, title: 'РСКГ 2025 Туринг Дивизион А', date: '2025-08-11', time: '18:00', type: 'AC', eventType: 'РСКГ', division: 'Дивизион А', championship: 'AMSC - РСКГ 2025 Туринг Дивизион А AC', track: 'Крепость Грозный', description: 'Этап чемпионата РСКГ Дивизион А', participants: 20 },
    { id: 117, title: 'РСКГ 2025 Туринг Дивизион Б', date: '2025-08-12', time: '18:00', type: 'AC', eventType: 'РСКГ', division: 'Дивизион Б', championship: 'AMSC - РСКГ 2025 Туринг Дивизион Б AC', track: 'Крепость Грозный', description: 'Этап чемпионата РСКГ Дивизион Б', participants: 30 },
    { id: 118, title: 'TIME ATTACK 2025', date: '2025-09-04', time: '18:00', type: 'ACC', eventType: 'Тайм Атака', division: null, championship: 'AMSC TIME ATTACK 2025 ACC', track: 'Indianapolis', description: 'Индивидуальные заезды на лучшее время', participants: 100 },
    { id: 119, title: 'GT3 2025', date: '2025-09-11', time: '20:00', type: 'ACC', eventType: 'GT3', division: null, championship: 'AMSC GT3 2025 ACC', track: 'COTA', description: 'Командный и индивидуальный чемпионат GT3', participants: 50 },
    { id: 120, title: 'РСКГ 2025 Туринг Дивизион А', date: '2025-09-15', time: '18:00', type: 'AC', eventType: 'РСКГ', division: 'Дивизион А', championship: 'AMSC - РСКГ 2025 Туринг Дивизион А AC', track: 'НРинг', description: 'Этап чемпионата РСКГ Дивизион А', participants: 20 },
    { id: 121, title: 'РСКГ 2025 Туринг Дивизион Б', date: '2025-09-16', time: '18:00', type: 'AC', eventType: 'РСКГ', division: 'Дивизион Б', championship: 'AMSC - РСКГ 2025 Туринг Дивизион Б AC', track: 'НРинг', description: 'Этап чемпионата РСКГ Дивизион Б', participants: 30 },
    { id: 122, title: 'TIME ATTACK 2025', date: '2025-09-25', time: '18:00', type: 'ACC', eventType: 'Тайм Атака', division: null, championship: 'AMSC TIME ATTACK 2025 ACC', track: 'Suzuka', description: 'Индивидуальные заезды на лучшее время', participants: 100 },
    { id: 123, title: 'GT3 2025', date: '2025-10-02', time: '20:00', type: 'ACC', eventType: 'GT3', division: null, championship: 'AMSC GT3 2025 ACC', track: 'Brands Hatch', description: 'Командный и индивидуальный чемпионат GT3', participants: 50 },
    { id: 124, title: 'TIME ATTACK 2025', date: '2025-10-09', time: '18:00', type: 'ACC', eventType: 'Тайм Атака', division: null, championship: 'AMSC TIME ATTACK 2025 ACC', track: 'Spa-Francorchamps', description: 'Индивидуальные заезды на лучшее время', participants: 100 },
    { id: 125, title: 'TIME ATTACK 2025', date: '2025-10-23', time: '18:00', type: 'ACC', eventType: 'Тайм Атака', division: null, championship: 'AMSC TIME ATTACK 2025 ACC', track: 'Monza', description: 'Индивидуальные заезды на лучшее время', participants: 100 },
    { id: 126, title: 'GT3 2025', date: '2025-10-30', time: '20:00', type: 'ACC', eventType: 'GT3', division: null, championship: 'AMSC GT3 2025 ACC', track: 'Monza', description: 'Командный и индивидуальный чемпионат GT3', participants: 50 },
    { id: 127, title: 'GT3 2025', date: '2025-11-13', time: '20:00', type: 'ACC', eventType: 'GT3', division: null, championship: 'AMSC GT3 2025 ACC', track: 'Red Bull Ring', description: 'Командный и индивидуальный чемпионат GT3', participants: 50 },
    { id: 128, title: 'РСКГ 2025 Туринг Дивизион А', date: '2025-11-17', time: '18:00', type: 'AC', eventType: 'РСКГ', division: 'Дивизион А', championship: 'AMSC - РСКГ 2025 Туринг Дивизион А AC', track: 'Смоленское Кольцо', description: 'Этап чемпионата РСКГ Дивизион А', participants: 20 },
    { id: 129, title: 'РСКГ 2025 Туринг Дивизион Б', date: '2025-11-18', time: '18:00', type: 'AC', eventType: 'РСКГ', division: 'Дивизион Б', championship: 'AMSC - РСКГ 2025 Туринг Дивизион Б AC', track: 'Смоленское Кольцо', description: 'Этап чемпионата РСКГ Дивизион Б', participants: 30 },
    { id: 130, title: 'GT3 2025', date: '2025-12-04', time: '20:00', type: 'ACC', eventType: 'GT3', division: null, championship: 'AMSC GT3 2025 ACC', track: 'Spa-Francorchamps', description: 'Командный и индивидуальный чемпионат GT3', participants: 50 },
    { id: 131, title: 'РСКГ 2025 Туринг Дивизион А', date: '2025-12-15', time: '18:00', type: 'AC', eventType: 'РСКГ', division: 'Дивизион А', championship: 'AMSC - РСКГ 2025 Туринг Дивизион А AC', track: 'Игора Драйв', description: 'Этап чемпионата РСКГ Дивизион А', participants: 20 }
  ];

  // Найти ближайшее предстоящее событие
  const nextEvent = useMemo(() => {
    const now = new Date();
    const upcomingEvents = rawEvents
      .map(e => ({
        ...e,
        dateTime: new Date(`${e.date}T${e.time}:00`)
      }))
      .filter(e => e.dateTime > now)
      .sort((a, b) => a.dateTime.getTime() - b.dateTime.getTime());
    
    if (upcomingEvents.length > 0) {
      const event = upcomingEvents[0];
      return {
        name: event.title,
        date: event.dateTime.toISOString(),
        track: event.track,
        description: event.description,
        type: event.type,
        eventType: event.eventType,
        division: event.division,
      };
    } else {
      // Если нет предстоящих событий, показываем заглушку
      return {
        name: 'Нет запланированных событий',
        date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // завтра
        track: 'Следите за обновлениями',
        description: 'Скоро появятся новые события',
        type: null,
        eventType: null,
        division: null,
      };
    }
  }, []);

  useEffect(() => {
    // Функция расчёта оставшегося времени с базовой обработкой ошибок
    const calculateTimeLeft = () => {
      try {
        const now = Date.now();
        const eventTime = new Date(nextEvent.date).getTime();

        // Если дата некорректна, выходим без обновления состояния
        if (Number.isNaN(eventTime)) {
          console.error('Invalid event date:', nextEvent.date);
          return;
        }

        const difference = eventTime - now;

        if (difference > 0) {
          const days = Math.floor(difference / (1000 * 60 * 60 * 24));
          const hours = Math.floor(
            (difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
          );
          const minutes = Math.floor(
            (difference % (1000 * 60 * 60)) / (1000 * 60)
          );
          const seconds = Math.floor((difference % (1000 * 60)) / 1000);

          setTimeLeft({ days, hours, minutes, seconds });
        } else {
          // Событие уже прошло – обнуляем таймер
          setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        }
      } catch (e) {
        console.error('Error calculating time left:', e);
      }
    };

    // Запускаем сразу, чтобы не ждать первую секунду
    calculateTimeLeft();

    const timer = setInterval(calculateTimeLeft, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-gray-900">
      <Navigation />

      {/* Hero секция с футуристическим дизайном */}
      <div className="relative min-h-screen flex items-center justify-center overflow-hidden">
        {/* Анимированный фон */}
        <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-gray-800 to-black">
          {/* NOTE: The complex data‑URL pattern caused a JSX parsing error.
              It has been replaced with a template literal so the inner
              double quotes are correctly interpreted by JSX. */}
          <div
            className={`absolute inset-0 bg-[url(\\\'data:image/svg+xml,%3Csvg width="60" height="60" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg"%3E%3Cg fill="none" fill-rule="evenodd"%3E%3Cg fill="%23ffffff" fill-opacity="0.02"%3E%3Cpath d="M30 30l15-15v30l-15-15z"/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\\\')] opacity-20`}
          ></div>
        </div>

        {/* Градиентные орбы */}
        <div className="absolute top-20 left-20 w-72 h-72 bg-red-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute top-1/2 left-1/2 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl animate-pulse transform -translate-x-1/2 -translate-y-1/2"></div>

        <div className="relative z-10 text-center text-white max-w-6xl px-4">
          <div className="mb-8">
            <h1 className="text-7xl md:text-8xl font-bold mb-6 bg-gradient-to-r from-white via-gray-300 to-gray-500 bg-clip-text text-transparent">
              AMSC
            </h1>
            <p className="text-2xl md:text-3xl mb-4 text-gray-300">Apex Motors Sim Club</p>
            <p className="text-lg md:text-xl text-gray-400 max-w-2xl mx-auto">
              Симрейс-сообщество с динамичными чемпионатами, живыми трансляциями и сильной конкуренцией в Assetto Corsa и ACC
            </p>
          </div>

          {/* Следующее событие */}
          <div className="bg-gray-800/80 backdrop-blur-xl rounded-2xl p-8 mb-12 border border-gray-700 shadow-2xl">
            <h2 className="text-2xl font-semibold mb-4 text-gray-200">Следующее событие</h2>
            
            {/* Бейдж симулятора */}
            {nextEvent.type && (
              <div className="flex items-center justify-center mb-6">
                <span className={`px-6 py-3 text-lg font-semibold rounded-lg ${
                  nextEvent.type === 'AC' 
                    ? 'bg-red-900/30 text-red-400 border border-red-700' 
                    : 'bg-blue-900/30 text-blue-400 border border-blue-700'
                }`}>
                  {nextEvent.type === 'AC' ? 'Assetto Corsa' : 'Assetto Corsa Competizione'}
                </span>
              </div>
            )}
            
            <h3 className="text-4xl font-bold mb-2 bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">
              {nextEvent.name}
            </h3>
            <p className="text-xl mb-6 text-gray-300">{nextEvent.track}</p>

            {/* Обратный отсчет */}
            <div className="grid grid-cols-4 gap-4 max-w-md mx-auto">
              <div className="bg-gray-700/50 rounded-lg p-4 border border-gray-600">
                <div className="text-3xl font-bold text-white">{timeLeft.days}</div>
                <div className="text-sm text-gray-400">дней</div>
              </div>
              <div className="bg-gray-700/50 rounded-lg p-4 border border-gray-600">
                <div className="text-3xl font-bold text-white">{timeLeft.hours}</div>
                <div className="text-sm text-gray-400">часов</div>
              </div>
              <div className="bg-gray-700/50 rounded-lg p-4 border border-gray-600">
                <div className="text-3xl font-bold text-white">{timeLeft.minutes}</div>
                <div className="text-sm text-gray-400">минут</div>
              </div>
              <div className="bg-gray-700/50 rounded-lg p-4 border border-gray-600">
                <div className="text-3xl font-bold text-white">{timeLeft.seconds}</div>
                <div className="text-sm text-gray-400">секунд</div>
              </div>
            </div>
            
            {/* Кнопка в стиле часов */}
            <div className="mt-6 text-center">
              <Link
                href="/calendar"
                className="inline-flex items-center justify-center space-x-2 bg-gray-700/50 hover:bg-purple-600/80 text-white px-6 py-3 rounded-lg border border-gray-600 hover:border-purple-500 transition-all duration-300 cursor-pointer text-sm font-medium"
              >
                <i className="ri-calendar-event-line w-4 h-4"></i>
                <span>Подробности</span>
              </Link>
            </div>
          </div>

          {/* Быстрые ссылки */}
          <div className="flex flex-wrap justify-center gap-4 mb-16">
            <Link
              href="/ac/live-timing"
              className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white px-8 py-4 rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 hover:shadow-2xl whitespace-nowrap cursor-pointer"
            >
              AC Лайв Тайминг
            </Link>
            <Link
              href="/acc/leaderboard"
              className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white px-8 py-4 rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 hover:shadow-2xl whitespace-nowrap cursor-pointer"
            >
              ACC Лидерборд
            </Link>
            <Link
              href="/calendar"
              className="bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 text-white px-8 py-4 rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 hover:shadow-2xl whitespace-nowrap cursor-pointer"
            >
              Календарь событий
            </Link>
          </div>
        </div>
      </div>

      {/* Основные разделы с темным дизайном */}
      <div className="max-w-7xl mx-auto px-4 py-20">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-white mb-4">Игровые платформы</h2>
          <p className="text-xl text-gray-400">Выберите свою симуляцию для анализа результатов</p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 mb-20">
          <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl shadow-2xl p-8 hover:shadow-red-500/20 transition-all duration-500 border border-gray-700 group hover:border-red-500/50">
            <div className="w-16 h-16 bg-gradient-to-r from-red-600 to-red-700 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <i className="ri-speed-line text-2xl text-white w-8 h-8 flex items-center justify-center"></i>
            </div>
            <h3 className="text-2xl font-bold mb-4 text-white">Assetto Corsa</h3>
            <p className="text-gray-400 mb-6 leading-relaxed">
              Профессиональный лайв тайминг, детальные лидерборды и полная история всех заездов в классическом AC
            </p>
            <div className="space-y-3">
              <Link href="/ac/live-timing" className="block text-red-400 hover:text-red-300 font-medium transition-colors group/link">
                <div className="flex items-center space-x-2">
                  <i className="ri-play-circle-line w-4 h-4 flex items-center justify-center group-hover/link:scale-110 transition-transform"></i>
                  <span>Лайв Тайминг</span>
                </div>
              </Link>
              <Link href="/ac/leaderboard" className="block text-red-400 hover:text-red-300 font-medium transition-colors group/link">
                <div className="flex items-center space-x-2">
                  <i className="ri-trophy-line w-4 h-4 flex items-center justify-center group-hover/link:scale-110 transition-transform"></i>
                  <span>Лидерборд</span>
                </div>
              </Link>
              <Link href="/ac/race-history" className="block text-red-400 hover:text-red-300 font-medium transition-colors group/link">
                <div className="flex items-center space-x-2">
                  <i className="ri-history-line w-4 h-4 flex items-center justify-center group-hover/link:scale-110 transition-transform"></i>
                  <span>История заездов</span>
                </div>
              </Link>
            </div>
          </div>

          <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl shadow-2xl p-8 hover:shadow-blue-500/20 transition-all duration-500 border border-gray-700 group hover:border-blue-500/50">
            <div className="w-16 h-16 bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <i className="ri-trophy-line text-2xl text-white w-8 h-8 flex items-center justify-center"></i>
            </div>
            <h3 className="text-2xl font-bold mb-4 text-white">Assetto Corsa Competizione</h3>
            <p className="text-gray-400 mb-6 leading-relaxed">
              Профессиональные GT3 соревнования с детальной статистикой и анализом всех сессий
            </p>
            <div className="space-y-3">
              <Link href="/acc/leaderboard" className="block text-blue-400 hover:text-blue-300 font-medium transition-colors group/link">
                <div className="flex items-center space-x-2">
                  <i className="ri-trophy-line w-4 h-4 flex items-center justify-center group-hover/link:scale-110 transition-transform"></i>
                  <span>Лидерборд</span>
                </div>
              </Link>
              <Link href="/acc/race-history" className="block text-blue-400 hover:text-blue-300 font-medium transition-colors group/link">
                <div className="flex items-center space-x-2">
                  <i className="ri-history-line w-4 h-4 flex items-center justify-center group-hover/link:scale-110 transition-transform"></i>
                  <span>История заездов</span>
                </div>
              </Link>
            </div>
          </div>

          <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl shadow-2xl p-8 hover:shadow-purple-500/20 transition-all duration-500 border border-gray-700 group hover:border-purple-500/50">
            <div className="w-16 h-16 bg-gradient-to-r from-purple-600 to-purple-700 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <i className="ri-calendar-line text-2xl text-white w-8 h-8 flex items-center justify-center"></i>
            </div>
            <h3 className="text-2xl font-bold mb-4 text-white">Календарь событий</h3>
            <p className="text-gray-400 mb-6 leading-relaxed">
              Полное расписание всех предстоящих гонок, турниров и специальных мероприятий
            </p>
            <Link
              href="/calendar"
              className="inline-flex items-center space-x-2 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 text-white px-6 py-3 rounded-lg transition-all duration-300 transform hover:scale-105 whitespace-nowrap cursor-pointer"
            >
              <i className="ri-calendar-check-line w-4 h-4 flex items-center justify-center"></i>
              <span>Посмотреть календарь</span>
            </Link>
          </div>
        </div>


      </div>

      {/* Футер */}
      <footer className="bg-gray-900 border-t border-gray-800 py-12">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <img src="/logo.svg" alt="AMSC Logo" className="w-8 h-8" />
            <div className="text-3xl font-bold text-white">AMSC</div>
          </div>
          <p className="text-xl text-gray-300 mb-2">Apex Motors Sim Club</p>
          <p className="text-gray-400 mb-6">Симрейс-сообщество с динамичными чемпионатами и живыми трансляциями</p>
        </div>
        
        {/* Социальные ссылки */}
        <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-6 text-center">
          <div>
            <h4 className="text-white font-semibold mb-3">Менеджер</h4>
            <a href="https://t.me/amsimclub_team" target="_blank" rel="noopener noreferrer" 
               className="text-blue-400 hover:text-blue-300 transition-colors flex items-center justify-center space-x-2">
              <i className="ri-telegram-line w-5 h-5"></i>
              <span>@amsimclub_team</span>
            </a>
          </div>
          
          <div>
            <h4 className="text-white font-semibold mb-3">Группа ТГ</h4>
            <a href="https://t.me/amsimclub" target="_blank" rel="noopener noreferrer" 
               className="text-blue-400 hover:text-blue-300 transition-colors flex items-center justify-center space-x-2">
              <i className="ri-telegram-line w-5 h-5"></i>
              <span>@amsimclub</span>
            </a>
          </div>
          
          <div>
            <h4 className="text-white font-semibold mb-3">Чат ТГ</h4>
            <a href="https://t.me/amsimchat" target="_blank" rel="noopener noreferrer" 
               className="text-blue-400 hover:text-blue-300 transition-colors flex items-center justify-center space-x-2">
              <i className="ri-telegram-line w-5 h-5"></i>
              <span>@amsimchat</span>
            </a>
          </div>
          
          <div>
            <h4 className="text-white font-semibold mb-3">Discord</h4>
            <a href="https://discord.com/invite/gcurzkqVJB" target="_blank" rel="noopener noreferrer" 
               className="text-purple-400 hover:text-purple-300 transition-colors flex items-center justify-center space-x-2">
              <i className="ri-discord-line w-5 h-5"></i>
              <span>Discord</span>
            </a>
          </div>
          
          <div>
            <h4 className="text-white font-semibold mb-3">SimGrid</h4>
            <a href="https://www.thesimgrid.com/communities/apex-motors-sim-club" target="_blank" rel="noopener noreferrer" 
               className="text-green-400 hover:text-green-300 transition-colors flex items-center justify-center space-x-2">
              <i className="ri-global-line w-5 h-5"></i>
              <span>SimGrid</span>
            </a>
          </div>
        </div>
        
        <div className="text-center mt-8 pt-8 border-t border-gray-800">
          <p className="text-gray-500">© 2025 AMSC - Apex Motors Sim Club. Все права защищены.</p>
        </div>
      </footer>
    </div>
  );
}
