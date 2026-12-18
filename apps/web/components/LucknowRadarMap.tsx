'use client';

import { DelegateRecord, HelpAlert, HotelProperty } from '@/lib/types';

// Bounds covering LKO Airport (south-west) to Integral University Campus (north-east)
const LAT_MIN = 26.745;
const LAT_MAX = 26.985;
const LNG_MIN = 80.87;
const LNG_MAX = 81.03;

function project(lat: number, lng: number) {
  const x = ((lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * 100;
  const y = (1 - (lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * 100;
  return {
    x: Math.min(94, Math.max(6, x)),
    y: Math.min(92, Math.max(8, y)),
  };
}

export default function LucknowRadarMap({
  delegates,
  hotels,
  helpAlerts,
  selectedId,
  onSelectDelegate,
}: {
  delegates: DelegateRecord[];
  hotels: HotelProperty[];
  helpAlerts: HelpAlert[];
  selectedId?: string;
  onSelectDelegate?: (id: string) => void;
}) {
  const airport = project(26.7606, 80.8893);
  const shaheed = project(26.8095, 80.9612);
  const campus = project(26.9672, 81.0066);

  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-sharp border border-[var(--hair)] bg-[#06142C] text-white">
      {/* Subtle coordinate grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(220,187,106,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(220,187,106,0.22) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      {/* Route Corridor Line: LKO -> Shaheed Path -> Hotels -> Integral Campus */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
        <polyline
          points={`${airport.x},${airport.y} ${shaheed.x},${shaheed.y} 66,55 ${campus.x},${campus.y}`}
          fill="none"
          stroke="rgba(220,187,106,0.35)"
          strokeWidth="0.7"
          strokeDasharray="1.8 1.5"
        />
      </svg>

      {/* Top Radar Header */}
      <div className="relative z-10 flex items-center justify-between border-b border-white/10 bg-navy-deep/80 px-4 py-2 text-[11px] uppercase tracking-[0.14em]">
        <span className="flex items-center gap-2 font-semibold text-gold-soft">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
          Lucknow Live Arrival &amp; Geofence Radar
        </span>
        <span className="text-white/60">LKO Airport → Hotels → Kursi Road</span>
      </div>

      {/* LKO Airport Marker */}
      <div
        className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
        style={{ left: `${airport.x}%`, top: `${airport.y}%` }}
      >
        <div className="rounded-sharp border border-sky-400/50 bg-sky-950/90 px-2 py-0.5 text-[10px] font-semibold text-sky-200 shadow">
          ✈ LKO Airport
        </div>
      </div>

      {/* Integral University Campus Marker */}
      <div
        className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
        style={{ left: `${campus.x}%`, top: `${campus.y}%` }}
      >
        <div className="rounded-sharp border border-gold bg-navy px-2.5 py-1 text-[10px] font-bold text-gold-bright shadow-lg">
          ★ Integral University (Host)
        </div>
      </div>

      {/* Partner Hotels + Geofence Rings */}
      {hotels.map((h) => {
        const pt = project(h.lat, h.lng);
        return (
          <div
            key={h.id}
            className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-emerald-400/50 bg-emerald-500/10">
              <div className="h-2 w-2 rounded-full bg-emerald-400" />
            </div>
            <div className="mt-0.5 whitespace-nowrap rounded bg-black/70 px-1.5 py-0.5 text-[9px] text-white/80">
              {h.name.split(',')[0]}
            </div>
          </div>
        );
      })}

      {/* Open City-Wide Help / Medical Alerts */}
      {helpAlerts
        .filter((a) => a.status !== 'RESOLVED')
        .map((a) => {
          const pt = project(a.lat, a.lng);
          return (
            <div
              key={a.id}
              className="absolute z-30 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
              title={`${a.category}: ${a.vcName}`}
            >
              <span className="flex h-6 w-6 animate-ping rounded-full bg-red-500/60" />
              <div className="-mt-6 rounded-sharp border border-red-300 bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-lg">
                SOS · {a.vcName.split(' ').slice(-1)[0]}
              </div>
            </div>
          );
        })}

      {/* Live Delegate GPS Pins */}
      {delegates
        .filter((d) => d.location)
        .map((d) => {
          const pt = project(d.location!.lat, d.location!.lng);
          const reached = ['REACHED_HOTEL', 'CHECKED_IN', 'AT_VENUE'].includes(d.journeyStatus);
          const selected = selectedId === d.id;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => onSelectDelegate?.(d.id)}
              className="group absolute z-20 -translate-x-1/2 -translate-y-1/2 text-left"
              style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
            >
              <div
                className={`flex items-center gap-1.5 rounded-sharp border px-2 py-1 text-[10px] font-semibold shadow-md transition ${
                  selected
                    ? 'border-white bg-gold text-navy-deep scale-105'
                    : reached
                    ? 'border-emerald-300 bg-emerald-900/95 text-emerald-100'
                    : 'border-gold-soft bg-navy/95 text-white'
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${reached ? 'bg-emerald-300' : 'animate-pulse bg-amber-300'}`} />
                <span className="whitespace-nowrap">{d.vcName.replace(/^Prof\.\s*/, '')}</span>
              </div>
            </button>
          );
        })}

      {/* Legend */}
      <div className="absolute bottom-2 left-3 z-10 flex flex-wrap gap-3 rounded-sharp bg-navy-deep/85 px-3 py-1.5 text-[10px] text-white/80">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-300" /> En Route in Lucknow
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-400" /> Reached Hotel (Geofenced)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-red-500" /> Medical / Help Alert
        </span>
      </div>
    </div>
  );
}
