'use client';

import { useState, useEffect, useCallback } from 'react';
import { 
  ACLiveTimingResponse, 
  ACLiveDriver, 
  formatLapTime, 
  formatDelta,
  fetchACLiveTiming,
  fetchACLiveLeaderboard,
  fetchACServerStatus,
  ACServerStatus,
  formatSessionTime,
  formatRemainingTime,
  getWeatherName,
  getWeatherIcon,
  getSessionTypeName,
  getDriverSectors,
  isLapValid,
  getTotalCuts,
  formatSectorTime
} from '../lib/api';

interface ACLiveTableProps {
  serverId: number;
  className?: string;
}

export default function ACLiveTable({ serverId, className = '' }: ACLiveTableProps) {
  const [data, setData] = useState<ACLiveTimingResponse | null>(null);
  const [serverStatus, setServerStatus] = useState<ACServerStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      
      // Получаем данные из leaderboard API (содержит полную информацию о драйверах и сессии)
      const leaderboardData = await fetchACLiveLeaderboard(serverId);
      
      console.log('🔍 Live Timing Data:', {
        leaderboardDrivers: leaderboardData?.data?.ConnectedDrivers?.length || 0,
        sessionInfo: {
          track: leaderboardData?.data?.Track,
          type: leaderboardData?.data?.Type,
          weather: leaderboardData?.data?.WeatherGraphics
        }
      });
      
      setData(leaderboardData);
      setLastUpdate(new Date());
      
      // Получаем статус сервера
      const statusData = await fetchACServerStatus(serverId);
      if (typeof statusData === 'object' && 'ok' in statusData) {
        setServerStatus(statusData as ACServerStatus);
      }
      
    } catch (err) {
      console.error('Error fetching live timing data:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  }, [serverId]);

  // Первоначальная загрузка
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Автообновление каждые 5 секунд
  useEffect(() => {
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Сортировка онлайн драйверов по позиции
  const sortedOnlineDrivers = data?.data.ConnectedDrivers?.sort((a, b) => {
    if (a.Position !== b.Position) {
      return a.Position - b.Position;
    }
    // При одинаковой позиции сортируем по GUID для стабильности
    return a.DriverGUID.localeCompare(b.DriverGUID);
  }) || [];

  // Сортировка офлайн драйверов по лучшему времени
  const sortedOfflineDrivers = data?.data.DisconnectedDrivers?.sort((a, b) => {
    if (a.BestLap !== b.BestLap) {
      return a.BestLap - b.BestLap; // Сортируем по лучшему времени (быстрее = выше)
    }
    // При одинаковом времени сортируем по GUID для стабильности
    return a.DriverGUID.localeCompare(b.DriverGUID);
  }) || [];

  const formatLastUpdate = (date: Date) => {
    return date.toLocaleTimeString('ru-RU', { 
      timeZone: 'Europe/Moscow',
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    });
  };

  if (loading) {
    return (
      <div className={`flex items-center justify-center p-12 ${className}`}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <div className="text-gray-400 text-lg font-medium">Загрузка live timing...</div>
          <div className="text-gray-500 text-sm mt-2">Подключение к серверу {serverId}</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`p-6 bg-gradient-to-br from-red-900/20 to-red-800/10 border border-red-500/30 rounded-xl backdrop-blur-sm ${className}`}>
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
          <div className="text-red-400 font-semibold text-lg">Ошибка подключения</div>
        </div>
        <div className="text-red-300 text-sm mb-4">{error}</div>
        {lastUpdate && (
          <div className="text-red-300 text-xs opacity-75">
            Последнее обновление: {formatLastUpdate(lastUpdate)} MSK
          </div>
        )}
      </div>
    );
  }

  if (!data || !data.data) {
    return (
      <div className={`p-6 bg-gradient-to-br from-yellow-900/20 to-yellow-800/10 border border-yellow-500/30 rounded-xl backdrop-blur-sm ${className}`}>
        <div className="flex items-center space-x-3">
          <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
          <div className="text-yellow-400 font-semibold">Нет данных для отображения</div>
        </div>
      </div>
    );
  }

  const session = data.data;
  const isOffline = data.offline;

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Современный заголовок сессии */}
      <div className="bg-gradient-to-br from-slate-800 via-slate-900 to-slate-800 rounded-2xl p-6 border border-slate-700/50 shadow-2xl backdrop-blur-sm">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
              <h2 className="text-2xl font-bold bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
                {session.ServerName || `Сервер ${serverId}`}
              </h2>
              {isOffline && (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-900/50 text-red-300 border border-red-700/50">
                  ОФФЛАЙН
                </span>
              )}
            </div>
            
            {/* Информация о сессии в карточках */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
              {session.Track && (
                <div className="bg-slate-700/30 rounded-xl p-4 border border-slate-600/30">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="text-2xl">🏁</span>
                    <span className="text-slate-300 text-sm font-medium">Трасса</span>
                  </div>
                  <div className="text-white font-semibold">
                    {session.Track}
                    {session.TrackConfig && (
                      <span className="text-slate-400 text-sm ml-2">({session.TrackConfig})</span>
                    )}
                  </div>
                </div>
              )}
              
              {session.Type !== undefined && (
                <div className="bg-slate-700/30 rounded-xl p-4 border border-slate-600/30">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="text-2xl">📋</span>
                    <span className="text-slate-300 text-sm font-medium">Сессия</span>
                  </div>
                  <div className="text-white font-semibold">
                    {getSessionTypeName(session.Type)}
                  </div>
                </div>
              )}
              
              {session.WeatherGraphics && (
                <div className="bg-slate-700/30 rounded-xl p-4 border border-slate-600/30">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="text-2xl">{getWeatherIcon(session.WeatherGraphics)}</span>
                    <span className="text-slate-300 text-sm font-medium">Погода</span>
                  </div>
                  <div className="text-white font-semibold">
                    {getWeatherName(session.WeatherGraphics)}
                  </div>
                </div>
              )}
              
              {session.AmbientTemp > 0 && (
                <div className="bg-slate-700/30 rounded-xl p-4 border border-slate-600/30">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="text-2xl">🌡️</span>
                    <span className="text-slate-300 text-sm font-medium">Температура</span>
                  </div>
                  <div className="text-white font-semibold">
                    Воздух: {session.AmbientTemp}°C
                  </div>
                  <div className="text-slate-400 text-sm">
                    Асфальт: {session.RoadTemp}°C
                  </div>
                </div>
              )}
            </div>
            
            {/* Время сессии */}
            {session.ElapsedMilliseconds > 0 && (
              <div className="bg-gradient-to-r from-blue-900/30 to-purple-900/30 rounded-xl p-4 border border-blue-700/30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <span className="text-2xl">⏱️</span>
                    <div>
                      <div className="text-slate-300 text-sm font-medium">Время сессии</div>
                      <div className="text-white font-bold text-xl">
                        {formatSessionTime(session.ElapsedMilliseconds)}
                      </div>
                    </div>
                  </div>
                  {session.Time > 0 && (
                    <div className="text-right">
                      <div className="text-slate-300 text-sm font-medium">Осталось</div>
                      <div className="text-green-400 font-bold text-xl">
                        {formatRemainingTime(session.ElapsedMilliseconds, session.Time)}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          
          <div className="text-right ml-6">
            <div className="bg-slate-700/30 rounded-xl p-4 border border-slate-600/30">
              <div className="text-slate-300 text-sm font-medium mb-2">Обновлено</div>
              <div className="text-white font-mono text-lg">
                {lastUpdate && formatLastUpdate(lastUpdate)}
              </div>
              <div className="text-slate-400 text-xs mt-1">MSK</div>
            </div>
            
            {serverStatus && (
              <div className="bg-slate-700/30 rounded-xl p-4 border border-slate-600/30 mt-4">
                <div className="text-slate-300 text-sm font-medium mb-2">Пилоты</div>
                <div className="text-white font-bold text-2xl">
                  {serverStatus.num_connected_drivers}
                </div>
                <div className="text-slate-400 text-xs">онлайн</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Таблица онлайн драйверов */}
      {sortedOnlineDrivers.length > 0 && (
        <div className="bg-gradient-to-br from-slate-800 via-slate-900 to-slate-800 rounded-2xl overflow-hidden border border-slate-700/50 shadow-2xl">
          <div className="bg-gradient-to-r from-green-900/40 to-emerald-900/40 px-6 py-4 border-b border-green-700/30">
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
              <h3 className="text-green-400 font-bold text-lg">
                🟢 Онлайн пилоты
              </h3>
              <span className="bg-green-900/50 text-green-300 px-3 py-1 rounded-full text-sm font-medium">
                {sortedOnlineDrivers.length}
              </span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-700/50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-300 uppercase tracking-wider">
                    #
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Пилот
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Авто
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Best
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Last
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Laps
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Delta
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Speed
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Cuts
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {sortedOnlineDrivers.map((driver, index) => (
                  <tr key={driver.DriverGUID} className="hover:bg-slate-700/30 transition-all duration-200 group">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-3">
                        <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                          driver.Position === 1 ? 'bg-yellow-900/50 text-yellow-300 border border-yellow-600/50' :
                          driver.Position === 2 ? 'bg-slate-600/50 text-slate-300 border border-slate-500/50' :
                          driver.Position === 3 ? 'bg-orange-900/50 text-orange-300 border border-orange-600/50' :
                          'bg-slate-700/50 text-white border border-slate-600/50'
                        }`}>
                          {driver.Position}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-white font-bold text-lg group-hover:text-blue-300 transition-colors">
                          {driver.DriverName}
                        </div>
                        {driver.TeamName && (
                          <div className="text-slate-400 text-sm font-medium">{driver.TeamName}</div>
                        )}
                        {/* Информация о секторах */}
                        {(() => {
                          const sectors = getDriverSectors(driver);
                          if (sectors && sectors.length > 0) {
                            return (
                              <div className="mt-2 space-y-1">
                                {sectors.map((sector) => (
                                  <div key={sector.index} className="flex items-center space-x-2 text-xs">
                                    <span className="text-slate-500">S{sector.index}:</span>
                                    {sector.current && (
                                      <span className={`font-mono ${
                                        sector.current.isBest ? 'text-yellow-400' :
                                        sector.current.isDriversBest ? 'text-green-400' : 'text-slate-300'
                                      }`}>
                                        {formatSectorTime(sector.current.time)}
                                      </span>
                                    )}
                                    {sector.current?.cuts > 0 && (
                                      <span className="text-red-400 text-xs">
                                        ({sector.current.cuts})
                                      </span>
                                    )}
                                  </div>
                                ))}
                              </div>
                            );
                          }
                          return null;
                        })()}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-white font-semibold">{driver.CarName}</div>
                        <div className="text-slate-400 text-sm">{driver.Tyres}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-green-400 font-mono text-lg font-bold">
                        {formatLapTime(driver.BestLap)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-slate-300 font-mono text-lg">
                        {formatLapTime(driver.LastLap)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-white font-bold">
                        {driver.NumLaps}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`font-mono text-sm ${
                        driver.DeltaToBest > 0 ? 'text-red-400' : 
                        driver.DeltaToBest < 0 ? 'text-green-400' : 'text-slate-400'
                      }`}>
                        {formatDelta(driver.DeltaToBest)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-slate-300 text-sm font-medium">
                        {driver.TopSpeedThisLap > 0 ? `${Math.round(driver.TopSpeedThisLap)} км/ч` : '—'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        {(() => {
                          const totalCuts = getTotalCuts(driver);
                          const isValid = isLapValid(driver);
                          return (
                            <>
                              <span className={`text-sm font-medium ${
                                totalCuts === 0 ? 'text-green-400' :
                                totalCuts < 5 ? 'text-yellow-400' : 'text-red-400'
                              }`}>
                                {totalCuts}
                              </span>
                              {!isValid && (
                                <span className="text-xs text-red-400 font-bold">
                                  INVALID
                                </span>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        {driver.IsInPits && (
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-orange-900/50 text-orange-300 border border-orange-600/50">
                            PIT
                          </span>
                        )}
                        {driver.BlueFlag && (
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-blue-900/50 text-blue-300 border border-blue-600/50">
                            BLUE
                          </span>
                        )}
                        {driver.DRSActive && (
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-purple-900/50 text-purple-300 border border-purple-600/50">
                            DRS
                          </span>
                        )}
                        {driver.Ping > 0 && (
                          <span className={`text-xs ${
                            driver.Ping < 50 ? 'text-green-400' :
                            driver.Ping < 100 ? 'text-yellow-400' : 'text-red-400'
                          }`}>
                            {driver.Ping}ms
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Таблица офлайн драйверов */}
      {sortedOfflineDrivers.length > 0 && (
        <div className="bg-gradient-to-br from-slate-800 via-slate-900 to-slate-800 rounded-2xl overflow-hidden border border-slate-700/50 shadow-2xl">
          <div className="bg-gradient-to-r from-slate-700/40 to-gray-700/40 px-6 py-4 border-b border-slate-600/30">
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-slate-500 rounded-full"></div>
              <h3 className="text-slate-400 font-bold text-lg">
                🔴 Офлайн пилоты
              </h3>
              <span className="bg-slate-700/50 text-slate-300 px-3 py-1 rounded-full text-sm font-medium">
                {sortedOfflineDrivers.length}
              </span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-700/30">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">
                    #
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Пилот
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Авто
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Best
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Laps
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/30">
                {sortedOfflineDrivers.map((driver, index) => (
                  <tr key={driver.DriverGUID} className="hover:bg-slate-700/20 transition-all duration-200 opacity-75">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-slate-400 font-medium">{index + 1}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-slate-300 font-semibold">{driver.DriverName}</div>
                        {driver.TeamName && (
                          <div className="text-slate-500 text-sm">{driver.TeamName}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="bg-slate-700/20 rounded-lg p-3 border border-slate-600/20">
                        <div className="text-slate-400 font-medium">{driver.CarName}</div>
                        <div className="text-slate-600 text-sm">{driver.Tyres}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-yellow-400 font-mono text-lg font-bold">
                        {formatLapTime(driver.BestLap)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-slate-400 font-medium">{driver.NumLaps}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-slate-700/50 text-slate-300 border border-slate-600/50">
                        ОФФЛАЙН
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Сообщение если нет пилотов */}
      {sortedOnlineDrivers.length === 0 && sortedOfflineDrivers.length === 0 && (
        <div className="bg-gradient-to-br from-slate-800 via-slate-900 to-slate-800 rounded-2xl p-12 text-center border border-slate-700/50 shadow-2xl">
          <div className="text-6xl mb-4">🏁</div>
          <div className="text-slate-400 text-xl font-medium mb-2">
            Нет пилотов в сессии
          </div>
          <div className="text-slate-500 text-sm">
            Ожидание подключения пилотов...
          </div>
        </div>
      )}

      {/* Статус сервера */}
      {serverStatus && (
        <div className="bg-gradient-to-br from-slate-800 via-slate-900 to-slate-800 rounded-2xl p-6 border border-slate-700/50 shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-6">
              <div className="flex items-center space-x-3">
                <span className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-bold ${
                  serverStatus.ok 
                    ? 'bg-green-900/50 text-green-300 border border-green-600/50' 
                    : 'bg-red-900/50 text-red-300 border border-red-600/50'
                }`}>
                  <div className={`w-2 h-2 rounded-full mr-2 ${serverStatus.ok ? 'bg-green-400' : 'bg-red-400'}`}></div>
                  {serverStatus.ok ? 'ONLINE' : 'OFFLINE'}
                </span>
              </div>
              <div className="text-slate-300 font-semibold">
                {serverStatus.server_name}
              </div>
              <div className="text-slate-400 text-sm">
                v{serverStatus.version}
              </div>
            </div>
            <div className="text-slate-400 text-sm font-medium">
              Uptime: {serverStatus.uptime}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
