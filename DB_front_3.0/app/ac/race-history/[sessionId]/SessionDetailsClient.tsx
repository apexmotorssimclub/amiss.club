
'use client';
import Link from 'next/link';
import { useState } from 'react';

interface SessionDetailsClientProps {
  sessionId: string;
}

export default function SessionDetailsClient({ sessionId }: SessionDetailsClientProps) {
  const [expandedDriver, setExpandedDriver] = useState<number | null>(null);

  // Session data
  const sessionData = {
    'AC_001234': {
      sessionId: 'AC_001234',
      server: 'RaceHub EU #1',
      track: 'Spa-Francorchamps',
      sessionType: 'Qualification',
      flag: '',
      datetime: '2024-12-15 19:30',
      players: 18,
      duration: '20 minutes',
      weather: 'Sunny',
      temperature: '22°C',
      trackLength: '7.004 km',
      results: [
        {
          position: 1,
          driver: 'Alexander Petrov',
          car: 'Ferrari 488 GT3',
          laps: 12,
          bestTime: '1:42.156',
          gap: '-',
          ballast: '0 kg',
          lapsData: [
            { lap: 1, time: '1:45.234', sector1: '28.567', sector2: '45.234', sector3: '31.433', valid: true },
            { lap: 2, time: '1:43.567', sector1: '28.234', sector2: '44.567', sector3: '30.766', valid: true },
            { lap: 3, time: '1:42.156', sector1: '28.456', sector2: '45.123', sector3: '28.577', valid: true },
            { lap: 4, time: '1:42.445', sector1: '28.567', sector2: '45.234', sector3: '28.644', valid: true },
            { lap: 5, time: '1:42.789', sector1: '28.623', sector2: '45.345', sector3: '28.821', valid: true },
            { lap: 6, time: '1:42.334', sector1: '28.534', sector2: '45.156', sector3: '28.644', valid: true },
            { lap: 7, time: '1:42.567', sector1: '28.598', sector2: '45.234', sector3: '28.735', valid: true },
            { lap: 8, time: '1:42.891', sector1: '28.656', sector2: '45.456', sector3: '28.779', valid: true },
            { lap: 9, time: '1:42.445', sector1: '28.567', sector2: '45.234', sector3: '28.644', valid: true },
            { lap: 10, time: '1:42.678', sector1: '28.612', sector2: '45.345', sector3: '28.721', valid: true },
            { lap: 11, time: '1:42.234', sector1: '28.489', sector2: '45.134', sector3: '28.611', valid: true },
            { lap: 12, time: '1:42.567', sector1: '28.598', sector2: '45.234', sector3: '28.735', valid: true }
          ]
        },
        {
          position: 2,
          driver: 'Mikhail Ivanov',
          car: 'McLaren 720S GT3',
          laps: 11,
          bestTime: '1:42.334',
          gap: '+0.178',
          ballast: '5 kg',
          lapsData: [
            { lap: 1, time: '1:46.123', sector1: '28.789', sector2: '45.567', sector3: '31.767', valid: true },
            { lap: 2, time: '1:43.789', sector1: '28.456', sector2: '44.789', sector3: '30.544', valid: true },
            { lap: 3, time: '1:42.334', sector1: '28.567', sector2: '45.234', sector3: '28.533', valid: true },
            { lap: 4, time: '1:42.567', sector1: '28.623', sector2: '45.345', sector3: '28.599', valid: true },
            { lap: 5, time: '1:42.891', sector1: '28.756', sector2: '45.456', sector3: '28.679', valid: true },
            { lap: 6, time: '1:42.445', sector1: '28.578', sector2: '45.234', sector3: '28.633', valid: true },
            { lap: 7, time: '1:42.678', sector1: '28.634', sector2: '45.378', sector3: '28.666', valid: true },
            { lap: 8, time: '1:42.789', sector1: '28.689', sector2: '45.433', sector3: '28.667', valid: true },
            { lap: 9, time: '1:42.556', sector1: '28.612', sector2: '45.289', sector3: '28.655', valid: true },
            { lap: 10, time: '1:42.667', sector1: '28.645', sector2: '45.356', sector3: '28.666', valid: true },
            { lap: 11, time: '1:42.889', sector1: '28.723', sector2: '45.467', sector3: '28.699', valid: true }
          ]
        },
        {
          position: 3,
          driver: 'Dmitry Sidorov',
          car: 'Porsche 911 GT3 R',
          laps: 13,
          bestTime: '1:42.567',
          gap: '+0.411',
          ballast: '10 kg',
          lapsData: [
            { lap: 1, time: '1:45.891', sector1: '28.912', sector2: '45.678', sector3: '31.301', valid: true },
            { lap: 2, time: '1:43.234', sector1: '28.567', sector2: '44.823', sector3: '29.844', valid: true },
            { lap: 3, time: '1:42.567', sector1: '28.623', sector2: '45.345', sector3: '28.599', valid: true },
            { lap: 4, time: '1:42.789', sector1: '28.689', sector2: '45.433', sector3: '28.667', valid: true },
            { lap: 5, time: '1:42.891', sector1: '28.756', sector2: '45.456', sector3: '28.679', valid: true },
            { lap: 6, time: '1:42.678', sector1: '28.634', sector2: '45.378', sector3: '28.666', valid: true },
            { lap: 7, time: '1:42.834', sector1: '28.712', sector2: '45.445', sector3: '28.677', valid: true },
            { lap: 8, time: '1:42.923', sector1: '28.789', sector2: '45.478', sector3: '28.656', valid: true },
            { lap: 9, time: '1:42.667', sector1: '28.645', sector2: '45.356', sector3: '28.666', valid: true },
            { lap: 10, time: '1:42.778', sector1: '28.678', sector2: '45.411', sector3: '28.689', valid: true },
            { lap: 11, time: '1:42.845', sector1: '28.723', sector2: '45.445', sector3: '28.677', valid: true },
            { lap: 12, time: '1:42.689', sector1: '28.656', sector2: '45.367', sector3: '28.666', valid: true },
            { lap: 13, time: '1:42.912', sector1: '28.789', sector2: '45.478', sector3: '28.645', valid: true }
          ]
        },
        {
          position: 4,
          driver: 'Andrey Kozlov',
          car: 'BMW M6 GT3',
          laps: 10,
          bestTime: '1:42.891',
          gap: '+0.735',
          ballast: '15 kg',
          lapsData: [
            { lap: 1, time: '1:46.234', sector1: '29.123', sector2: '45.789', sector3: '31.322', valid: true },
            { lap: 2, time: '1:43.567', sector1: '28.678', sector2: '44.912', sector3: '29.977', valid: true },
            { lap: 3, time: '1:42.891', sector1: '28.756', sector2: '45.456', sector3: '28.679', valid: true },
            { lap: 4, time: '1:43.123', sector1: '28.823', sector2: '45.567', sector3: '28.733', valid: true },
            { lap: 5, time: '1:43.234', sector1: '28.889', sector2: '45.623', sector3: '28.722', valid: true },
            { lap: 6, time: '1:42.978', sector1: '28.778', sector2: '45.489', sector3: '28.711', valid: true },
            { lap: 7, time: '1:43.045', sector1: '28.812', sector2: '45.523', sector3: '28.710', valid: true },
            { lap: 8, time: '1:43.167', sector1: '28.845', sector2: '45.578', sector3: '28.744', valid: true },
            { lap: 9, time: '1:42.956', sector1: '28.767', sector2: '45.478', sector3: '28.711', valid: true },
            { lap: 10, time: '1:43.089', sector1: '28.823', sector2: '45.534', sector3: '28.732', valid: true }
          ]
        },
        {
          position: 5,
          driver: 'Sergey Volkov',
          car: 'Audi R8 LMS',
          laps: 9,
          bestTime: '1:43.125',
          gap: '+0.969',
          ballast: '20 kg',
          lapsData: [
            { lap: 1, time: '1:46.567', sector1: '29.234', sector2: '45.891', sector3: '31.442', valid: true },
            { lap: 2, time: '1:43.789', sector1: '28.789', sector2: '44.987', sector3: '30.013', valid: true },
            { lap: 3, time: '1:43.125', sector1: '28.834', sector2: '45.567', sector3: '28.724', valid: true },
            { lap: 4, time: '1:43.345', sector1: '28.912', sector2: '45.678', sector3: '28.755', valid: true },
            { lap: 5, time: '1:43.456', sector1: '28.978', sector2: '45.734', sector3: '28.744', valid: true },
            { lap: 6, time: '1:43.234', sector1: '28.889', sector2: '45.623', sector3: '28.722', valid: true },
            { lap: 7, time: '1:43.378', sector1: '28.934', sector2: '45.689', sector3: '28.755', valid: true },
            { lap: 8, time: '1:43.289', sector1: '28.901', sector2: '45.645', sector3: '28.743', valid: true },
            { lap: 9, time: '1:43.167', sector1: '28.845', sector2: '45.578', sector3: '28.744', valid: true }
          ]
        }
      ]
    },
    'AC_001233': {
      sessionId: 'AC_001233',
      server: 'RaceHub EU #2',
      track: 'Nürburgring GP',
      sessionType: 'Race',
      flag: '',
      datetime: '2024-12-15 18:00',
      players: 24,
      duration: '45 minutes',
      weather: 'Partly Cloudy',
      temperature: '18°C',
      trackLength: '5.148 km',
      results: [
        {
          position: 1,
          driver: 'Mikhail Ivanov',
          car: 'Mercedes AMG GT3',
          laps: 28,
          bestTime: '1:38.922',
          gap: '-',
          ballast: '0 kg',
          lapsData: [
            { lap: 1, time: '1:42.234', sector1: '26.567', sector2: '38.234', sector3: '37.433', valid: true },
            { lap: 2, time: '1:39.567', sector1: '25.234', sector2: '37.567', sector3: '36.766', valid: true },
            { lap: 3, time: '1:38.922', sector1: '25.456', sector2: '37.123', sector3: '36.343', valid: true }
          ]
        }
      ]
    }
  };

  const session = sessionData[sessionId as keyof typeof sessionData];

  if (!session) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-white mb-4">Session Not Found</h1>
          <Link href="/ac/race-history" className="text-blue-400 hover:text-blue-300">
            ← Back to Race History
          </Link>
        </div>
      </div>
    );
  }

  const getSessionTypeColor = (type: string) => {
    switch (type) {
      case 'Race': return 'bg-red-900/30 text-red-400 border border-red-700';
      case 'Qualification': return 'bg-yellow-900/30 text-yellow-400 border border-yellow-700';
      case 'Free Practice': return 'bg-blue-900/30 text-blue-400 border border-blue-700';
      default: return 'bg-gray-700/30 text-gray-400 border border-gray-600';
    }
  };

  const toggleDriverDetails = (index: number) => {
    setExpandedDriver(expandedDriver === index ? null : index);
  };

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Navigation */}
      <nav className="bg-gray-800 shadow-2xl sticky top-0 z-50 border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link href="/">
                <img src="/logo.svg" alt="AMSC Logo" className="w-12 h-12 cursor-pointer" />
              </Link>
            </div>
            <div className="flex items-center space-x-8">
              <div className="relative group">
                <button className="flex items-center space-x-1 text-red-400 bg-red-900/30 px-3 py-2 rounded-md font-medium">
                  <span>AC</span>
                  <i className="ri-arrow-down-s-line w-4 h-4 flex items-center justify-center"></i>
                </button>
                <div className="absolute top-full left-0 mt-2 w-48 bg-gray-800 shadow-xl rounded-lg py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 border border-gray-700">
                  <Link href="/ac/live-timing" className="block px-4 py-2 text-gray-300 hover:bg-red-900/50 hover:text-red-400">Лайв Тайминг</Link>
                  <Link href="/ac/leaderboard" className="block px-4 py-2 text-gray-300 hover:bg-red-900/50 hover:text-red-400">Лидерборд</Link>
                  <Link href="/ac/race-history" className="block px-4 py-2 text-red-400 bg-red-900/50">История заездов</Link>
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

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Breadcrumbs */}
        <div className="mb-6">
          <Link href="/ac/race-history" className="text-blue-400 hover:text-blue-300">
            ← Назад к истории заездов AC
          </Link>
        </div>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Детали сессии {session.sessionId}</h1>
          <p className="text-gray-400">Полная информация о заезде</p>
        </div>

        {/* Session Information */}
        <div className="bg-gray-800 rounded-xl shadow-2xl p-8 mb-8 border border-gray-700">
          <h2 className="text-2xl font-semibold mb-6 text-white">Информация о сессии</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div>
              <h3 className="font-semibold text-lg mb-4 text-white">Основная информация</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-400">Трасса:</span>
                  <span className="font-medium text-white">{session.track} {session.flag}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Длина трассы:</span>
                  <span className="font-medium text-white">{session.trackLength}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Тип сессии:</span>
                  <span className={`px-2 py-1 text-xs font-semibold rounded-lg ${getSessionTypeColor(session.sessionType)}`}>
                    {session.sessionType}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Сервер:</span>
                  <span className="font-medium text-white">{session.server}</span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-lg mb-4 text-white">Время и участники</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-400">Дата и время:</span>
                  <span className="font-medium text-white">{session.datetime}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Продолжительность:</span>
                  <span className="font-medium text-white">{session.duration}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Участники:</span>
                  <span className="font-medium text-white">{session.players}</span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-lg mb-4 text-white">Условия</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-400">Погода:</span>
                  <span className="font-medium text-white">{session.weather}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Температура:</span>
                  <span className="font-medium text-white">{session.temperature}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Лучшее время:</span>
                  <span className="font-mono font-bold text-red-400">{session.results[0].bestTime}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="bg-gray-800 rounded-xl shadow-2xl overflow-hidden border border-gray-700">
          <div className="px-6 py-4 bg-red-600 text-white">
            <h3 className="text-xl font-semibold">
              Результаты {session.sessionType === 'Race' ? 'по финишным позициям' : 'по лучшему времени'}
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-700">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">#</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Пилот</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Машина</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Круги</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Лучшее время</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Отставание</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Балласт</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {session.results.map((result, index) => (
                  <>
                    <tr 
                      key={index}
                      className={`hover:bg-gray-700 cursor-pointer ${result.position === 1 ? 'bg-yellow-900/30' : ''} ${expandedDriver === index ? 'bg-blue-900/25' : ''}`}
                      onClick={() => toggleDriverDetails(index)}
                    >
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {result.position === 1 && <i className="ri-trophy-fill text-yellow-500 mr-2 w-4 h-4 flex items-center justify-center"></i>}
                          <span className="font-semibold text-lg text-white">{result.position}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <span className="font-medium text-white">{result.driver}</span>
                          <i className={`ml-2 w-4 h-4 flex items-center justify-center transition-transform text-gray-400 ${expandedDriver === index ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line'}`}></i>
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-300">{result.car}</span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="text-sm font-medium text-white">{result.laps}</span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="font-mono font-bold text-red-400">{result.bestTime}</span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-300">{result.gap}</span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-300">{result.ballast}</span>
                      </td>
                    </tr>

                    {/* Expanded lap details */}
                    {expandedDriver === index && (
                      <tr>
                        <td colSpan={7} className="px-4 py-6 bg-gray-700">
                          <div className="max-w-full">
                            <h4 className="font-semibold text-lg mb-4 text-white">Все круги - {result.driver}</h4>
                            <div className="overflow-x-auto">
                              <table className="w-full text-sm">
                                <thead className="bg-gray-600">
                                  <tr>
                                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-300 uppercase">Круг</th>
                                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-300 uppercase">Время круга</th>
                                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-300 uppercase">Сектор 1</th>
                                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-300 uppercase">Сектор 2</th>
                                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-300 uppercase">Сектор 3</th>
                                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-300 uppercase">Валидность</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-600">
                                  {result.lapsData.map((lap, lapIndex) => (
                                    <tr key={lapIndex} className={lap.time === result.bestTime ? 'bg-yellow-900/30' : 'hover:bg-gray-600'}>
                                      <td className="px-3 py-2 whitespace-nowrap">
                                        <span className="font-medium text-white">{lap.lap}</span>
                                      </td>
                                      <td className="px-3 py-2 whitespace-nowrap">
                                        <span className={`font-mono font-bold ${lap.time === result.bestTime ? 'text-red-400' : 'text-white'}`}>
                                          {lap.time}
                                        </span>
                                      </td>
                                      <td className="px-3 py-2 whitespace-nowrap">
                                        <span className="font-mono text-gray-300">{lap.sector1}</span>
                                      </td>
                                      <td className="px-3 py-2 whitespace-nowrap">
                                        <span className="font-mono text-gray-300">{lap.sector2}</span>
                                      </td>
                                      <td className="px-3 py-2 whitespace-nowrap">
                                        <span className="font-mono text-gray-300">{lap.sector3}</span>
                                      </td>
                                      <td className="px-3 py-2 whitespace-nowrap">
                                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-lg ${lap.valid ? 'bg-blue-900/30 text-blue-400 border border-blue-700' : 'bg-red-900/30 text-red-400 border border-red-700'}`}>
                                          {lap.valid ? 'Валидный' : 'Невалидный'}
                                        </span>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
