'use client';

import React, { useEffect, useState } from 'react';

interface Driver {
  CarInfo?: {
    DriverName?: string;
  };
  NormalisedSplinePos?: number;
  Position?: number;
  Cars?: Record<string, any>;
  LastPos?: {
    X: number;
    Y: number;
    Z: number;
  };
}

interface LiveTrackMapProps {
  drivers: Driver[];
  trackName?: string;
  displayTrackName?: string; // Название трассы для отображения
}

// Конфигурация трасс с реальными картами
const trackConfigs = {
  'ks_nordschleife': {
    mapUrl: 'http://5.188.158.134:8772/content/tracks/ks_nordschleife/ui/layout_a/map.png',
    name: 'Nürburgring Nordschleife',
    length: 20832, // метров
  },
  'nring_smp': {
    mapUrl: 'http://5.188.158.134:8772/content/tracks/nring_smp/layout_a/map.png',
    name: 'Nürburgring SMP',
    length: 5148, // метров
  },
  'default': {
    mapUrl: null,
    name: 'Неизвестная трасса',
    length: 5000,
  }
};

const LiveTrackMap: React.FC<LiveTrackMapProps> = ({ drivers, trackName, displayTrackName }) => {
  const [driverPositions, setDriverPositions] = useState<Map<string, { x: number; y: number; position: number }>>(new Map());
  const [mapImageLoaded, setMapImageLoaded] = useState(false);

  // Получаем конфигурацию трассы
  const trackConfig = trackConfigs[trackName as keyof typeof trackConfigs] || trackConfigs.default;

  // Функция для конвертации 3D координат в координаты на карте
  const worldToMapCoords = (lastPos?: { X: number; Y: number; Z: number }): { x: number; y: number } => {
    if (!lastPos) {
      return { x: 300, y: 200 }; // Центр карты по умолчанию
    }

    // Размеры области карты (в пикселях)
    const mapWidth = 600;
    const mapHeight = 400;
    
    if (trackName === 'nring_smp') {
      // Координаты для Нижний Новгород SMP на основе реальных данных
      // Примерные границы трассы (нужно будет откалибровать)
      const minX = -200; // Минимальная X координата трассы
      const maxX = 200;  // Максимальная X координата трассы
      const minZ = -200; // Минимальная Z координата трассы (используем Z вместо Y для 2D)
      const maxZ = 200;  // Максимальная Z координата трассы
      
      // Конвертируем 3D координаты в 2D координаты карты
      const normalizedX = (lastPos.X - minX) / (maxX - minX);
      const normalizedZ = (lastPos.Z - minZ) / (maxZ - minZ);
      
      return {
        x: normalizedX * mapWidth,
        y: (1 - normalizedZ) * mapHeight // Инвертируем Y для правильной ориентации
      };
    } else {
      // Общая логика для других трасс
      const minX = -200;
      const maxX = 200;
      const minZ = -200;
      const maxZ = 200;
      
      const normalizedX = (lastPos.X - minX) / (maxX - minX);
      const normalizedZ = (lastPos.Z - minZ) / (maxZ - minZ);
      
      return {
        x: normalizedX * mapWidth,
        y: (1 - normalizedZ) * mapHeight
      };
    }
  };

  // Обновляем позиции пилотов
  useEffect(() => {
    const newPositions = new Map();
    
    console.log('LiveTrackMap: Получены данные пилотов:', drivers.length);
    
    drivers.forEach((driver, index) => {
      console.log(`Пилот ${index}:`, {
        name: driver.CarInfo?.DriverName,
        lastPos: driver.LastPos,
        splinePos: driver.NormalisedSplinePos,
        position: driver.Position
      });
      
      if (driver.LastPos && driver.CarInfo?.DriverName) {
        const coords = worldToMapCoords(driver.LastPos);
        console.log(`Координаты для ${driver.CarInfo.DriverName}:`, coords, 'из LastPos:', driver.LastPos);
        
        newPositions.set(driver.CarInfo.DriverName, {
          ...coords,
          position: driver.Position || 0
        });
      }
    });
    
    console.log('LiveTrackMap: Позиции пилотов:', Array.from(newPositions.entries()));
    setDriverPositions(newPositions);
  }, [drivers]);

  // Цвета для позиций
  const getPositionColor = (position: number) => {
    switch (position) {
      case 1: return '#fbbf24'; // золотой
      case 2: return '#9ca3af'; // серебряный  
      case 3: return '#f97316'; // бронзовый
      default: return '#60a5fa'; // синий
    }
  };

  return (
    <div className="w-full h-full flex items-center justify-center relative">
      {/* Реальная карта трассы или fallback */}
      {trackConfig.mapUrl ? (
        <div className="relative w-full max-w-[600px] h-[400px]">
          {/* Изображение карты трассы */}
          <img
            src={trackConfig.mapUrl}
            alt={`Карта трассы ${trackConfig.name}`}
            className="w-full h-full object-contain rounded-lg"
            onLoad={() => {
              console.log('LiveTrackMap: Карта загружена успешно');
              setMapImageLoaded(true);
            }}
            onError={() => {
              console.log('LiveTrackMap: Ошибка загрузки карты');
              setMapImageLoaded(false);
            }}
          />
          
          {/* Оверлей с пилотами */}
          {mapImageLoaded && (
            <div className="absolute inset-0">
              <svg 
                viewBox="0 0 600 400" 
                className="w-full h-full"
                style={{ position: 'absolute', top: 0, left: 0, background: 'rgba(255,0,0,0.1)' }}
              >
                {/* Тестовые точки для проверки SVG */}
                <circle cx="50" cy="50" r="10" fill="red" stroke="white" strokeWidth="2"/>
                <text x="50" y="40" textAnchor="middle" fill="white" fontSize="12">TEST</text>
                
                {/* Центральная точка */}
                <circle cx="300" cy="200" r="8" fill="blue" stroke="white" strokeWidth="2"/>
                <text x="300" y="190" textAnchor="middle" fill="white" fontSize="10">CENTER</text>
                
                {/* Показать количество пилотов */}
                <text x="500" y="30" textAnchor="middle" fill="yellow" fontSize="14">
                  Пилотов: {driverPositions.size}
                </text>
                
                {/* Пилоты */}
                {Array.from(driverPositions.entries()).map(([driverName, pos]) => {
                  console.log('Рендерим пилота:', driverName, pos);
                  return (
                    <g key={driverName}>
                    {/* Точка пилота */}
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r="8"
                      fill={getPositionColor(pos.position)}
                      stroke="#ffffff"
                      strokeWidth="2"
                      className="animate-pulse drop-shadow-lg"
                    />
                    
                    {/* Номер позиции */}
                    <text
                      x={pos.x}
                      y={pos.y + 1}
                      textAnchor="middle"
                      fill="#000000"
                      fontSize="10"
                      fontWeight="bold"
                    >
                      {pos.position}
                    </text>
                    
                    {/* Имя пилота */}
                    <text
                      x={pos.x}
                      y={pos.y - 12}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="10"
                      className="font-medium drop-shadow-md"
                      stroke="#000000"
                      strokeWidth="0.5"
                    >
                      {driverName}
                    </text>
                    </g>
                  );
                })}

              </svg>
            </div>
          )}
        </div>
      ) : (
        // Fallback для неизвестных трасс
        <svg 
          viewBox="0 0 400 400" 
          className="w-full h-full max-w-[600px] max-h-[400px]"
          style={{ background: '#1f2937' }}
        >
          {/* Простая круговая трасса */}
          <circle 
            cx="200" 
            cy="200" 
            r="150" 
            fill="none" 
            stroke="#4b5563" 
            strokeWidth="20"
            opacity="0.8"
          />
          
          {/* Пилоты */}
          {Array.from(driverPositions.entries()).map(([driverName, pos]) => (
            <g key={driverName}>
              <circle
                cx={pos.x}
                cy={pos.y}
                r="8"
                fill={getPositionColor(pos.position)}
                stroke="#ffffff"
                strokeWidth="2"
                className="animate-pulse"
              />
              <text
                x={pos.x}
                y={pos.y + 1}
                textAnchor="middle"
                fill="#000000"
                fontSize="10"
                fontWeight="bold"
              >
                {pos.position}
              </text>
              <text
                x={pos.x}
                y={pos.y - 12}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="10"
                className="font-medium"
              >
                {driverName}
              </text>
            </g>
          ))}
        </svg>
      )}

      {/* Информация о трассе */}
      {driverPositions.size > 0 && (
        <div className="absolute bottom-2 right-2 bg-black bg-opacity-70 rounded px-3 py-2 text-white">
          <div className="text-sm text-gray-300 mb-1">{displayTrackName || trackConfig.name}</div>
          <div className="text-xs text-gray-400">Пилотов: {driverPositions.size}</div>
          <div className="text-xs text-gray-500">Live timing</div>
        </div>
      )}
    </div>
  );
};

export default LiveTrackMap;
