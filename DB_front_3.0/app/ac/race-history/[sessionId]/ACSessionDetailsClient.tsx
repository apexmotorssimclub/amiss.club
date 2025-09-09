'use client';
import Link from 'next/link';
import React, { useState, useEffect } from 'react';
import { 
  fetchACSession, 
  fetchACDriverLaps, 
  fetchACEvents,
  humanACTrack, 
  humanACCar,
  acSessionTypeName, 
  formatDate,
  type ACSessionDetails, 
  type ACLap,
  type ACEvent
} from '@/app/lib/api';

interface SessionDetailsClientProps {
  sessionId: number;
}

export default function ACSessionDetailsClient({ sessionId }: SessionDetailsClientProps) {
  const [sessionData, setSessionData] = useState<ACSessionDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('results');
  const [expandedDrivers, setExpandedDrivers] = useState<Set<number>>(new Set());
  const [driverLaps, setDriverLaps] = useState<Record<number, ACLap[]>>({});
  const [events, setEvents] = useState<ACEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [compareA, setCompareA] = useState<number | null>(null);
  const [compareB, setCompareB] = useState<number | null>(null);
  const [rating, setRating] = useState<Array<{
    driverId: number;
    name: string;
    score: number;
    parts: {
      lap: number;
      validity: number;
      sector: number;
      pit: number;
      position: number;
      incidents: number;
      gained: number;
    };
  }>>([]);

  useEffect(() => {
    loadSessionData();
  }, [sessionId]);

  useEffect(() => {
    if (activeTab === 'events') {
      loadEvents();
    }
  }, [activeTab, sessionId]);

  // Ensure events and laps are loaded when opening rating tab, then compute rating
  useEffect(() => {
    const ensureForRating = async () => {
      if (activeTab !== 'rating' || !sessionData) return;

      // Load events if empty
      if (events.length === 0 && !eventsLoading) {
        await loadEvents();
      }

      // Load laps for all drivers
      const allIds = (sessionData.results || []).map(r => r.driver_id);
      const missing = allIds.filter(id => !driverLaps[id]);
      if (missing.length > 0) {
        const fetched = await Promise.all(
          missing.map(async (id) => {
            try {
              const res = await fetchACDriverLaps(sessionId, id);
              return { id, laps: res.items || [] };
            } catch {
              return { id, laps: [] as ACLap[] };
            }
          })
        );
        setDriverLaps(prev => {
          const next = { ...prev } as Record<number, ACLap[]>;
          fetched.forEach(({ id, laps }) => { next[id] = laps; });
          return next;
        });
      }

      // Compute rating
      computeRating();
    };
    ensureForRating();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, sessionData, events.length]);

  const computeRating = () => {
    if (!sessionData) return;
    const resultsArr = sessionData.results || [];
    if (resultsArr.length === 0) return;

    const metrics = resultsArr.map(res => ({ res, m: computeMetrics(res.driver_id) }));

    // Collect ranges
    const bests = metrics.map(x => x.m?.bestValidMs ?? null).filter((v): v is number => typeof v === 'number');
    const theos = metrics.map(x => x.m?.theoreticalBestMs ?? null).filter((v): v is number => typeof v === 'number');
    const pitLoss = metrics.map(x => x.m?.pitLossMs ?? 0);
    const validity = metrics.map(x => {
      const m = x.m; if (!m) return 0; return m.totalLaps > 0 ? m.validCount / m.totalLaps : 0;
    });
    const positions = metrics.map(x => x.res.position || 0);
    const gained = metrics.map(x => (x.m?.gained ?? (x.res.positions_gained ?? 0)) as number);
    const incidentsPerDriver: Record<number, number> = {};
    for (const ev of events) {
      if (ev.after_session_end) continue;
      if (typeof ev.driver_id === 'number') incidentsPerDriver[ev.driver_id] = (incidentsPerDriver[ev.driver_id] || 0) + 1;
      if (typeof ev.other_driver_id === 'number') incidentsPerDriver[ev.other_driver_id] = (incidentsPerDriver[ev.other_driver_id] || 0) + 1;
    }
    const incidents = metrics.map(x => incidentsPerDriver[x.res.driver_id] || 0);

    const minMax = (arr: number[]) => {
      const valid = arr.filter(a => Number.isFinite(a));
      const min = valid.length ? Math.min(...valid) : 0;
      const max = valid.length ? Math.max(...valid) : 1;
      return { min, max, range: Math.max(0.00001, max - min) };
    };

    const bMM = minMax(bests);
    const tMM = minMax(theos);
    const pMM = minMax(pitLoss);
    const vMM = minMax(validity);
    const gMM = minMax(gained);
    const iMM = minMax(incidents);
    const maxPos = Math.max(...positions);

    const normLowerBetter = (val: number | null | undefined, mm: { min: number; max: number; range: number }) => {
      if (val === null || val === undefined || !Number.isFinite(val)) return 0.5;
      return (mm.max - val) / mm.range;
    };
    const normHigherBetter = (val: number | null | undefined, mm: { min: number; max: number; range: number }) => {
      if (val === null || val === undefined || !Number.isFinite(val)) return 0.5;
      return (val - mm.min) / mm.range;
    };
    const normPosition = (pos: number) => {
      if (!pos || !maxPos || maxPos <= 1) return 0.5;
      return (maxPos - pos) / (maxPos - 1);
    };

    // Weights (sum = 1) - инциденты как самый существенный минус
    const W = { lap: 0.25, validity: 0.10, sector: 0.10, pit: 0.08, position: 0.15, incidents: 0.25, gained: 0.07 };

    const records = metrics.map(({ res, m }) => {
      const lapScore = normLowerBetter(m?.bestValidMs ?? null, bMM);
      const sectorScore = normLowerBetter(m?.theoreticalBestMs ?? null, tMM);
      const validityScore = normHigherBetter((m && m.totalLaps > 0 ? m.validCount / m.totalLaps : 0), vMM);
      const pitScore = normLowerBetter(m?.pitLossMs ?? 0, pMM);
      const positionScore = normPosition(res.position || 0);
      const gainedScore = normHigherBetter((m?.gained ?? (res.positions_gained ?? 0)), gMM);
      const incidentsScore = normLowerBetter(incidentsPerDriver[res.driver_id] || 0, iMM);

      const score = lapScore * W.lap + validityScore * W.validity + sectorScore * W.sector + pitScore * W.pit + positionScore * W.position + incidentsScore * W.incidents + gainedScore * W.gained;

      return {
        driverId: res.driver_id,
        name: res.driver_name,
        score,
        parts: {
          lap: lapScore,
          validity: validityScore,
          sector: sectorScore,
          pit: pitScore,
          position: positionScore,
          incidents: incidentsScore,
          gained: gainedScore,
        }
      };
    }).sort((a, b) => b.score - a.score);

    setRating(records);
  };

  const loadSessionData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchACSession(sessionId);
      console.log('AC Session data:', data); // DEBUG
      if ((data as any).error) {
        setError((data as any).error);
      } else {
        setSessionData(data);
        console.log('Stats fastest lap:', data.stats?.fastest_lap_ms); // DEBUG
        console.log('First result best lap:', data.results?.[0]?.best_lap_ms); // DEBUG
        console.log('All results:', data.results?.map(r => ({ 
          pos: r.position, 
          name: r.driver_name, 
          best: r.best_lap_ms, 
          total: r.total_time_ms 
        }))); // DEBUG
        // Подгрузим инциденты фоном, чтобы иметь корректные имена из событий
        try { loadEvents(); } catch {}
      }
    } catch (err) {
      setError('Ошибка загрузки данных сессии');
      console.error('Error loading session:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadEvents = async () => {
    setEventsLoading(true);
    try {
      const result = await fetchACEvents({ session_id: sessionId });
      const items = (result.items || []).slice().sort((a, b) => {
        // Сортируем по времени возникновения (возрастание), затем по кругу
        const tA = typeof a.timestamp === 'number' ? a.timestamp : 0;
        const tB = typeof b.timestamp === 'number' ? b.timestamp : 0;
        if (tA !== tB) return tA - tB;
        const lA = typeof a.lap_number === 'number' ? a.lap_number : 0;
        const lB = typeof b.lap_number === 'number' ? b.lap_number : 0;
        return lA - lB;
      });
      setEvents(items);

      // Подгружаем круги пилотов для вычисления номера круга события
      const uniqueDriverIds = Array.from(new Set(items.map(e => e.driver_id).filter((v): v is number => typeof v === 'number')));
      const toFetch = uniqueDriverIds.filter(id => !driverLaps[id]);
      if (toFetch.length > 0) {
        const fetched = await Promise.all(
          toFetch.map(async (id) => {
            try {
              const res = await fetchACDriverLaps(sessionId, id);
              return { id, laps: res.items || [] };
            } catch {
              return { id, laps: [] as ACLap[] };
            }
          })
        );
        setDriverLaps(prev => {
          const next = { ...prev } as Record<number, ACLap[]>;
          fetched.forEach(({ id, laps }) => { next[id] = laps; });
          return next;
        });
      }
    } catch (err) {
      console.error('Error loading events:', err);
      setEvents([]);
    } finally {
      setEventsLoading(false);
    }
  };

  // Определяем круг события
  const getEventLapNumber = (event: ACEvent): number | null => {
    if (event && typeof event.lap_number === 'number' && event.lap_number > 0) return event.lap_number;
    if (!event || typeof event.driver_id !== 'number' || typeof event.timestamp !== 'number') return null;
    const laps = driverLaps[event.driver_id] || [];
    if (!laps || laps.length === 0) return null;
    let closest: ACLap | null = null;
    let bestDiff = Infinity;
    for (const lap of laps) {
      if (typeof lap.timestamp !== 'number') continue;
      const diff = Math.abs(lap.timestamp - event.timestamp);
      if (diff < bestDiff) {
        bestDiff = diff;
        closest = lap;
      }
    }
    return closest ? closest.lap_number : null;
  };

  const loadDriverLaps = async (driverId: number) => {
    if (driverLaps[driverId]) return; // Already loaded
    
    try {
      const result = await fetchACDriverLaps(sessionId, driverId);
      setDriverLaps(prev => ({ ...prev, [driverId]: result.items || [] }));
    } catch (err) {
      console.error('Error loading driver laps:', err);
    }
  };

  const toggleDriverExpansion = (driverId: number) => {
    const newExpanded = new Set(expandedDrivers);
    if (newExpanded.has(driverId)) {
      newExpanded.delete(driverId);
    } else {
      newExpanded.add(driverId);
      loadDriverLaps(driverId);
    }
    setExpandedDrivers(newExpanded);
  };

  // Initialize comparison defaults (must be before any returns to keep hooks order stable)
  useEffect(() => {
    const res = sessionData?.results || [];
    if (res.length > 1) {
      setCompareA(res[0].driver_id);
      setCompareB(res[1].driver_id);
    } else if (res.length === 1) {
      setCompareA(res[0].driver_id);
      setCompareB(null);
    }
  }, [sessionId, sessionData]);

  // Ensure laps loaded for selected drivers when opening comparison
  useEffect(() => {
    if (activeTab === 'compare') {
      if (compareA) loadDriverLaps(compareA);
      if (compareB) loadDriverLaps(compareB);
    }
  }, [activeTab, compareA, compareB]);

  const toMsString = (ms: number | null | undefined) => {
    if (ms === null || ms === undefined) return '-';
    if (ms === 0) return '0.000';
    const total = Math.max(0, Math.round(ms));
    const minutes = Math.floor(total / 60000);
    const remainingMs = total % 60000;
    const seconds = Math.floor(remainingMs / 1000);
    const milliseconds = remainingMs % 1000;
    
    // Если меньше минуты, показываем только секунды
    if (minutes === 0) {
      return `${seconds}.${milliseconds.toString().padStart(3, '0')}`;
    }
    
    // Если больше минуты, показываем полный формат
    return `${minutes}:${seconds.toString().padStart(2, '0')}.${milliseconds.toString().padStart(3, '0')}`;
  };

  const formatDelta = (delta: number | null, format?: (v: number | null) => string) => {
    if (delta === null) return '-';
    
    // Для временных значений (миллисекунды)
    if (format === toMsString) {
      if (Math.abs(delta) < 1) return '0:00.000'; // Менее 1 мс
      return toMsString(Math.abs(delta)); // отображаем модуль, цвет показывает знак
    }
    
    // Для других значений
    if (Math.abs(delta) < 0.001) return '0';
    if (format) return format(delta);
    return String(delta);
  };

  const formatLapTime = (ms: number | null) => {
    if (!ms || ms <= 0) return '-';
    
    // Защита от неправильных значений
    if (ms > 3600000) {
      console.warn('formatLapTime: Invalid lap time value:', ms); // DEBUG
      return '-'; // больше часа - точно ошибка
    }
    
    const totalMs = Math.round(ms);
    const minutes = Math.floor(totalMs / 60000);
    const remainingMs = totalMs % 60000;
    const seconds = Math.floor(remainingMs / 1000);
    const milliseconds = remainingMs % 1000;
    
    // DEBUG: логируем первые несколько вызовов
    if (Math.random() < 0.1) {
      console.log('formatLapTime:', { input: ms, totalMs, minutes, seconds, milliseconds });
    }
    
    // Форматируем как MM:SS.mmm
    return `${minutes}:${seconds.toString().padStart(2, '0')}.${milliseconds.toString().padStart(3, '0')}`;
  };

  // -------- Display helpers (имена/национальность) --------
  const bestNameFromEvents = (driverId: number, fallback: string): string => {
    const names = events
      .filter(e => e.driver_id === driverId && e.driver_name && String(e.driver_name).trim())
      .map(e => String(e.driver_name).trim());
    if (names.length === 0) return fallback;
    // Выберем самое длинное и «похожее на имя»
    const candidate = names.sort((a, b) => b.length - a.length)[0];
    return candidate.length >= Math.max(3, fallback?.length || 0) ? candidate : fallback;
  };

  const sanitizeName = (name: string): string => {
    if (!name) return '';
    const trimmed = name.replace(/[\uFFFD\u0000]/g, '').trim();
    if (trimmed.length === 0) return '';
    
    // Исправляем регистр: первая буква каждого слова заглавная
    return trimmed.split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  };

  const getDisplayName = (driverId: number, defaultName: string): string => {
    const fromEvents = bestNameFromEvents(driverId, defaultName);
    const n = sanitizeName(fromEvents || defaultName);
    return n || defaultName || `Driver ${driverId}`;
  };

  const sanitizeNation = (n: string | undefined | null): string => {
    if (!n) return '';
    const onlyLetters = n.replace(/[^A-Za-zА-Яа-яЁё]/g, '').toUpperCase();
    if (onlyLetters.length === 2 || onlyLetters.length === 3) return onlyLetters;
    return '';
  };

  const getPositionColor = (position: number) => {
    if (position === 1) return 'bg-yellow-500/20 text-yellow-400';
    if (position === 2) return 'bg-gray-400/20 text-gray-300';
    if (position === 3) return 'bg-orange-600/20 text-orange-400';
    return '';
  };

  const getSessionTypeColor = (type: string) => {
    switch (type) {
      case 'RACE': return 'bg-red-900/30 text-red-400 border border-red-700';
      case 'QUALIFY': return 'bg-yellow-900/30 text-yellow-400 border border-yellow-700';
      case 'PRACTICE': return 'bg-blue-900/30 text-blue-400 border border-blue-700';
      default: return 'bg-gray-700/30 text-gray-400 border border-gray-600';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'HIGH': return 'bg-red-900/30 text-red-400 border border-red-700';
      case 'MEDIUM': return 'bg-yellow-900/30 text-yellow-400 border border-yellow-700';
      case 'LOW': return 'bg-green-900/30 text-green-400 border border-green-700';
      default: return 'bg-gray-700/30 text-gray-400 border border-gray-600';
    }
  };

  // -------- Comparison helpers --------
  const median = (values: number[]): number => {
    if (values.length === 0) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  };

  const stdDev = (values: number[]): number => {
    if (values.length === 0) return 0;
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((acc, v) => acc + Math.pow(v - avg, 2), 0) / values.length;
    return Math.sqrt(variance);
  };

  const estimatePitStops = (laps: ACLap[]) => {
    const validLaps = laps.filter(l => l.is_valid && l.lap_time_ms > 0);
    if (validLaps.length < 3) return { stops: 0, timeLossMs: 0 };

    const window = Math.min(5, Math.floor(validLaps.length / 3));
    let stops = 0;
    let timeLossMs = 0;

    for (let i = window; i < validLaps.length - window; i++) {
      const left = Math.max(0, i - window);
      const right = Math.min(validLaps.length, i + window + 1);
      const context = validLaps.slice(left, right).map(l => l.lap_time_ms);
      const base = median(context);

      const lap = validLaps[i];
      const s1 = lap.sector_1_ms;
      const s2 = lap.sector_2_ms;
      const s3 = lap.sector_3_ms;
      const s1Base = median(validLaps.slice(left, right).map(l => l.sector_1_ms));
      const s3Base = median(validLaps.slice(left, right).map(l => l.sector_3_ms));

      // More conservative pit detection for AC (shorter races)
      const longLap = lap.lap_time_ms - base > 15000; // +15s vs median
      const pitPattern = (s1 - s1Base > 8000) || (s3 - s3Base > 8000); // big loss in S1/S3

      if (longLap && pitPattern) {
        stops += 1;
        timeLossMs += Math.max(0, lap.lap_time_ms - base);
      }
    }

    return { stops, timeLossMs };
  };

  type DriverMetrics = {
    driverId: number;
    name: string;
    startPos: number | null;
    finishPos: number | null;
    gained: number | null;
    bestValidMs: number | null;
    avgValidMs: number | null;
    theoreticalBestMs: number | null;
    validCount: number;
    totalLaps: number;
    validityPercent: number;
    pitStops: number;
    pitLossMs: number;
    consistencyStdMs: number;
    bestS1Ms: number | null;
    bestS2Ms: number | null;
    bestS3Ms: number | null;
  };

  const computeMetrics = (driverId: number): DriverMetrics | null => {
    if (!sessionData) return null;
    const res = sessionData.results.find(r => r.driver_id === driverId);
    if (!res) return null;
    const laps = driverLaps[driverId] || [];
    const valid = laps.filter(l => l.is_valid && l.lap_time_ms > 0);
    const totalLaps = res.num_laps || laps.length;

    const bestValidMs = valid.length ? Math.min(...valid.map(l => l.lap_time_ms)) : null;
    const avgValidMs = valid.length ? Math.round(valid.reduce((a, b) => a + b.lap_time_ms, 0) / valid.length) : null;
    
    // Более надежная обработка секторов
    const validS1 = valid.filter(l => l.sector_1_ms > 0).map(l => l.sector_1_ms);
    const validS2 = valid.filter(l => l.sector_2_ms > 0).map(l => l.sector_2_ms);
    const validS3 = valid.filter(l => l.sector_3_ms > 0).map(l => l.sector_3_ms);
    
    const bestS1Ms = validS1.length ? Math.min(...validS1) : null;
    const bestS2Ms = validS2.length ? Math.min(...validS2) : null;
    const bestS3Ms = validS3.length ? Math.min(...validS3) : null;
    
    const theoreticalBestMs = (bestS1Ms !== null && bestS2Ms !== null && bestS3Ms !== null) ? bestS1Ms + bestS2Ms + bestS3Ms : null;
    const consistencyStdMs = valid.length > 1 ? Math.round(stdDev(valid.map(l => l.lap_time_ms))) : 0;
    const validityPercent = totalLaps > 0 ? Math.round((valid.length / totalLaps) * 100) : 0;
    const { stops, timeLossMs } = estimatePitStops(laps);

    const startPos = (Number.isFinite(res.grid_position) && res.grid_position > 0) ? res.grid_position : null;
    const finishPos = (Number.isFinite(res.position) && res.position > 0) ? res.position : null;
    const gained = (res.positions_gained !== undefined && res.positions_gained !== null) ? res.positions_gained : 
                   (startPos && finishPos ? startPos - finishPos : null);

    return {
      driverId,
      name: res.driver_name,
      startPos,
      finishPos,
      gained,
      bestValidMs,
      avgValidMs,
      theoreticalBestMs,
      validCount: valid.length,
      totalLaps,
      validityPercent,
      pitStops: stops,
      pitLossMs: timeLossMs > 0 ? Math.round(timeLossMs) : 0,
      consistencyStdMs,
      bestS1Ms,
      bestS2Ms,
      bestS3Ms
    };
  };

  const deltaClass = (delta: number | null, invert = false) => {
    if (delta === null) return 'text-gray-300';
    if (Math.abs(delta) < 1) return 'text-gray-300'; // Менее 1 мс или единицы
    const sign = invert ? -1 : 1;
    if (delta * sign < 0) return 'text-green-400';
    if (delta * sign > 0) return 'text-red-400';
    return 'text-gray-300';
  };

  const positionDeltaClass = (delta: number | null, isPositionGained = false) => {
    if (delta === null) return 'text-gray-300';
    if (Math.abs(delta) < 1) return 'text-gray-300'; // Менее 1 единицы
    
    if (isPositionGained) {
      // Для отыгрыша позиций и процента валидности: положительное = хорошо (зеленое), отрицательное = плохо (красное)
      if (delta > 0) return 'text-green-400';
      if (delta < 0) return 'text-red-400';
    } else {
      // Для стартовой/финишной позиций: положительное = хуже (красное), отрицательное = лучше (зеленое)
      if (delta > 0) return 'text-red-400';
      if (delta < 0) return 'text-green-400';
    }
    return 'text-gray-300';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-red-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Загрузка данных сессии...</p>
        </div>
      </div>
    );
  }

  if (error || !sessionData) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <i className="ri-error-warning-line text-6xl text-red-400 mb-4"></i>
          <h2 className="text-2xl font-bold text-white mb-2">Ошибка загрузки</h2>
          <p className="text-gray-400 mb-4">{error || 'Сессия не найдена'}</p>
          <Link
            href="/ac/race-history"
            className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg transition-colors"
          >
            Назад к истории заездов
          </Link>
        </div>
      </div>
    );
  }

  const { session, results, stats } = sessionData;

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
                <button className="flex items-center space-x-1 text-red-400 bg-red-900/30 px-3 py-2 rounded-lg font-medium">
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
                <button className="flex items-center space-x-1 text-gray-300 hover:text-blue-400 px-3 py-2 rounded-lg font-medium">
                  <span>ACC</span>
                  <i className="ri-arrow-down-s-line w-4 h-4 flex items-center justify-center"></i>
                </button>
                <div className="absolute top-full left-0 mt-2 w-48 bg-gray-800 shadow-xl rounded-lg py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 border border-gray-700">
                  <Link href="/acc/leaderboard" className="block px-4 py-2 text-gray-300 hover:bg-blue-900/50 hover:text-blue-400">Лидерборд</Link>
                  <Link href="/acc/race-history" className="block px-4 py-2 text-gray-300 hover:bg-blue-900/50 hover:text-blue-400">История заездов</Link>
                </div>
              </div>
              <Link href="/calendar" className="text-gray-300 hover:text-purple-400 px-3 py-2 rounded-lg font-medium">Календарь</Link>
              <Link href="/about" className="text-gray-300 hover:text-orange-400 px-3 py-2 rounded-lg font-medium">О нас</Link>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Back button */}
        <div className="mb-6">
          <Link
            href="/ac/race-history"
            className="inline-flex items-center text-gray-400 hover:text-white transition-colors"
          >
            <i className="ri-arrow-left-line mr-2"></i>
            Назад к истории заездов
          </Link>
        </div>

        {/* Session info */}
        <div className="bg-gray-800 rounded-xl shadow-2xl p-6 mb-8 border border-gray-700">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">{humanACTrack(session.track_name)}</h1>
              <p className="text-gray-400">{session.event_name || 'Тестовая сессия'}</p>
            </div>
            <div className="text-right">
              <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-lg ${getSessionTypeColor(session.session_type)}`}>
                {acSessionTypeName(session.session_type)}
              </span>
              <div className="text-sm text-gray-400 mt-2">
                {new Date(session.date).toLocaleDateString('ru-RU', {
                  day: '2-digit',
                  month: '2-digit', 
                  year: 'numeric'
                })} в {new Date(session.date).toLocaleTimeString('ru-RU', {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </div>
            </div>
          </div>

          {/* Session stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-gray-700/50 rounded-lg p-4">
              <div className="text-sm text-gray-400">Участников</div>
              <div className="text-2xl font-bold text-white">{stats.total_drivers}</div>
            </div>
            <div className="bg-gray-700/50 rounded-lg p-4">
              <div className="text-sm text-gray-400">Всего кругов</div>
              <div className="text-2xl font-bold text-white">{stats.total_laps}</div>
            </div>
            <div className="bg-gray-700/50 rounded-lg p-4">
              <div className="text-sm text-gray-400">Лучший круг</div>
              <div className="text-2xl font-bold text-yellow-400">{formatLapTime(stats.fastest_lap_ms)}</div>
            </div>
            <div className="bg-gray-700/50 rounded-lg p-4">
              <div className="text-sm text-gray-400">Инцидентов</div>
              <div className="text-2xl font-bold text-red-400">{stats.total_incidents}</div>
            </div>
          </div>

          {/* Weather and Session Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Weather conditions */}
            <div className="bg-gray-700/30 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                <i className="ri-sun-line mr-2 text-yellow-400"></i>
                Погодные условия
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-gray-400">Температура воздуха</div>
                  <div className="text-lg font-bold text-blue-400">
                    {(stats as any).avg_ambient_temp ? `${Math.round((stats as any).avg_ambient_temp)}°C` : 'N/A'}
                  </div>
                  {(stats as any).min_ambient_temp && (stats as any).max_ambient_temp && Math.round((stats as any).min_ambient_temp) !== Math.round((stats as any).max_ambient_temp) && (
                    <div className="text-xs text-gray-500">
                      {Math.round((stats as any).min_ambient_temp)}°C - {Math.round((stats as any).max_ambient_temp)}°C
                    </div>
                  )}
                </div>
                <div>
                  <div className="text-xs text-gray-400">Температура трассы</div>
                  <div className="text-lg font-bold text-orange-400">
                    {(stats as any).avg_road_temp ? `${Math.round((stats as any).avg_road_temp)}°C` : 'N/A'}
                  </div>
                  {(stats as any).min_road_temp && (stats as any).max_road_temp && Math.round((stats as any).min_road_temp) !== Math.round((stats as any).max_road_temp) && (
                    <div className="text-xs text-gray-500">
                      {Math.round((stats as any).min_road_temp)}°C - {Math.round((stats as any).max_road_temp)}°C
                    </div>
                  )}
                </div>
                <div>
                  <div className="text-xs text-gray-400">Сцепление</div>
                  <div className="text-lg font-bold text-green-400">
                    {(stats as any).avg_grip !== null && (stats as any).avg_grip !== undefined && (stats as any).avg_grip > 0 ? `${((stats as any).avg_grip * 100).toFixed(0)}%` : 'N/A'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-400">Ветер</div>
                  <div className="text-lg font-bold text-cyan-400">
                    {(stats as any).avg_wind_speed && (stats as any).avg_wind_speed > 0 ? `${Math.round((stats as any).avg_wind_speed)} км/ч` : 'Штиль'}
                  </div>
                </div>
                {((stats as any).avg_rain_intensity ?? 0) > 0 && (
                  <div>
                    <div className="text-xs text-gray-400">Дождь</div>
                    <div className="text-lg font-bold text-blue-300">
                      {Math.round((stats as any).avg_rain_intensity * 100)}%
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Session configuration */}
            <div className="bg-gray-700/30 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                <i className="ri-settings-3-line mr-2 text-gray-400"></i>
                Конфигурация сессии
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-gray-400">Формат</div>
                  <div className="text-lg font-bold text-white">
                    {session.laps > 0 ? `${session.laps} кругов` : (session.time_minutes > 0 ? `${session.time_minutes} мин` : 'По кругам')}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-400">Время ожидания</div>
                  <div className="text-lg font-bold text-gray-300">
                    {session.wait_time && session.wait_time > 0 ? `${session.wait_time}с` : 'N/A'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-400">Версия</div>
                  <div className="text-lg font-bold text-gray-300">
                    v{session.version || 7}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-400">Конфигурация трассы</div>
                  <div className="text-lg font-bold text-gray-300">
                    {session.track_config || 'Стандарт'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-gray-800 rounded-xl shadow-2xl overflow-hidden border border-gray-700">
          <div className="border-b border-gray-700">
            <nav className="flex">
              <button
                onClick={() => setActiveTab('results')}
                className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'results'
                    ? 'border-red-500 text-red-400 bg-red-900/20'
                    : 'border-transparent text-gray-400 hover:text-gray-300 hover:bg-gray-700/50'
                }`}
              >
                Результаты
              </button>
              <button
                onClick={() => setActiveTab('events')}
                className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'events'
                    ? 'border-red-500 text-red-400 bg-red-900/20'
                    : 'border-transparent text-gray-400 hover:text-gray-300 hover:bg-gray-700/50'
                }`}
              >
                Инциденты ({stats.total_incidents})
              </button>
              <button
                onClick={() => setActiveTab('compare')}
                className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'compare'
                    ? 'border-red-500 text-red-400 bg-red-900/20'
                    : 'border-transparent text-gray-400 hover:text-gray-300 hover:bg-gray-700/50'
                }`}
              >
                Сравнение
              </button>
              <button
                onClick={() => setActiveTab('rating')}
                className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'rating'
                    ? 'border-red-500 text-red-400 bg-red-900/20'
                    : 'border-transparent text-gray-400 hover:text-gray-300 hover:bg-gray-700/50'
                }`}
              >
                Рейтинг
              </button>
            </nav>
          </div>

          {/* Tab content */}
          <div className="p-6">
            {activeTab === 'results' && (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-700">
                    <tr>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Поз</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Пилот</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Команда</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Машина</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Лучший круг</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Общее время</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Кругов</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Балласт</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {results.map((result, index) => (
                      <React.Fragment key={`driver-${result.driver_id}-${index}`}>
                        <tr 
                          className={`hover:bg-gray-600 cursor-pointer transition-colors ${getPositionColor(result.position)} ${expandedDrivers.has(result.driver_id) ? 'bg-gray-600' : ''}`}
                          onClick={() => toggleDriverExpansion(result.driver_id)}
                        >
                          <td className="px-4 py-4 text-center">
                            <div className="flex items-center justify-center space-x-2">
                              {/* Медали */}
                              <div className="w-5 flex justify-center">
                                {result.position === 1 && <span>🥇</span>}
                                {result.position === 2 && <span>🥈</span>}
                                {result.position === 3 && <span>🥉</span>}
                              </div>
                              
                              {/* Номер позиции */}
                              <span className="text-lg font-bold text-white w-6 text-center">{result.position}</span>
                              
                              {/* Индикатор изменения позиций */}
                              <div className="w-8 flex items-center justify-center">
                                {result.grid_position && result.grid_position > 0 && (
                                  <>
                                    {result.positions_gained > 0 && (
                                      <div className="flex items-center text-green-400">
                                        <i className="ri-arrow-up-line text-xs"></i>
                                        <span className="text-xs font-medium">{result.positions_gained}</span>
                                      </div>
                                    )}
                                    {result.positions_gained < 0 && (
                                      <div className="flex items-center text-red-400">
                                        <i className="ri-arrow-down-line text-xs"></i>
                                        <span className="text-xs font-medium">{Math.abs(result.positions_gained)}</span>
                                      </div>
                                    )}
                                    {result.positions_gained === 0 && (
                                      <div className="flex items-center text-gray-500">
                                        <i className="ri-subtract-line text-xs"></i>
                                      </div>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4 text-center">
                            <div className="text-sm font-medium text-white flex items-center justify-center whitespace-nowrap">
                              {getDisplayName(result.driver_id, result.driver_name)}
                              <i className={`ri-arrow-${expandedDrivers.has(result.driver_id) ? 'up' : 'down'}-s-line ml-2 text-gray-400`}></i>
                            </div>
                            <div className="text-xs text-gray-400 whitespace-nowrap">{sanitizeNation(result.nation) || ' '}</div>
                          </td>
                          <td className="px-4 py-4 text-center">
                            <div className="text-sm text-gray-300">{(result.team && result.team.trim()) ? result.team : '-'}</div>
                          </td>
                          <td className="px-4 py-4 text-center">
                            <div className="text-sm text-gray-300">{humanACCar(result.car_model)}</div>
                          </td>
                          <td className="px-4 py-4 text-center">
                            <div className="text-sm font-mono text-yellow-400">{formatLapTime(result.best_lap_ms)}</div>
                          </td>
                          <td className="px-4 py-4 text-center">
                            <div className="text-sm font-mono text-gray-300">{formatLapTime(result.total_time_ms)}</div>
                          </td>
                          <td className="px-4 py-4 text-center">
                            <div className="text-sm text-gray-300">{result.num_laps}</div>
                          </td>
                          <td className="px-4 py-4 text-center">
                            <div className="text-sm text-gray-300">{result.ballast_kg ? `${result.ballast_kg} кг` : 'Без балласта'}</div>
                          </td>
                        </tr>
                        
                        {expandedDrivers.has(result.driver_id) && (
                          <tr>
                            <td colSpan={8} className="px-4 py-4 bg-gray-700/30">
                              <div className="space-y-4">
                                <h4 className="text-lg font-semibold text-white mb-4 whitespace-nowrap">Детальные круги - {getDisplayName(result.driver_id, result.driver_name)}</h4>
                                
                                {driverLaps[result.driver_id] ? (
                                  <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                      <thead>
                                        <tr className="bg-gray-600">
                                          <th className="px-3 py-2 text-center text-xs font-medium text-gray-300 uppercase">Круг</th>
                                          <th className="px-3 py-2 text-center text-xs font-medium text-gray-300 uppercase">Время круга</th>
                                          <th className="px-3 py-2 text-center text-xs font-medium text-gray-300 uppercase">Сектор 1</th>
                                          <th className="px-3 py-2 text-center text-xs font-medium text-gray-300 uppercase">Сектор 2</th>
                                          <th className="px-3 py-2 text-center text-xs font-medium text-gray-300 uppercase">Сектор 3</th>
                                          <th className="px-3 py-2 text-center text-xs font-medium text-gray-300 uppercase">Срезки</th>
                                          <th className="px-3 py-2 text-center text-xs font-medium text-gray-300 uppercase">Резина</th>
                                          <th className="px-3 py-2 text-center text-xs font-medium text-gray-300 uppercase">Валидный</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-gray-600">
                                        {driverLaps[result.driver_id].map((lap, lapIndex) => (
                                          <tr key={`lap-${result.driver_id}-${lap.lap_number}-${lapIndex}`} className={`hover:bg-gray-600 ${lap.is_session_best ? 'bg-purple-900/30' : ''}`}>
                                            <td className="px-3 py-2 text-center text-gray-300">{lap.lap_number}</td>
                                            <td className="px-3 py-2 text-center">
                                              <span className={`font-mono ${lap.is_session_best ? 'text-purple-400 font-bold' : lap.is_personal_best ? 'text-yellow-400' : 'text-gray-300'}`}>
                                                {formatLapTime(lap.lap_time_ms)}
                                              </span>
                                            </td>
                                            <td className="px-3 py-2 text-center">
                                              <span className={`font-mono text-sm ${lap.sector_1_best ? 'text-purple-400 font-bold' : 'text-gray-400'}`}>
                                                {formatLapTime(lap.sector_1_ms)}
                                              </span>
                                            </td>
                                            <td className="px-3 py-2 text-center">
                                              <span className={`font-mono text-sm ${lap.sector_2_best ? 'text-purple-400 font-bold' : 'text-gray-400'}`}>
                                                {formatLapTime(lap.sector_2_ms)}
                                              </span>
                                            </td>
                                            <td className="px-3 py-2 text-center">
                                              <span className={`font-mono text-sm ${lap.sector_3_best ? 'text-purple-400 font-bold' : 'text-gray-400'}`}>
                                                {formatLapTime(lap.sector_3_ms)}
                                              </span>
                                            </td>
                                            <td className="px-3 py-2 text-center text-gray-300">{lap.cuts}</td>
                                            <td className="px-3 py-2 text-center text-gray-300">{lap.tyre || '-'}</td>
                                            <td className="px-3 py-2 text-center">
                                              {lap.is_valid ? (
                                                <span className="text-green-400">✓</span>
                                              ) : (
                                                <span className="text-red-400">✗</span>
                                              )}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                ) : (
                                  <div className="text-center py-4">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500 mx-auto mb-2"></div>
                                    <p className="text-gray-400">Загрузка кругов...</p>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'events' && (
              <div>
                {eventsLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mx-auto mb-4"></div>
                    <p className="text-gray-400">Загрузка инцидентов...</p>
                  </div>
                ) : events.length > 0 ? (
                  <div className="space-y-4">
                    {events.map((event, eventIndex) => (
                      <div key={`event-${event.event_id}-${eventIndex}`} className="bg-gray-700/50 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-3">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-lg ${getSeverityColor(event.severity)}`}>
                              {event.severity}
                            </span>
                            <span className="text-sm font-medium text-white">{event.event_type}</span>
                          </div>
                          <div className="text-sm text-gray-400">
                            <span className="mr-4">Круг: {(() => { const ln = getEventLapNumber(event); return ln ? ln : '-'; })()}</span>
                            {typeof event.impact_speed === 'number' && event.impact_speed > 0 && (
                              <span>Скорость удара: {event.impact_speed.toFixed(1)} км/ч</span>
                            )}
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <div className="text-sm text-gray-400">Пилот</div>
                            <div className="text-white font-medium">{event.driver_name}</div>
                          </div>
                          {Boolean(event.other_driver_name && String(event.other_driver_name).trim()) && (
                            <div>
                              <div className="text-sm text-gray-400">Второй пилот</div>
                              <div className="text-white font-medium">{event.other_driver_name}</div>
                            </div>
                          )}
                        </div>
                        
                        {Boolean(event.after_session_end) && (
                          <div className="mt-2">
                            <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-lg bg-orange-900/30 text-orange-400 border border-orange-700">
                              После окончания сессии
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <i className="ri-shield-check-line text-4xl text-green-400 mb-4"></i>
                    <h3 className="text-lg font-medium text-white mb-2">Нет инцидентов</h3>
                    <p className="text-gray-400">В этой сессии не было зафиксировано инцидентов</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'compare' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs text-gray-400 mb-1">Пилот A</div>
                    <div className="relative">
                      <select
                        className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 pr-10 appearance-none"
                        value={compareA ?? ''}
                        onChange={(e) => setCompareA(Number(e.target.value))}
                      >
                        <option value="">Выберите пилота A</option>
                        {results.map(r => (
                          <option key={`a-${r.driver_id}`} value={r.driver_id} className="bg-gray-700">{getDisplayName(r.driver_id, r.driver_name)}</option>
                        ))}
                      </select>
                      <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                        </svg>
                      </div>
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-400 mb-1">Пилот B</div>
                    <div className="relative">
                      <select
                        className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 pr-10 appearance-none"
                        value={compareB ?? ''}
                        onChange={(e) => setCompareB(Number(e.target.value))}
                      >
                        <option value="">Выберите пилота B</option>
                        {results.map(r => (
                          <option key={`b-${r.driver_id}`} value={r.driver_id} className="bg-gray-700">{getDisplayName(r.driver_id, r.driver_name)}</option>
                        ))}
                      </select>
                      <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>

                {(compareA && compareB) ? (
                  (() => {
                    const mA = computeMetrics(compareA!);
                    const mB = computeMetrics(compareB!);
                    if (!mA || !mB) return (
                      <div className="text-gray-400">Недостаточно данных для сравнения</div>
                    );

                    const rows: Array<{ label: string; a: number | null; b: number | null; format?: (v: number | null) => string; invert?: boolean }>= [
                      { label: 'Стартовая позиция', a: mA.startPos, b: mB.startPos, format: (v) => v === null ? '-' : String(v), invert: true },
                      { label: 'Финишная позиция', a: mA.finishPos, b: mB.finishPos, format: (v) => v === null ? '-' : String(v), invert: true },
                      { label: 'Отыгрыш позиций', a: mA.gained, b: mB.gained, format: (v) => v === null ? '-' : (v! >= 0 ? `+${v}` : String(v)) },
                      { label: 'Лучший валидный круг', a: mA.bestValidMs, b: mB.bestValidMs, format: toMsString },
                      { label: 'Средний валидный круг', a: mA.avgValidMs, b: mB.avgValidMs, format: toMsString },
                      { label: 'Теоретический лучший', a: mA.theoreticalBestMs, b: mB.theoreticalBestMs, format: toMsString },
                      { label: 'Консистентность (σ)*', a: mA.consistencyStdMs, b: mB.consistencyStdMs, format: (v) => toMsString(v) },
                      { label: 'Валидных кругов', a: mA.validCount, b: mB.validCount, format: (v) => v === null ? '-' : String(v) },
                      { label: 'Процент валидности', a: mA.validityPercent, b: mB.validityPercent, format: (v) => v === null ? '-' : `${v}%` },
                      { label: 'Всего кругов', a: mA.totalLaps, b: mB.totalLaps, format: (v) => v === null ? '-' : String(v) },
                      { label: 'Лучший сектор 1', a: mA.bestS1Ms, b: mB.bestS1Ms, format: toMsString },
                      { label: 'Лучший сектор 2', a: mA.bestS2Ms, b: mB.bestS2Ms, format: toMsString },
                      { label: 'Лучший сектор 3', a: mA.bestS3Ms, b: mB.bestS3Ms, format: toMsString },
                      { label: 'Пит-стопов (оценка)', a: mA.pitStops, b: mB.pitStops, format: (v) => v === null ? '-' : String(v) },
                      { label: 'Потеря во время пит-стопов', a: mA.pitLossMs, b: mB.pitLossMs, format: toMsString }
                    ];

                    return (
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-gray-700">
                            <tr>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Метрика</th>
                              <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">{mA.name}</th>
                              <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">{mB.name}</th>
                              <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Δ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-700">
                            {rows.map((row, idx) => {
                              const a = row.a as number | null;
                              const b = row.b as number | null;
                              const format = row.format ?? ((v: number | null) => v === null ? '-' : String(v));
                              const delta = (a !== null && b !== null) ? (b - a) : null; // B - A
                              // Нормализуем дельту для временных значений, если обе стороны равны null/undefined
                              const normalizedDelta = (delta === 0 && (a === null || b === null)) ? null : delta;
                              
                              // Определяем класс цвета для дельты в зависимости от типа метрики
                              let deltaColorClass = 'text-gray-300';
                              if (row.label === 'Стартовая позиция' || row.label === 'Финишная позиция') {
                                deltaColorClass = positionDeltaClass(normalizedDelta, false);
                              } else if (row.label === 'Отыгрыш позиций') {
                                deltaColorClass = positionDeltaClass(normalizedDelta, true);
                              } else if (row.label === 'Процент валидности') {
                                // Для процента валидности: положительное = хорошо (зеленое), отрицательное = плохо (красное)
                                deltaColorClass = positionDeltaClass(normalizedDelta, true);
                              } else {
                                deltaColorClass = deltaClass(normalizedDelta, row.invert);
                              }
                              
                              return (
                                <tr key={`cmp-${idx}`} className="hover:bg-gray-700/50">
                                  <td className="px-4 py-3 text-sm text-gray-300">{row.label}</td>
                                  <td className="px-4 py-3 text-center text-sm text-white">{format(a)}</td>
                                  <td className="px-4 py-3 text-center text-sm text-white">{format(b)}</td>
                                  <td className={`px-4 py-3 text-center text-sm font-semibold ${deltaColorClass}`}>{formatDelta(normalizedDelta, row.format)}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                        <div className="mt-4 text-xs text-gray-500">
                          * Консистентность (σ) - стандартное отклонение времени валидных кругов. Меньше значение = более стабильное вождение.
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <div className="text-gray-400">Выберите двух пилотов для сравнения</div>
                )}
              </div>
            )}

            {activeTab === 'rating' && (
              <div className="bg-gray-800 rounded-xl shadow-2xl overflow-hidden border border-gray-700">
                <div className="px-6 py-4 bg-indigo-600 text-white flex items-center justify-between flex-wrap gap-3">
                  <h3 className="text-xl font-semibold">Рейтинг заезда</h3>
                  <div className="text-sm text-white/90">Формула: круг (30%), валидность (15%), сектора (15%), пит (10%), позиция (20%), инциденты (5%), отыгрыш (5%)</div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-700">
                      <tr>
                        <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">#</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Пилот</th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Балл</th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Круг</th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Валидность</th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Сектора</th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Пит</th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Позиция</th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Инциденты</th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Отыгрыш</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                      {rating.map((r, idx) => (
                        <tr key={r.driverId} className="hover:bg-gray-700">
                          <td className="px-4 py-3 text-center text-white">{idx + 1}</td>
                          <td className="px-4 py-3 text-left text-white">{r.name}</td>
                          <td className="px-4 py-3 text-center font-mono text-white">{r.score.toFixed(3)}</td>
                          <td className="px-4 py-3 text-center font-mono text-gray-300">{r.parts.lap.toFixed(3)}</td>
                          <td className="px-4 py-3 text-center font-mono text-gray-300">{r.parts.validity.toFixed(3)}</td>
                          <td className="px-4 py-3 text-center font-mono text-gray-300">{r.parts.sector.toFixed(3)}</td>
                          <td className="px-4 py-3 text-center font-mono text-gray-300">{r.parts.pit.toFixed(3)}</td>
                          <td className="px-4 py-3 text-center font-mono text-gray-300">{r.parts.position.toFixed(3)}</td>
                          <td className="px-4 py-3 text-center font-mono text-gray-300">{r.parts.incidents.toFixed(3)}</td>
                          <td className="px-4 py-3 text-center font-mono text-gray-300">{r.parts.gained.toFixed(3)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
