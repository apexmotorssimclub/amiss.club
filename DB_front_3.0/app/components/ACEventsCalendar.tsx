'use client';

import { useState, useEffect } from 'react';
import { 
  ACSEventsResponse, 
  ACSEvent, 
  fetchACSEvents, 
  formatEventDate, 
  getTimeUntilEvent 
} from '../lib/api';

interface ACEventsCalendarProps {
  serverId: number;
  className?: string;
}

export default function ACEventsCalendar({ serverId, className = '' }: ACEventsCalendarProps) {
  const [eventsData, setEventsData] = useState<ACSEventsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setError(null);
        setLoading(true);
        const data = await fetchACSEvents(serverId);
        setEventsData(data);
      } catch (err) {
        console.error('Error fetching events:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch events');
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
    // Обновляем события каждые 5 минут
    const interval = setInterval(fetchEvents, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [serverId]);

  if (loading) {
    return (
      <div className={`bg-slate-800 rounded-lg p-4 border border-slate-700 ${className}`}>
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mr-3"></div>
          <span className="text-slate-400">Загрузка календаря событий для сервера {serverId}...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`bg-red-900/20 rounded-lg p-4 border border-red-500/30 ${className}`}>
        <div className="flex items-center space-x-3 mb-2">
          <div className="w-2 h-2 bg-red-500 rounded-full"></div>
          <div className="text-red-400 font-semibold">Ошибка загрузки календаря</div>
        </div>
        <div className="text-red-300 text-sm">{error}</div>
      </div>
    );
  }

  if (!eventsData || eventsData.events.length === 0) {
    return (
      <div className={`bg-slate-800 rounded-lg p-4 border border-slate-700 ${className}`}>
        <div className="text-center">
          <div className="text-2xl mb-2">📅</div>
          <div className="text-slate-400 font-medium mb-1">Нет запланированных событий</div>
          <div className="text-slate-500 text-sm">Календарь событий для сервера {serverId} пуст</div>
        </div>
      </div>
    );
  }

  const { currentEvent, nextEvent, events } = eventsData;

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Заголовок календаря */}
      <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
        <div className="flex items-center space-x-3 mb-2">
          <h3 className="text-lg font-bold text-white">
            📅 Календарь событий SERVER {serverId}
          </h3>
        </div>
        <p className="text-slate-400 text-sm">
          Запланированные события для сервера {serverId}
        </p>
      </div>

      {/* Текущее событие */}
      {currentEvent && (
        <div className="bg-gradient-to-br from-green-900/20 to-emerald-900/20 rounded-2xl p-6 border border-green-700/30 shadow-2xl">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <h4 className="text-lg font-bold text-green-400">
              🎯 Текущее событие
            </h4>
          </div>
          
          <div className="space-y-4">
            <div className="bg-slate-800/30 rounded-xl p-4 border border-slate-700/30">
              <div className="text-white font-bold text-xl mb-2">
                {currentEvent.summary}
              </div>
              <div className="text-slate-300 text-sm mb-3">
                📍 {currentEvent.location}
              </div>
              <div className="text-slate-400 text-sm">
                {currentEvent.description}
              </div>
            </div>
            
            {currentEvent.entrants && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-800/30 rounded-xl p-4 border border-slate-700/30">
                  <div className="text-slate-300 text-sm font-medium mb-2">Участники</div>
                  <div className="text-white font-bold text-2xl">{currentEvent.entrants}</div>
                </div>
                
                {currentEvent.cars && currentEvent.cars.length > 0 && (
                  <div className="bg-slate-800/30 rounded-xl p-4 border border-slate-700/30">
                    <div className="text-slate-300 text-sm font-medium mb-2">Автомобили</div>
                    <div className="text-white text-sm">
                      {currentEvent.cars.slice(0, 2).join(', ')}
                      {currentEvent.cars.length > 2 && ` +${currentEvent.cars.length - 2} еще`}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Следующее событие */}
      {nextEvent && (
        <div className="bg-gradient-to-br from-blue-900/20 to-purple-900/20 rounded-2xl p-6 border border-blue-700/30 shadow-2xl">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
            <h4 className="text-lg font-bold text-blue-400">
              ⏰ Следующее событие
            </h4>
          </div>
          
          <div className="space-y-4">
            <div className="bg-slate-800/30 rounded-xl p-4 border border-slate-700/30">
              <div className="text-white font-bold text-xl mb-2">
                {nextEvent.summary}
              </div>
              <div className="text-slate-300 text-sm mb-3">
                📍 {nextEvent.location}
              </div>
              <div className="text-slate-400 text-sm">
                {nextEvent.description}
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-800/30 rounded-xl p-4 border border-slate-700/30">
                <div className="text-slate-300 text-sm font-medium mb-2">Дата и время</div>
                <div className="text-white font-semibold">
                  {formatEventDate(nextEvent.startDate)}
                </div>
              </div>
              
              <div className="bg-slate-800/30 rounded-xl p-4 border border-slate-700/30">
                <div className="text-slate-300 text-sm font-medium mb-2">До начала</div>
                <div className="text-blue-400 font-bold">
                  {getTimeUntilEvent(nextEvent.startDate)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Все события */}
      <div className="bg-gradient-to-br from-slate-800 via-slate-900 to-slate-800 rounded-2xl overflow-hidden border border-slate-700/50 shadow-2xl">
        <div className="bg-gradient-to-r from-slate-700/40 to-gray-700/40 px-6 py-4 border-b border-slate-600/30">
          <div className="flex items-center space-x-3">
            <div className="w-3 h-3 bg-slate-500 rounded-full"></div>
            <h4 className="text-slate-400 font-bold text-lg">
              📋 Все события ({events.length})
            </h4>
          </div>
        </div>
        
        <div className="divide-y divide-slate-700/50 max-h-96 overflow-y-auto">
          {events.slice(0, 20).map((event, index) => {
            const now = new Date();
            const isPast = event.startDate < now;
            const isToday = event.startDate.toDateString() === now.toDateString();
            const isFuture = event.startDate > now;
            
            return (
              <div key={event.uid} className="p-6 hover:bg-slate-700/20 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="text-white font-bold text-lg mb-2">
                      {event.summary}
                    </div>
                    <div className="text-slate-300 text-sm mb-2">
                      📍 {event.location}
                    </div>
                    <div className="text-slate-400 text-sm mb-3">
                      {event.description}
                    </div>
                    
                    <div className="flex items-center space-x-4 text-xs">
                      <span className="text-slate-500">
                        🕒 {formatEventDate(event.startDate)}
                      </span>
                      {event.entrants && (
                        <span className="text-slate-500">
                          👥 {event.entrants} участников
                        </span>
                      )}
                      {isFuture && (
                        <span className="text-blue-400">
                          ⏰ {getTimeUntilEvent(event.startDate)}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="text-right ml-4">
                    <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                      isToday 
                        ? 'bg-green-900/50 text-green-300 border border-green-600/50'
                        : isFuture
                        ? 'bg-blue-900/50 text-blue-300 border border-blue-600/50'
                        : 'bg-slate-700/50 text-slate-300 border border-slate-600/50'
                    }`}>
                      {isToday ? 'СЕГОДНЯ' : isFuture ? 'БУДУЩЕЕ' : 'ПРОШЛО'}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        
        {events.length > 20 && (
          <div className="p-4 bg-slate-700/20 border-t border-slate-600/30">
            <div className="text-center text-slate-400 text-sm">
              Показано 20 из {events.length} событий
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
