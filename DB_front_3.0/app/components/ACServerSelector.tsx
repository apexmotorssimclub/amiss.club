'use client';

import { useState, useEffect } from 'react';
import { fetchACServerStatus, ACServerStatusResponse } from '../lib/api';

interface ACServerSelectorProps {
  selectedServer: number;
  onServerChange: (server: number) => void;
  className?: string;
}

export default function ACServerSelector({ 
  selectedServer, 
  onServerChange, 
  className = '' 
}: ACServerSelectorProps) {
  const [serverStatuses, setServerStatuses] = useState<ACServerStatusResponse>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchServerStatuses = async () => {
      try {
        const statuses = await fetchACServerStatus();
        setServerStatuses(statuses as ACServerStatusResponse);
      } catch (error) {
        console.error('Failed to fetch server statuses:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchServerStatuses();
    // Обновляем статусы каждые 30 секунд
    const interval = setInterval(fetchServerStatuses, 30000);
    return () => clearInterval(interval);
  }, []);

  const servers = [0, 1, 2, 3];

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-white mb-2">
          Выберите сервер
        </h2>
        <p className="text-slate-400 text-sm">
          Статусы обновляются каждые 30 секунд
        </p>
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {servers.map((server) => {
          const status = serverStatuses[server];
          const isOnline = status?.ok;
          const isSelected = server === selectedServer;
          const hasEvent = status?.event_in_progress;
          const driverCount = status?.num_connected_drivers || 0;

          return (
            <button
              key={server}
              onClick={() => onServerChange(server)}
              className={`
                relative p-4 rounded-lg border transition-all duration-200 font-medium
                ${isSelected 
                  ? 'bg-blue-600 border-blue-500 text-white' 
                  : 'bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-700 hover:border-slate-500'
                }
                ${!isOnline && 'opacity-50 cursor-not-allowed'}
              `}
              disabled={!isOnline}
            >
              {/* Индикатор статуса */}
              <div className="absolute top-2 right-2">
                <div className={`w-2 h-2 rounded-full ${
                  isOnline ? 'bg-green-400' : 'bg-red-400'
                }`} />
              </div>
              
              {/* Основной контент */}
              <div className="text-center">
                <div className="text-3xl font-bold mb-2">
                  {server}
                </div>
                <div className="text-sm font-medium mb-3">
                  SERVER
                </div>
                
                {/* Статус события */}
                {hasEvent && (
                  <div className="inline-flex items-center px-2 py-1 rounded text-xs font-bold bg-orange-600 text-white mb-2">
                    LIVE
                  </div>
                )}
                
                {/* Информация о сервере */}
                {status && (
                  <div className="space-y-1">
                    <div className="text-xs opacity-75 truncate">
                      {status.server_name || `Server ${server}`}
                    </div>
                    {driverCount > 0 && (
                      <div className="bg-slate-700 rounded px-2 py-1">
                        <div className="text-sm font-bold text-white">{driverCount}</div>
                        <div className="text-xs text-slate-400">пилотов</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
      
      {loading && (
        <div className="flex items-center justify-center p-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-3"></div>
            <div className="text-slate-400 text-sm">Загрузка статусов серверов...</div>
          </div>
        </div>
      )}
      
      {/* Информация о выбранном сервере */}
      {serverStatuses[selectedServer] && (
        <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className={`w-3 h-3 rounded-full ${
                serverStatuses[selectedServer]?.ok ? 'bg-green-400' : 'bg-red-400'
              }`} />
              <div>
                <div className="text-white font-bold">
                  {serverStatuses[selectedServer]?.server_name || `Server ${selectedServer}`}
                </div>
                <div className="text-slate-400 text-sm">
                  v{serverStatuses[selectedServer]?.version}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-slate-300 text-sm">Uptime</div>
              <div className="text-white font-mono text-sm">
                {serverStatuses[selectedServer]?.uptime}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
