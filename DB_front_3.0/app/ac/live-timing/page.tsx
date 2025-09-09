
'use client';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { 
  fetchACServerStatus, 
  fetchACLiveLeaderboard, 
  formatLapTime,
  formatDelta,
  formatSectorTime,
  getDriverSectors,
  getTotalCuts,
  isLapValid,
  formatSessionTime,
  formatRemainingTime,
  getWeatherName,
  getWeatherIcon,
  getSessionTypeName,
  getSessionBestTime
} from '../../lib/api';
import Navigation from '../../components/Navigation';

export default function ACLiveTiming() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [selectedServer, setSelectedServer] = useState(3); // По умолчанию сервер 3
  
  // Состояние для реальных данных
  const [serverStatuses, setServerStatuses] = useState({});
  const [allServersData, setAllServersData] = useState({}); // Данные всех серверов
  const [liveData, setLiveData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sessionTime, setSessionTime] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Загрузка статусов серверов
  useEffect(() => {
    const fetchServerStatuses = async () => {
      try {
        console.log('🔄 Загружаем статусы серверов...');
        const statuses = await fetchACServerStatus();
        console.log('✅ Статусы серверов получены:', statuses);
        setServerStatuses(statuses);
      } catch (error) {
        console.error('❌ Ошибка загрузки статусов серверов:', error);
      }
    };

    fetchServerStatuses();
    const interval = setInterval(fetchServerStatuses, 10000); // Обновляем каждые 10 секунд
    return () => clearInterval(interval);
  }, []);

  // Загрузка данных для всех серверов
  useEffect(() => {
    const fetchAllServersData = async () => {
      const allData = {};
      
      // Загружаем данные для каждого сервера последовательно
      try {
        const data0 = await fetchACLiveLeaderboard(0);
        allData[0] = data0;
      } catch (err) {
        console.error('Error fetching server 0:', err);
        allData[0] = null;
      }

      try {
        const data1 = await fetchACLiveLeaderboard(1);
        allData[1] = data1;
      } catch (err) {
        console.error('Error fetching server 1:', err);
        allData[1] = null;
      }

      try {
        const data2 = await fetchACLiveLeaderboard(2);
        allData[2] = data2;
      } catch (err) {
        console.error('Error fetching server 2:', err);
        allData[2] = null;
      }

      try {
        const data3 = await fetchACLiveLeaderboard(3);
        allData[3] = data3;
      } catch (err) {
        console.error('Error fetching server 3:', err);
        allData[3] = null;
      }

      setAllServersData(allData);
      
      // Временная отладка
      console.log('All servers data loaded:', {
        server0: allData[0]?.data?.Track,
        server1: allData[1]?.data?.Track,
        server2: allData[2]?.data?.Track,
        server3: allData[3]?.data?.Track
      });
    };

    fetchAllServersData();
    const interval = setInterval(fetchAllServersData, 5000); // Обновляем каждые 5 секунд
    return () => clearInterval(interval);
  }, []);

  // Загрузка live данных для выбранного сервера
  useEffect(() => {
    const fetchLiveData = async () => {
      try {
        console.log('🔄 Загружаем данные для сервера:', selectedServer);
        setError(null);
        setLoading(true);
        const data = await fetchACLiveLeaderboard(selectedServer);
        console.log('✅ Данные получены для сервера', selectedServer, ':', data);
        setLiveData(data);
        
        // Обновляем время сессии при получении новых данных
        if (data?.data?.ElapsedMilliseconds) {
          setSessionTime(data.data.ElapsedMilliseconds);
        }
      } catch (err) {
        console.error('❌ Ошибка загрузки данных для сервера', selectedServer, ':', err);
        console.error('Детали ошибки:', err.message, err.stack);
        setError(err instanceof Error ? err.message : 'Failed to fetch data');
      } finally {
        setLoading(false);
      }
    };

    fetchLiveData();
    const interval = setInterval(fetchLiveData, 5000); // Обновляем каждые 5 секунд
    return () => clearInterval(interval);
  }, [selectedServer]);

  // Реальное время сессии (обновляется каждую секунду между API запросами)
  useEffect(() => {
    if (!liveData?.data?.ElapsedMilliseconds) return;
    
    const timer = setInterval(() => {
      setSessionTime(prev => {
        // Проверяем, что не превышаем общее время сессии
        const totalMs = (liveData.data.Time || 0) * 60 * 1000;
        const newTime = prev + 1000;
        return newTime <= totalMs ? newTime : totalMs;
      });
    }, 1000);
    
    return () => clearInterval(timer);
  }, [liveData?.data?.ElapsedMilliseconds, liveData?.data?.Time]);


  // Функция для форматирования названий трасс
  const formatTrackName = (trackName) => {
    if (!trackName) return 'Неизвестная трасса';
    
    const trackMap = {
      'fort_groznyi': 'Fort Groznyi',
      'spa': 'Circuit de Spa-Francorchamps',
      'ks_nordschleife': 'Nürburgring Nordschleife',
      'nring_smp': 'Нижний Новгород SMP',
      'monza': 'Monza Circuit',
      'silverstone': 'Silverstone Circuit',
      'red_bull_ring': 'Red Bull Ring',
      'brands_hatch': 'Brands Hatch',
      'donington': 'Donington Park',
      'imola': 'Imola Circuit',
      'mugello': 'Mugello Circuit',
      'zandvoort': 'Circuit Zandvoort',
      'paul_ricard': 'Circuit Paul Ricard',
      'hungaroring': 'Hungaroring',
      'interlagos': 'Interlagos Circuit',
      'suzuka': 'Suzuka Circuit',
      'fuji': 'Fuji Speedway',
      'shanghai': 'Shanghai International Circuit',
      'sochi': 'Sochi Autodrom',
      'baku': 'Baku City Circuit',
      'singapore': 'Marina Bay Street Circuit',
      'abudhabi': 'Yas Marina Circuit',
      'melbourne': 'Melbourne Grand Prix Circuit',
      'montreal': 'Circuit Gilles Villeneuve',
      'mexico': 'Autódromo Hermanos Rodríguez',
      'austin': 'Circuit of the Americas',
      'bahrain': 'Bahrain International Circuit',
      'jeddah': 'Jeddah Corniche Circuit',
      'miami': 'Miami International Autodrome',
      'las_vegas': 'Las Vegas Strip Circuit'
    };
    
    return trackMap[trackName.toLowerCase()] || trackName;
  };

  // Генерация данных серверов из API
  const servers = [0, 1, 2, 3].map(id => {
    const status = serverStatuses[id];
    const serverData = allServersData[id]; // Получаем данные конкретного сервера
    
    // Улучшенная проверка статуса сервера
    let isOnline = false;
    if (status) {
      // Проверяем что сервер отвечает и данные свежие (не старше 2 минут)
      const lastCheck = status.last_check ? new Date(status.last_check) : null;
      const now = new Date();
      const timeDiff = lastCheck ? (now.getTime() - lastCheck.getTime()) / 1000 : Infinity;
      
      // Простая и надежная логика определения онлайн статуса:
      // 1. Сервер должен отвечать (status.ok)
      // 2. Данные должны быть свежими (timeDiff < 120)  
      // 3. Событие должно быть в процессе (event_in_progress) - главный критерий!
      
      isOnline = status.ok && 
                timeDiff < 120 && 
                status.event_in_progress;
    }
    
    const isLive = status?.event_in_progress || false;
    
    return {
      id,
      name: status?.server_name || `Server ${id}`,
      track: formatTrackName(serverData?.data?.Track) || 'Неизвестная трасса',
      isOnline,
      isLive,
      pilots: status?.num_connected_drivers || 0,
      maxPilots: 32, // Обычно AC серверы поддерживают до 32 слотов
      sessionType: getSessionTypeName(serverData?.data?.Type) || 'Неизвестно',
      sessionTypeId: serverData?.data?.Type || 0,
      sessionDurationMinutes: serverData?.data?.Time || 0,
      weather: {
        condition: getWeatherName(serverData?.data?.WeatherGraphics) || 'Неизвестно',
        wind: 'Нет данных',
        windDirection: ''
      },
      airTemp: serverData?.data?.AmbientTemp ? `${serverData.data.AmbientTemp}°C` : 'Неизвестно',
      trackTemp: serverData?.data?.RoadTemp ? `${serverData.data.RoadTemp}°C` : 'Неизвестно',
      sessionDuration: serverData?.data?.Time ? `${serverData.data.Time} мин` : 'Неизвестно',
      sessionRemaining: serverData?.data?.ElapsedMilliseconds ? 
        formatRemainingTime(serverData.data.ElapsedMilliseconds, serverData.data.Time) : 'Неизвестно',
      connectUrl: id === 0 ? `https://acstuff.ru/s/q:race/online/join?httpPort=9111&ip=5.188.158.134` :
                 id === 1 ? `https://acstuff.ru/s/q:race/online/join?httpPort=9601&ip=5.188.158.134` :
                 id === 2 ? `https://acstuff.ru/s/q:race/online/join?httpPort=9602&ip=5.188.158.134` :
                 `https://acstuff.ru/s/q:race/online/join?httpPort=9603&ip=5.188.158.134`
    };
  });

  // Функция для получения лучшего ВАЛИДНОГО времени сессии (без срезок)
  const getSessionBestValidTime = () => {
    let bestTime = Infinity;
    let bestDriver = '';
    
    // Проверяем онлайн пилотов
    liveData?.data?.ConnectedDrivers?.forEach(driver => {
      const carModel = driver.CarInfo?.CarModel || Object.keys(driver.Cars || {})[0];
      const carData = driver.Cars?.[carModel];
      
      if (carData?.BestLap && carData.BestLap > 0) {
        // Проверяем что лучший круг валидный (все сектора без срезок)
        const isValidBestLap = carData.BestLapSplits && 
          Object.values(carData.BestLapSplits).every(sector => sector.Cuts === 0);
        
        if (isValidBestLap && carData.BestLap < bestTime) {
          bestTime = carData.BestLap;
          bestDriver = driver.CarInfo?.DriverName || 'Неизвестный пилот';
        }
      }
    });
    
    // Проверяем офлайн пилотов
    liveData?.data?.DisconnectedDrivers?.forEach(driver => {
      Object.values(driver.Cars || {}).forEach(carData => {
        // Проверяем что все сектора валидные (без срезок)
        const isValidLap = carData.BestLapSplits && 
          Object.values(carData.BestLapSplits).every(sector => sector.Cuts === 0);
        
        if (isValidLap && carData.BestLap && carData.BestLap > 0 && carData.BestLap < bestTime) {
          bestTime = carData.BestLap;
          bestDriver = driver.CarInfo?.DriverName || 'Неизвестный пилот';
        }
      });
    });
    
    return bestTime !== Infinity ? { time: bestTime, driver: bestDriver } : null;
  };

  // Получение лучшего ВАЛИДНОГО времени сессии
  const sessionBestTime = getSessionBestValidTime();

  // Функция для получения лучших ВАЛИДНЫХ секторов сессии (без срезок)
  const getSessionBestSectors = () => {
    const bestSectors = [Infinity, Infinity, Infinity]; // Инициализируем максимальными значениями
    
    // Проверяем онлайн пилотов
    liveData?.data?.ConnectedDrivers?.forEach(driver => {
      const sectors = getDriverSectors(driver);
      if (sectors) {
        sectors.forEach((sector, index) => {
          // Проверяем что сектор валидный (без срезок) и лучше текущего
          if (sector.best?.time && 
              sector.best.time > 0 && 
              sector.best.cuts === 0 && // ТОЛЬКО валидные сектора!
              sector.best.time < bestSectors[index]) {
            bestSectors[index] = sector.best.time;
          }
        });
      }
    });

    // Проверяем офлайн пилотов
    liveData?.data?.DisconnectedDrivers?.forEach(driver => {
      Object.values(driver.Cars || {}).forEach(carData => {
        if (carData.BestLapSplits) {
          Object.entries(carData.BestLapSplits).forEach(([sectorIndex, sectorData]) => {
            const index = parseInt(sectorIndex);
            // Проверяем что сектор валидный (без срезок) и лучше текущего
            if (sectorData.SplitTime && 
                sectorData.SplitTime > 0 && 
                sectorData.Cuts === 0 && // ТОЛЬКО валидные сектора!
                sectorData.SplitTime < bestSectors[index]) {
              bestSectors[index] = sectorData.SplitTime;
            }
          });
        }
      });
    });

    return bestSectors.map(time => time === Infinity ? null : time);
  };

  const sessionBestSectors = getSessionBestSectors();



  // Функция для расчета gap до лидера по лучшему кругу
  const calculateGapToLeader = (currentDriverBestLap, leaderBestLap) => {
    if (!currentDriverBestLap || !leaderBestLap || currentDriverBestLap <= 0 || leaderBestLap <= 0) {
      return '---';
    }
    
    const gapSeconds = (currentDriverBestLap - leaderBestLap) / 1000000000; // Конвертируем из наносекунд в секунды
    
    
    if (gapSeconds <= 0.001) { // Если разница меньше 1мс, считаем лидером
      return '---'; // Лидер
    }
    
    return `+${gapSeconds.toFixed(3)}`;
  };

  // Найдем абсолютного лидера сессии (лучшее валидное время среди всех пилотов)
  const getAbsoluteSessionLeader = () => {
    let bestTime = Infinity;
    let leaderInfo = null;
    
    // Проверяем онлайн пилотов
    liveData?.data?.ConnectedDrivers?.forEach(driver => {
      const carModel = driver.CarInfo?.CarModel || Object.keys(driver.Cars || {})[0];
      const carData = driver.Cars?.[carModel];
      
      if (carData?.BestLap && carData.BestLap > 0) {
        // Проверяем что лучший круг валидный (все сектора без срезок)
        const isValidBestLap = carData.BestLapSplits && 
          Object.values(carData.BestLapSplits).every(sector => sector.Cuts === 0);
        
        if (isValidBestLap && carData.BestLap < bestTime) {
          bestTime = carData.BestLap;
          leaderInfo = {
            name: driver.CarInfo?.DriverName || 'Неизвестный пилот',
            time: carData.BestLap,
            type: 'online'
          };
        }
      }
    });
    
    // Проверяем офлайн пилотов
    liveData?.data?.DisconnectedDrivers?.forEach(driver => {
      Object.values(driver.Cars || {}).forEach(carData => {
        // Проверяем что все сектора валидные (без срезок)
        const isValidLap = carData.BestLapSplits && 
          Object.values(carData.BestLapSplits).every(sector => sector.Cuts === 0);
        
        if (isValidLap && carData.BestLap && carData.BestLap > 0 && carData.BestLap < bestTime) {
          bestTime = carData.BestLap;
          leaderInfo = {
            name: driver.CarInfo?.DriverName || 'Неизвестный пилот',
            time: carData.BestLap,
            type: 'offline'
          };
        }
      });
    });
    
    return leaderInfo;
  };

  const absoluteLeader = getAbsoluteSessionLeader();

  // Генерация данных пилотов из API
  const onlinePilots = liveData?.data?.ConnectedDrivers?.map(driver => {
    const sectors = getDriverSectors(driver);
    const totalCuts = getTotalCuts(driver);
    const isValid = isLapValid(driver);
    
    // Получаем данные лучшего круга из Cars
    const carModel = driver.CarInfo?.CarModel || Object.keys(driver.Cars || {})[0];
    const carData = driver.Cars?.[carModel];
    const bestLapTime = carData?.BestLap;
    
    // Проверяем, является ли это лучшим кругом сессии
    const isSessionBestLap = sessionBestTime && bestLapTime === sessionBestTime.time;
    
    // Проверяем валидность последнего круга
    const isLastLapValid = carData?.CurrentLapSplits ? 
      Object.values(carData.CurrentLapSplits).every(sector => sector.Cuts === 0) : 
      (bestLapTime && bestLapTime > 0); // Если нет данных о секторах, считаем валидным только если есть лучший круг
    
    // Проверяем, какие сектора являются лучшими в сессии (только валидные!)
    const isBestSector = sectors ? sectors.map((sector, index) => 
      sessionBestSectors[index] && 
      sector.best?.time === sessionBestSectors[index] &&
      sector.best?.cuts === 0 // Проверяем что сектор валидный
    ) : [false, false, false];
    
    return {
      position: driver.Position,
      driver: driver.DriverName,
      team: driver.TeamName || 'Без команды',
      car: driver.CarName,
      carNumber: driver.RaceNumber ? `#${driver.RaceNumber}` : '',
      bestLap: formatLapTime(bestLapTime),
      bestSectors: sectors ? sectors.map(s => formatSectorTime(s.best?.time || 0)) : ['--', '--', '--'],
      lastLap: formatLapTime(carData?.LastLap),
      lastLapTime: carData?.LastLap, // Время в наносекундах для сравнения
      lastSectors: sectors ? sectors.map(s => formatSectorTime(s.current?.time || 0)) : ['--', '--', '--'],
      laps: driver.NumLaps,
      gap: calculateGapToLeader(bestLapTime, absoluteLeader?.time),
      speed: Math.round(driver.TopSpeedThisLap || 0),
      status: driver.IsInPits ? 'Пит' : 'Трек',
      ping: driver.Ping,
      cuts: totalCuts,
      isValid,
      isSessionBestLap,
      isBestSector,
      isLastLapValid
    };
  }) || [];

  const offlinePilots = liveData?.data?.DisconnectedDrivers?.flatMap(driver => {
    // Развертываем все машины пилота в отдельные записи
    return Object.entries(driver.Cars || {}).map(([carModel, carData]) => {
      // Создаем временный объект драйвера для функции getDriverSectors
      const tempDriver = {
        ...driver,
        CarInfo: {
          ...driver.CarInfo,
          CarModel: carModel
        },
        Cars: {
          [carModel]: carData
        }
      };
      
      const sectors = getDriverSectors(tempDriver);
      
      // Проверяем, является ли это лучшим кругом сессии
      const isSessionBestLap = sessionBestTime && carData.BestLap === sessionBestTime.time;
      
      // Проверяем валидность последнего круга для офлайн пилотов
      const isLastLapValid = carData.CurrentLapSplits ? 
        Object.values(carData.CurrentLapSplits).every(sector => sector.Cuts === 0) : 
        (carData.BestLap && carData.BestLap > 0); // Если нет данных о секторах, считаем валидным только если есть лучший круг
      
      // Используем BestLapSplits для секторов лучшего круга
      let bestSectors = ['--', '--', '--'];
      let isBestSector = [false, false, false];
      
      if (carData.BestLapSplits) {
        const sortedSectors = Object.keys(carData.BestLapSplits)
          .sort((a, b) => parseInt(a) - parseInt(b));
        
        bestSectors = sortedSectors.map(key => formatSectorTime(carData.BestLapSplits[key].SplitTime || 0));
        
        // Проверяем, какие сектора являются лучшими в сессии (только валидные!)
        isBestSector = sortedSectors.map((key, index) => {
          const sectorIndex = parseInt(key);
          const sectorData = carData.BestLapSplits[key];
          return sessionBestSectors[sectorIndex] && 
                 sectorData.SplitTime === sessionBestSectors[sectorIndex] &&
                 sectorData.Cuts === 0; // Проверяем что сектор валидный
        });
        
        // Дополняем до 3 секторов если нужно
        while (bestSectors.length < 3) {
          bestSectors.push('--');
          isBestSector.push(false);
        }
      }
      
      return {
        driver: driver.CarInfo?.DriverName || 'Неизвестный пилот',
        team: driver.CarInfo?.TeamName || 'Без команды',
        car: carData.CarName,
        carNumber: carData.RaceNumber ? `#${carData.RaceNumber}` : '',
        bestLap: formatLapTime(carData.BestLap),
        bestSectors: bestSectors,
        laps: carData.NumLaps,
        gap: calculateGapToLeader(carData.BestLap, absoluteLeader?.time),
        topSpeed: Math.round(carData.TopSpeedBestLap || 0),
        position: driver.Position || '-',
        isSessionBestLap,
        isBestSector,
        isLastLapValid
      };
    });
  }) || [];

  // Подсчет уникальных пилотов
  const uniqueOfflinePilots = new Set(offlinePilots.map(pilot => pilot.driver)).size;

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





  const currentServer = servers[selectedServer];

  // Функция для подключения к серверу
  const connectToServer = (server) => {
    if (server.isOnline) {
      // Используем ссылку из объекта сервера
      window.open(server.connectUrl, '_blank');
    }
  };

  // Показываем загрузку если данные еще не загружены
  if (loading && !liveData) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mx-auto mb-4"></div>
          <div className="text-white text-lg">Загрузка данных...</div>
        </div>
      </div>
    );
  }

  // Показываем ошибку если что-то пошло не так
  if (error && !liveData) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <div className="text-white text-lg mb-2">Ошибка загрузки данных</div>
          <div className="text-gray-400">{error}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <Navigation />

      <div className="max-w-full mx-auto px-4 py-8">
        {/* Заголовок */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Лайв тайминг Assetto Corsa</h1>
          <p className="text-gray-400">Онлайн-тайминг сессий в реальном времени</p>
        </div>

        {/* 2. Селектор серверов - Компактные карточки */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white mb-4">Выберите сервер</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {servers.map((server) => (
              <button
                key={server.id}
                onClick={() => setSelectedServer(server.id)}
                className={`p-4 rounded-lg border-2 transition-all cursor-pointer text-left ${
                  selectedServer === server.id
                    ? 'border-red-500 bg-red-900/30 shadow-lg shadow-red-900/20'
                    : 'border-gray-600 hover:border-gray-500 bg-gray-800 hover:bg-gray-700'
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <div className="text-xl font-bold text-white bg-gray-700 w-8 h-8 rounded-lg flex items-center justify-center">
                      {server.id}
                    </div>
                    <div className={`w-3 h-3 rounded-full ${server.isOnline ? 'bg-green-500 animate-pulse' : 'bg-red-500'} shadow-lg`} title={server.isOnline ? 'Сервер онлайн' : 'Сервер офлайн'}></div>
                  </div>
                  {selectedServer === server.id && server.isLive && server.isOnline && (
                    <span className="px-2 py-1 bg-red-600 text-white text-xs rounded-full font-medium animate-pulse">
                      LIVE
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="font-bold text-white text-base">{server.name}</div>
                  <div className="text-xs text-gray-300 flex items-center">
                    <i className="ri-map-pin-line mr-1.5 w-3 h-3 flex items-center justify-center"></i>
                    {server.isOnline ? server.track : 'Неизвестная трасса'}
                  </div>
                  <div className="text-xs text-gray-300 flex items-center">
                    <i className="ri-user-line mr-1.5 w-3 h-3 flex items-center justify-center"></i>
                    {server.pilots} пилотов онлайн
                  </div>
                  
                  <div className={`text-xs font-medium ${server.isOnline ? 'text-gray-400' : 'text-red-400'}`}>
                    {server.isOnline ? server.sessionType : 'Сервер офлайн'}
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
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 space-y-3 sm:space-y-0">
                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  {currentServer.name} - {formatTrackName(liveData?.data?.Track)}
                </h2>
                <div className="flex space-x-3">
                  <button
                    onClick={() => connectToServer(currentServer)}
                    className="flex items-center justify-center space-x-2 px-4 py-2 bg-green-900/30 text-green-400 rounded-lg border border-green-700 hover:bg-green-900/50 transition-colors cursor-pointer text-sm sm:text-base"
                  >
                    <i className="ri-link w-4 h-4 flex items-center justify-center"></i>
                    <span className="hidden sm:inline">Подключиться к серверу</span>
                    <span className="sm:hidden">Подключиться</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-blue-900/30 p-2 rounded-lg border border-blue-700">
                  <h3 className="font-semibold text-blue-400 mb-1 flex items-center text-xs">
                    <i className="ri-gamepad-line mr-2 w-3 h-3 flex items-center justify-center"></i>
                    Сессия
                  </h3>
                  <div className="text-white text-sm font-semibold mb-1">{getSessionTypeName(liveData?.data?.Type)}</div>
                  <div className="text-white text-xs font-semibold">
                    Всего: {liveData?.data?.Time || 0} мин • Осталось: {formatRemainingTime(sessionTime, liveData?.data?.Time || 0)}
                  </div>
                </div>
                
                <div className="bg-green-900/30 p-2 rounded-lg border border-green-700">
                  <h3 className="font-semibold text-green-400 mb-1 flex items-center text-xs">
                    <i className="ri-cloudy-line mr-2 w-3 h-3 flex items-center justify-center"></i>
                    Погода и температура
                  </h3>
                  <div className="text-white text-sm font-semibold mb-1">{getWeatherName(liveData?.data?.WeatherGraphics)}</div>
                  <div className="text-white text-xs font-semibold">
                    Воздух: {liveData?.data?.AmbientTemp ? `${liveData.data.AmbientTemp}°C` : 'Неизвестно'} • Трасса: {liveData?.data?.RoadTemp ? `${liveData.data.RoadTemp}°C` : 'Неизвестно'}
                  </div>
                </div>
                
                <div className="bg-purple-900/30 p-2 rounded-lg border border-purple-700">
                  <h3 className="font-semibold text-purple-400 mb-1 flex items-center text-xs">
                    <i className="ri-user-line mr-2 w-3 h-3 flex items-center justify-center"></i>
                    Пилоты
                  </h3>
                  <div className="text-white text-sm font-semibold mb-1">
                    Онлайн: {onlinePilots.length}
                  </div>
                  <div className="text-white text-xs font-semibold">
                    Офлайн: {offlinePilots.length}
                  </div>
                </div>
                
                <div className="bg-yellow-900/30 p-2 rounded-lg border border-yellow-700">
                  <h3 className="font-semibold text-yellow-400 mb-1 flex items-center text-xs">
                    <i className="ri-trophy-line mr-2 w-3 h-3 flex items-center justify-center"></i>
                    Лучший круг
                  </h3>
                  {sessionBestTime ? (
                    <>
                      <div className="text-white text-sm font-mono font-semibold mb-1">
                        {formatLapTime(sessionBestTime.time)}
                      </div>
                      <div className="text-white text-xs font-semibold">
                        {sessionBestTime.driver}
                      </div>
                    </>
                  ) : (
                    <div className="text-white text-xs font-semibold">Нет данных</div>
                  )}
                </div>
              </div>


            </div>
          </div>
        )}

        {/* 4. Таблица пилотов - Онлайн */}
        {/* Анимированная карта трассы */}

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
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase">#</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase">Пилот</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase">Авто</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase">Лучший круг</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase">Последний круг</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase">Круги</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase">Gap</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase">Скорость</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase">Пинг</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {onlinePilots.map((pilot) => (
                      <tr key={pilot.position} className="hover:bg-gray-700">
                        <td className="px-4 py-4 text-center">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                            pilot.position === 1 ? 'bg-yellow-500 text-yellow-900' :
                            pilot.position === 2 ? 'bg-gray-400 text-gray-900' :
                            pilot.position === 3 ? 'bg-orange-600 text-orange-100' :
                            'bg-gray-600 text-white'
                          }`}>
                            {pilot.position}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <div>
                            <div className="font-medium text-white">{pilot.driver}</div>
                            <div className="text-sm text-gray-400">{pilot.team}</div>
                            <div className={`text-xs font-medium mt-1 ${getStatusColor(pilot.status)}`}>
                              {pilot.status}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <div className="text-sm text-white font-medium">{pilot.car}</div>
                          <div className="text-xs text-gray-400">{pilot.carNumber}</div>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <div className={`font-mono font-bold ${pilot.isSessionBestLap ? 'text-purple-400' : 'text-white'}`}>{pilot.bestLap}</div>
                          <div className="text-xs font-mono">
                            <span className={pilot.isBestSector[0] ? 'text-purple-400' : 'text-gray-400'}>S1: {pilot.bestSectors[0]}</span>{' '}
                            <span className={pilot.isBestSector[1] ? 'text-purple-400' : 'text-gray-400'}>S2: {pilot.bestSectors[1]}</span>{' '}
                            <span className={pilot.isBestSector[2] ? 'text-purple-400' : 'text-gray-400'}>S3: {pilot.bestSectors[2]}</span>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <div className={`font-mono ${
                            pilot.lastLapTime === sessionBestTime?.time ? 'text-purple-400' : // Лучший в сессии
                            !pilot.isLastLapValid ? 'text-red-400' : // Невалидный
                            'text-green-400' // Валидный
                          }`}>
                            {pilot.lastLap}
                          </div>
                          <div className="text-xs text-gray-400 font-mono">
                            S1: {pilot.lastSectors[0]} S2: {pilot.lastSectors[1]} S3: {pilot.lastSectors[2]}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <div className="text-white font-medium">{pilot.laps}</div>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <div className={`font-mono ${pilot.gap === '---' ? 'text-green-400' : 'text-yellow-400'}`}>
                            {pilot.gap}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <div className="text-white">{pilot.speed} км/ч</div>
                        </td>
                        <td className="px-4 py-4 text-center">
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
                Офлайн пилоты ({uniqueOfflinePilots})
              </h3>
            </div>
            
            <div className="bg-gray-800 rounded-b-lg border border-gray-700 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-700">
                    <tr>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase">#</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase">Пилот</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase">Авто</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase">Лучший круг</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase">Gap</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase">Круги</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase">Макс. скорость</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {offlinePilots.map((pilot, index) => (
                      <tr key={index} className="hover:bg-gray-700 opacity-75">
                        <td className="px-4 py-4 text-center">
                          <div className="text-center font-bold text-gray-400">
                            {index + 1}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <div className="flex items-center justify-center">
                            <i className="ri-wifi-off-line text-red-400 mr-3 w-4 h-4 flex items-center justify-center"></i>
                            <div>
                              <div className="font-medium text-gray-300">{pilot.driver}</div>
                              <div className="text-sm text-gray-500">{pilot.team}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <div className="text-sm text-gray-400 font-medium">{pilot.car}</div>
                          <div className="text-xs text-gray-500">{pilot.carNumber}</div>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <div className={`font-mono font-bold ${pilot.isSessionBestLap ? 'text-purple-400' : 'text-white'}`}>{pilot.bestLap}</div>
                          <div className="text-xs font-mono">
                            <span className={pilot.isBestSector[0] ? 'text-purple-400' : 'text-gray-500'}>S1: {pilot.bestSectors[0]}</span>{' '}
                            <span className={pilot.isBestSector[1] ? 'text-purple-400' : 'text-gray-500'}>S2: {pilot.bestSectors[1]}</span>{' '}
                            <span className={pilot.isBestSector[2] ? 'text-purple-400' : 'text-gray-500'}>S3: {pilot.bestSectors[2]}</span>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <div className={`font-mono ${pilot.gap === '---' ? 'text-green-400' : 'text-yellow-400'}`}>
                            {pilot.gap}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <div className="text-gray-400">{pilot.laps}</div>
                        </td>
                        <td className="px-4 py-4 text-center">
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

        {/* Индикатор обновления данных */}
        <div className="mt-8 text-center text-gray-500 text-sm">
          <div className="flex items-center justify-center space-x-2">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
            <span>Данные обновляются каждые 5 секунд</span>
          </div>
          {liveData && (
            <div className="mt-2 text-xs text-gray-600">
              Последнее обновление: {new Date().toLocaleTimeString('ru-RU')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
