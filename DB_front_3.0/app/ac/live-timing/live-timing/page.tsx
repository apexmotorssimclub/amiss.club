
'use client';
import Link from 'next/link';
import { useState, useEffect } from 'react';

export default function ACLiveTiming() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [selectedServer, setSelectedServer] = useState(0);
  const [showSchedule, setShowSchedule] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Серверы (0, 1, 2, 3)
  const servers = [
    {
      id: 0,
      name: 'RaceHub EU #1',
      track: 'Спа-Франкоршам',
      isOnline: true,
      isLive: true,
      pilots: 12,
      maxPilots: 24,
      sessionType: 'Квалификация',
      weather: {
        condition: 'Солнечно',
        wind: '5 км/ч',
        windDirection: 'С-В'
      },
      airTemp: '22°C',
      trackTemp: '35°C',
      sessionDuration: '20 мин',
      sessionRemaining: '12:34',
      connectUrl: 'https://acstuff.ru/s/q:race/online/join?httpPort=9111&ip=5.188.158.134'
    },
    {
      id: 1,
      name: 'RaceHub EU #2', 
      track: 'Нюрбургринг',
      isOnline: true,
      isLive: false,
      pilots: 8,
      maxPilots: 24,
      sessionType: 'Практика',
      weather: {
        condition: 'Переменная облачность',
        wind: '12 км/ч',
        windDirection: 'З'
      },
      airTemp: '18°C',
      trackTemp: '28°C',
      sessionDuration: '30 мин',
      sessionRemaining: '24:15',
      connectUrl: 'https://acstuff.ru/s/q:race/online/join?httpPort=9601&ip=5.188.158.134'
    },
    {
      id: 2,
      name: 'RaceHub US #1',
      track: 'Сервер офлайн',
      isOnline: false,
      isLive: false,
      pilots: 0,
      maxPilots: 24,
      sessionType: 'Офлайн',
      weather: {
        condition: '-',
        wind: '-',
        windDirection: '-'
      },
      airTemp: '-',
      trackTemp: '-',
      sessionDuration: '-',
      sessionRemaining: '-',
      connectUrl: 'https://acstuff.ru/s/q:race/online/join?httpPort=9602&ip=5.188.158.134'
    },
    {
      id: 3,
      name: 'RaceHub Asia #1',
      track: 'Сузука',
      isOnline: true,
      isLive: true,
      pilots: 16,
      maxPilots: 24,
      sessionType: 'Гонка',
      weather: {
        condition: 'Облачно',
        wind: '8 км/ч',
        windDirection: 'Ю-З'
      },
      airTemp: '20°C',
      trackTemp: '30°C',
      sessionDuration: '45 мин',
      sessionRemaining: '38:47',
      connectUrl: 'https://acstuff.ru/s/q:race/online/join?httpPort=9603&ip=5.188.158.134'
    }
  ];

  // События расписания для выбранного сервера
  const serverSchedule = {
    0: [
      { id: 1, title: 'GT3 Championship - Round 5', track: 'Спа-Франкоршам', startTime: '2024-01-20T20:00:00', status: 'current' },
      { id: 2, title: 'Weekly Practice Session', track: 'Нюрбургринг GP', startTime: '2024-01-20T22:00:00', status: 'upcoming' },
      { id: 3, title: 'Night Race Special', track: 'Спа-Франкоршам', startTime: '2024-01-21T01:00:00', status: 'upcoming' },
      { id: 4, title: 'Morning Warmup', track: 'Нюрбургринг GP', startTime: '2024-01-21T09:00:00', status: 'upcoming' }
    ],
    1: [
      { id: 5, title: 'Practice Session', track: 'Нюрбургринг GP', startTime: '2024-01-20T21:00:00', status: 'current' },
      { id: 6, title: 'Qualifying Round', track: 'Нюрбургринг GP', startTime: '2024-01-20T23:30:00', status: 'upcoming' },
      { id: 7, title: 'Endurance Challenge', track: 'Нюрбургринг GP', startTime: '2024-01-21T15:00:00', status: 'upcoming' }
    ],
    2: [],
    3: [
      { id: 8, title: 'Asian Championship', track: 'Сузука', startTime: '2024-01-20T19:30:00', status: 'current' },
      { id: 9, title: 'Sprint Race', track: 'Сузука', startTime: '2024-01-21T06:00:00', status: 'upcoming' },
      { id: 10, title: 'Time Attack Challenge', track: 'Сузука', startTime: '2024-01-21T12:00:00', status: 'upcoming' }
    ]
  };

  // Пилоты онлайн
  const onlinePilots = [
    {
      position: 1,
      driver: 'Александр Петров',
      team: 'Team Red Bull',
      car: 'Ferrari 488 GT3',
      carNumber: '#11',
      bestLap: '2:17.156',
      bestSectors: ['42.156', '51.234', '43.766'],
      lastLap: '2:17.234',
      lastSectors: ['42.189', '51.267', '43.778'],
      laps: 23,
      delta: '---',
      speed: 287,
      status: 'Трек',
      ping: 45
    },
    {
      position: 2,
      driver: 'Михаил Иванов',
      team: 'Mercedes Pro',
      car: 'Mercedes AMG GT3',
      carNumber: '#77',
      bestLap: '2:17.445',
      bestSectors: ['42.234', '51.456', '43.755'],
      lastLap: '2:17.567',
      lastSectors: ['42.267', '51.489', '43.811'],
      laps: 22,
      delta: '+0.289',
      speed: 285,
      status: 'Трек',
      ping: 52
    },
    {
      position: 3,
      driver: 'Дмитрий Козлов',
      team: 'BMW Motorsport',
      car: 'BMW M6 GT3',
      carNumber: '#33',
      bestLap: '2:17.891',
      bestSectors: ['42.456', '51.678', '43.757'],
      lastLap: '2:18.123',
      lastSectors: ['42.489', '51.712', '43.922'],
      laps: 21,
      delta: '+0.735',
      speed: 283,
      status: 'Пит',
      ping: 38
    },
    {
      position: 4,
      driver: 'Сергей Волков',
      team: 'Audi Sport',
      car: 'Audi R8 LMS',
      carNumber: '#88',
      bestLap: '2:18.234',
      bestSectors: ['42.567', '51.789', '43.878'],
      lastLap: '2:18.456',
      lastSectors: ['42.612', '51.834', '43.910'],
      laps: 20,
      delta: '+1.078',
      speed: 281,
      status: 'Трек',
      ping: 67
    },
    {
      position: 5,
      driver: 'Андрей Морозов',
      team: 'Porsche Works',
      car: 'Porsche 911 GT3 R',
      carNumber: '#22',
      bestLap: '2:18.567',
      bestSectors: ['42.678', '51.890', '43.999'],
      lastLap: '2:18.789',
      lastSectors: ['42.712', '51.923', '44.154'],
      laps: 19,
      delta: '+1.411',
      speed: 279,
      status: 'Трек',
      ping: 41
    }
  ];

  // Пилоты офлайн
  const offlinePilots = [
    {
      driver: 'Павел Николаев',
      team: 'McLaren GT',
      car: 'McLaren 720S GT3',
      carNumber: '#55',
      bestLap: '2:19.123',
      bestSectors: ['42.789', '51.998', '44.336'],
      laps: 15,
      topSpeed: 275
    },
    {
      driver: 'Игорь Орлов',
      team: 'Lamborghini Squad',
      car: 'Lamborghini Huracan GT3',
      carNumber: '#99',
      bestLap: '2:19.456',
      bestSectors: ['42.856', '52.112', '44.488'],
      laps: 12,
      topSpeed: 272
    }
  ];

  const getStatusColor = (status) => {
    switch (status) {
      case 'Трек': return 'text-green-400';
      case 'Пит': return 'text-blue-400';
      default: return 'text-gray-400';
    }
  };

  const formatCountdown = (targetTime) => {
    const now = new Date();
    const target = new Date(targetTime);
    const diff = target.getTime() - now.getTime();
    
    if (diff <= 0) return '00:00:00';
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const connectToServer = (server) => {
    if (server.connectUrl && server.isOnline) {
      window.open(server.connectUrl, '_blank');
    }
  };

  const currentServer = servers[selectedServer];
  const schedule = serverSchedule[selectedServer] || [];
  const currentEvent = schedule.find(e => e.status === 'current');
  const upcomingEvents = schedule.filter(e => e.status === 'upcoming').slice(0, 4);

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Навигация */}
      <nav className="bg-gray-800 shadow-2xl sticky top-0 z-50 border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link href="/" className="text-2xl font-[\'Pacifico\'] text-white">RaceHub</Link>
            </div>
            <div className="flex items-center space-x-8">
              <div className="relative group">
                <button className="flex items-center space-x-1 text-red-400 bg-red-900/30 px-3 py-2 rounded-md font-medium">
                  <span>AC</span>
                  <i className="ri-arrow-down-s-line w-4 h-4 flex items-center justify-center"></i>
                </button>
                <div className="absolute top-full left-0 mt-2 w-48 bg-gray-800 shadow-xl rounded-lg py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 border border-gray-700">
                  <Link href="/ac/live-timing" className="block px-4 py-2 text-red-400 bg-red-900/50">Лайв Тайминг</Link>
                  <Link href="/ac/leaderboard" className="block px-4 py-2 text-gray-300 hover:bg-red-900/50 hover:text-red-400">Лидерборд</Link>
                  <Link href="/ac/race-history" className="block px-4 py-2 text-gray-300 hover:bg-red-900/50 hover:text-red-400">История заездов</Link>
                </div>
              </div>
              <div className="relative group">
                <button className="flex items-center space-x-1 text-gray-300 hover:text-blue-400 px-3 py-2 rounded-md font-medium">
                  <span>ACC</span>
                  <i className="ri-arrow-down-s-line w-4 h-4 flex items-center justify-center"></i>
                </button>
                <div className="absolute top-full left-0 mt-2 w-48 bg-gray-800 shadow-xl rounded-lg py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 border border-gray-700">
                  <Link href="/acc/leaderboard" className="block px-4 py-2 text-gray-300 hover:bg-blue-900/50 hover:text-blue-400">Лидерборд</Link>
                  <Link href="/acc/race-history" className="block px-4 py-2 text-gray-300 hover:bg-blue-900/50 hover:text-blue-400">История заездов</Link>
                </div>
              </div>
              <Link href="/calendar" className="text-gray-300 hover:text-purple-400 px-3 py-2 rounded-md font-medium">Календарь</Link>
              <Link href="/about" className="text-gray-300 hover:text-orange-400 px-3 py-2 rounded-md font-medium">О нас</Link>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-full mx-auto px-4 py-8">
        {/* 1. Заголовок */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Лайв тайминг AC</h1>
          <p className="text-gray-400 text-lg">Онлайн-тайминг сессий Assetto Corsa в реальном времени</p>
        </div>

        {/* 2. Селектор серверов - Более информативные плашки */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-4">Выберите сервер</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {servers.map((server) => (
              <button
                key={server.id}
                onClick={() => setSelectedServer(server.id)}
                className={`p-6 rounded-xl border-2 transition-all cursor-pointer text-left ${
                  selectedServer === server.id
                    ? 'border-red-500 bg-red-900/30 shadow-lg shadow-red-900/20'
                    : 'border-gray-600 hover:border-gray-500 bg-gray-800 hover:bg-gray-700'
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="text-2xl font-bold text-white bg-gray-700 w-10 h-10 rounded-lg flex items-center justify-center">
                      {server.id}
                    </div>
                    <div className={`w-3 h-3 rounded-full ${server.isOnline ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  </div>
                  {server.isLive && server.isOnline && (
                    <span className="px-3 py-1 bg-red-600 text-white text-xs rounded-full font-medium animate-pulse">
                      LIVE
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="font-bold text-white text-lg">{server.name}</div>
                  <div className="text-sm text-gray-300 flex items-center">
                    <i className="ri-map-pin-line mr-2 w-4 h-4 flex items-center justify-center"></i>
                    {server.track}
                  </div>
                  <div className="text-sm text-gray-300 flex items-center">
                    <i className="ri-user-line mr-2 w-4 h-4 flex items-center justify-center"></i>
                    {server.pilots}/{server.maxPilots} пилотов
                  </div>
                  <div className="text-xs text-gray-400">
                    {server.isOnline ? server.sessionType : 'Сервер отключён'}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* 3. Подробная информация о выбранном сервере */}
        {currentServer.isOnline && (
          <div className="mb-8">
            <div className="bg-gray-800 rounded-xl shadow-2xl p-6 border border-gray-700">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white">
                  {currentServer.name} - {currentServer.track}
                </h2>
                <div className="flex space-x-3">
                  <button
                    onClick={() => setShowSchedule(!showSchedule)}
                    className="flex items-center space-x-2 px-4 py-2 bg-purple-900/30 text-purple-400 rounded-lg border border-purple-700 hover:bg-purple-900/50 transition-colors cursor-pointer"
                  >
                    <i className="ri-calendar-schedule-line w-4 h-4 flex items-center justify-center"></i>
                    <span>Расписание</span>
                    <i className={`w-4 h-4 flex items-center justify-center transition-transform ${showSchedule ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line'}`}></i>
                  </button>
                  <button
                    onClick={() => connectToServer(currentServer)}
                    className="flex items-center space-x-2 px-4 py-2 bg-green-900/30 text-green-400 rounded-lg border border-green-700 hover:bg-green-900/50 transition-colors cursor-pointer"
                  >
                    <i className="ri-link w-4 h-4 flex items-center justify-center"></i>
                    <span>Подключиться к серверу</span>
                  </button>
                </div>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-blue-900/30 p-4 rounded-lg border border-blue-700">
                  <h3 className="font-semibold text-blue-400 mb-2 flex items-center">
                    <i className="ri-gamepad-line mr-2 w-4 h-4 flex items-center justify-center"></i>
                    Сессия
                  </h3>
                  <div className="text-white text-lg font-bold">{currentServer.sessionType}</div>
                  <div className="text-sm text-blue-300">
                    {currentServer.sessionDuration} • Осталось: {currentServer.sessionRemaining}
                  </div>
                </div>
                
                <div className="bg-green-900/30 p-4 rounded-lg border border-green-700">
                  <h3 className="font-semibold text-green-400 mb-2 flex items-center">
                    <i className="ri-cloudy-line mr-2 w-4 h-4 flex items-center justify-center"></i>
                    Погода
                  </h3>
                  <div className="text-white text-lg">{currentServer.weather.condition}</div>
                  <div className="text-sm text-green-300">
                    Ветер: {currentServer.weather.wind} {currentServer.weather.windDirection}
                  </div>
                </div>
                
                <div className="bg-orange-900/30 p-4 rounded-lg border border-orange-700">
                  <h3 className="font-semibold text-orange-400 mb-2 flex items-center">
                    <i className="ri-temp-hot-line mr-2 w-4 h-4 flex items-center justify-center"></i>
                    Температура
                  </h3>
                  <div className="text-white text-lg">Воздух: {currentServer.airTemp}</div>
                  <div className="text-sm text-orange-300">
                    Трасса: {currentServer.trackTemp}
                  </div>
                </div>
                
                <div className="bg-purple-900/30 p-4 rounded-lg border border-purple-700">
                  <h3 className="font-semibold text-purple-400 mb-2 flex items-center">
                    <i className="ri-user-line mr-2 w-4 h-4 flex items-center justify-center"></i>
                    Пилоты
                  </h3>
                  <div className="text-white text-lg font-bold">{currentServer.pilots}</div>
                  <div className="text-sm text-purple-300">
                    Онлайн: {onlinePilots.length} • Офлайн: {offlinePilots.length}
                  </div>
                </div>
              </div>

              {/* Расписание как дополнительная вкладка */}
              {showSchedule && (
                <div className="mt-6 pt-6 border-t border-gray-700">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                    <i className="ri-calendar-schedule-line mr-2 w-5 h-5 flex items-center justify-center"></i>
                    Расписание сервера {currentServer.name}
                  </h3>
                  
                  {schedule.length > 0 ? (
                    <div className="space-y-4">
                      {/* Текущее событие */}
                      {currentEvent && (
                        <div className="bg-green-900/30 border border-green-700 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="px-3 py-1 bg-green-600 text-white text-sm font-medium rounded-full">
                              СЕЙЧАС ИДЁТ
                            </span>
                            <div className="text-green-300 text-sm font-medium">
                              <i className="ri-live-line mr-1 w-4 h-4 flex items-center justify-center"></i>
                              В эфире
                            </div>
                          </div>
                          <h4 className="font-semibold text-white text-lg">{currentEvent.title}</h4>
                          <div className="text-green-300 text-sm"> {currentEvent.track}</div>
                        </div>
                      )}

                      {/* Следующее событие */}
                      {upcomingEvents.length > 0 && (
                        <div className="bg-blue-900/30 border border-blue-700 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="px-3 py-1 bg-blue-600 text-white text-sm font-medium rounded-full">
                              СЛЕДУЮЩЕЕ СОБЫТИЕ
                            </span>
                          </div>
                          <h4 className="font-semibold text-white text-lg">{upcomingEvents[0].title}</h4>
                          <div className="text-blue-300 text-sm mb-2"> {upcomingEvents[0].track}</div>
                          <div className="text-blue-400 font-mono text-xl font-bold" suppressHydrationWarning={true}>
                            <i className="ri-time-line mr-2 w-5 h-5 flex items-center justify-center"></i>
                            {formatCountdown(upcomingEvents[0].startTime)}
                          </div>
                        </div>
                      )}

                      {/* Карусель будущих событий */}
                      {upcomingEvents.length > 1 && (
                        <div>
                          <h4 className="text-white font-medium mb-3 flex items-center">
                            <i className="ri-calendar-event-line mr-2 w-4 h-4 flex items-center justify-center"></i>
                            Будущие события
                          </h4>
                          <div className="flex space-x-3 overflow-x-auto pb-2">
                            {upcomingEvents.slice(1).map((event) => (
                              <div key={event.id} className="flex-shrink-0 w-64 bg-gray-700/50 border border-gray-600 rounded-lg p-3">
                                <h5 className="font-medium text-white text-sm mb-1">{event.title}</h5>
                                <div className="text-gray-400 text-xs mb-2"> {event.track}</div>
                                <div className="text-gray-300 font-mono text-sm" suppressHydrationWarning={true}>
                                  {formatCountdown(event.startTime)}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <i className="ri-calendar-line text-4xl text-gray-500 mb-2 w-16 h-16 flex items-center justify-center mx-auto"></i>
                      <p className="text-gray-400">Нет запланированных событий</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. Таблица пилотов - Онлайн */}
        {currentServer.isOnline && (
          <div className="mb-8">
            <div className="bg-green-900/30 px-6 py-4 border-t border-l border-r border-green-700 rounded-t-lg">
              <h3 className="text-xl font-semibold text-green-400 flex items-center">
                <i className="ri-wifi-line mr-2 w-5 h-5 flex items-center justify-center"></i>
                Онлайн пилоты ({onlinePilots.length})
              </h3>
            </div>
            
            <div className="bg-gray-800 rounded-b-lg border border-gray-700 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-700">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase">#</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase">Пилот</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase">Авто</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase">Лучший круг</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase">Последний круг</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase">Круги</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase">Дельта</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase">Скорость</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase">Статус</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {onlinePilots.map((pilot) => (
                      <tr key={pilot.position} className="hover:bg-gray-700">
                        <td className="px-4 py-4">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                            pilot.position === 1 ? 'bg-yellow-500 text-yellow-900' :
                            pilot.position === 2 ? 'bg-gray-400 text-gray-900' :
                            pilot.position === 3 ? 'bg-orange-600 text-orange-100' :
                            'bg-gray-600 text-white'
                          }`}>
                            {pilot.position}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div>
                            <div className="font-medium text-white">{pilot.driver}</div>
                            <div className="text-sm text-gray-400">{pilot.team}</div>
                            <div className={`text-xs font-medium mt-1 ${getStatusColor(pilot.status)}`}>
                              {pilot.status}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-sm text-white font-medium">{pilot.car}</div>
                          <div className="text-xs text-gray-400">{pilot.carNumber}</div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="font-mono font-bold text-red-400">{pilot.bestLap}</div>
                          <div className="text-xs text-gray-400 font-mono">
                            S1: {pilot.bestSectors[0]} S2: {pilot.bestSectors[1]} S3: {pilot.bestSectors[2]}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="font-mono text-white">{pilot.lastLap}</div>
                          <div className="text-xs text-gray-400 font-mono">
                            S1: {pilot.lastSectors[0]} S2: {pilot.lastSectors[1]} S3: {pilot.lastSectors[2]}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-white font-medium">{pilot.laps}</div>
                        </td>
                        <td className="px-4 py-4">
                          <div className={`font-mono ${pilot.delta === '---' ? 'text-green-400' : 'text-yellow-400'}`}>
                            {pilot.delta}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-white">{pilot.speed} км/ч</div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-sm text-gray-400 flex items-center">
                            <i className="ri-wifi-line mr-1 w-3 h-3 flex items-center justify-center"></i>
                            {pilot.ping}ms
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 5. Таблица пилотов - Офлайн */}
        {currentServer.isOnline && offlinePilots.length > 0 && (
          <div className="mb-8">
            <div className="bg-red-900/30 px-6 py-4 border-t border-l border-r border-red-700 rounded-t-lg">
              <h3 className="text-xl font-semibold text-red-400 flex items-center">
                <i className="ri-wifi-off-line mr-2 w-5 h-5 flex items-center justify-center"></i>
                Офлайн пилоты ({offlinePilots.length})
              </h3>
            </div>
            
            <div className="bg-gray-800 rounded-b-lg border border-gray-700 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-700">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase">Пилот</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase">Авто</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase">Лучший круг</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase">Круги</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase">Макс. скорость</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {offlinePilots.map((pilot, index) => (
                      <tr key={index} className="hover:bg-gray-700 opacity-75">
                        <td className="px-4 py-4">
                          <div className="flex items-center">
                            <i className="ri-wifi-off-line text-red-400 mr-3 w-4 h-4 flex items-center justify-center"></i>
                            <div>
                              <div className="font-medium text-gray-300">{pilot.driver}</div>
                              <div className="text-sm text-gray-500">{pilot.team}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-sm text-gray-400 font-medium">{pilot.car}</div>
                          <div className="text-xs text-gray-500">{pilot.carNumber}</div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="font-mono text-gray-400 font-bold">{pilot.bestLap}</div>
                          <div className="text-xs text-gray-500 font-mono">
                            S1: {pilot.bestSectors[0]} S2: {pilot.bestSectors[1]} S3: {pilot.bestSectors[2]}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-gray-400">{pilot.laps}</div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-gray-400">{pilot.topSpeed} км/ч</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Сообщение для офлайн сервера */}
        {!currentServer.isOnline && (
          <div className="text-center py-12">
            <i className="ri-server-line text-6xl text-gray-500 mb-4 w-24 h-24 flex items-center justify-center mx-auto"></i>
            <h3 className="text-2xl font-bold text-white mb-2">Сервер офлайн</h3>
            <p className="text-gray-400 mb-4">{currentServer.name} в настоящее время недоступен</p>
            <div className="text-sm text-gray-500">Попробуйте выбрать другой сервер</div>
          </div>
        )}
      </div>
    </div>
  );
}
