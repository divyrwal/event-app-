'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  Camera,
  Car,
  CheckCircle2,
  ClipboardList,
  Copy,
  Edit3,
  HeartPulse,
  Lock,
  MapPin,
  MessageCircle,
  Mic,
  Printer,
  QrCode,
  Radio,
  RefreshCw,
  Send,
  Shield,
  Users,
  X,
} from 'lucide-react';
import PortalNavbar from '@/components/PortalNavbar';
import DelegateAvatar from '@/components/DelegateAvatar';
import LucknowRadarMap from '@/components/LucknowRadarMap';
import { apiFetch, subscribeLiveUpdates } from '@/lib/api';
import {
  Announcement,
  DelegateRecord,
  HelpAlert,
  HotelProperty,
  Institution,
  JOURNEY_LABEL,
  JourneyStatus,
  PressPhoto,
  ProtocolSlot,
  SECURITY_TIER_LABEL,
  SecurityTier,
  SilentPaRequest,
  STAGE_READINESS_LABEL,
  StageReadiness,
  TeamMember,
} from '@/lib/types';

interface AdminOverview {
  settings: { autoPublishWebsite: boolean; eventName: string; hostUniversity: string };
  hotels: HotelProperty[];
  institutions: Institution[];
  teamMembers: TeamMember[];
  delegates: DelegateRecord[];
  protocolSlots: ProtocolSlot[];
  helpAlerts: HelpAlert[];
  silentRequests: SilentPaRequest[];
  pressPhotos: PressPhoto[];
  announcements: Announcement[];
}

const ALL_STATUSES: JourneyStatus[] = [
  'REGISTERED',
  'CONFIRMED',
  'IN_TRANSIT',
  'IN_LUCKNOW',
  'AT_AIRPORT',
  'MET_AT_TERMINAL',
  'EN_ROUTE_HOTEL',
  'REACHED_HOTEL',
  'CHECKED_IN',
  'AT_VENUE',
  'RETURN_EN_ROUTE',
  'DEPARTED',
];

const FEATURE_GUIDE_ITEMS = [
  {
    name: '1. VC Self-Registration & Team Login',
    what: 'Visiting VCs register directly on the portal. Their university PA, Registrar, or officers get their own login linked to that same university.',
    why: 'Reduces manual data entry for Integral University and keeps the VC’s team synced on every flight, cab, and schedule change.',
  },
  {
    name: '2. Live Main Website Sync (With 1-Click Approval)',
    what: 'Every approved VC’s photo, name, and university automatically appears on the main event website.',
    why: 'Shows the public and other universities who is attending while letting Admin block accidental or test entries.',
  },
  {
    name: '3. University Cab & Driver Cards',
    what: 'Assign car number, car model, driver name, phone, and return cab details from Admin—pushed straight to the VC’s phone.',
    why: 'Eliminates airport confusion so VCs never have to hunt for their driver or ask for phone numbers.',
  },
  {
    name: '4. Live Lucknow GPS & Auto "Reached Hotel"',
    what: 'Shows active VC locations on the Lucknow map and automatically marks "Reached Hotel" when they enter the hotel area.',
    why: 'Hotel desk and Hospitality teams know the exact moment a guest arrives without repeatedly calling them.',
  },
  {
    name: '5. 5-Minute Porch Alert (2 km Campus Geofence)',
    what: 'Automatically alerts the Host Liaison and Welcome Team when a VC’s car comes within 2 km of Integral University.',
    why: 'Ensures the welcome bouquet and hosts are ready at the auditorium porch before the car pulls up.',
  },
  {
    name: '6. 1-Click WhatsApp Share (Zero API Cost)',
    what: 'Opens WhatsApp pre-filled with the VC’s 1-Tap Magic Link, car number, driver phone, and hotel room.',
    why: 'Senior dignitaries can open everything in one tap without remembering passwords or installing anything complex.',
  },
  {
    name: '7. Security Tier, PSO & Privacy Shield',
    what: 'Records PSO officer details, police liaison, and escort vehicles—plus a "Need-to-Know Privacy" toggle that hides room numbers and live GPS from general staff.',
    why: 'Respects government security protocols for Z/Y-category or escorted Vice Chancellors.',
  },
  {
    name: '8. Proxy / Nominee Substitution',
    what: 'If a VC sends their Pro-VC or Registrar instead, one click swaps the person while keeping their reserved room, cab, and driver.',
    why: 'Saves hours of last-minute re-booking when senior VCs have urgent governor or ministry meetings.',
  },
  {
    name: '9. Liaison Officer Pocket View (/lo)',
    what: 'A tiny mobile checklist showing each faculty escort only their 1–2 assigned VCs, 4 progress taps, and 1-tap call buttons.',
    why: 'Keeps Liaison Officers focused and fast on their feet without getting lost in a giant admin dashboard.',
  },
  {
    name: '10. Stage Whisper Strip & Protocol Manager',
    what: 'Tracks dais seating, speaking order, memento readiness, and a 4-stage live status (En Route → Green Room → On Dais → Memento Ready).',
    why: 'Stage anchors and protocol leads stay perfectly coordinated without running back and forth behind the stage.',
  },
  {
    name: '11. Sub-Committee Views & 1-Click Printable Sheets',
    what: 'Separate clean views and printable sheets for Catering (headcount + spouse + dietary), Registration (kits), Transport (pickup times), and Media.',
    why: 'Each team only sees what they need and can print paper backups in one click if Wi-Fi ever slows down.',
  },
  {
    name: '12. Across-Lucknow Personal Help & Medical Desk',
    what: 'A persistent Help / Medical button in the Guest PWA that sends the VC’s live GPS and issue straight to our IIMSR 1,100-bed Hospital & Hospitality Desk.',
    why: 'Makes sure every guest feels cared for anywhere in Lucknow—not only inside the campus.',
  },
  {
    name: '13. Silent PA Mode, Lounge Memory, Briefcase & Press Drop',
    what: 'PAs can quietly request a car or speech print during sessions; staff remember tea/mobility preferences; offline docs stay saved; and tagged press photos get instant share links.',
    why: 'Creates a thoughtful, smooth, high-prestige impression of Integral University from arrival to departure.',
  },
];

function buildWhatsAppHref(d: DelegateRecord, origin: string) {
  const digits = d.phone.replace(/\D/g, '');
  const phoneWithCountry = digits.length === 10 ? `91${digits}` : digits;
  const magicUrl = `${origin}/guest?magic=${d.magicToken}`;
  const text = [
    `Warm Greetings from Integral University, Lucknow (${d.universityName} · AIU North Zone VC Meet 2026-27).`,
    ``,
    `Hon'ble ${d.vcName}, here are your live event & hospitality details:`,
    `• 1-Tap Delegate App Link: ${magicUrl}`,
    `• Assigned Cab: ${d.cab.carNumber} (${d.cab.carModel})`,
    `• Driver: ${d.cab.driverName} (${d.cab.driverPhone})`,
    `• Hotel: ${d.hotel.hotelName} · Room: ${d.hotel.roomNumber}`,
    `• Host Liaison: ${d.liaisonName} (${d.liaisonPhone})`,
  ].join('\n');
  return `https://wa.me/${phoneWithCountry}?text=${encodeURIComponent(text)}`;
}

