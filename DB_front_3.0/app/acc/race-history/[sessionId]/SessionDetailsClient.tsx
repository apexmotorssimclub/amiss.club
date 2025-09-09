'use client';
import Link from 'next/link';
import { useEffect, useState, Fragment } from 'react';
import { fetchDriverLaps, fetchSession, fetchDriversComparison, formatDate, sessionTypeName, type SessionDetails, type DriverLap, type DriverComparisonData } from '@/app/lib/api';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
 

// Pretty track names + flags
const TRACK_MAP: Record<string, { name: string; flag: string }> = {
  monza: { name: 'Монца', flag: '🇮🇹' },
  zolder: { name: 'Золдер', flag: '🇧🇪' },
  brands_hatch: { name: 'Брендс‑Хэтч', flag: '🇬🇧' },
  silverstone: { name: 'Сильверстоун', flag: '🇬🇧' },
  paul_ricard: { name: 'Поль‑Рикар', flag: '🇫🇷' },
  misano: { name: 'Мизано', flag: '🇮🇹' },
  spa: { name: 'Спа‑Франкоршам', flag: '🇧🇪' },
  nurburgring: { name: 'Нюрбургринг', flag: '🇩🇪' },
  barcelona: { name: 'Барселона', flag: '🇪🇸' },
  hungaroring: { name: 'Хунгароринг', flag: '🇭🇺' },
  zandvoort: { name: 'Зандворт', flag: '🇳🇱' },
  kyalami: { name: 'Кьялами', flag: '🇿🇦' },
  mount_panorama: { name: 'Батерст (Маунт‑Панорама)', flag: '🇦🇺' },
  suzuka: { name: 'Судзука', flag: '🇯🇵' },
  laguna_seca: { name: 'Лагуна‑Сека', flag: '🇺🇸' },
  imola: { name: 'Имола', flag: '🇮🇹' },
  oulton_park: { name: 'Оултон‑Парк', flag: '🇬🇧' },
  donington: { name: 'Донингтон‑Парк', flag: '🇬🇧' },
  snetterton: { name: 'Снеттертон', flag: '🇬🇧' },
  cota: { name: 'Остин (COTA)', flag: '🇺🇸' },
  indianapolis: { name: 'Индианаполис', flag: '🇺🇸' },
  watkins_glen: { name: 'Уоткинс‑Глен', flag: '🇺🇸' },
  valencia: { name: 'Валенсия', flag: '🇪🇸' },
  nurburgring_24h: { name: 'Нюрбургринг 24ч', flag: '🇩🇪' },
  red_bull_ring: { name: 'Ред Булл Ринг', flag: '🇦🇹' },
};

function humanTrack(trackId?: string) {
  if (!trackId) return '—';
  const key = trackId.toLowerCase().replace(/[\-\s]+/g, '_');
  const entry = TRACK_MAP[key];
  return entry ? `${entry.name} ${entry.flag}` : trackId.charAt(0).toUpperCase() + trackId.slice(1);
}

function humanServer(serverId?: number) {
  if (serverId === undefined || serverId === null) return '—';
  return `AMSC #${serverId + 1}`;
}

// Track lengths (km)
const TRACK_LENGTH_KM: Record<string, string> = {
  monza: '5.793 км',
  zolder: '4.011 км',
  brands_hatch: '3.916 км',
  silverstone: '5.891 км',
  paul_ricard: '5.842 км',
  misano: '4.226 км',
  spa: '7.004 км',
  nurburgring: '5.148 км',
  barcelona: '4.655 км',
  hungaroring: '4.381 км',
  zandvoort: '4.259 км',
  kyalami: '4.529 км',
  mount_panorama: '6.213 км',
  suzuka: '5.807 км',
  laguna_seca: '3.602 км',
  imola: '4.909 км',
  oulton_park: '4.307 км',
  donington: '4.020 км',
  snetterton: '4.779 км',
  cota: '5.513 км',
  indianapolis: '3.925 км',
  watkins_glen: '5.435 км',
  valencia: '4.005 км',
  red_bull_ring: '4.318 км',
};

interface SessionDetailsClientProps {
  paramsPromise: Promise<{ sessionId: string }>;
}

