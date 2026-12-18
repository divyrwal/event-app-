'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Bell,
  Car,
  CheckCircle2,
  Coffee,
  Hotel,
  Phone,
  Shield,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import PortalNavbar from '@/components/PortalNavbar';
import DelegateAvatar from '@/components/DelegateAvatar';
import { apiFetch, subscribeLiveUpdates } from '@/lib/api';
import { DelegateRecord, JOURNEY_LABEL, SECURITY_TIER_LABEL, SilentPaRequest } from '@/lib/types';

interface LoPayload {
  officers: string[];
  selectedOfficer: string;
  assignedDelegates: DelegateRecord[];
  silentRequests: SilentPaRequest[];
}

function LoChecklistInner() {
  const searchParams = useSearchParams();
  const [officer, setOfficer] = useState<string>('');
  const [data, setData] = useState<LoPayload | null>(null);
  const [toast, setToast] = useState('');

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadLo = useCallback(async (selectedOfficer: string) => {
    const query = selectedOfficer ? `?officer=${encodeURIComponent(selectedOfficer)}` : '';
    const res = await apiFetch<LoPayload>(`/lo/dashboard${query}`);
    setData(res);
    if (!selectedOfficer && res.selectedOfficer) {
      setOfficer(res.selectedOfficer);
    }
  }, []);

  useEffect(() => {
    const paramOfficer = searchParams.get('officer') || '';
    if (paramOfficer) setOfficer(paramOfficer);
    loadLo(paramOfficer);
    return subscribeLiveUpdates((ev, payload: any) => {
      loadLo(paramOfficer || officer);
      if (ev === 'porch_alert' && payload?.vcName) {
        showNotice(`5-Min Porch Alert: ${payload.vcName} approaching Campus Gate!`);
      }
    });
  }, [searchParams, loadLo, officer]);

  const toggleStep = async (delegateId: string, key: keyof DelegateRecord['loChecklist'], nextVal: boolean) => {
    await apiFetch(`/lo/${delegateId}/checklist`, {
      method: 'PATCH',
      body: JSON.stringify({ [key]: nextVal }),
    });
    showNotice('Checklist synced to Command Center!');
    loadLo(officer);
  };

  const ackSilentRequest = async (id: string, status: SilentPaRequest['status']) => {
    await apiFetch(`/admin/silent-requests/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    showNotice(`PA Request marked ${status}`);
    loadLo(officer);
  };

  if (!data) {
    return (
      <div className="min-h-screen bg-paper">
        <PortalNavbar />
        <div className="p-10 text-center text-muted">Loading Liaison Officer Pocket Checklist...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper pb-16 text-ink">
      <PortalNavbar />

      {toast && (
        <div className="fixed right-4 top-20 z-50 max-w-sm rounded-sharp border border-gold bg-navy-deep px-4 py-3 text-[13px] text-white shadow-xl">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-gold-bright">
            <Sparkles size={14} /> LO Live Update
          </div>
          <p className="mt-1">{toast}</p>
        </div>
      )}

      <header className="border-b border-white/10 bg-navy text-white">
        <div className="mx-auto flex max-w-[760px] flex-wrap items-center justify-between gap-3 px-4 py-5">
          <div>
            <div className="label text-gold-soft">Liaison Officer Pocket View</div>
            <h1 className="mt-1 font-serif text-[26px] text-white">My Assigned Delegates</h1>
          </div>
          <select
            value={officer || data.selectedOfficer}
            onChange={(e) => {
              setOfficer(e.target.value);
              loadLo(e.target.value);
            }}
            className="rounded-sharp border border-white/25 bg-navy-deep px-3 py-2 text-[13px] font-medium text-white"
          >
            {data.officers.map((name) => (
              <option key={name} value={name}>
                LO: {name}
              </option>
            ))}
          </select>
        </div>
      </header>

      <main className="mx-auto max-w-[760px] space-y-5 px-4 pt-5">
        {/* Silent PA Requests */}
        {data.silentRequests.filter((r) => r.status !== 'DONE').length > 0 && (
          <div className="rounded-sharp border border-amber-300 bg-amber-50 p-4">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-amber-900">
              <Bell size={14} /> Silent PA / Escort Requests
            </div>
            <div className="mt-2 space-y-2">
              {data.silentRequests
                .filter((r) => r.status !== 'DONE')
                .map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded bg-white p-3 text-[13px]">
                    <div>
                      <strong className="text-navy">{r.vcName}</strong> · {r.actionText}
                      <div className="text-[11px] text-muted">From: {r.requestedBy}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => ackSilentRequest(r.id, 'DONE')}
                      className="rounded-sharp bg-navy px-3 py-1.5 text-[11px] font-bold uppercase text-white"
                    >
                      Mark Done
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Assigned Delegates (only 1-2 per LO) */}
        {data.assignedDelegates.map((d) => (
          <section key={d.id} className="iul-card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--hair)] bg-white p-4">
              <div className="flex items-center gap-3">
                <DelegateAvatar name={d.vcName} photoUrl={d.photoUrl} className="h-14 w-14" />
                <div>
                  <h2 className="font-serif text-[20px] text-navy">{d.vcName}</h2>
                  <p className="text-[12.5px] font-medium text-ink">{d.universityName}</p>
                  <span className="mt-1 inline-block rounded-sharp bg-navy/10 px-2 py-0.5 text-[10.5px] font-bold uppercase text-navy">
                    {JOURNEY_LABEL[d.journeyStatus]}
                  </span>
                </div>
              </div>
              {d.porchAlertSent && (
                <span className="rounded-sharp bg-amber-500 px-2.5 py-1 text-[10.5px] font-bold uppercase text-navy-deep">
                  5-Min Porch Alert
                </span>
              )}
            </div>

            <div className="space-y-4 p-4">
              {/* 4-Tap Milestone Checklist */}
              <div>
                <div className="label mb-2 text-gold">4-Tap Escort Checklist</div>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { key: 'cabDispatched', label: '1. Cab Dispatched' },
                    { key: 'metAtGate', label: '2. Met at Gate' },
                    { key: 'reachedHotel', label: '3. Reached Hotel' },
                    { key: 'kitGiven', label: '4. Welcome Kit Given' },
                  ].map((step) => {
                    const checked = d.loChecklist[step.key as keyof typeof d.loChecklist];
                    return (
                      <button
                        key={step.key}
                        type="button"
                        onClick={() => toggleStep(d.id, step.key as keyof typeof d.loChecklist, !checked)}
                        className={`flex items-center gap-2 rounded-sharp border px-3 py-3 text-left text-[12.5px] font-semibold transition ${
                          checked
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                            : 'border-[var(--hair)] bg-white text-ink hover:border-navy'
                        }`}
                      >
                        <CheckCircle2 size={16} className={checked ? 'text-emerald-600' : 'text-muted'} />
                        <span>{step.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Key Info: Cab, Hotel, Security & Lounge Memory */}
              <div className="grid gap-2.5 text-[12.5px] sm:grid-cols-2">
                <div className="rounded-sharp border border-[var(--hair)] bg-white p-3">
                  <div className="flex items-center gap-1.5 font-bold text-navy">
                    <Car size={14} className="text-gold" /> {d.cab.carNumber}
                  </div>
                  <div className="text-muted">{d.cab.carModel}</div>
                  <div className="mt-1">Driver: {d.cab.driverName}</div>
                </div>
                <div className="rounded-sharp border border-[var(--hair)] bg-white p-3">
                  <div className="flex items-center gap-1.5 font-bold text-navy">
                    <Hotel size={14} className="text-gold" /> {d.hotel.hotelName}
                  </div>
                  <div className="text-muted">Room: {d.hotel.roomNumber}</div>
                  <div className="mt-1">Flight: {d.travel.arrivalCode}</div>
                </div>
              </div>

              {/* Security & Lounge Preferences */}
              <div className="grid gap-2.5 text-[12px] sm:grid-cols-2">
                <div className="rounded-sharp bg-paper p-3">
                  <div className="flex items-center gap-1.5 font-bold text-navy">
                    <Shield size={13} className="text-gold" /> {SECURITY_TIER_LABEL[d.security.tier]}
                  </div>
                  {d.security.psoName && (
                    <div className="mt-1 text-ink">
                      PSO: {d.security.psoName} ({d.security.psoPhone})
                    </div>
                  )}
                  {d.security.escortVehicleNo && <div className="text-muted">Escort: {d.security.escortVehicleNo}</div>}
                </div>
                <div className="rounded-sharp bg-paper p-3">
                  <div className="flex items-center gap-1.5 font-bold text-navy">
                    <Coffee size={13} className="text-gold" /> Lounge &amp; Mobility Notes
                  </div>
                  <div className="mt-1 text-ink">{d.loungeMemory.beveragePreference}</div>
                  <div className="text-muted">{d.loungeMemory.mobilityAccess} · {d.dietaryNotes}</div>
                </div>
              </div>

              {/* 1-Tap Call Buttons */}
              <div className="grid grid-cols-3 gap-2">
                <a href={`tel:${d.phone}`} className="btn-primary px-2 py-2.5 text-[11px]">
                  <Phone size={13} /> Call VC
                </a>
                <a href={`tel:${d.cab.driverPhone}`} className="btn-gold px-2 py-2.5 text-[11px]">
                  <Phone size={13} /> Call Driver
                </a>
                <a href={`tel:${d.hotel.hotelPhone}`} className="btn-ghost px-2 py-2.5 text-[11px]">
                  <UserCheck size={13} /> Hotel Desk
                </a>
              </div>
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}

export default function LoPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-paper p-10 text-center text-muted">Loading LO View...</div>}>
      <LoChecklistInner />
    </Suspense>
  );
}