export default function AdminPanelPage() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [tab, setTab] = useState<'radar' | 'guests' | 'logistics' | 'protocol' | 'committees' | 'help' | 'guide'>('radar');
  const [committeeTab, setCommitteeTab] = useState<'catering' | 'registration' | 'transport' | 'media'>('catering');
  const [selectedId, setSelectedId] = useState<string>('del-amu');
  const [toast, setToast] = useState('');
  const [simStepMap, setSimStepMap] = useState<Record<string, number>>({});
  const [origin, setOrigin] = useState('http://localhost:3001');

  // Modals
  const [editingGuest, setEditingGuest] = useState<DelegateRecord | null>(null);
  const [subTarget, setSubTarget] = useState<DelegateRecord | null>(null);
  const [subForm, setSubForm] = useState({
    nomineeName: '',
    nomineeDesignation: 'Pro-Vice Chancellor',
    nomineePhone: '',
    nomineeEmail: '',
    reason: 'Official university nomination',
  });

  // Airport QR scanner
  const [qrInput, setQrInput] = useState('AIU-VC-GNDU-2027');

  // New Protocol form
  const [newProt, setNewProt] = useState({
    sessionTitle: 'General Session II · Research & Innovation',
    hall: 'Central Auditorium (Hall A)',
    timeSlot: '17 Mar 2027 · 09:30 AM',
    delegateId: 'del-bhu',
    daisSeat: 'Dais Seat 05',
    roleOnStage: 'Lead Discussant (10 mins)',
  });

  // Media Press Photo uploader
  const [pressForm, setPressForm] = useState({
    delegateId: 'del-amu',
    title: 'Inaugural Session Stage Moment',
    caption: 'Representing the university during the AIU North Zone VC Meet 2026–27 at Integral University.',
    imageUrl: '/assets/campus-solar.jpg',
  });

  // New Broadcast
  const [broadcast, setBroadcast] = useState({
    title: '',
    message: '',
    priority: 'IMPORTANT' as 'NORMAL' | 'IMPORTANT' | 'URGENT',
  });

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4500);
  };

  useEffect(() => {
    if (typeof window !== 'undefined') setOrigin(window.location.origin);
  }, []);

  const loadOverview = useCallback(async () => {
    try {
      const res = await apiFetch<AdminOverview>('/admin/overview');
      setData(res);
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    loadOverview();
    return subscribeLiveUpdates((eventName, payload: any) => {
      loadOverview();
      if (eventName === 'urgent_help_alert' && payload?.vcName) {
        showNotice(`URGENT HELP ALERT: ${payload.vcName} (${payload.category})`);
      } else if (eventName === 'porch_alert' && payload?.vcName) {
        showNotice(`5-Min Porch Alert: ${payload.vcName} is approaching Integral University!`);
      } else if (eventName === 'location_updated' && payload?.autoTransition) {
        showNotice(payload.autoTransition);
      }
    });
  }, [loadOverview]);

  const toggleAutoPublish = async () => {
    if (!data) return;
    await apiFetch('/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify({ autoPublishWebsite: !data.settings.autoPublishWebsite }),
    });
    loadOverview();
  };

  const patchDelegate = async (id: string, body: Record<string, unknown>, msg = 'Updated delegate record') => {
    await apiFetch(`/admin/delegates/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
    showNotice(msg);
    loadOverview();
  };

  const handleSimulateStep = async (delegateId: string, forcedStep?: number) => {
    const current = forcedStep ?? simStepMap[delegateId] ?? 1;
    const res = await apiFetch<{ autoTransition?: string }>(`/tracking/simulate-step/${delegateId}`, {
      method: 'POST',
      body: JSON.stringify({ step: current }),
    });
    if (forcedStep === undefined) {
      setSimStepMap((m) => ({ ...m, [delegateId]: (current + 1) % 5 }));
    }
    showNotice(res.autoTransition || 'Moved GPS ping along Lucknow corridor');
    loadOverview();
  };

  const handleScanQr = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ delegate: DelegateRecord }>('/admin/scan-qr', {
        method: 'POST',
        body: JSON.stringify({ qrToken: qrInput.trim(), action: 'MET_AT_TERMINAL' }),
      });
      showNotice(`Terminal QR Scanned: ${res.delegate.vcName} marked Met at Terminal!`);
      loadOverview();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'QR not found');
    }
  };

  const handleSubstituteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subTarget) return;
    await apiFetch(`/admin/delegates/${subTarget.id}/substitute`, {
      method: 'POST',
      body: JSON.stringify(subForm),
    });
    showNotice(`Substituted ${subForm.nomineeName} — room, cab & driver preserved!`);
    setSubTarget(null);
    setSubForm({
      nomineeName: '',
      nomineeDesignation: 'Pro-Vice Chancellor',
      nomineePhone: '',
      nomineeEmail: '',
      reason: 'Official university nomination',
    });
    loadOverview();
  };

  const handleTeamDecision = async (memberId: string, status: 'APPROVED' | 'REJECTED') => {
    await apiFetch(`/admin/team/${memberId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    showNotice(`Team request ${status.toLowerCase()}.`);
    loadOverview();
  };

  const handleAddProtocol = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosen = data?.delegates.find((d) => d.id === newProt.delegateId);
    await apiFetch('/admin/protocol', {
      method: 'POST',
      body: JSON.stringify({
        ...newProt,
        speakerName: chosen?.vcName || 'Vice Chancellor',
        university: chosen?.universityName || 'University',
        mementoReady: true,
      }),
    });
    showNotice('Added new stage protocol slot.');
    loadOverview();
  };

  const handleProtocolPatch = async (slotId: string, body: Record<string, unknown>, msg: string) => {
    await apiFetch(`/admin/protocol/${slotId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
    showNotice(msg);
    loadOverview();
  };

  const handlePressUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ photo: PressPhoto }>('/admin/press-photos', {
      method: 'POST',
      body: JSON.stringify(pressForm),
    });
    showNotice(`Published press photo! Link ready: /press/${res.photo.pressToken}`);
    loadOverview();
  };

  const handleHelpUpdate = async (id: string, status: HelpAlert['status']) => {
    await apiFetch(`/admin/help-alerts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    showNotice(`Help alert marked ${status}.`);
    loadOverview();
  };

  const handleSilentUpdate = async (id: string, status: SilentPaRequest['status']) => {
    await apiFetch(`/admin/silent-requests/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    showNotice(`PA request marked ${status}.`);
    loadOverview();
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/admin/announcements', {
      method: 'POST',
      body: JSON.stringify({ ...broadcast, target: 'ALL' }),
    });
    setBroadcast({ title: '', message: '', priority: 'IMPORTANT' });
    showNotice('Broadcast alert pushed to all Guest PWAs!');
    loadOverview();
  };

  if (!data) {
    return (
      <div className="min-h-screen bg-paper">
        <PortalNavbar />
        <div className="p-12 text-center text-muted">Loading Dedicated Admin Panel...</div>
      </div>
    );
  }

  const openAlerts = data.helpAlerts.filter((a) => a.status !== 'RESOLVED');
  const pendingPa = data.silentRequests.filter((r) => r.status !== 'DONE');
  const porchApproaching = data.delegates.filter((d) => d.porchAlertSent && d.journeyStatus !== 'AT_VENUE');
  const reachedCount = data.delegates.filter((d) =>
    ['REACHED_HOTEL', 'CHECKED_IN', 'AT_VENUE'].includes(d.journeyStatus)
  ).length;
  const inLucknowCount = data.delegates.filter((d) =>
    ['IN_LUCKNOW', 'AT_AIRPORT', 'MET_AT_TERMINAL', 'EN_ROUTE_HOTEL'].includes(d.journeyStatus)
  ).length;
  const websiteCount = data.delegates.filter((d) => data.settings.autoPublishWebsite || d.websiteApproved).length;

  // Catering counts
  const totalSpouses = data.delegates.reduce(
    (sum, d) => sum + d.accompanyingGuests.filter((g) => g.relation === 'SPOUSE').length,
    0
  );
  const totalCompanions = data.delegates.reduce((sum, d) => sum + d.accompanyingGuests.length, 0);
  const dietaryCounts = data.delegates.reduce<Record<string, number>>((acc, d) => {
    const key = d.dietaryNotes || 'Vegetarian';
    acc[key] = (acc[key] || 0) + 1 + d.accompanyingGuests.length;
    return acc;
  }, {});

  // Transport sorted by arrival time
  const sortedPickupRoster = [...data.delegates].sort((a, b) =>
    a.travel.arrivalTime.localeCompare(b.travel.arrivalTime)
  );

  return (
    <div className="min-h-screen bg-paper pb-16 text-ink">
      <PortalNavbar />

      {toast && (
        <div className="no-print fixed right-4 top-20 z-50 max-w-sm rounded-sharp border border-gold bg-navy-deep px-4 py-3 text-[13px] font-medium text-white shadow-xl">
          <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-gold-bright">Admin Control Notice</div>
          <p className="mt-1">{toast}</p>
        </div>
      )}

      {/* Top Admin Header */}
      <header className="no-print border-b border-white/10 bg-navy text-white">
        <div className="mx-auto flex max-w-[1340px] flex-wrap items-center justify-between gap-4 px-5 py-6 md:px-8">
          <div>
            <div className="label text-gold-soft">Organising Command Panel · Integral University</div>
            <h1 className="mt-1 font-serif text-[clamp(26px,3.2vw,38px)] leading-tight text-white">
              AIU North Zone VC Meet Operations
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-sharp border border-white/15 bg-white/5 px-3.5 py-2 text-[12px] font-medium text-gold-soft">
              Live Operations Sync Active
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1340px] space-y-6 px-5 pt-6 md:px-8">
        {/* Urgent Open Help / Medical Alert Banner */}
        {openAlerts.length > 0 && (
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-sharp border border-red-400 bg-red-600 px-5 py-3.5 text-white shadow-md">
            <div className="flex items-center gap-3">
              <AlertTriangle size={22} className="flex-shrink-0 animate-pulse" />
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-red-100">
                  Active Across-Lucknow Assistance Alert ({openAlerts.length})
                </div>
                <div className="text-[14px] font-semibold">
                  {openAlerts[0].vcName} ({openAlerts[0].universityName}) · {openAlerts[0].category.replace('_', ' ')} at{' '}
                  {openAlerts[0].areaLabel}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTab('help')}
              className="rounded-sharp bg-white px-4 py-2 text-[12px] font-bold uppercase tracking-[0.08em] text-red-700"
            >
              Open Help Desk
            </button>
          </div>
        )}

        {/* 5-Minute Porch Alert Banner (2 km Campus Geofence) */}
        {porchApproaching.length > 0 && (
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-sharp border border-gold bg-amber-50 px-5 py-3 text-navy">
            <div className="flex items-center gap-2.5 text-[13.5px]">
              <MapPin size={18} className="text-gold" />
              <span>
                <strong>5-Minute Porch Alert:</strong>{' '}
                {porchApproaching.map((d) => `${d.vcName} (LO: ${d.liaisonName})`).join(', ')} approaching Integral
                University Gate (&lt;2 km). Prepare welcome bouquet &amp; photography!
              </span>
            </div>
          </div>
        )}

        {/* KPI Strip */}
        <section className="no-print grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="iul-card p-4">
            <div className="label text-muted">Universities</div>
            <div className="mt-1 font-serif text-[32px] text-navy">{data.delegates.length}</div>
            <div className="text-[12px] text-muted">{websiteCount} live on website</div>
          </div>
          <div className="iul-card p-4">
            <div className="label text-muted">In Lucknow</div>
            <div className="mt-1 font-serif text-[32px] text-amber-700">{inLucknowCount}</div>
            <div className="text-[12px] text-muted">Airport / En Route GPS</div>
          </div>
          <div className="iul-card p-4">
            <div className="label text-muted">Reached Hotel</div>
            <div className="mt-1 font-serif text-[32px] text-emerald-700">{reachedCount}</div>
            <div className="text-[12px] text-muted">Geofenced / Confirmed</div>
          </div>
          <div className="iul-card p-4">
            <div className="label text-muted">Silent PA Requests</div>
            <div className="mt-1 font-serif text-[32px] text-navy">{pendingPa.length}</div>
            <div className="text-[12px] text-muted">Pending escort actions</div>
          </div>
          <div className="iul-card border-red-200 p-4">
            <div className="label text-red-700">Help / Medical Alerts</div>
            <div className="mt-1 font-serif text-[32px] text-red-700">{openAlerts.length}</div>
            <div className="text-[12px] text-muted">Across Lucknow 24×7 Desk</div>
          </div>
        </section>

        {/* Admin Navigation Tabs */}
        <div className="no-print flex flex-wrap gap-2 border-b border-[var(--hair)] pb-3">
          {[
            { id: 'radar', label: 'Lucknow Radar & Porch', icon: Radio },
            { id: 'guests', label: 'Guests, Security & WhatsApp', icon: Users },
            { id: 'logistics', label: 'Cabs & Hotels', icon: Car },
            { id: 'protocol', label: 'Stage Whisper & Protocol', icon: Mic },
            { id: 'committees', label: 'Sub-Committees & Print', icon: ClipboardList },
            { id: 'help', label: `Help & PA (${openAlerts.length + pendingPa.length})`, icon: HeartPulse },
            { id: 'guide', label: 'Feature Guide (Simple)', icon: BookOpen },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`inline-flex items-center gap-2 rounded-sharp px-3.5 py-2.5 text-[12px] font-semibold transition ${
                  tab === t.id
                    ? 'bg-navy text-white'
                    : 'border border-[var(--hair)] bg-card text-navy hover:border-navy'
                }`}
              >
                <Icon size={14} /> {t.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: LIVE LUCKNOW RADAR + 5-MIN PORCH + QR */}
        {tab === 'radar' && (
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <LucknowRadarMap
                delegates={data.delegates}
                hotels={data.hotels}
                helpAlerts={data.helpAlerts}
                selectedId={selectedId}
                onSelectDelegate={setSelectedId}
              />

              <form onSubmit={handleScanQr} className="iul-card flex flex-wrap items-center gap-3 p-4">
                <div className="flex items-center gap-2 text-navy">
                  <QrCode size={18} className="text-gold" />
                  <span className="text-[12px] font-bold uppercase tracking-[0.08em]">Airport Desk QR Scan:</span>
                </div>
                <input
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  className="iul-input max-w-xs"
                  placeholder="Enter Delegate QR Token"
                />
                <button type="submit" className="btn-gold px-4 py-2.5 text-[11.5px]">
                  Mark Met at Terminal
                </button>
              </form>
            </div>

            <div className="iul-card p-5 lg:col-span-5">
              <div className="label text-gold">Real-Time Arrival &amp; Geofencing</div>
              <h2 className="mt-1 font-serif text-[22px] text-navy">Live VC GPS &amp; Porch Radar</h2>
              <p className="mt-1 text-[12.5px] text-muted">
                Test hotel auto-arrival or trigger the <strong>2 km Campus 5-Min Porch Alert</strong> below:
              </p>

              <div className="mt-4 space-y-3">
                {data.delegates.map((d) => {
                  const reached = ['REACHED_HOTEL', 'CHECKED_IN', 'AT_VENUE'].includes(d.journeyStatus);
                  return (
                    <div
                      key={d.id}
                      onClick={() => setSelectedId(d.id)}
                      className={`cursor-pointer rounded-sharp border p-3.5 transition ${
                        selectedId === d.id ? 'border-navy bg-white shadow-sm' : 'border-[var(--hair)] bg-white/70'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 font-semibold text-navy">
                            {d.vcName}
                            {d.security.restrictedPrivacy && (
                              <span title="Privacy Shield Active">
                                <Lock size={12} className="text-emerald-700" />
                              </span>
                            )}
                          </div>
                          <div className="text-[12px] text-muted">{d.universityName}</div>
                        </div>
                        <span
                          className={`rounded-sharp px-2 py-0.5 text-[10.5px] font-bold uppercase ${
                            reached ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {JOURNEY_LABEL[d.journeyStatus]}
                        </span>
                      </div>

                      <div className="mt-2 text-[11.5px] text-muted">
                        <MapPin size={12} className="mr-1 inline text-gold" />
                        {d.location?.areaLabel || 'Not in Lucknow yet'}
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSimulateStep(d.id);
                          }}
                          className="rounded-sharp bg-navy px-2.5 py-1 text-[11px] font-semibold text-white"
                        >
                          Step LKO → Hotel
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSimulateStep(d.id, 4);
                          }}
                          className="rounded-sharp border border-gold bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-navy"
                        >
                          Trigger 2km Porch Alert
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* TAB 2: GUESTS, SECURITY, WHATSAPP & SUBSTITUTION */}
        {tab === 'guests' && (
          <section className="space-y-6">
            <div className="iul-card flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <div className="label text-gold">Main Website Public Sync Control</div>
                <h2 className="mt-1 font-serif text-[22px] text-navy">
                  {data.settings.autoPublishWebsite
                    ? 'Auto-Publish Enabled (New VCs appear on main website immediately)'
                    : '1-Click Approval Mode (Admin approves each VC before showing on website)'}
                </h2>
              </div>
              <button type="button" onClick={toggleAutoPublish} className="btn-primary">
                Switch to {data.settings.autoPublishWebsite ? '1-Click Approval' : 'Auto-Publish'}
              </button>
            </div>

            <div className="iul-card overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-[13px]">
                <thead className="border-b border-[var(--hair)] bg-white text-[11px] font-bold uppercase tracking-[0.12em] text-navy">
                  <tr>
                    <th className="px-4 py-3">Delegate / University</th>
                    <th className="px-4 py-3">Security &amp; Privacy</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Website</th>
                    <th className="px-4 py-3">Quick Share</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hair)]">
                  {data.delegates.map((d) => (
                    <tr key={d.id} className="bg-card hover:bg-white">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <DelegateAvatar name={d.vcName} photoUrl={d.photoUrl} className="h-10 w-10" textClassName="text-[13px]" />
                          <div>
                            <div className="font-semibold text-navy">{d.vcName}</div>
                            <div className="text-[11.5px] text-muted">{d.universityName}</div>
                            {d.isSubstitute && (
                              <div className="text-[10.5px] font-semibold text-amber-800">
                                Proxy for {d.substitutedForName}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-[11.5px] font-semibold text-navy">{SECURITY_TIER_LABEL[d.security.tier]}</div>
                        {d.security.psoName && <div className="text-[11px] text-muted">{d.security.psoName}</div>}
                        <button
                          type="button"
                          onClick={() =>
                            patchDelegate(
                              d.id,
                              { security: { restrictedPrivacy: !d.security.restrictedPrivacy } },
                              d.security.restrictedPrivacy ? 'Privacy Shield Disabled' : 'Privacy Shield Enabled'
                            )
                          }
                          className={`mt-1 inline-flex items-center gap-1 rounded-sharp px-2 py-0.5 text-[10px] font-bold uppercase ${
                            d.security.restrictedPrivacy
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-paper text-muted'
                          }`}
                        >
                          <Lock size={10} /> {d.security.restrictedPrivacy ? 'Need-to-Know ON' : 'Standard Visibility'}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={d.journeyStatus}
                          onChange={(e) => patchDelegate(d.id, { journeyStatus: e.target.value }, 'Updated status')}
                          className="rounded-sharp border border-[var(--hair)] bg-white px-2 py-1 text-[12px] font-medium text-navy"
                        >
                          {ALL_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {JOURNEY_LABEL[st]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() =>
                            patchDelegate(
                              d.id,
                              { websiteApproved: !d.websiteApproved },
                              !d.websiteApproved ? 'Approved for Main Website' : 'Hidden from Main Website'
                            )
                          }
                          className={`rounded-sharp px-2.5 py-1 text-[11px] font-bold uppercase ${
                            d.websiteApproved ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {d.websiteApproved ? 'Live' : 'Approve'}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1.5">
                          <a
                            href={buildWhatsAppHref(d, origin)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center justify-center gap-1 rounded-sharp bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                          >
                            <MessageCircle size={12} /> Send WhatsApp
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(`${origin}/guest?magic=${d.magicToken}`);
                              showNotice(`Copied Magic Link for ${d.vcName}`);
                            }}
                            className="inline-flex items-center justify-center gap-1 rounded-sharp border border-[var(--hair)] bg-white px-2 py-0.5 text-[10.5px] font-medium text-navy"
                          >
                            <Copy size={11} /> Magic Link
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingGuest(d)}
                            className="inline-flex items-center justify-center gap-1 rounded-sharp bg-navy px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            <Edit3 size={11} /> Edit / Security
                          </button>
                          <button
                            type="button"
                            onClick={() => setSubTarget(d)}
                            className="inline-flex items-center justify-center gap-1 rounded-sharp border border-navy/30 bg-white px-2.5 py-1 text-[11px] font-semibold text-navy hover:border-navy"
                          >
                            <RefreshCw size={11} /> Substitute Proxy
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* University Team Requests */}
            <div className="iul-card p-5">
              <h3 className="font-serif text-[20px] text-navy">University Team Accounts &amp; Access Requests</h3>
              <div className="mt-3 grid gap-3 md:grid-cols-3">
                {data.teamMembers.map((m) => (
                  <div key={m.id} className="rounded-sharp border border-[var(--hair)] bg-white p-3.5 text-[13px]">
                    <div className="font-semibold text-navy">{m.name}</div>
                    <div className="text-[12px] text-muted">
                      {m.designation} · {m.email}
                    </div>
                    <div className="mt-2.5 flex items-center justify-between">
                      <span
                        className={`rounded-sharp px-2 py-0.5 text-[10.5px] font-bold ${
                          m.status === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : m.status === 'PENDING_APPROVAL'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {m.status}
                      </span>
                      {m.status === 'PENDING_APPROVAL' && (
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleTeamDecision(m.id, 'APPROVED')}
                            className="rounded-sharp bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTeamDecision(m.id, 'REJECTED')}
                            className="rounded-sharp bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: CONVEYANCE & HOTEL ALLOCATIONS */}
        {tab === 'logistics' && (
          <section className="grid gap-5 md:grid-cols-2">
            {data.delegates.map((d) => (
              <div key={d.id} className="iul-card p-5">
                <div className="flex items-center justify-between border-b border-[var(--hair)] pb-3">
                  <div>
                    <h3 className="font-serif text-[20px] text-navy">{d.vcName}</h3>
                    <p className="text-[12.5px] text-muted">{d.universityName}</p>
                  </div>
                  <span className="rounded-sharp bg-navy/10 px-2.5 py-1 text-[11px] font-bold text-navy">
                    {JOURNEY_LABEL[d.journeyStatus]}
                  </span>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-semibold uppercase text-muted">Car Number</label>
                    <input
                      defaultValue={d.cab.carNumber}
                      onBlur={(e) => patchDelegate(d.id, { cab: { carNumber: e.target.value, tripStatus: 'ASSIGNED' } })}
                      className="iul-input mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold uppercase text-muted">Car Model</label>
                    <input
                      defaultValue={d.cab.carModel}
                      onBlur={(e) => patchDelegate(d.id, { cab: { carModel: e.target.value } })}
                      className="iul-input mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold uppercase text-muted">Driver Name</label>
                    <input
                      defaultValue={d.cab.driverName}
                      onBlur={(e) => patchDelegate(d.id, { cab: { driverName: e.target.value } })}
                      className="iul-input mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold uppercase text-muted">Driver Phone</label>
                    <input
                      defaultValue={d.cab.driverPhone}
                      onBlur={(e) => patchDelegate(d.id, { cab: { driverPhone: e.target.value } })}
                      className="iul-input mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold uppercase text-muted">Assigned Hotel</label>
                    <select
                      value={d.hotel.hotelId}
                      onChange={(e) =>
                        patchDelegate(d.id, { hotel: { hotelId: e.target.value, checkInStatus: 'ASSIGNED' } }, 'Hotel assigned')
                      }
                      className="iul-input mt-1"
                    >
                      {data.hotels.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold uppercase text-muted">Room Number</label>
                    <input
                      defaultValue={d.hotel.roomNumber}
                      onBlur={(e) => patchDelegate(d.id, { hotel: { roomNumber: e.target.value } })}
                      className="iul-input mt-1"
                    />
                  </div>
                </div>
              </div>
            ))}
          </section>
        )}

        {/* TAB 4: LIVE STAGE WHISPER & PROTOCOL */}
        {tab === 'protocol' && (
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="iul-card p-5 lg:col-span-8">
              <div className="label text-gold">Porch ↔ Protocol ↔ Stage Anchor</div>
              <h2 className="mt-1 font-serif text-[22px] text-navy">Live Stage Whisper Readiness Strip</h2>
              <div className="mt-4 space-y-3">
                {data.protocolSlots.map((p) => (
                  <div key={p.id} className="rounded-sharp border border-[var(--hair)] bg-white p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-gold">
                          {p.daisSeat} · {p.timeSlot}
                        </div>
                        <h3 className="mt-0.5 font-serif text-[18px] text-navy">{p.sessionTitle}</h3>
                        <p className="text-[13px] text-ink">
                          <strong>{p.speakerName}</strong> ({p.university}) — {p.roleOnStage}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleProtocolPatch(p.id, { notifyStageTurn: true }, 'Pushed stage alert to VC PWA!')
                        }
                        className={`rounded-sharp px-3 py-1.5 text-[11px] font-bold uppercase ${
                          p.notified ? 'bg-emerald-100 text-emerald-800' : 'bg-navy text-white'
                        }`}
                      >
                        {p.notified ? 'Notified on PWA ✓' : 'Notify VC of Turn'}
                      </button>
                    </div>

                    {/* 4-Step Live Stage Whisper Strip */}
                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[var(--hair)] pt-3">
                      {(['EN_ROUTE', 'IN_GREEN_ROOM', 'SEATED_ON_DAIS', 'MEMENTO_READY'] as StageReadiness[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            handleProtocolPatch(p.id, { stageReadiness: st }, `Stage status: ${STAGE_READINESS_LABEL[st]}`)
                          }
                          className={`rounded-sharp px-2.5 py-1 text-[11px] font-semibold transition ${
                            p.stageReadiness === st
                              ? 'bg-gold text-navy-deep'
                              : 'border border-[var(--hair)] bg-paper text-muted hover:text-navy'
                          }`}
                        >
                          {STAGE_READINESS_LABEL[st]}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={handleAddProtocol} className="iul-card space-y-3 p-5 lg:col-span-4">
              <h3 className="font-serif text-[20px] text-navy">Add Dais / Speaking Slot</h3>
              <input
                value={newProt.sessionTitle}
                onChange={(e) => setNewProt({ ...newProt, sessionTitle: e.target.value })}
                placeholder="Session Title"
                className="iul-input"
              />
              <select
                value={newProt.delegateId}
                onChange={(e) => setNewProt({ ...newProt, delegateId: e.target.value })}
                className="iul-input"
              >
                {data.delegates.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.vcName} ({d.universityName})
                  </option>
                ))}
              </select>
              <input
                value={newProt.daisSeat}
                onChange={(e) => setNewProt({ ...newProt, daisSeat: e.target.value })}
                placeholder="Dais Seat"
                className="iul-input"
              />
              <input
                value={newProt.timeSlot}
                onChange={(e) => setNewProt({ ...newProt, timeSlot: e.target.value })}
                placeholder="Time Slot"
                className="iul-input"
              />
              <input
                value={newProt.roleOnStage}
                onChange={(e) => setNewProt({ ...newProt, roleOnStage: e.target.value })}
                placeholder="Role on Stage"
                className="iul-input"
              />
              <button type="submit" className="btn-primary w-full">
                Add Protocol Slot
              </button>
            </form>
          </section>
        )}

        {/* TAB 5: SUB-COMMITTEES (SCOPED) + 1-CLICK PRINTABLE SHEETS + PRESS PHOTO UPLOAD */}
        {tab === 'committees' && (
          <section className="space-y-5">
            <div className="no-print flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'catering', label: 'Catering & Dietary' },
                  { id: 'registration', label: 'Registration & Kits' },
                  { id: 'transport', label: 'Transport Airport Roster' },
                  { id: 'media', label: 'Media & Press Photo Drop' },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCommitteeTab(c.id as typeof committeeTab)}
                    className={`rounded-sharp px-3.5 py-2 text-[12px] font-semibold ${
                      committeeTab === c.id ? 'bg-gold text-navy-deep' : 'border border-[var(--hair)] bg-white text-navy'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => window.print()} className="btn-primary px-4 py-2 text-[11.5px]">
                <Printer size={14} /> 1-Click Print / Save PDF
              </button>
            </div>

            {/* CATERING SCOPED VIEW */}
            {committeeTab === 'catering' && (
              <div className="iul-card print-area p-6">
                <div className="label text-gold">Catering &amp; Refreshment Sub-Committee (Privacy Scoped)</div>
                <h2 className="mt-1 font-serif text-[24px] text-navy">Daily Headcount, Spouse &amp; Dietary Summary</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-4">
                  <div className="rounded-sharp border border-[var(--hair)] bg-white p-3.5">
                    <div className="text-[11px] font-bold uppercase text-muted">Total Delegates</div>
                    <div className="font-serif text-[28px] text-navy">{data.delegates.length}</div>
                  </div>
                  <div className="rounded-sharp border border-[var(--hair)] bg-white p-3.5">
                    <div className="text-[11px] font-bold uppercase text-muted">Spouses / Companions</div>
                    <div className="font-serif text-[28px] text-navy">
                      {totalCompanions} ({totalSpouses} Spouse)
                    </div>
                  </div>
                  <div className="rounded-sharp border border-[var(--hair)] bg-white p-3.5 sm:col-span-2">
                    <div className="text-[11px] font-bold uppercase text-muted">Dietary Breakdown</div>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {Object.entries(dietaryCounts).map(([diet, count]) => (
                        <span key={diet} className="rounded-sharp bg-navy/5 px-2.5 py-1 text-[12px] font-semibold text-navy">
                          {diet}: {count}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <table className="mt-5 w-full text-left text-[13px]">
                  <thead className="border-b border-[var(--hair)] bg-white text-[11px] uppercase text-navy">
                    <tr>
                      <th className="px-3 py-2">Delegate &amp; University</th>
                      <th className="px-3 py-2">Companions</th>
                      <th className="px-3 py-2">Food &amp; Sugar</th>
                      <th className="px-3 py-2">Medical / Mobility &amp; Beverage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hair)] bg-white">
                    {data.delegates.map((d) => (
                      <tr key={d.id}>
                        <td className="px-3 py-2 font-medium text-navy">
                          {d.vcName} ({d.universityName})
                        </td>
                        <td className="px-3 py-2">{d.accompanyingGuests.length}</td>
                        <td className="px-3 py-2">
                          <span className="font-semibold text-navy">{d.dietaryNotes}</span>
                          <div className="text-[11px] font-semibold text-amber-800">
                            {d.sugarPreference || 'Regular Sugar'}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-[12px]">
                          <div>
                            {d.loungeMemory.beveragePreference} · {d.loungeMemory.mobilityAccess}
                          </div>
                          {d.medicalNotes && (
                            <div className="text-[11px] font-medium text-red-700">Medical: {d.medicalNotes}</div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* REGISTRATION & KIT DESK */}
            {committeeTab === 'registration' && (
              <div className="iul-card print-area p-6">
                <div className="label text-gold">Registration, Kit &amp; Certificates Desk</div>
                <h2 className="mt-1 font-serif text-[24px] text-navy">Delegate Kit &amp; Lanyard Handover Checklist</h2>
                <table className="mt-4 w-full text-left text-[13px]">
                  <thead className="border-b border-[var(--hair)] bg-white text-[11px] uppercase text-navy">
                    <tr>
                      <th className="px-3 py-2">QR Code</th>
                      <th className="px-3 py-2">Delegate</th>
                      <th className="px-3 py-2">University</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Kit &amp; Lanyard</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hair)] bg-white">
                    {data.delegates.map((d) => (
                      <tr key={d.id}>
                        <td className="px-3 py-2 font-mono text-[12px]">{d.qrToken}</td>
                        <td className="px-3 py-2 font-semibold text-navy">{d.vcName}</td>
                        <td className="px-3 py-2">{d.universityName}</td>
                        <td className="px-3 py-2">{JOURNEY_LABEL[d.journeyStatus]}</td>
                        <td className="px-3 py-2">
                          <button
                            type="button"
                            onClick={() =>
                              patchDelegate(
                                d.id,
                                { kitCollected: !d.kitCollected },
                                !d.kitCollected ? 'Marked Kit Handed Over' : 'Unmarked Kit'
                              )
                            }
                            className={`rounded-sharp px-2.5 py-1 text-[11px] font-bold uppercase ${
                              d.kitCollected ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {d.kitCollected ? 'Kit Given ✓' : 'Pending Handover'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* TRANSPORT AIRPORT ROSTER */}
            {committeeTab === 'transport' && (
              <div className="iul-card print-area p-6">
                <div className="label text-gold">Transport &amp; Accommodation Sub-Committee</div>
                <h2 className="mt-1 font-serif text-[24px] text-navy">Airport / Station Pickup Roster (Sorted by Time)</h2>
                <table className="mt-4 w-full text-left text-[13px]">
                  <thead className="border-b border-[var(--hair)] bg-white text-[11px] uppercase text-navy">
                    <tr>
                      <th className="px-3 py-2">Arrival Time &amp; Flight</th>
                      <th className="px-3 py-2">Delegate</th>
                      <th className="px-3 py-2">Assigned Car &amp; Driver</th>
                      <th className="px-3 py-2">Escort / Security</th>
                      <th className="px-3 py-2">Hotel (Redacted if Protected)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hair)] bg-white">
                    {sortedPickupRoster.map((d) => (
                      <tr key={d.id}>
                        <td className="px-3 py-2">
                          <div className="font-semibold text-navy">{d.travel.arrivalTime}</div>
                          <div className="text-[11.5px] text-muted">
                            {d.travel.arrivalCode} · {d.travel.arrivalPoint}
                          </div>
                        </td>
                        <td className="px-3 py-2 font-medium text-navy">{d.vcName}</td>
                        <td className="px-3 py-2">
                          <div>{d.cab.carNumber}</div>
                          <div className="text-[11.5px] text-muted">
                            {d.cab.driverName} ({d.cab.driverPhone})
                          </div>
                        </td>
                        <td className="px-3 py-2 text-[12px]">
                          {d.security.escortVehicleNo || SECURITY_TIER_LABEL[d.security.tier]}
                        </td>
                        <td className="px-3 py-2 text-[12px]">
                          {d.security.restrictedPrivacy ? (
                            <span className="font-semibold text-emerald-700">Restricted (See Security Lead)</span>
                          ) : (
                            `${d.hotel.hotelName} (${d.hotel.roomNumber})`
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* MEDIA & UNIVERSITY PRESS PHOTO DROP */}
            {committeeTab === 'media' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <form onSubmit={handlePressUpload} className="iul-card space-y-3 p-5 lg:col-span-5">
                  <div className="flex items-center gap-2 text-navy">
                    <Camera size={18} className="text-gold" />
                    <h3 className="font-serif text-[20px]">Tag &amp; Drop Press Photo</h3>
                  </div>
                  <select
                    value={pressForm.delegateId}
                    onChange={(e) => setPressForm({ ...pressForm, delegateId: e.target.value })}
                    className="iul-input"
                  >
                    {data.delegates.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.vcName} ({d.universityName})
                      </option>
                    ))}
                  </select>
                  <input
                    value={pressForm.title}
                    onChange={(e) => setPressForm({ ...pressForm, title: e.target.value })}
                    placeholder="Photo Title"
                    className="iul-input"
                  />
                  <textarea
                    rows={2}
                    value={pressForm.caption}
                    onChange={(e) => setPressForm({ ...pressForm, caption: e.target.value })}
                    placeholder="Press caption..."
                    className="iul-input"
                  />
                  <label className="block cursor-pointer rounded-sharp border border-dashed border-[var(--hair)] bg-white px-3 py-2 text-[12px] text-navy">
                    Upload Event Photo (or use default Campus Showcase photo)
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            setPressForm((prev) => ({ ...prev, imageUrl: reader.result as string }));
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                  <button type="submit" className="btn-gold w-full">
                    Publish &amp; Generate Press Link
                  </button>
                </form>

                <div className="iul-card p-5 lg:col-span-7">
                  <h3 className="font-serif text-[20px] text-navy">Published University Press Links</h3>
                  <div className="mt-3 space-y-3">
                    {data.pressPhotos.map((p) => (
                      <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-sharp border border-[var(--hair)] bg-white p-3">
                        <div className="flex items-center gap-3">
                          <img src={p.imageUrl} alt={p.title} className="h-14 w-20 rounded-sharp object-cover" />
                          <div>
                            <div className="font-semibold text-navy">{p.title}</div>
                            <div className="text-[12px] text-muted">
                              {p.vcName} · {p.universityName}
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Link href={`/press/${p.pressToken}`} className="rounded-sharp bg-navy px-3 py-1.5 text-[11px] font-semibold text-white">
                            Open
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(`${origin}/press/${p.pressToken}`);
                              showNotice('Copied University Press Photo Link!');
                            }}
                            className="rounded-sharp border border-[var(--hair)] px-2.5 py-1.5 text-[11px] font-semibold text-navy"
                          >
                            Copy Link
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* TAB 6: HELP & MEDICAL DESK + SILENT PA + BROADCAST */}
        {tab === 'help' && (
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <div className="iul-card p-5">
                <div className="label text-red-700">24×7 Across-Lucknow Response Console</div>
                <h2 className="mt-1 font-serif text-[22px] text-navy">Personal Help &amp; Medical Support Alerts</h2>
                <div className="mt-4 space-y-3">
                  {data.helpAlerts.map((a) => (
                    <div
                      key={a.id}
                      className={`rounded-sharp border p-4 ${
                        a.status === 'OPEN'
                          ? 'border-red-400 bg-red-50'
                          : a.status === 'DISPATCHED'
                          ? 'border-amber-300 bg-amber-50/70'
                          : 'border-[var(--hair)] bg-white'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span className="rounded-sharp bg-red-700 px-2 py-0.5 text-[10.5px] font-bold uppercase text-white">
                            {a.category.replace('_', ' ')}
                          </span>
                          <h3 className="mt-1.5 font-semibold text-navy">
                            {a.vcName} · {a.universityName}
                          </h3>
                          <p className="mt-1 text-[13.5px] text-ink">{a.message}</p>
                          <div className="mt-1.5 text-[12px] text-muted">
                            GPS Area: <strong>{a.areaLabel}</strong> ({a.lat.toFixed(4)}, {a.lng.toFixed(4)}) ·{' '}
                            <a href={`tel:${a.phone}`} className="font-semibold text-navy underline">
                              {a.phone}
                            </a>
                          </div>
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleHelpUpdate(a.id, 'DISPATCHED')}
                            className="rounded-sharp bg-amber-600 px-3 py-1.5 text-[11px] font-bold uppercase text-white"
                          >
                            Dispatch Team
                          </button>
                          <button
                            type="button"
                            onClick={() => handleHelpUpdate(a.id, 'RESOLVED')}
                            className="rounded-sharp bg-emerald-700 px-3 py-1.5 text-[11px] font-bold uppercase text-white"
                          >
                            Mark Resolved
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Silent PA Requests Queue */}
              <div className="iul-card p-5">
                <div className="label text-gold">Quiet Session Support</div>
                <h3 className="mt-1 font-serif text-[20px] text-navy">Silent PA &amp; Escort Requests</h3>
                <div className="mt-3 space-y-2">
                  {data.silentRequests.map((r) => (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-sharp border border-[var(--hair)] bg-white p-3 text-[13px]">
                      <div>
                        <strong className="text-navy">{r.vcName}</strong> ({r.universityName}) — {r.actionText}
                        <div className="text-[11px] text-muted">Requested by: {r.requestedBy}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSilentUpdate(r.id, 'DONE')}
                        className={`rounded-sharp px-3 py-1 text-[11px] font-bold uppercase ${
                          r.status === 'DONE' ? 'bg-emerald-100 text-emerald-800' : 'bg-navy text-white'
                        }`}
                      >
                        {r.status === 'DONE' ? 'Done ✓' : 'Mark Done'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <form onSubmit={handleSendBroadcast} className="iul-card h-fit space-y-3.5 p-5 lg:col-span-5">
              <div className="flex items-center gap-2 text-navy">
                <Bell size={18} className="text-gold" />
                <h3 className="font-serif text-[20px]">Push Live Event Announcement</h3>
              </div>
              <input
                required
                placeholder="Announcement Headline"
                value={broadcast.title}
                onChange={(e) => setBroadcast({ ...broadcast, title: e.target.value })}
                className="iul-input"
              />
              <select
                value={broadcast.priority}
                onChange={(e) => setBroadcast({ ...broadcast, priority: e.target.value as typeof broadcast.priority })}
                className="iul-input"
              >
                <option value="NORMAL">Normal Update</option>
                <option value="IMPORTANT">Important Update</option>
                <option value="URGENT">Urgent Alert</option>
              </select>
              <textarea
                required
                rows={4}
                placeholder="Announcement details..."
                value={broadcast.message}
                onChange={(e) => setBroadcast({ ...broadcast, message: e.target.value })}
                className="iul-input"
              />
              <button type="submit" className="btn-gold w-full">
                <Send size={15} /> Push to All Delegate PWAs
              </button>
            </form>
          </section>
        )}

        {/* TAB 7: SIMPLE-LANGUAGE FEATURE GUIDE & WHY WE BUILT IT */}
        {tab === 'guide' && (
          <section className="iul-card p-6">
            <div className="label text-gold">Plain-English System Documentation</div>
            <h2 className="mt-1 font-serif text-[26px] text-navy">
              All Portal Features &amp; Why We Added Each One
            </h2>
            <p className="mt-1 max-w-3xl text-[14px] text-muted">
              A quick, simple guide for the Integral University organising team explaining every feature in this app
              and the exact real-world problem it solves.
            </p>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {FEATURE_GUIDE_ITEMS.map((item) => (
                <div key={item.name} className="rounded-sharp border border-[var(--hair)] bg-white p-4">
                  <h3 className="font-serif text-[18px] text-navy">{item.name}</h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-ink">
                    <strong className="text-navy">What it does:</strong> {item.what}
                  </p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                    <strong className="text-gold">Why we added it:</strong> {item.why}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Edit All Guest & Security Profile Modal */}
      {editingGuest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-deep/80 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-sharp border border-gold bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--hair)] pb-3">
              <h3 className="font-serif text-[22px] text-navy">Edit Delegate, Security &amp; Lounge Profile</h3>
              <button type="button" onClick={() => setEditingGuest(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[11px] font-semibold uppercase text-muted">VC Name</label>
                <input
                  value={editingGuest.vcName}
                  onChange={(e) => setEditingGuest({ ...editingGuest, vcName: e.target.value })}
                  className="iul-input mt-1"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-muted">University</label>
                <input
                  value={editingGuest.universityName}
                  onChange={(e) => setEditingGuest({ ...editingGuest, universityName: e.target.value })}
                  className="iul-input mt-1"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-muted">Phone</label>
                <input
                  value={editingGuest.phone}
                  onChange={(e) => setEditingGuest({ ...editingGuest, phone: e.target.value })}
                  className="iul-input mt-1"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-muted">Host Liaison Officer</label>
                <input
                  value={editingGuest.liaisonName}
                  onChange={(e) => setEditingGuest({ ...editingGuest, liaisonName: e.target.value })}
                  className="iul-input mt-1"
                />
              </div>

              {/* Security Tier & PSO */}
              <div className="sm:col-span-2 mt-2 border-t border-[var(--hair)] pt-3">
                <div className="label text-gold">Security Tier &amp; PSO / Escort Profile</div>
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-muted">Security Protocol Tier</label>
                <select
                  value={editingGuest.security.tier}
                  onChange={(e) =>
                    setEditingGuest({
                      ...editingGuest,
                      security: { ...editingGuest.security, tier: e.target.value as SecurityTier },
                    })
                  }
                  className="iul-input mt-1"
                >
                  <option value="STANDARD_VIP">Standard VIP Protocol</option>
                  <option value="PSO_ACCOMPANYING">Accompanied by PSO</option>
                  <option value="STATE_POLICE_ESCORT">State Police / Pilot Escort</option>
                  <option value="ZY_CATEGORY">Z / Y-Category Protocol</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-muted">Escort Vehicle Number</label>
                <input
                  value={editingGuest.security.escortVehicleNo}
                  onChange={(e) =>
                    setEditingGuest({
                      ...editingGuest,
                      security: { ...editingGuest.security, escortVehicleNo: e.target.value },
                    })
                  }
                  className="iul-input mt-1"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-muted">PSO Name</label>
                <input
                  value={editingGuest.security.psoName}
                  onChange={(e) =>
                    setEditingGuest({
                      ...editingGuest,
                      security: { ...editingGuest.security, psoName: e.target.value },
                    })
                  }
                  className="iul-input mt-1"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-muted">PSO Phone &amp; ID</label>
                <input
                  value={editingGuest.security.psoPhone}
                  onChange={(e) =>
                    setEditingGuest({
                      ...editingGuest,
                      security: { ...editingGuest.security, psoPhone: e.target.value },
                    })
                  }
                  className="iul-input mt-1"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-semibold uppercase text-muted">District Admin / Police Liaison Contact</label>
                <input
                  value={editingGuest.security.policeLiaisonContact}
                  onChange={(e) =>
                    setEditingGuest({
                      ...editingGuest,
                      security: { ...editingGuest.security, policeLiaisonContact: e.target.value },
                    })
                  }
                  className="iul-input mt-1"
                />
              </div>
              <label className="sm:col-span-2 flex items-center gap-2 text-[13px] font-semibold text-navy">
                <input
                  type="checkbox"
                  checked={editingGuest.security.restrictedPrivacy}
                  onChange={(e) =>
                    setEditingGuest({
                      ...editingGuest,
                      security: { ...editingGuest.security, restrictedPrivacy: e.target.checked },
                    })
                  }
                />
                Enable Need-to-Know Privacy (Hide room number &amp; GPS from Sub-Committees and Peer List)
              </label>

              {/* VIP Lounge Memory & Medical */}
              <div className="sm:col-span-2 mt-2 border-t border-[var(--hair)] pt-3">
                <div className="label text-gold">Food, Sugar, Medical &amp; VIP Lounge</div>
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-muted">Food Preference</label>
                <select
                  value={editingGuest.dietaryNotes}
                  onChange={(e) => setEditingGuest({ ...editingGuest, dietaryNotes: e.target.value })}
                  className="iul-input mt-1"
                >
                  <option value="Vegetarian">Vegetarian</option>
                  <option value="Non-Vegetarian">Non-Vegetarian</option>
                  <option value="Eggetarian">Eggetarian</option>
                  <option value="Sattvic">Jain / Sattvic</option>
                  <option value="No Onion / No Garlic">No Onion / No Garlic</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-muted">Sugar Preference</label>
                <select
                  value={editingGuest.sugarPreference || 'Regular Sugar'}
                  onChange={(e) => setEditingGuest({ ...editingGuest, sugarPreference: e.target.value })}
                  className="iul-input mt-1"
                >
                  <option value="Regular Sugar">Regular Sugar</option>
                  <option value="Sugar-Free">Sugar-Free (Diabetic Friendly)</option>
                  <option value="Low Sugar">Low Sugar</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-semibold uppercase text-muted">Medical Issues / Allergies / Special Notes</label>
                <input
                  value={editingGuest.medicalNotes || ''}
                  onChange={(e) => setEditingGuest({ ...editingGuest, medicalNotes: e.target.value })}
                  className="iul-input mt-1"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-muted">Beverage Preference</label>
                <input
                  value={editingGuest.loungeMemory.beveragePreference}
                  onChange={(e) =>
                    setEditingGuest({
                      ...editingGuest,
                      loungeMemory: { ...editingGuest.loungeMemory, beveragePreference: e.target.value },
                    })
                  }
                  className="iul-input mt-1"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-muted">Mobility / Access</label>
                <input
                  value={editingGuest.loungeMemory.mobilityAccess}
                  onChange={(e) =>
                    setEditingGuest({
                      ...editingGuest,
                      loungeMemory: { ...editingGuest.loungeMemory, mobilityAccess: e.target.value },
                    })
                  }
                  className="iul-input mt-1"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setEditingGuest(null)} className="btn-ghost">
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await patchDelegate(
                    editingGuest.id,
                    {
                      vcName: editingGuest.vcName,
                      universityName: editingGuest.universityName,
                      phone: editingGuest.phone,
                      liaisonName: editingGuest.liaisonName,
                      dietaryNotes: editingGuest.dietaryNotes,
                      sugarPreference: editingGuest.sugarPreference,
                      medicalNotes: editingGuest.medicalNotes,
                      security: editingGuest.security,
                      loungeMemory: editingGuest.loungeMemory,
                    },
                    'Saved full delegate & security profile!'
                  );
                  setEditingGuest(null);
                }}
                className="btn-primary"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Proxy / Nominee Substitution Modal */}
      {subTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-deep/80 p-4">
          <form onSubmit={handleSubstituteSubmit} className="w-full max-w-md space-y-3 rounded-sharp border border-gold bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--hair)] pb-2">
              <h3 className="font-serif text-[21px] text-navy">Substitute Proxy / Nominee</h3>
              <button type="button" onClick={() => setSubTarget(null)}>
                <X size={18} />
              </button>
            </div>
            <p className="text-[12.5px] text-muted">
              Swaps attending delegate for <strong>{subTarget.universityName}</strong> while keeping{' '}
              <strong>{subTarget.hotel.hotelName}</strong> and cab <strong>{subTarget.cab.carNumber}</strong> intact.
            </p>
            <input
              required
              placeholder="Nominee Full Name (e.g., Prof. A. Sharma)"
              value={subForm.nomineeName}
              onChange={(e) => setSubForm({ ...subForm, nomineeName: e.target.value })}
              className="iul-input"
            />
            <input
              required
              placeholder="Nominee Designation (e.g., Pro-Vice Chancellor)"
              value={subForm.nomineeDesignation}
              onChange={(e) => setSubForm({ ...subForm, nomineeDesignation: e.target.value })}
              className="iul-input"
            />
            <input
              placeholder="Nominee Mobile Phone"
              value={subForm.nomineePhone}
              onChange={(e) => setSubForm({ ...subForm, nomineePhone: e.target.value })}
              className="iul-input"
            />
            <input
              placeholder="Reason (e.g., Urgent Chancellor / Ministry meeting)"
              value={subForm.reason}
              onChange={(e) => setSubForm({ ...subForm, reason: e.target.value })}
              className="iul-input"
            />
            <button type="submit" className="btn-primary w-full">
              Confirm Substitution &amp; Update Pass
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