export default function SessionDetailsClient({ paramsPromise }: SessionDetailsClientProps) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [expandedDriver, setExpandedDriver] = useState<number | null>(null);
  const [data, setData] = useState<SessionDetails | null>(null);
  const [laps, setLaps] = useState<Record<number, DriverLap[]>>({});
  const [driverStats, setDriverStats] = useState<Record<number, { totalLaps: number; bestMs: number; best: string }>>({});
  const [sessionBest, setSessionBest] = useState<{ bestLapMs: number; bestSectorMs: [number, number, number] } | null>(null);
  const [activeTab, setActiveTab] = useState<'results' | 'compare' | 'rating'>('results');
  const [driverAId, setDriverAId] = useState<number | null>(null);
  const [driverBId, setDriverBId] = useState<number | null>(null);
  const [comparisonData, setComparisonData] = useState<Record<string, DriverComparisonData> | null>(null);
  const [pitMarkers, setPitMarkers] = useState<Record<number, Record<number, 'IN' | 'OUT'>>>( {} );
  const [pitEventsByDriver, setPitEventsByDriver] = useState<Record<number, Array<{ inLap: number; outLap: number; lossMs: number }>>>({});
  const [sessionPitBest, setSessionPitBest] = useState<{ ms: number; name: string } | null>(null);
  const [sessionPitAvgMs, setSessionPitAvgMs] = useState<number | null>(null);
  const [pilotOfDay, setPilotOfDay] = useState<
    | {
        driverId: number;
        name: string;
        score: number;
        parts: { lap: number; validity: number; sector: number; pit: number; position: number };
      }
    | null
  >(null);
  const [rating, setRating] = useState<
    Array<{
      driverId: number;
      name: string;
      score: number;
      parts: { lap: number; validity: number; sector: number; pit: number; position: number };
    }>
  >([]);

  // Получаем sessionId из Promise
  useEffect(() => {
    paramsPromise.then(({ sessionId }) => {
      setSessionId(sessionId);
    });
  }, [paramsPromise]);

  useEffect(() => {
    const load = async () => {
      if (!sessionId) return;
      const id = parseInt(sessionId, 10);
      if (Number.isNaN(id)) return;
      const res = await fetchSession(id);
      setData(res);

      // Preload best laps and lap counts for all drivers to fill table row values
      const stats: Record<number, { totalLaps: number; bestMs: number; best: string }> = {};
      let globalBestLap = Number.POSITIVE_INFINITY;
      let globalBestSectors: [number, number, number] = [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY];
      try {
        const lapMap: Record<number, DriverLap[]> = {};
        // Extract drivers from places
        const allDrivers = (res.places || []).flatMap(place => 
          place.drivers.map(driver => ({
            id: place.id, // Use place id as driver id for ACC
            ...driver
          }))
        );
        await Promise.all(
          allDrivers.map(async (d) => {
            const lr = await fetchDriverLaps(res.session.id, d.id);
            const items = lr.items || [];
            lapMap[d.id] = items;
            const valid = items.filter((l) => l.is_valid && l.lap_time_ms > 0);
            const bestMs = valid.length > 0 ? Math.min(...valid.map((l) => l.lap_time_ms)) : 0;
            const best = valid.length > 0 ? valid.find((l) => l.lap_time_ms === bestMs)?.lap_time || '' : '';
            stats[d.id] = { totalLaps: items.length, bestMs, best };

            // Update global bests across session (valid only)
            for (const l of items) {
              if (l.is_valid && l.lap_time_ms > 0 && l.lap_time_ms < globalBestLap) {
                globalBestLap = l.lap_time_ms;
              }
              const secs = l.sectors || [];
              for (let si = 0; si < 3; si++) {
                const s = secs[si];
                const ms = s?.time_ms ?? 0;
                const isValid = s?.is_valid ?? 0;
                if (isValid && ms > 0 && ms < globalBestSectors[si]) {
                  globalBestSectors[si] = ms;
                }
              }
            }
          })
        );
        setDriverStats(stats);
        setLaps(lapMap);
        // compute pit events per driver for UI badges
        try {
          const eventsMap: Record<number, Array<{ inLap: number; outLap: number; lossMs: number }>> = {};
          for (const d of res.drivers || []) {
            const arr = lapMap[d.id] || [];
            const { events, markers } = detectPitEventsSliding(arr);
            if (events.length > 0) eventsMap[d.id] = events;
            if (markers && Object.keys(markers).length > 0) {
              setPitMarkers(prev => ({ ...prev, [d.id]: markers }));
            }
          }
          setPitEventsByDriver(eventsMap);
        } catch {}
        setSessionBest({
          bestLapMs: Number.isFinite(globalBestLap) ? globalBestLap : 0,
          bestSectorMs: [
            Number.isFinite(globalBestSectors[0]) ? globalBestSectors[0] : 0,
            Number.isFinite(globalBestSectors[1]) ? globalBestSectors[1] : 0,
            Number.isFinite(globalBestSectors[2]) ? globalBestSectors[2] : 0,
          ],
        });
        // defaults for comparison: leader vs second
        const leaderPlace = res.places?.[0];
        const secondPlace = res.places?.[1];
        const leaderDriverId = res.drivers.find((d) => d.results_place_id === (leaderPlace?.id ?? -1))?.id ?? null;
        const secondDriverId = res.drivers.find((d) => d.results_place_id === (secondPlace?.id ?? -1))?.id ?? null;
        setDriverAId(leaderDriverId);
        setDriverBId(secondDriverId);

        // compute session pit stats (best and average) using lapMap and per-driver average
        let bestPit = Number.POSITIVE_INFINITY;
        let bestName = '';
        const allPitLosses: number[] = [];
        for (const d of res.drivers || []) {
          const items = lapMap[d.id] || [];
          const valids = items.filter((l: any) => l.is_valid && l.lap_time_ms > 0);
          const avgMs = valids.length ? Math.round(valids.reduce((a: number,b: any)=>a + b.lap_time_ms,0) / valids.length) : 0;
          if (!avgMs) continue;
          for (const l of items) {
            const delta = l.lap_time_ms - avgMs;
            if (delta >= PIT_LOSS_THRESHOLD_MS) {
              allPitLosses.push(delta);
              if (delta < bestPit) { bestPit = delta; bestName = d.name; }
            }
          }
        }
        if (allPitLosses.length > 0) setSessionPitAvgMs(Math.round(allPitLosses.reduce((a,b)=>a+b,0) / allPitLosses.length));
        if (Number.isFinite(bestPit)) setSessionPitBest({ ms: Math.round(bestPit), name: bestName });
      } catch {}
    };
    load();
  }, [sessionId]);

  const getSessionTypeColor = (type: string) => {
    switch (type) {
      case 'Гонка': return 'bg-red-900/30 text-red-400 border border-red-700';
      case 'Квалификация': return 'bg-yellow-900/30 text-yellow-400 border border-yellow-700';
      case 'Свободная практика': return 'bg-blue-900/30 text-blue-400 border border-blue-700';
      default: return 'bg-gray-700/30 text-gray-400 border border-gray-600';
    }
  };

  // ранее показывали изменение позиций — убрано по запросу

  const PIT_LOSS_THRESHOLD_MS = 20_000; // эвристика для пит-стопа: +20с к среднему валидному кругу
  const PIT_SECTOR_EXTRA_MS = 10_000; // базовый порог, если медиана очень маленькая
  const PIT_SECTOR_EXTRA_PCT = 0.5;   // относительный порог: сектор >= медианы * (1 + 50%)
  const PIT_SECTOR_STRONG_MS = 12_000; // «очень сильная» аномалия
  const PIT_SECTOR_STRONG_PCT = 0.8;   // или +80% к локальной медиане
  const PIT_MIN_OTHER_MS = 2_000;      // минимальная поддержка второго сектора
  // Detect pit events with sliding baseline per driver
  const detectPitEventsSliding = (arr: DriverLap[]): { events: Array<{ inLap: number; outLap: number; lossMs: number }>, markers: Record<number, 'IN' | 'OUT'> } => {
    const events: Array<{ inLap: number; outLap: number; lossMs: number }> = [];
    const markers: Record<number, 'IN' | 'OUT'> = {};
    if (!arr || arr.length === 0) return { events, markers };
    const n = arr.length;
    const s1Times: number[] = new Array(n).fill(0);
    const s3Times: number[] = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      s1Times[i] = arr[i]?.sectors?.[0]?.time_ms ?? 0;
      s3Times[i] = arr[i]?.sectors?.[2]?.time_ms ?? 0;
    }
    const median = (xs: number[]): number => {
      if (xs.length === 0) return 0;
      const a = [...xs].sort((a,b) => a-b);
      const mid = Math.floor(a.length/2);
      return a.length % 2 ? a[mid] : Math.floor((a[mid-1]+a[mid])/2);
    };
    const windowMedian = (arrVals: number[], i: number, win: number): number => {
      const left = Math.max(0, i - win);
      const right = Math.min(arrVals.length - 1, i + win);
      const bucket: number[] = [];
      for (let k = left; k <= right; k++) {
        const v = arrVals[k];
        if (v > 0 && k !== i) bucket.push(v);
      }
      return median(bucket);
    };
    const WIN = 3;
    for (let i = 0; i < n; i++) {
      const baseS3 = windowMedian(s3Times, i, WIN);
      const baseS1_next = windowMedian(s1Times, Math.min(i+1, n-1), WIN);
      const baseS1_cur = windowMedian(s1Times, i, WIN);
      const baseS3_prev = windowMedian(s3Times, Math.max(i-1,0), WIN);
      const thrS3 = baseS3 > 0 ? Math.max(PIT_SECTOR_EXTRA_MS, Math.round(baseS3 * PIT_SECTOR_EXTRA_PCT)) : PIT_SECTOR_EXTRA_MS;
      const thrS1_next = baseS1_next > 0 ? Math.max(PIT_SECTOR_EXTRA_MS, Math.round(baseS1_next * PIT_SECTOR_EXTRA_PCT)) : PIT_SECTOR_EXTRA_MS;
      const thrS1_cur = baseS1_cur > 0 ? Math.max(PIT_SECTOR_EXTRA_MS, Math.round(baseS1_cur * PIT_SECTOR_EXTRA_PCT)) : PIT_SECTOR_EXTRA_MS;
      const thrS3_prev = baseS3_prev > 0 ? Math.max(PIT_SECTOR_EXTRA_MS, Math.round(baseS3_prev * PIT_SECTOR_EXTRA_PCT)) : PIT_SECTOR_EXTRA_MS;
      const strongS3 = baseS3 > 0 ? Math.max(PIT_SECTOR_STRONG_MS, Math.round(baseS3 * PIT_SECTOR_STRONG_PCT)) : PIT_SECTOR_STRONG_MS;
      const strongS1_next = baseS1_next > 0 ? Math.max(PIT_SECTOR_STRONG_MS, Math.round(baseS1_next * PIT_SECTOR_STRONG_PCT)) : PIT_SECTOR_STRONG_MS;
      const strongS1_cur = baseS1_cur > 0 ? Math.max(PIT_SECTOR_STRONG_MS, Math.round(baseS1_cur * PIT_SECTOR_STRONG_PCT)) : PIT_SECTOR_STRONG_MS;
      const strongS3_prev = baseS3_prev > 0 ? Math.max(PIT_SECTOR_STRONG_MS, Math.round(baseS3_prev * PIT_SECTOR_STRONG_PCT)) : PIT_SECTOR_STRONG_MS;

      const d3_cur = s3Times[i] > 0 && baseS3 > 0 ? s3Times[i] - baseS3 : 0;
      const d1_next = i+1 < n && s1Times[i+1] > 0 && baseS1_next > 0 ? s1Times[i+1] - baseS1_next : 0;
      const d1_cur = s1Times[i] > 0 && baseS1_cur > 0 ? s1Times[i] - baseS1_cur : 0;
      const d3_prev = i-1 >= 0 && s3Times[i-1] > 0 && baseS3_prev > 0 ? s3Times[i-1] - baseS3_prev : 0;

      // case A: pit between i and i+1 (строгий или комбинированный)
      if (
        (d3_cur >= thrS3 && d1_next >= thrS1_next) ||
        (d3_cur >= strongS3 && d1_next >= PIT_MIN_OTHER_MS) ||
        (d1_next >= strongS1_next && d3_cur >= PIT_MIN_OTHER_MS)
      ) {
        const inLap = arr[i].lap;
        const outLap = arr[Math.min(i+1, n-1)].lap;
        const loss = Math.max(0, d3_cur) + Math.max(0, d1_next);
        events.push({ inLap, outLap, lossMs: loss });
        markers[inLap] = 'IN';
        markers[outLap] = 'OUT';
        i += 1; // skip next lap
        continue;
      }
      // case B: pit spans previous and current (строгий или комбинированный)
      if (
        (d1_cur >= thrS1_cur && d3_prev >= thrS3_prev) ||
        (d1_cur >= strongS1_cur && d3_prev >= PIT_MIN_OTHER_MS) ||
        (d3_prev >= strongS3_prev && d1_cur >= PIT_MIN_OTHER_MS)
      ) {
        const inLap = arr[Math.max(i-1,0)].lap;
        const outLap = arr[i].lap;
        const loss = Math.max(0, d3_prev) + Math.max(0, d1_cur);
        events.push({ inLap, outLap, lossMs: loss });
        markers[inLap] = 'IN';
        markers[outLap] = 'OUT';
      }
    }
    return { events, markers };
  };

  const toggleDriverDetails = (index: number) => {
    setExpandedDriver(expandedDriver === index ? null : index);
  };

  const loadLaps = async (driverId: number) => {
    if (!data) return;
    const sessionIdNum = data.session.id;
    if (laps[driverId]) return; // already loaded
    try {
      const res = await fetchDriverLaps(sessionIdNum, driverId);
      setLaps((prev) => ({ ...prev, [driverId]: res.items }));
    } catch {}
  };

  // ensure both drivers' laps loaded when comparison active
  useEffect(() => {
    if (!data) return;
    if (activeTab !== 'compare') return;
    if (driverAId) loadLaps(driverAId);
    if (driverBId) loadLaps(driverBId);
  }, [activeTab, driverAId, driverBId, data]);

  // Load comparison data when both drivers are selected
  useEffect(() => {
    const loadComparison = async () => {
      if (!data || !sessionId || !driverAId || !driverBId || activeTab !== 'compare') {
        setComparisonData(null);
        return;
      }
      
      // Find GUIDs for the selected drivers
      const driverA = data.drivers.find(d => d.id === driverAId);
      const driverB = data.drivers.find(d => d.id === driverBId);
      
      if (!driverA || !driverB) {
        setComparisonData(null);
        return;
      }
      
      try {
        const sessionIdNum = parseInt(sessionId, 10);
        const comparison = await fetchDriversComparison(sessionIdNum, driverA.guid, driverB.guid);
        setComparisonData(comparison);
      } catch (error) {
        console.error('Failed to load comparison data:', error);
        setComparisonData(null);
      }
    };

    loadComparison();
  }, [data, sessionId, driverAId, driverBId, activeTab]);

  const formatMs = (ms: number) => {
    const m = Math.floor(ms / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const msRest = ms % 1000;
    return `${m > 0 ? String(m).padStart(2, '0') + ':' : ''}${String(s).padStart(2, '0')}.${String(msRest).padStart(3, '0')}`;
  };

  type DriverMetrics = {
    bestMs: number;
    bestStr: string;
    avgValidMs: number;
    avgValidStr: string;
    validCount: number;
    totalCount: number;
    theoBestMs: number;
    theoBestStr: string;
    stdValidMs: number;
    stdValidStr: string;
    bestSectorMs: [number, number, number];
    bestSectorStr: [string, string, string];
    pitCount: number;
    pitLossMs: number;
    pitLossStr: string;
    pitAvgMs: number;
    pitAvgStr: string;
    pitBestMs: number;
    pitBestStr: string;
  };

  const computeMetrics = (driverId: number | null): DriverMetrics | null => {
    if (!driverId) return null;
    const arr = laps[driverId] || [];
    if (arr.length === 0) return null;
    const valids = arr.filter(l => l.is_valid === 1 && l.lap_time_ms > 0);
    const validTimes = valids.map(l => l.lap_time_ms);
    const bestMs = validTimes.length ? Math.min(...validTimes) : 0;
    const avgValidMs = validTimes.length ? Math.round(validTimes.reduce((a,b)=>a+b,0) / validTimes.length) : 0;
    const stdValidMs = (() => {
      if (validTimes.length === 0) return 0;
      const mean = avgValidMs;
      const variance = validTimes.reduce((s,v)=>s + (v-mean)*(v-mean), 0) / validTimes.length;
      return Math.round(Math.sqrt(variance));
    })();
    // theoretical best = sum of best sectors across all valid laps
    const bestSectors: [number, number, number] = [Infinity, Infinity, Infinity];
    for (const l of valids) {
      for (let i=0;i<3;i++) {
        const s = l.sectors?.[i];
        if (s && s.is_valid === 1 && s.time_ms > 0 && s.time_ms < bestSectors[i]) bestSectors[i] = s.time_ms;
      }
    }
    const theoBestMs = bestSectors.some(x => x === Infinity) ? 0 : Math.round(bestSectors[0] + bestSectors[1] + bestSectors[2]);
    const findLapStr = (ms: number) => {
      if (!ms) return '—';
      const l = valids.find(v => v.lap_time_ms === ms);
      return l?.lap_time ?? formatMs(ms);
    };
    const bestSectorStr: [string, string, string] = [
      bestSectors[0] !== Infinity ? (() => {
        const lap = valids.find(v => v.sectors?.[0]?.is_valid === 1 && v.sectors?.[0]?.time_ms === bestSectors[0]);
        return lap?.sectors?.[0]?.time ?? formatMs(bestSectors[0]);
      })() : '—',
      bestSectors[1] !== Infinity ? (() => {
        const lap = valids.find(v => v.sectors?.[1]?.is_valid === 1 && v.sectors?.[1]?.time_ms === bestSectors[1]);
        return lap?.sectors?.[1]?.time ?? formatMs(bestSectors[1]);
      })() : '—',
      bestSectors[2] !== Infinity ? (() => {
        const lap = valids.find(v => v.sectors?.[2]?.is_valid === 1 && v.sectors?.[2]?.time_ms === bestSectors[2]);
        return lap?.sectors?.[2]?.time ?? formatMs(bestSectors[2]);
      })() : '—',
    ];
    // pit estimate: sliding-window detection by sectors (IN via S3, OUT via S1)
    let pitCount = 0;
    let pitLossMs = 0;
    const pitLosses: number[] = [];

    const sectorVal = (l: DriverLap | undefined, i: number) => {
      if (!l || !l.sectors || !l.sectors[i]) return { ms: 0, ok: false } as const;
      const s = l.sectors[i];
      return { ms: s.time_ms || 0, ok: (s.time_ms || 0) > 0 } as const; // игнорируем флаг валидности
    };

    const median = (xs: number[]): number => {
      if (xs.length === 0) return 0;
      const a = [...xs].sort((p, q) => p - q);
      const mid = Math.floor(a.length / 2);
      return a.length % 2 ? a[mid] : Math.floor((a[mid - 1] + a[mid]) / 2);
    };

    // базовые медианы по секторам (только валидные и разумные значения)
    const s1vals: number[] = [];
    const s3vals: number[] = [];
    for (const l of arr) {
      const s1 = sectorVal(l, 0); if (s1.ok && s1.ms < 300_000) s1vals.push(s1.ms);
      const s3 = sectorVal(l, 2); if (s3.ok && s3.ms < 300_000) s3vals.push(s3.ms);
    }
    const baseS1 = median(s1vals);
    const baseS3 = median(s3vals);
    // пороги для дельт (сколько сектор длиннее базового)
    const thrS1 = baseS1 > 0 ? Math.max(PIT_SECTOR_EXTRA_MS, Math.round(baseS1 * PIT_SECTOR_EXTRA_PCT)) : PIT_SECTOR_EXTRA_MS;
    const thrS3 = baseS3 > 0 ? Math.max(PIT_SECTOR_EXTRA_MS, Math.round(baseS3 * PIT_SECTOR_EXTRA_PCT)) : PIT_SECTOR_EXTRA_MS;

    // sliding detection to get events and lap markers
    const { events } = detectPitEventsSliding(arr);
    if (events.length > 0) {
      pitCount = events.length;
      pitLossMs = events.reduce((a, e) => a + e.lossMs, 0);
      for (const e of events) pitLosses.push(e.lossMs);
    }

    // Fallback: если по секторам ничего не нашли, используем метод по среднему кругу
    if (pitLosses.length === 0) {
      for (const l of arr) {
        if (avgValidMs && l.lap_time_ms - avgValidMs >= PIT_LOSS_THRESHOLD_MS) {
          pitCount += 1;
          const loss = (l.lap_time_ms - avgValidMs);
          pitLossMs += loss;
          pitLosses.push(loss);
        }
      }
    }
    const formatDur = (ms: number) => {
      if (!ms) return '—';
      const s = Math.floor(ms / 1000);
      const m = Math.floor(s / 60);
      const rs = s % 60;
      const rms = ms % 1000;
      return m > 0 ? `${m}:${String(rs).padStart(2,'0')}.${String(rms).padStart(3,'0')}` : `${rs}.${String(rms).padStart(3,'0')}`;
    };
    const pitAvgMs = pitLosses.length ? Math.round(pitLosses.reduce((a,b)=>a+b,0) / pitLosses.length) : 0;
    const pitBestMs = pitLosses.length ? Math.min(...pitLosses) : 0;
    return {
      bestMs,
      bestStr: findLapStr(bestMs),
      avgValidMs,
      avgValidStr: formatMs(avgValidMs),
      validCount: validTimes.length,
      totalCount: arr.length,
      theoBestMs,
      theoBestStr: theoBestMs ? formatMs(theoBestMs) : '—',
      stdValidMs,
      stdValidStr: stdValidMs ? `${(stdValidMs/1000).toFixed(3)}s` : '—',
      bestSectorMs: [bestSectors[0] === Infinity ? 0 : bestSectors[0], bestSectors[1] === Infinity ? 0 : bestSectors[1], bestSectors[2] === Infinity ? 0 : bestSectors[2]],
      bestSectorStr,
      pitCount,
      pitLossMs,
      pitLossStr: formatDur(pitLossMs),
      pitAvgMs,
      pitAvgStr: formatDur(pitAvgMs),
      pitBestMs,
      pitBestStr: formatDur(pitBestMs),
    };
  };

  const deltaInfo = (b?: number, a?: number): { text: string; cls: string } => {
    if (!b || !a) return { text: '—', cls: 'text-white' };
    const d = b - a;
    if (d === 0) return { text: '+0.000', cls: 'text-white' };
    const sign = d > 0 ? '+' : '−';
    const v = Math.abs(d);
    const s = Math.floor(v / 1000);
    const ms = v % 1000;
    return { text: `${sign}${s}.${String(ms).padStart(3,'0')}`, cls: d > 0 ? 'text-red-400' : 'text-green-400' };
  };

  const pct = (m?: DriverMetrics | null): number => {
    if (!m || !m.totalCount) return 0;
    return (m.validCount / m.totalCount) * 100;
  };
  const pctText = (v: number): string => `${v.toFixed(0)}%`;
  const pctDeltaInfo = (b?: number, a?: number): { text: string; cls: string } => {
    if (b === undefined || a === undefined) return { text: '—', cls: 'text-white' };
    const d = b - a;
    if (Math.abs(d) < 1e-9) return { text: '+0%', cls: 'text-white' };
    const sign = d > 0 ? '+' : '−';
    const v = Math.abs(d);
    return { text: `${sign}${v.toFixed(0)}%`, cls: d > 0 ? 'text-green-400' : 'text-red-400' };
  };
  const deltaSmall = (val?: number, ref?: number) => {
    const di = deltaInfo(val, ref);
    return <span className={`ml-2 text-xs ${di.cls}`}>{di.text}</span>;
  };
  const deltaInfoHigher = (b?: number, a?: number): { text: string; cls: string } => {
    if (b === undefined || a === undefined) return { text: '—', cls: 'text-white' };
    const d = (b ?? 0) - (a ?? 0);
    if (Math.abs(d) < 1e-9) return { text: '+0.000', cls: 'text-white' };
    const sign = d > 0 ? '+' : '−';
    const v = Math.abs(d);
    return { text: `${sign}${v.toFixed(3)}`, cls: d > 0 ? 'text-green-400' : 'text-red-400' };
  };

  // Compute "pilot of the day" once all inputs are ready
  useEffect(() => {
    if (!data || !sessionBest) return;
    const drivers = data.drivers;
    if (!drivers || drivers.length === 0) return;

    type Row = {
      driverId: number;
      name: string;
      bestGapMs: number; // gap to session best lap
      theoGapMs: number; // driver's theoretical best (sum of best sectors) gap to session best
      validRatio: number; // 0..1
      pitLossMs: number; // total estimated pit loss
      position: number; // finish position (1 best)
    };

    const rows: Row[] = drivers.map((d) => {
      const arr = laps[d.id] || [];
      const valids = arr.filter((l) => l.is_valid === 1 && l.lap_time_ms > 0);
      const bestMs = valids.length ? Math.min(...valids.map((l) => l.lap_time_ms)) : Number.POSITIVE_INFINITY;
      const bestGapMs = Number.isFinite(bestMs) ? Math.max(0, bestMs - sessionBest.bestLapMs) : Number.POSITIVE_INFINITY;

      // Driver's own theoretical best (sum of driver-best sectors)
      const bestSectors: [number, number, number] = [Infinity, Infinity, Infinity];
      for (const l of valids) {
        for (let i = 0; i < 3; i++) {
          const s = l.sectors?.[i];
          if (s && s.is_valid === 1 && s.time_ms > 0 && s.time_ms < bestSectors[i]) bestSectors[i] = s.time_ms;
        }
      }
      const driverTheo = bestSectors.some((x) => x === Infinity)
        ? Number.POSITIVE_INFINITY
        : Math.round(bestSectors[0] + bestSectors[1] + bestSectors[2]);
      const theoGapMs = Number.isFinite(driverTheo) ? Math.max(0, driverTheo - sessionBest.bestLapMs) : Number.POSITIVE_INFINITY;

      const validRatio = arr.length > 0 ? valids.length / arr.length : 0;

      // Estimate pit loss for driver relative to his average valid lap
      const avgValid = valids.length ? Math.round(valids.reduce((a, b) => a + b.lap_time_ms, 0) / valids.length) : 0;
      let pitLossMs = 0;
      if (avgValid) {
        for (const l of arr) {
          const delta = l.lap_time_ms - avgValid;
          if (delta >= PIT_LOSS_THRESHOLD_MS) pitLossMs += delta;
        }
      }

      const placeId = d.results_place_id;
      const finishPos = data.places.find((p) => p.id === placeId)?.position ?? drivers.length;

      return { driverId: d.id, name: d.name, bestGapMs, theoGapMs, validRatio, pitLossMs, position: finishPos };
    });

    // Normalization helpers
    const minmax = (arr: number[]) => ({ min: Math.min(...arr), max: Math.max(...arr) });
    const normLower = (v: number, min: number, max: number) => {
      if (!Number.isFinite(v)) return 0;
      if (max === min) return 0.5;
      return (max - v) / (max - min);
    };
    const normHigher = (v: number, min: number, max: number) => {
      if (!Number.isFinite(v)) return 0;
      if (max === min) return 0.5;
      return (v - min) / (max - min);
    };

    const gapsBest = minmax(rows.map((r) => (Number.isFinite(r.bestGapMs) ? r.bestGapMs : 1e9)));
    const gapsTheo = minmax(rows.map((r) => (Number.isFinite(r.theoGapMs) ? r.theoGapMs : 1e9)));
    const pits = minmax(rows.map((r) => (Number.isFinite(r.pitLossMs) ? r.pitLossMs : 1e9)));
    const validRatios = minmax(rows.map((r) => r.validRatio));
    const pos = minmax(rows.map((r) => r.position)); // lower is better

    const weights = { lap: 0.35, validity: 0.15, sector: 0.15, pit: 0.15, position: 0.20 };

    const scored = rows.map((r) => {
      const lapScore = normLower(r.bestGapMs, gapsBest.min, gapsBest.max);
      const sectorScore = normLower(r.theoGapMs, gapsTheo.min, gapsTheo.max);
      const pitScore = normLower(r.pitLossMs, pits.min, pits.max);
      const validityScore = normHigher(r.validRatio, validRatios.min, validRatios.max);
      const positionScore = normLower(r.position, pos.min, pos.max);
      const total =
        lapScore * weights.lap +
        validityScore * weights.validity +
        sectorScore * weights.sector +
        pitScore * weights.pit +
        positionScore * weights.position;
      return {
        driverId: r.driverId,
        name: r.name,
        score: total,
        parts: { lap: lapScore * weights.lap, validity: validityScore * weights.validity, sector: sectorScore * weights.sector, pit: pitScore * weights.pit, position: positionScore * weights.position },
      };
    });

    scored.sort((a, b) => b.score - a.score);
    if (scored.length > 0) setPilotOfDay(scored[0]);
    setRating(scored);
  }, [data, laps, sessionBest]);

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
            {/* убрали верхний инфоблок пит-стопов по запросу */}
            <div className="flex items-center space-x-8">
              <div className="relative group">
                <button className="flex items-center space-x-1 text-gray-300 hover:text-red-400 px-3 py-2 rounded-md font-medium">
                  <span>AC</span>
                  <i className="ri-arrow-down-s-line w-4 h-4 flex items-center justify-center"></i>
                </button>
                <div className="absolute top-full left-0 mt-2 w-48 bg-gray-800 shadow-xl rounded-lg py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 border border-gray-700">
                  <Link href="/ac/live-timing" className="block px-4 py-2 text-gray-300 hover:bg-red-900/50 hover:text-red-400">Лайв Тайминг</Link>
                  <Link href="/ac/leaderboard" className="block px-4 py-2 text-gray-300 hover:bg-red-900/50 hover:text-red-400">Лидерборд</Link>
                  <Link href="/ac/race-history" className="block px-4 py-2 text-gray-300 hover:bg-red-900/50 hover:text-red-400">История заездов</Link>
                </div>
              </div>
              <div className="relative group">
                <button className="flex items-center space-x-1 text-blue-400 bg-blue-900/30 px-3 py-2 rounded-md font-medium">
                  <span>ACC</span>
                  <i className="ri-arrow-down-s-line w-4 h-4 flex items-center justify-center"></i>
                </button>
                <div className="absolute top-full left-0 mt-2 w-48 bg-gray-800 shadow-xl rounded-lg py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 border border-gray-700">
                  <Link href="/acc/leaderboard" className="block px-4 py-2 text-gray-300 hover:bg-blue-900/50 hover:text-blue-400">Лидерборд</Link>
                  <Link href="/acc/race-history" className="block px-4 py-2 text-blue-400 bg-blue-900/50">История заездов</Link>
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
          <Link href="/acc/race-history" className="text-blue-400 hover:text-blue-300">
            ← Назад к истории заездов ACC
          </Link>
        </div>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Детали GT3 сессии {sessionId}</h1>
          <p className="text-gray-400">Полная информация о сессии</p>
        </div>

        {/* Session Information */}
        <div className="bg-gray-800 rounded-xl shadow-2xl p-6 mb-8 border border-gray-700">
          <h2 className="text-xl font-semibold mb-4 text-white">Информация о сессии</h2>
          <div className="flex flex-nowrap items-center gap-x-8 overflow-x-auto">
            <div className="space-y-1 min-w-[190px]">
              <span className="text-gray-400 text-sm">Трасса</span>
              <div className="font-medium text-white text-sm">{humanTrack(data?.session.track_id)}</div>
                </div>
            <div className="space-y-1 min-w-[110px]">
              <span className="text-gray-400 text-sm">Длина</span>
              <div className="font-medium text-white text-sm">{data?.session.track_id ? (TRACK_LENGTH_KM[data.session.track_id] || '—') : '—'}</div>
                </div>
            <div className="space-y-1 min-w-[170px]">
              <span className="text-gray-400 text-sm">Тип сессии</span>
              <div className="flex items-start">
                <span className={`px-2 py-1 text-xs font-semibold rounded-lg ${getSessionTypeColor(sessionTypeName(data?.session.session_type ?? 0))}`}>{sessionTypeName(data?.session.session_type ?? 0)}</span>
              </div>
            </div>
            <div className="space-y-1 min-w-[130px]">
              <span className="text-gray-400 text-sm">Сервер</span>
              <div className="font-medium text-white text-sm">{humanServer(data?.session.server_id)}</div>
                </div>
            <div className="space-y-1 min-w-[90px]">
              <span className="text-gray-400 text-sm">Категория</span>
              <div className="font-medium text-green-400 text-sm">GT3</div>
                </div>
            <div className="space-y-1 min-w-[200px]">
              <span className="text-gray-400 text-sm">Дата и время</span>
              <div className="font-medium text-white text-sm">{data ? formatDate(data.session.date) : '—'}</div>
            </div>
            <div className="space-y-1 min-w-[90px]">
              <span className="text-gray-400 text-sm">Участники</span>
              <div className="font-medium text-white text-sm">{data?.places.length ?? '—'}</div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-4 flex items-center gap-2">
          <button
            className={`px-4 py-2 rounded-lg border ${activeTab === 'results' ? 'bg-gray-700 text-white border-gray-600' : 'bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700/60'}`}
            onClick={() => setActiveTab('results')}
          >
            Результаты
          </button>
          <button
            className={`px-4 py-2 rounded-lg border ${activeTab === 'compare' ? 'bg-gray-700 text-white border-gray-600' : 'bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700/60'}`}
            onClick={() => setActiveTab('compare')}
          >
            Сравнение
          </button>
          <button
            className={`px-4 py-2 rounded-lg border ${activeTab === 'rating' ? 'bg-gray-700 text-white border-gray-600' : 'bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700/60'}`}
            onClick={() => setActiveTab('rating')}
          >
            Рейтинг заезда
          </button>
        </div>

        {/* Results */}
        {activeTab === 'results' && (
        <div className="bg-gray-800 rounded-xl shadow-2xl overflow-hidden border border-gray-700">
          <div className="px-6 py-4 bg-green-600 text-white">
            <h3 className="text-xl font-semibold">
              GT3 Результаты
            </h3>
          </div>
          {pilotOfDay && (
            <div className="px-6 py-3 bg-gray-700/60 border-b border-gray-600 flex items-center justify-between">
              <div className="text-sm text-gray-200">
                <span className="mr-2">Пилот дня:</span>
                <span className="font-semibold text-white">{pilotOfDay.name}</span>
              </div>
              <div className="text-xs text-gray-300">Суммарный балл: {pilotOfDay.score.toFixed(3)}</div>
            </div>
          )}
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-700">
                <tr>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">#</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Пилот</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">GT3 Машина</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Круги</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">{sessionTypeName(data?.session.session_type ?? 0) === 'Гонка' ? 'Общее время' : 'Лучшее время'}</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">{sessionTypeName(data?.session.session_type ?? 0) === 'Гонка' ? 'Отставание от лидера' : 'Отставание'}</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Балласт</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {data?.places.map((place, index) => (
                  <Fragment key={place.id}>
                    <tr
                      className={`hover:bg-gray-700 cursor-pointer ${
                        place.position === 1
                          ? 'bg-yellow-500/20'
                          : place.position === 2
                          ? 'bg-gray-400/20'
                          : place.position === 3
                          ? 'bg-amber-600/20'
                          : ''
                      } ${expandedDriver === index ? 'bg-blue-900/25' : ''}`}
                      onClick={() => { toggleDriverDetails(index); loadLaps(data.drivers.find(d => d.results_place_id === place.id)?.id ?? -1); }}
                    >
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center justify-center">
                          {place.position === 1 && <i className="ri-trophy-fill text-yellow-400 mr-2 w-4 h-4 flex items-center justify-center"></i>}
                          {place.position === 2 && <i className="ri-medal-line text-gray-300 mr-2 w-4 h-4 flex items-center justify-center"></i>}
                          {place.position === 3 && <i className="ri-medal-line text-amber-500 mr-2 w-4 h-4 flex items-center justify-center"></i>}
                          <span className="font-semibold text-lg text-white">{place.position}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center justify-center">
                          <span className="font-medium text-white">{data?.drivers.find(d => d.results_place_id === place.id)?.name ?? '—'}</span>
                          <i className={`ml-2 w-4 h-4 flex items-center justify-center transition-transform text-gray-400 ${expandedDriver === index ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line'}`}></i>
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-300 text-center">{place.car_model}</div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-center">
                        <span className="text-sm font-medium text-white">
                          {(() => {
                            const did = data?.drivers.find((d) => d.results_place_id === place.id)?.id;
                            return did && driverStats[did] ? driverStats[did].totalLaps : '—';
                          })()}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-center">
                        <span className="font-mono font-bold text-green-400">
                          {(() => {
                            if (!data) return '—';
                            const isRace = sessionTypeName(data.session.session_type) === 'Гонка';
                            if (isRace) {
                              // total_race_time в ns
                              const ns = Number(place.total_race_time || 0);
                              if (!ns) return '—';
                              const totalMs = Math.floor(ns / 1_000_000);
                              const h = Math.floor(totalMs / 3600000);
                              const m = Math.floor((totalMs % 3600000) / 60000);
                              const s = Math.floor((totalMs % 60000) / 1000);
                              const ms = totalMs % 1000;
                              // динамическое форматирование без ведущих нулей
                              const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
                              const hh = h > 0 ? String(h).padStart(2, '0') + ':' : '';
                              const prefix = hh + (h > 0 ? mm : String(m).padStart(2, '0')) + ':';
                              return `${h > 0 ? prefix : `${String(m).padStart(2, '0')}:`}${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
                            }
                            const did = data.drivers.find((d) => d.results_place_id === place.id)?.id;
                            return did && driverStats[did] && driverStats[did].best ? driverStats[did].best : '—';
                          })()}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-center">
                        <span className="text-sm text-gray-300">
                          {(() => {
                            if (!data) return '—';
                            const isRace = sessionTypeName(data.session.session_type) === 'Гонка';
                            if (isRace) {
                              const leader = data.places[0];
                              if (!leader) return '—';
                              const leaderNs = Number(leader.total_race_time || 0);
                              const curNs = Number(place.total_race_time || 0);
                              if (!leaderNs || !curNs) return '—';
                              // расхождение по кругам считаем именно по количеству кругов
                              const leaderDid = data.drivers.find((d) => d.results_place_id === (leader?.id || -1))?.id;
                              const currentDid = data.drivers.find((d) => d.results_place_id === place.id)?.id;
                              const leaderLaps = leaderDid && driverStats[leaderDid] ? driverStats[leaderDid].totalLaps : 0;
                              const currentLaps = currentDid && driverStats[currentDid] ? driverStats[currentDid].totalLaps : 0;
                              const lapDelta = leaderLaps > 0 && currentLaps > 0 ? leaderLaps - currentLaps : 0;
                              let diffMs = Math.floor((curNs - leaderNs) / 1_000_000);
                              if (diffMs <= 0) return '—';
                              const h = Math.floor(diffMs / 3600000);
                              const m = Math.floor((diffMs % 3600000) / 60000);
                              const s = Math.floor((diffMs % 60000) / 1000);
                              const ms = diffMs % 1000;
                              // формат: +MM:SS.mmm, но если минут 0, то +SS.mmm
                              const timeStr = `${h > 0 ? String(h).padStart(2, '0') + ':' : ''}${m > 0 ? String(m).padStart(2, '0') + ':' : ''}${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
                              return lapDelta > 0 ? `+${timeStr}  (+${lapDelta} кр.)` : `+${timeStr}`;
                            }
                            const leaderId = data.drivers.find((d) => d.results_place_id === (data.places[0]?.id || -1))?.id;
                            const currentId = data.drivers.find((d) => d.results_place_id === place.id)?.id;
                            const leaderBest = leaderId ? driverStats[leaderId]?.bestMs ?? 0 : 0;
                            const currentBest = currentId ? driverStats[currentId]?.bestMs ?? 0 : 0;
                            if (!leaderBest || !currentBest) return '—';
                            const diff = currentBest - leaderBest;
                            if (diff <= 0) return '—';
                            const s = Math.floor(diff / 1000);
                            const ms = diff % 1000;
                            return `+${s}.${String(ms).padStart(3, '0')}`;
                          })()}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-center">
                        <span className="text-sm text-gray-300">{typeof place.ballast === 'number' ? `${place.ballast} kg` : '—'}</span>
                      </td>
                    </tr>
                    
                    {/* Expanded lap details */}
                    {expandedDriver === index && (
                      <tr>
                        <td colSpan={7} className="px-4 py-6 bg-gray-700">
                          <div className="max-w-full">
                            <h4 className="font-semibold text-lg mb-4 text-white">Все круги - {data?.drivers.find(d => d.results_place_id === place.id)?.name ?? '—'}</h4>
                            <div className="overflow-x-auto">
                              <table className="w-full text-sm">
                                <thead className="bg-gray-600">
                                  <tr>
                                    <th className="px-3 py-2 text-center text-xs font-medium text-gray-300 uppercase">Круг</th>
                                    <th className="px-3 py-2 text-center text-xs font-medium text-gray-300 uppercase">Пит</th>
                                    <th className="px-3 py-2 text-center text-xs font-medium text-gray-300 uppercase">Время круга</th>
                                    <th className="px-3 py-2 text-center text-xs font-medium text-gray-300 uppercase">Сектор 1</th>
                                    <th className="px-3 py-2 text-center text-xs font-medium text-gray-300 uppercase">Сектор 2</th>
                                    <th className="px-3 py-2 text-center text-xs font-medium text-gray-300 uppercase">Сектор 3</th>
                                    <th className="px-3 py-2 text-center text-xs font-medium text-gray-300 uppercase">Валидность</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-600">
                                  {(laps[place.id] || []).map((lap, lapIndex) => (
                                    <tr key={lapIndex} className={'hover:bg-gray-600'}>
                                      <td className="px-3 py-2 whitespace-nowrap text-center">
                                        <span className="font-medium text-white">{lap.lap_number || lap.lap}</span>
                                      </td>
                                      <td className="px-3 py-2 whitespace-nowrap text-center">
                                        {lap.is_pit_lap ? (
                                          <span className="text-xs text-yellow-400">PIT</span>
                                        ) : (
                                          (() => {
                                            const did = data?.drivers.find(d => d.results_place_id === place.id)?.id;
                                            const m = did ? pitMarkers[did] : undefined;
                                            if (m && m[lap.lap] === 'IN') return <span className="text-xs text-yellow-400">IN</span>;
                                            if (m && m[lap.lap] === 'OUT') return <span className="text-xs text-green-400">OUT</span>;
                                            return <span className="text-xs text-gray-500">—</span>;
                                          })()
                                        )}
                                      </td>
                                      <td className="px-3 py-2 whitespace-nowrap text-center">
                                        <span className={`font-mono font-bold ${sessionBest && lap.is_valid && lap.lap_time_ms === sessionBest.bestLapMs ? 'text-purple-400' : 'text-white'}`}>
                                          {lap.lap_time}
                                        </span>
                                      </td>
                                      <td className="px-3 py-2 whitespace-nowrap text-center">
                                        <span className={`font-mono ${sessionBest && lap.sectors?.[0]?.is_valid && lap.sectors?.[0]?.time_ms === sessionBest.bestSectorMs[0] ? 'text-purple-400' : 'text-gray-300'}`}>{lap.sectors?.[0]?.time ?? '—'}</span>
                                      </td>
                                      <td className="px-3 py-2 whitespace-nowrap text-center">
                                        <span className={`font-mono ${sessionBest && lap.sectors?.[1]?.is_valid && lap.sectors?.[1]?.time_ms === sessionBest.bestSectorMs[1] ? 'text-purple-400' : 'text-gray-300'}`}>{lap.sectors?.[1]?.time ?? '—'}</span>
                                      </td>
                                      <td className="px-3 py-2 whitespace-nowrap text-center">
                                        <span className={`font-mono ${sessionBest && lap.sectors?.[2]?.is_valid && lap.sectors?.[2]?.time_ms === sessionBest.bestSectorMs[2] ? 'text-purple-400' : 'text-gray-300'}`}>{lap.sectors?.[2]?.time ?? '—'}</span>
                                      </td>
                                      <td className="px-3 py-2 whitespace-nowrap text-center">
                                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-lg ${lap.is_valid ? 'bg-blue-900/30 text-blue-400 border border-blue-700' : 'bg-red-900/30 text-red-400 border border-red-700'}`}>
                                          {lap.is_valid ? 'Валидный' : 'Невалидный'}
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
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        )}

        {/* Compare */}
        {activeTab === 'compare' && (
          <div className="bg-gray-800 rounded-xl shadow-2xl overflow-hidden border border-gray-700">
            <div className="px-6 py-4 bg-blue-600 text-white flex items-center justify-between flex-wrap gap-3">
              <h3 className="text-xl font-semibold">Сравнение пилотов</h3>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-white/80 text-sm">Пилот A:</span>
                  <div className="relative">
                    <select
                      className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 pr-10 appearance-none"
                      value={driverAId ?? ''}
                      onChange={(e) => setDriverAId(Number(e.target.value))}
                    >
                      {data?.places.flatMap(place => 
                        place.drivers.map((driver) => (
                          <option key={place.id} value={place.id}>{driver.name}</option>
                        ))
                      )}
                    </select>
                    <i className="ri-arrow-down-s-line pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 flex items-center justify-center"></i>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-white/80 text-sm">Пилот B:</span>
                  <div className="relative">
                    <select
                      className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 pr-10 appearance-none"
                      value={driverBId ?? ''}
                      onChange={(e) => setDriverBId(Number(e.target.value))}
                    >
                      {data?.places.flatMap(place => 
                        place.drivers.map((driver) => (
                          <option key={place.id} value={place.id}>{driver.name}</option>
                        ))
                      )}
                    </select>
                    <i className="ri-arrow-down-s-line pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 flex items-center justify-center"></i>
                  </div>
                </div>
              </div>
            </div>
            <div className="p-6">
              {driverAId && driverBId ? (
                (() => {
                  // Use new API comparison data instead of computeMetrics
                  const driverA = data?.drivers.find(d => d.id === driverAId);
                  const driverB = data?.drivers.find(d => d.id === driverBId);
                  const A = comparisonData && driverA ? comparisonData[driverA.guid] : null;
                  const B = comparisonData && driverB ? comparisonData[driverB.guid] : null;
                  
                  const RA = rating.find(r => r.driverId === (driverAId ?? -1));
                  const RB = rating.find(r => r.driverId === (driverBId ?? -1));
                  const delta = (b?: number, a?: number) => {
                    if (!b || !a) return '—';
                    const d = b - a;
                    const sign = d === 0 ? '' : d > 0 ? '+' : '−';
                    const v = Math.abs(d);
                    const s = Math.floor(v / 1000);
                    const ms = v % 1000;
                    return `${sign}${s}.${String(ms).padStart(3,'0')}`;
                  };
                  return (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-700">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Метрика</th>
                            <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Пилот A</th>
                            <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Пилот B</th>
                            <th className="px-4 py-3 text-center text-xs font-medium text-gray-300 uppercase tracking-wider">Δ (B−A)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-700">
                          <tr>
                            <td className="px-4 py-3 text-gray-300">Лучший валидный круг</td>
                            <td className="px-4 py-3 text-center font-mono text-white">{A?.best_valid_lap ?? '—'}</td>
                            <td className="px-4 py-3 text-center font-mono text-white">{B?.best_valid_lap ?? '—'}</td>
                            {(() => { const di = deltaInfo(B?.best_valid_lap_ms, A?.best_valid_lap_ms); return (<td className={`px-4 py-3 text-center font-mono ${di.cls}`}>{di.text}</td>); })()}
                          </tr>
                          
                          <tr>
                            <td className="px-4 py-3 text-gray-300">Средний валидный круг</td>
                            <td className="px-4 py-3 text-center font-mono text-white">{A?.average_valid_lap ?? '—'}</td>
                            <td className="px-4 py-3 text-center font-mono text-white">{B?.average_valid_lap ?? '—'}</td>
                            {(() => { const di = deltaInfo(B?.average_valid_lap_ms, A?.average_valid_lap_ms); return (<td className={`px-4 py-3 text-center font-mono ${di.cls}`}>{di.text}</td>); })()}
                          </tr>
                          <tr>
                            <td className="px-4 py-3 text-gray-300">Теоретический лучший (сумма секторов)</td>
                            <td className="px-4 py-3 text-center font-mono text-white">{A?.theoretical_best ?? '—'}</td>
                            <td className="px-4 py-3 text-center font-mono text-white">{B?.theoretical_best ?? '—'}</td>
                            {(() => { const di = deltaInfo(B?.theoretical_best_ms, A?.theoretical_best_ms); return (<td className={`px-4 py-3 text-center font-mono ${di.cls}`}>{di.text}</td>); })()}
                          </tr>
                          <tr>
                            <td className="px-4 py-3 text-gray-300 align-top">Лучшие секторы (S1/S2/S3)</td>
                            <td className="px-4 py-3 text-center font-mono text-white align-top">
                              <div className="flex flex-col gap-1">
                                <span>S1: {A?.best_sectors.s1 ?? '—'}</span>
                                <span>S2: {A?.best_sectors.s2 ?? '—'}</span>
                                <span>S3: {A?.best_sectors.s3 ?? '—'}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center font-mono text-white align-top">
                              <div className="flex flex-col gap-1">
                                <span>S1: {B?.best_sectors.s1 ?? '—'}</span>
                                <span>S2: {B?.best_sectors.s2 ?? '—'}</span>
                                <span>S3: {B?.best_sectors.s3 ?? '—'}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center font-mono align-top">
                              {(() => {
                                const d1 = deltaInfo(B?.best_sectors.s1_ms, A?.best_sectors.s1_ms);
                                const d2 = deltaInfo(B?.best_sectors.s2_ms, A?.best_sectors.s2_ms);
                                const d3 = deltaInfo(B?.best_sectors.s3_ms, A?.best_sectors.s3_ms);
                                return (
                                  <div className="flex flex-col items-center gap-1">
                                    <span className={`${d1.cls}`}>S1: {d1.text}</span>
                                    <span className={`${d2.cls}`}>S2: {d2.text}</span>
                                    <span className={`${d3.cls}`}>S3: {d3.text}</span>
                                  </div>
                                );
                              })()}
                            </td>
                          </tr>
                          {/* Блок по кругам */}
                          <tr>
                            <td className="px-4 py-3 text-gray-300">Валидные круги</td>
                            <td className="px-4 py-3 text-center text-white">{A?.valid_laps ?? '—'}</td>
                            <td className="px-4 py-3 text-center text-white">{B?.valid_laps ?? '—'}</td>
                            <td className="px-4 py-3 text-center text-white">{(A && B) ? (B.valid_laps - A.valid_laps) : '—'}</td>
                          </tr>
                          <tr>
                            <td className="px-4 py-3 text-gray-300">Всего кругов</td>
                            <td className="px-4 py-3 text-center text-white">{A?.total_laps ?? '—'}</td>
                            <td className="px-4 py-3 text-center text-white">{B?.total_laps ?? '—'}</td>
                            <td className="px-4 py-3 text-center text-white">{(A && B) ? (B.total_laps - A.total_laps) : '—'}</td>
                          </tr>
                          <tr>
                            <td className="px-4 py-3 text-gray-300">% валидных кругов</td>
                            <td className="px-4 py-3 text-center text-white">{A?.valid_percentage ? `${A.valid_percentage.toFixed(1)}%` : '—'}</td>
                            <td className="px-4 py-3 text-center text-white">{B?.valid_percentage ? `${B.valid_percentage.toFixed(1)}%` : '—'}</td>
                            {(() => {
                              if (!A || !B || A.valid_percentage === undefined || B.valid_percentage === undefined) {
                                return (<td className="px-4 py-3 text-center text-white">—</td>);
                              }
                              const diff = B.valid_percentage - A.valid_percentage;
                              const cls = diff === 0 ? 'text-white' : (diff > 0 ? 'text-green-400' : 'text-red-400');
                              const sign = diff === 0 ? '' : diff > 0 ? '+' : '−';
                              return (<td className={`px-4 py-3 text-center font-mono ${cls}`}>{`${sign}${Math.abs(diff).toFixed(1)}%`}</td>);
                            })()}
                          </tr>
                          
                          
                          {/* Ниже — пит-стопы */}
                          <tr>
                            <td className="px-4 py-3 text-gray-300">Пит-стопы (оценка)</td>
                            <td className="px-4 py-3 text-center text-white">{A?.pit_stops ?? '—'}</td>
                            <td className="px-4 py-3 text-center text-white">{B?.pit_stops ?? '—'}</td>
                            {(() => {
                              if (!A || !B) return (<td className="px-4 py-3 text-center text-white">—</td>);
                              const diff = B.pit_stops - A.pit_stops;
                              const cls = diff === 0 ? 'text-white' : (diff < 0 ? 'text-green-400' : 'text-red-400');
                              const sign = diff === 0 ? '' : diff > 0 ? '+' : '−';
                              return (<td className={`px-4 py-3 text-center font-mono ${cls}`}>{`${sign}${Math.abs(diff)}`}</td>);
                            })()}
                          </tr>
                          <tr>
                            <td className="px-4 py-3 text-gray-300">Время в пит-стопах (оценка)</td>
                            <td className="px-4 py-3 text-center font-mono text-white">{A && A.pit_time_ms > 0 ? formatMs(A.pit_time_ms) : '—'}</td>
                            <td className="px-4 py-3 text-center font-mono text-white">{B && B.pit_time_ms > 0 ? formatMs(B.pit_time_ms) : '—'}</td>
                            {(() => { 
                              const aTime = A && A.pit_time_ms > 0 ? A.pit_time_ms : null;
                              const bTime = B && B.pit_time_ms > 0 ? B.pit_time_ms : null;
                              const di = deltaInfo(bTime, aTime); 
                              return (<td className={`px-4 py-3 text-center font-mono ${di.cls}`}>{di.text}</td>); 
                            })()}
                          </tr>
                          <tr>
                            <td className="px-4 py-3 text-gray-300">Итоговый рейтинг</td>
                            <td className="px-4 py-3 text-center font-mono text-white">{RA ? RA.score.toFixed(3) : '—'}</td>
                            <td className="px-4 py-3 text-center font-mono text-white">{RB ? RB.score.toFixed(3) : '—'}</td>
                            {(() => { const di = deltaInfoHigher(RB?.score, RA?.score); return (<td className={`px-4 py-3 text-center font-mono ${di.cls}`}>{di.text}</td>); })()}
                          </tr>
                          
                        </tbody>
                      </table>
                    </div>
                  );
                })()
              ) : (
                <div className="text-gray-400 text-sm">Выберите двух пилотов для сравнения</div>
              )}
            </div>
          </div>
        )}

        {/* Race rating tab */}
        {activeTab === 'rating' && (
          <div className="bg-gray-800 rounded-xl shadow-2xl overflow-hidden border border-gray-700">
            <div className="px-6 py-4 bg-indigo-600 text-white flex items-center justify-between flex-wrap gap-3">
              <h3 className="text-xl font-semibold">Рейтинг заезда</h3>
              <div className="text-sm text-white/90">Формула: круг (35%), валидность (15%), сектора (15%), пит (15%), позиция (20%)</div>
            </div>
            <div className="px-6 py-3 text-sm text-gray-300 border-b border-gray-700">
              Это интегральная оценка выступления в этой сессии (0–1). Учитывает лучший круг, долю валидных кругов,
              «теоретический лучший» по секторам, потери времени на пит‑стопах и финишную позицию. Баллы нормализуются
              среди всех пилотов этой сессии и суммируются с указанными весами.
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}