'use client';
import Link from 'next/link';
import Navigation from '../../components/Navigation';
import { useState, useEffect } from 'react';

export default function ACLiveTiming() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [selectedServer, setSelectedServer] = useState('server1');

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Список серверов
  const servers = [
    {
      id: 'server1',
      name: 'RaceHub EU #1',
      isLive: true,
      track: 'Спа-Франкоршам',
      flag: '🇧🇪',
      sessionType: 'Квалификация',
      timeRemaining: '12:34',
      weather: 'Солнечно',
      temperature: '22°C',
      trackTemp: '35°C',
      onlinePlayers: 6,
      totalSlots: 24
    },
    {
      id: 'server2',
      name: 'RaceHub EU #2',
      isLive: true,
      track: 'Нюрбургринг GP',
      flag: '🇩🇪',
      sessionType: 'Гонка',
      timeRemaining: '28:15',
      weather: 'Переменная облачность',
      temperature: '18°C',
      trackTemp: '28°C',
      onlinePlayers: 18,
      totalSlots: 24
    },
    {
      id: 'server3',
      name: 'RaceHub US #1',
      isLive: false,
      track: 'Сильверстоун',
      flag: '🇬🇧',
      sessionType: 'Офлайн',
      timeRemaining: '--:--',
      weather: '--',
      temperature: '--',
      trackTemp: '--',
      onlinePlayers: 0,
      totalSlots: 24
    }
  ];

  const currentServer = servers.find(s => s.id === selectedServer);

  // Онлайн пилоты
  const onlineTimings = [
    { position: 1, driver: 'Александр Петров', currentLap: '1:42.156', bestLap: '1:42.156', gap: '--', car: 'Ferrari 488 GT3', status: 'Трасса', sector1: '28.456', sector2: '45.123', sector3: '28.577' },
    { position: 2, driver: 'Михаил Иванов', currentLap: '1:42.445', bestLap: '1:42.334', gap: '+0.178', car: 'McLaren 720S GT3', status: 'Трасса', sector1: '28.567', sector2: '45.234', sector3: '28.644' },
    { position: 3, driver: 'Дмитрий Сидоров', currentLap: '1:42.891', bestLap: '1:42.567', gap: '+0.411', car: 'Porsche 911 GT3 R', status: 'Трасса', sector1: '28.623', sector2: '45.345', sector3: '28.923' },
    { position: 4, driver: 'Андрей Козлов', currentLap: '1:43.123', bestLap: '1:42.891', gap: '+0.735', car: 'BMW M6 GT3', status: 'Боксы', sector1: '28.756', sector2: '45.456', sector3: '28.911' },
    { position: 5, driver: 'Сергей Волков', currentLap: '1:43.456', bestLap: '1:43.125', gap: '+0.969', car: 'Audi R8 LMS', status: 'Трасса', sector1: '28.834', sector2: '45.567', sector3: '29.055' },
    { position: 6, driver: 'Павел Морозов', currentLap: '1:43.789', bestLap: '1:43.456', gap: '+1.300', car: 'Mercedes AMG GT3', status: 'Трасса', sector1: '28.912', sector2: '45.678', sector3: '29.199' }
  ];

  // Офлайн пилоты (ушли с сервера)
  const offlineTimings = [
    { position: 7, driver: 'Игорь Николаев', bestLap: '1:43.892', gap: '+1.736', car: 'Lamborghini Huracan GT3', disconnectTime: '19:45' },
    { position: 8, driver: 'Владимир Орлов', bestLap: '1:44.123', gap: '+1.967', car: 'Aston Martin V8 Vantage', disconnectTime: '19:42' },
    { position: 9, driver: 'Роман Кузнецов', bestLap: '1:44.567', gap: '+2.411', car: 'Bentley Continental GT3', disconnectTime: '19:38' }
  ];

  const getStatusColor = (status) => {
    switch (status) {
      case 'Трасса': return 'text-green-400';
      case 'Боксы': return 'text-blue-400';
      case 'Вышел': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  return (
    <div className="min-h-screen bg-gray-900">
             <Navigation />

      <div className="max-w-full mx-auto px-4 py-8">
        {/* Заголовок */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">Лайв Тайминг Assetto Corsa</h1>
            <p className="text-gray-400">Результаты в реальном времени</p>
          </div>
          <div className="text-sm text-gray-400 font-mono" suppressHydrationWarning={true}>
            {currentTime.toLocaleTimeString('ru-RU')}
          </div>
        </div>

        {/* Переключатель серверов */}
        <div className="bg-gray-800 rounded-xl shadow-2xl p-6 mb-8 border border-gray-700">
          <h3 className="text-lg font-semibold mb-4 text-white">Выберите сервер</h3>
          <div className="flex flex-wrap gap-4">
            {servers.map((server) => (
              <button
                key={server.id}
                onClick={() => setSelectedServer(server.id)}
                className={`px-6 py-3 rounded-lg border-2 transition-all cursor-pointer ${
                  selectedServer === server.id
                    ? 'border-red-500 bg-red-900/30 text-red-400'
                    : 'border-gray-600 hover:border-red-400 bg-gray-700 text-gray-300'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className={`w-3 h-3 rounded-lg ${server.isLive ? 'bg-green-500 animate-pulse' : 'bg-gray-500'}`}></div>
                  <div>
                    <div className="font-medium">{server.name}</div>
                    <div className="text-sm opacity-75">
                      {server.isLive ? `${server.onlinePlayers}/${server.totalSlots} игроков` : 'Офлайн'}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Основная область с таблицами */}
          <div className="lg:col-span-3 space-y-8">
            {/* Информация о сервере */}
            {currentServer && (
              <div className="bg-gray-800 rounded-xl shadow-2xl p-6 border border-gray-700">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-semibold flex items-center text-white">
                    {currentServer.name}
                    <div className={`ml-3 flex items-center space-x-2 px-3 py-1 rounded-lg ${currentServer.isLive ? 'bg-blue-900/30 text-blue-400 border border-blue-700' : 'bg-gray-700 text-gray-400 border border-gray-600'}`}>
                      <div className={`w-2 h-2 rounded-lg ${currentServer.isLive ? 'bg-green-500 animate-pulse' : 'bg-gray-500'}`}></div>
                      <span className="text-sm font-medium">{currentServer.isLive ? 'В ЭФИРЕ' : 'ОФЛАЙН'}</span>
                    </div>
                  </h2>
                </div>
                
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="bg-blue-900/30 p-4 rounded-lg border border-blue-700">
                    <h3 className="font-semibold text-blue-400 mb-2">Трасса</h3>
                    <div className="flex items-center">
                      <span className="mr-2 text-xl">{currentServer.flag}</span>
                      <span className="text-white font-medium">{currentServer.track}</span>
                    </div>
                  </div>
                  
                  <div className="bg-yellow-900/30 p-4 rounded-lg border border-yellow-700">
                    <h3 className="font-semibold text-yellow-400 mb-2">Сессия</h3>
                    <div className="text-white font-medium">{currentServer.sessionType}</div>
                    <div className="text-2xl font-mono font-bold text-yellow-400">{currentServer.timeRemaining}</div>
                  </div>
                  
                  <div className="bg-green-900/30 p-4 rounded-lg border border-green-700">
                    <h3 className="font-semibold text-green-400 mb-2">Условия</h3>
                    <div className="text-white">{currentServer.weather}</div>
                    <div className="text-sm text-green-300">Воздух: {currentServer.temperature}</div>
                    <div className="text-sm text-green-300">Трасса: {currentServer.trackTemp}</div>
                  </div>
                  
                  <div className="bg-purple-900/30 p-4 rounded-lg border border-purple-700">
                    <h3 className="font-semibold text-purple-400 mb-2">Игроки</h3>
                    <div className="text-2xl font-bold text-purple-300">
                      {currentServer.onlinePlayers}/{currentServer.totalSlots}
                    </div>
                    <div className="text-sm text-purple-300">активных</div>
                  </div>
                </div>
              </div>
            )}

            {/* Таблица онлайн пилотов */}
            <div className="bg-gray-800 rounded-xl shadow-2xl overflow-hidden border border-gray-700">
              <div className="px-6 py-4 bg-green-600 text-white flex justify-between items-center">
                <h3 className="text-xl font-semibold">Текущие позиции</h3>
                <span className="text-sm opacity-90">Обновляется каждые 2 секунды</span>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-700">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Поз.</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Пилот</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Лучший круг</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Гап до лидера</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Текущий круг</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">S1</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">S2</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">S3</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Машина</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Статус</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {onlineTimings.map((timing, index) => (
                      <tr key={index} className={`hover:bg-gray-700 ${timing.position === 1 ? 'bg-yellow-900/20' : ''}`}>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            {timing.position === 1 && <i className="ri-trophy-fill text-yellow-500 mr-2 w-4 h-4 flex items-center justify-center"></i>}
                            <span className="text-lg font-semibold text-white">{timing.position}</span>
                          </div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-white">{timing.driver}</div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="text-sm font-mono font-bold text-red-400">{timing.bestLap}</div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className={`text-sm font-medium ${timing.gap === '--' ? 'text-green-400' : 'text-gray-300'}`}>
                            {timing.gap}
                          </div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="text-sm font-mono text-white">{timing.currentLap}</div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="text-xs font-mono text-gray-400">{timing.sector1}</div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="text-xs font-mono text-gray-400">{timing.sector2}</div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="text-xs font-mono text-gray-400">{timing.sector3}</div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="text-xs text-gray-300">{timing.car}</div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className={`text-xs font-medium ${getStatusColor(timing.status)}`}>
                            {timing.status}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Таблица офлайн пилотов */}
            {offlineTimings.length > 0 && (
              <div className="bg-gray-800 rounded-xl shadow-2xl overflow-hidden border border-gray-700">
                <div className="px-6 py-4 bg-gray-600 text-white">
                  <h3 className="text-xl font-semibold">Отключенные пилоты</h3>
                </div>
                
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-700">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Поз.</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Пилот</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Лучший круг</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Гап до лидера</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Машина</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Отключился</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                      {offlineTimings.map((timing, index) => (
                        <tr key={index} className="hover:bg-gray-700 opacity-75">
                          <td className="px-4 py-4 whitespace-nowrap">
                            <span className="text-sm font-semibold text-gray-400">{timing.position}</span>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <i className="ri-wifi-off-line text-red-400 mr-2 w-4 h-4 flex items-center justify-center"></i>
                              <span className="text-sm font-medium text-gray-300">{timing.driver}</span>
                            </div>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div className="text-sm font-mono text-gray-400">{timing.bestLap}</div>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-400">{timing.gap}</div>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div className="text-xs text-gray-400">{timing.car}</div>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div className="text-xs text-red-400">{timing.disconnectTime}</div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Боковая панель с картой */}
          <div className="lg:col-span-1">
            <div className="bg-gray-800 rounded-xl shadow-2xl p-6 sticky top-8 border border-gray-700">
              <h3 className="text-lg font-semibold mb-4 text-white">Карта трассы</h3>
              <div className="relative bg-gray-700 rounded-lg h-96 overflow-hidden border border-gray-600">
                <img 
                  src="https://readdy.ai/api/search-image?query=Spa-Francorchamps%20racing%20track%20top%20view%20map%20layout%20with%20corners%20and%20sectors%20marked%2C%20Formula%201%20circuit%20diagram%2C%20aerial%20perspective%2C%20clean%20white%20background%2C%20technical%20drawing%20style&width=400&height=400&seq=spa-track-map&orientation=squarish"
                  alt="Track Map"
                  className="w-full h-full object-cover"
                />
                
                {/* Точки пилотов на карте */}
                <div className="absolute inset-0">
                  {/* Примеры точек пилотов на разных участках трассы */}
                  <div className="absolute top-12 left-8 w-3 h-3 bg-red-500 rounded-lg animate-pulse shadow-lg" title="Петров"></div>
                  <div className="absolute top-20 left-16 w-3 h-3 bg-blue-500 rounded-lg animate-pulse shadow-lg" title="Иванов"></div>
                  <div className="absolute top-32 left-24 w-3 h-3 bg-green-500 rounded-lg animate-pulse shadow-lg" title="Сидоров"></div>
                  <div className="absolute bottom-20 right-16 w-3 h-3 bg-yellow-500 rounded-lg shadow-lg" title="Козлов (боксы)"></div>
                  <div className="absolute bottom-32 right-8 w-3 h-3 bg-purple-500 rounded-lg animate-pulse shadow-lg" title="Волков"></div>
                  <div className="absolute top-48 left-32 w-3 h-3 bg-orange-500 rounded-lg animate-pulse shadow-lg" title="Морозов"></div>
                </div>
                
                {/* Легенда */}
                <div className="absolute bottom-2 left-2 bg-gray-800/90 backdrop-blur-sm rounded p-2 text-xs border border-gray-600">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-red-500 rounded-lg"></div>
                      <span className="text-gray-300">Петров</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-lg"></div>
                      <span className="text-gray-300">Иванов</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-yellow-500 rounded-lg"></div>
                      <span className="text-gray-300">В боксах</span>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Информация под картой */}
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">Лучший круг сессии:</span>
                  <span className="font-mono font-bold text-red-400">1:42.156</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Лидер:</span>
                  <span className="font-medium text-white">Александр Петров</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">На трассе:</span>
                  <span className="font-medium text-green-400">5</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">В боксах:</span>
                  <span className="font-medium text-blue-400">1</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}