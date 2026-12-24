'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  Building2,
  Camera,
  Car,
  CheckCircle2,
  Coffee,
  Copy,
  Download,
  Edit3,
  HeartPulse,
  Hotel,
  LayoutDashboard,
  LocateFixed,
  Mic,
  Navigation,
  Phone,
  Plane,
  QrCode,
  Send,
  Settings2,
  Shield,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import PortalNavbar from '@/components/PortalNavbar';
import DelegateAvatar from '@/components/DelegateAvatar';
import { apiFetch, subscribeLiveUpdates } from '@/lib/api';
import {
  Announcement,
  BriefcaseDoc,
  DelegateRecord,
  HelpAlert,
  Institution,
  JOURNEY_LABEL,
  JourneyStatus,
  PressPhoto,
  ProtocolSlot,
  SecurityProfile,
  SECURITY_TIER_LABEL,
  SecurityTier,
  SilentPaRequest,
  TeamMember,
} from '@/lib/types';

interface DashboardPayload {
  delegate: DelegateRecord;
  institution?: Institution;
  team: TeamMember[];
  protocol: ProtocolSlot[];
  helpAlerts: HelpAlert[];
  silentRequests: SilentPaRequest[];
  pressPhotos: PressPhoto[];
  briefcaseDocs: BriefcaseDoc[];
  announcements: Announcement[];
  peers: Array<{
    id: string;
    vcName: string;
    universityName: string;
    state: string;
    photoUrl: string;
    journeyStatus: string;
  }>;
}

const HELP_CATEGORIES = [
  { id: 'MEDICAL_EMERGENCY', label: 'Medical Support / Doctor (IIMSR 1,100-Bed)', urgent: true },
  { id: 'PERSONAL_HELP', label: 'Personal Assistance / Errand Across City', urgent: false },
  { id: 'CAB_ISSUE', label: 'Cab / Driver Coordination Issue', urgent: false },
  { id: 'HOTEL_ISSUE', label: 'Hotel / Room Assistance', urgent: false },
  { id: 'SECURITY_ESCORT', label: 'Security / Protocol Escort', urgent: true },
] as const;

const SILENT_PA_PRESETS = [
  'Send car to Auditorium Porch in 10 mins',
  'Print revised speech / talking points',
  'Arrange refreshment in VIP Green Room',
];

const JOURNEY_STEPS: Array<{ label: string; match: JourneyStatus[] }> = [
  { label: 'Confirmed', match: ['REGISTERED', 'CONFIRMED', 'IN_TRANSIT'] },
  { label: 'In Lucknow', match: ['IN_LUCKNOW', 'AT_AIRPORT', 'MET_AT_TERMINAL'] },
  { label: 'Cab En Route', match: ['EN_ROUTE_HOTEL'] },
  { label: 'Reached Hotel', match: ['REACHED_HOTEL', 'CHECKED_IN'] },
  { label: 'At Campus', match: ['AT_VENUE', 'RETURN_EN_ROUTE', 'DEPARTED'] },
];

function getStepIndex(status: JourneyStatus): number {
  const idx = JOURNEY_STEPS.findIndex((s) => s.match.includes(status));
  return idx === -1 ? 0 : idx;
}

function GuestPwaInner() {
  const searchParams = useSearchParams();
  const [delegateId, setDelegateId] = useState<string>('');
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'travel' | 'preferences' | 'event' | 'community'>('overview');

  // Modals / Edit states
  const [showQr, setShowQr] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [activeDoc, setActiveDoc] = useState<BriefcaseDoc | null>(null);
  const [offlineSavedIds, setOfflineSavedIds] = useState<string[]>([]);
  const [editTravel, setEditTravel] = useState(false);
  const [editLounge, setEditLounge] = useState(false);
  const [silentNote, setSilentNote] = useState('');
  const [isNewRegistration, setIsNewRegistration] = useState(false);

  const [profileDraft, setProfileDraft] = useState({
    vcName: '',
    designation: '',
    universityName: '',
    state: '',
    email: '',
    phone: '',
    photoUrl: '',
  });
  const [travelDraft, setTravelDraft] = useState({
    arrivalMode: 'FLIGHT',
    arrivalCode: '',
    arrivalPoint: '',
    arrivalTime: '',
    departureCode: '',
    departurePoint: '',
    departureTime: '',
  });
  const [companionsDraft, setCompanionsDraft] = useState<
    Array<{ name: string; relation: string; phone: string; roomPreference: string }>
  >([]);
  const [newCompanion, setNewCompanion] = useState({
    name: '',
    relation: 'SPOUSE',
    phone: '',
    roomPreference: 'SHARED_SUITE',
  });
  const [loungeDraft, setLoungeDraft] = useState({
    beveragePreference: '',
    mobilityAccess: '',
    newspaperPreference: '',
  });
  const [dietaryDraft, setDietaryDraft] = useState('Vegetarian');
  const [sugarDraft, setSugarDraft] = useState('Regular Sugar');
  const [medicalDraft, setMedicalDraft] = useState('');
  const [securityDraft, setSecurityDraft] = useState<SecurityProfile>({
    tier: 'STANDARD_VIP',
    psoName: '',
    psoPhone: '',
    psoIdNumber: '',
    escortVehicleNo: '',
    policeLiaisonContact: '',
    restrictedPrivacy: false,
  });
  const [helpForm, setHelpForm] = useState<{
    category: HelpAlert['category'];
    message: string;
    areaLabel: string;
  }>({
    category: 'MEDICAL_EMERGENCY',
    message: '',
    areaLabel: '',
  });
  const [gpsActive, setGpsActive] = useState(false);

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4500);
  };

  useEffect(() => {
    try {
      const savedDocs = JSON.parse(localStorage.getItem('vc_offline_briefcase_ids') || '[]');
      if (Array.isArray(savedDocs)) setOfflineSavedIds(savedDocs);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const resolve = async () => {
      const magic = searchParams.get('magic');
      const idParam = searchParams.get('id');
      const newCode = searchParams.get('newCode');
      if (newCode) {
        showNotice(`Welcome! Your Institution Team Code is ${newCode}`);
        setIsNewRegistration(true);
        setActiveTab('preferences');
        setEditLounge(true);
      }

      if (magic) {
        try {
          const res = await apiFetch<{ delegateId: string }>(`/auth/magic/${encodeURIComponent(magic)}`);
          localStorage.setItem('vc_portal_delegate_id', res.delegateId);
          setDelegateId(res.delegateId);
          return;
        } catch {
          // fallback below
        }
      }
      if (idParam) {
        localStorage.setItem('vc_portal_delegate_id', idParam);
        setDelegateId(idParam);
        return;
      }
      const saved = localStorage.getItem('vc_portal_delegate_id');
      setDelegateId(saved || 'del-amu');
    };
    resolve();
  }, [searchParams]);

  const loadDashboard = useCallback(async (id: string) => {
    if (!id) return;
    try {
      const dash = await apiFetch<DashboardPayload>(`/guest/${id}/dashboard`);
      setData(dash);
      localStorage.setItem(`vc_offline_dash_${id}`, JSON.stringify(dash));
      setProfileDraft({
        vcName: dash.delegate.vcName,
        designation: dash.delegate.designation,
        universityName: dash.delegate.universityName,
        state: dash.delegate.state,
        email: dash.delegate.email,
        phone: dash.delegate.phone,
        photoUrl: dash.delegate.photoUrl,
      });
      setTravelDraft({
        arrivalMode: dash.delegate.travel.arrivalMode || 'FLIGHT',
        arrivalCode: dash.delegate.travel.arrivalCode,
        arrivalPoint: dash.delegate.travel.arrivalPoint,
        arrivalTime: dash.delegate.travel.arrivalTime,
        departureCode: dash.delegate.travel.departureCode,
        departurePoint: dash.delegate.travel.departurePoint,
        departureTime: dash.delegate.travel.departureTime,
      });
      setCompanionsDraft(dash.delegate.accompanyingGuests || []);
      setLoungeDraft(dash.delegate.loungeMemory);
      setDietaryDraft(dash.delegate.dietaryNotes || 'Vegetarian');
      setSugarDraft(dash.delegate.sugarPreference || 'Regular Sugar');
      setMedicalDraft(dash.delegate.medicalNotes || '');
      setSecurityDraft(dash.delegate.security);
    } catch {
      const cached = localStorage.getItem(`vc_offline_dash_${id}`);
      if (cached) {
        setData(JSON.parse(cached));
      } else {
        setDelegateId('del-amu');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!delegateId) return;
    loadDashboard(delegateId);
    return subscribeLiveUpdates((eventName, payload: any) => {
      loadDashboard(delegateId);
      if (eventName === 'location_updated' && payload?.delegateId === delegateId && payload?.autoTransition) {
        showNotice(payload.autoTransition);
      }
    });
  }, [delegateId, loadDashboard]);

  // Browser GPS watcher when enabled by the guest
  useEffect(() => {
    if (!gpsActive || !delegateId || !('geolocation' in navigator)) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        apiFetch('/tracking/ping', {
          method: 'POST',
          body: JSON.stringify({
            delegateId,
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            source: 'GUEST_PWA',
          }),
        }).catch(() => undefined);
      },
      () => undefined,
      { enableHighAccuracy: true, maximumAge: 10000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [gpsActive, delegateId]);

  const handleArrivalAction = async (action: 'MARK_REACHED_HOTEL' | 'REQUEST_LUGGAGE_CHECKOUT') => {
    if (!delegateId) return;
    await apiFetch(`/guest/${delegateId}/arrival-action`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    });
    showNotice(
      action === 'MARK_REACHED_HOTEL'
        ? 'Marked Reached Hotel — Hospitality Desk notified!'
        : 'Luggage pickup & return cab coordination alert sent!'
    );
    loadDashboard(delegateId);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!delegateId) return;
    await apiFetch(`/guest/${delegateId}/travel`, {
      method: 'PUT',
      body: JSON.stringify(profileDraft),
    });
    setShowEditProfile(false);
    showNotice('Profile details updated and synced!');
    loadDashboard(delegateId);
  };

  const handleSaveTravel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!delegateId) return;
    await apiFetch(`/guest/${delegateId}/travel`, {
      method: 'PUT',
      body: JSON.stringify({
        travel: travelDraft,
        accompanyingGuests: companionsDraft,
      }),
    });
    setEditTravel(false);
    showNotice('Travel schedule & accompanying guest details synced!');
    loadDashboard(delegateId);
  };

  const handleSaveLounge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!delegateId) return;
    await apiFetch(`/guest/${delegateId}/travel`, {
      method: 'PUT',
      body: JSON.stringify({
        loungeMemory: loungeDraft,
        dietaryNotes: dietaryDraft,
        sugarPreference: sugarDraft,
        medicalNotes: medicalDraft,
        security: securityDraft,
      }),
    });
    setEditLounge(false);
    setIsNewRegistration(false);
    showNotice('Security, dietary & VIP Lounge preferences saved.');
    loadDashboard(delegateId);
  };

  const sendSilentPaRequest = async (text: string) => {
    if (!delegateId || !text.trim()) return;
    await apiFetch(`/guest/${delegateId}/silent-request`, {
      method: 'POST',
      body: JSON.stringify({ actionText: text.trim() }),
    });
    setSilentNote('');
    showNotice('Silent request sent to your Liaison Officer & Porch Desk.');
    loadDashboard(delegateId);
  };

  const saveBriefcaseOffline = (doc: BriefcaseDoc) => {
    localStorage.setItem(`vc_brief_doc_${doc.id}`, JSON.stringify(doc));
    const next = Array.from(new Set([...offlineSavedIds, doc.id]));
    setOfflineSavedIds(next);
    localStorage.setItem('vc_offline_briefcase_ids', JSON.stringify(next));
    showNotice(`Saved "${doc.title}" for offline reading!`);
  };

  const handleSubmitHelp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!delegateId) return;
    let lat = data?.delegate.location?.lat ?? 26.8513;
    let lng = data?.delegate.location?.lng ?? 80.9746;

    if ('geolocation' in navigator) {
      await new Promise<void>((resolve) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            lat = pos.coords.latitude;
            lng = pos.coords.longitude;
            resolve();
          },
          () => resolve(),
          { timeout: 1800 }
        );
      });
    }

    await apiFetch('/help-alerts', {
      method: 'POST',
      body: JSON.stringify({
        delegateId,
        category: helpForm.category,
        message: helpForm.message,
        areaLabel: helpForm.areaLabel || data?.delegate.location?.areaLabel || 'Lucknow City',
        lat,
        lng,
      }),
    });
    setShowHelpModal(false);
    setHelpForm({ category: 'MEDICAL_EMERGENCY', message: '', areaLabel: '' });
    showNotice('Urgent Help Alert sent with your live GPS to Integral University Control Room!');
    loadDashboard(delegateId);
  };

  const handleTeamApprove = async (memberId: string, status: 'APPROVED' | 'REJECTED') => {
    await apiFetch(`/admin/team/${memberId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    showNotice(`Team member ${status.toLowerCase()}.`);
    loadDashboard(delegateId);
  };

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-paper">
        <PortalNavbar />
        <div className="mx-auto max-w-[1140px] px-5 py-16 text-center text-muted">Loading Delegate Portal...</div>
      </div>
    );
  }

  const {
    delegate,
    institution,
    team,
    protocol,
    helpAlerts,
    silentRequests,
    pressPhotos,
    briefcaseDocs,
    announcements,
    peers,
  } = data;

  const reachedHotel = ['REACHED_HOTEL', 'CHECKED_IN', 'AT_VENUE', 'RETURN_EN_ROUTE', 'DEPARTED'].includes(
    delegate.journeyStatus
  );
  const currentStep = getStepIndex(delegate.journeyStatus);
  const openHelpCount = helpAlerts.filter((h) => h.status !== 'RESOLVED').length;

  return (
    <div className="min-h-screen bg-paper pb-24 text-ink">
      <PortalNavbar />

      {toast && (
        <div className="fixed right-4 top-20 z-50 max-w-sm rounded-sharp border border-gold bg-navy-deep px-4 py-3 text-[13px] font-medium text-white shadow-xl">
          <div className="flex items-center gap-2 text-gold-bright">
            <Sparkles size={15} /> Live Update
          </div>
          <p className="mt-1 text-white/90">{toast}</p>
        </div>
      )}

      <main className="mx-auto max-w-[1140px] space-y-6 px-4 pt-6 md:px-6">
        {/* 1. CLEAN PROFILE HERO CARD */}
        <section className="rounded-sharp border border-gold/30 bg-navy-deep p-6 text-white shadow-lg">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div className="flex items-center gap-4">
              <DelegateAvatar
                name={delegate.vcName}
                photoUrl={delegate.photoUrl}
                className="h-20 w-20 border-2 border-gold"
                textClassName="text-[24px]"
              />
              <div>
                <div className="label text-gold-soft">AIU North Zone VC Meet 2026–27</div>
                <h1 className="mt-1 font-serif text-[clamp(24px,3vw,34px)] leading-tight text-white">
                  {delegate.vcName}
                </h1>
                <p className="text-[14px] text-white/80">
                  {delegate.designation} · {delegate.universityName}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11.5px]">
                  <span className="rounded-sharp bg-gold px-2.5 py-0.5 font-bold uppercase tracking-[0.06em] text-navy-deep">
                    {JOURNEY_LABEL[delegate.journeyStatus]}
                  </span>
                  {institution && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(institution.institutionCode);
                        showNotice(`Copied Institution Code ${institution.institutionCode} for your team!`);
                      }}
                      className="inline-flex items-center gap-1 rounded-sharp border border-white/20 bg-white/10 px-2.5 py-0.5 text-white/90 hover:border-gold"
                    >
                      <Copy size={11} /> Team Code: <strong>{institution.institutionCode}</strong>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setShowEditProfile(true)}
                className="inline-flex items-center gap-2 rounded-sharp border border-white/25 bg-white/10 px-4 py-2.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-white hover:border-gold"
              >
                <Edit3 size={16} /> Edit Profile
              </button>
              <button
                type="button"
                onClick={() => setShowQr(true)}
                className="inline-flex items-center gap-2 rounded-sharp border border-white/25 bg-white/10 px-4 py-2.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-white hover:border-gold"
              >
                <QrCode size={16} /> My VIP QR Pass
              </button>
              <button
                type="button"
                onClick={() => setShowHelpModal(true)}
                className="inline-flex items-center gap-2 rounded-sharp bg-red-600 px-4 py-2.5 text-[12px] font-bold uppercase tracking-[0.08em] text-white shadow hover:bg-red-700"
              >
                <HeartPulse size={16} /> Need Help / Medical
              </button>
            </div>
          </div>

          {/* 5-Step Journey Progress Bar */}
          <div className="mt-6 grid grid-cols-5 gap-2 border-t border-white/10 pt-4">
            {JOURNEY_STEPS.map((step, i) => {
              const done = i <= currentStep;
              const current = i === currentStep;
              return (
                <div key={step.label} className="text-center">
                  <div
                    className={`mx-auto h-1.5 w-full rounded-full ${
                      current ? 'bg-gold-bright' : done ? 'bg-emerald-400' : 'bg-white/15'
                    }`}
                  />
                  <div
                    className={`mt-1.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] ${
                      current ? 'text-gold-bright' : done ? 'text-white/90' : 'text-white/45'
                    }`}
                  >
                    {step.label}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Prompt banner right after new registration */}
        {isNewRegistration && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-sharp border border-gold bg-amber-50 px-5 py-3 text-[13.5px] text-navy">
            <span>
              <strong>Registration Complete!</strong> Please share your additional details below (Food Veg/Non-Veg,
              Sugar/Sugar-Free, Medical requirements &amp; Security protocol) so our Hospitality &amp; Medical team
              prepares everything before you land.
            </span>
            <button
              type="button"
              onClick={() => setIsNewRegistration(false)}
              className="text-[12px] font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* 2. SYSTEMATIC SECTION TABS (One Clear View at a Time) */}
        <nav className="flex flex-wrap gap-2 border-b border-[var(--hair)] pb-3">
          {[
            { id: 'overview', label: 'Today & Arrivals', icon: LayoutDashboard },
            { id: 'travel', label: 'Flights & Team', icon: Plane },
            { id: 'preferences', label: 'Security & Hospitality', icon: Settings2 },
            { id: 'event', label: `Live Event & Briefcase (${announcements.length})`, icon: BookOpen },
            { id: 'community', label: 'Press Photos & Fellow VCs', icon: Camera },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`inline-flex items-center gap-2 rounded-sharp px-4 py-2.5 text-[12.5px] font-semibold transition ${
                  active
                    ? 'bg-navy text-white shadow-sm'
                    : 'border border-[var(--hair)] bg-card text-navy hover:border-navy'
                }`}
              >
                <Icon size={15} /> {t.label}
              </button>
            );
          })}
        </nav>

        {/* TAB 1: OVERVIEW (Cab + Hotel + Live Arrival + Stage Slot) */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Stage Protocol Notice if assigned */}
            {protocol.length > 0 && (
              <section className="rounded-sharp border-l-4 border-gold bg-card p-5 shadow-sm">
                <div className="flex items-start gap-3">
                  <Mic size={20} className="mt-0.5 flex-shrink-0 text-gold" />
                  <div>
                    <div className="label text-gold">Your Scheduled Stage &amp; Dais Role</div>
                    {protocol.map((p) => (
                      <div key={p.id} className="mt-1.5 text-[14px] text-navy">
                        <strong>{p.sessionTitle}</strong> · {p.timeSlot} · {p.hall} —{' '}
                        <span className="font-semibold text-ink">{p.daisSeat}</span> ({p.roleOnStage})
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* 3 Core Cards */}
            <section className="grid gap-5 lg:grid-cols-3">
              {/* Cab Card */}
              <div className="iul-card flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="label text-gold">University Conveyance</span>
                    <Car size={18} className="text-navy" />
                  </div>
                  <h2 className="mt-2 font-serif text-[23px] text-navy">{delegate.cab.carNumber}</h2>
                  <p className="text-[13.5px] font-medium text-ink">{delegate.cab.carModel}</p>

                  <div className="mt-4 space-y-2.5 border-t border-[var(--hair)] pt-3.5 text-[13px]">
                    <div className="flex justify-between gap-2">
                      <span className="text-muted">Driver</span>
                      <span className="font-semibold text-navy">{delegate.cab.driverName}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-muted">Pickup Point</span>
                      <span className="text-right font-medium text-ink">{delegate.cab.pickupPoint}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-muted">Pickup Time</span>
                      <span className="font-medium text-ink">{delegate.cab.pickupTime}</span>
                    </div>
                    {delegate.cab.returnCarNumber && (
                      <div className="rounded-sharp bg-paper p-2.5 text-[12px]">
                        <span className="font-semibold text-navy">Return Cab:</span> {delegate.cab.returnCarNumber} ·{' '}
                        {delegate.cab.returnPickupTime}
                      </div>
                    )}
                  </div>
                </div>
                <a href={`tel:${delegate.cab.driverPhone}`} className="btn-primary mt-5 w-full">
                  <Phone size={15} /> Call Driver ({delegate.cab.driverPhone})
                </a>
              </div>

              {/* Hotel Card */}
              <div className="iul-card flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="label text-gold">Hotel &amp; Stay</span>
                    <Hotel size={18} className="text-navy" />
                  </div>
                  <h2 className="mt-2 font-serif text-[23px] text-navy">{delegate.hotel.hotelName}</h2>
                  <p className="text-[13px] text-muted">{delegate.hotel.hotelAddress}</p>

                  <div className="mt-4 space-y-2.5 border-t border-[var(--hair)] pt-3.5 text-[13px]">
                    <div className="flex justify-between">
                      <span className="text-muted">Room / Suite</span>
                      <span className="font-bold text-navy">{delegate.hotel.roomNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted">Category</span>
                      <span className="font-medium text-ink">{delegate.hotel.roomType}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted">Check-In Status</span>
                      <span
                        className={`rounded-sharp px-2 py-0.5 text-[11px] font-bold uppercase ${
                          reachedHotel ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {delegate.hotel.checkInStatus.replace('_', ' ')}
                      </span>
                    </div>
                    {delegate.accompanyingGuests.length > 0 && (
                      <div className="rounded-sharp bg-paper p-2.5 text-[12px]">
                        <span className="font-semibold text-navy">Accompanying:</span>{' '}
                        {delegate.accompanyingGuests.map((g) => `${g.name} (${g.relation})`).join(', ')}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2">
                  {!reachedHotel ? (
                    <button
                      type="button"
                      onClick={() => handleArrivalAction('MARK_REACHED_HOTEL')}
                      className="btn-gold px-3 py-2.5 text-[11px]"
                    >
                      <CheckCircle2 size={14} /> Mark Reached
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleArrivalAction('REQUEST_LUGGAGE_CHECKOUT')}
                      className="btn-ghost px-3 py-2.5 text-[11px]"
                    >
                      Luggage / Checkout
                    </button>
                  )}
                  <a href={`tel:${delegate.hotel.hotelPhone}`} className="btn-primary px-3 py-2.5 text-[11px]">
                    <Phone size={14} /> Hotel Desk
                  </a>
                </div>
              </div>

              {/* Live Lucknow GPS & Host Liaison */}
              <div className="iul-card flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="label text-gold">Live Lucknow Arrival</span>
                    <LocateFixed size={18} className="text-navy" />
                  </div>
                  <h2 className="mt-2 font-serif text-[21px] text-navy">
                    {delegate.location?.areaLabel || 'Awaiting Lucknow Entry'}
                  </h2>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                    When you enter Lucknow and reach your hotel, check-in is automatically updated for our Hospitality
                    Desk.
                  </p>

                  <div className="mt-4 space-y-2.5 border-t border-[var(--hair)] pt-3.5 text-[13px]">
                    <div className="flex justify-between">
                      <span className="text-muted">Distance to Hotel</span>
                      <span className="font-semibold text-navy">
                        {delegate.location?.distanceToHotelMeters !== undefined
                          ? `${delegate.location.distanceToHotelMeters} m`
                          : 'Ready'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted">Assigned Host Liaison</span>
                      <span className="font-semibold text-ink">{delegate.liaisonName}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 space-y-2">
                  <button
                    type="button"
                    onClick={() => setGpsActive((v) => !v)}
                    className={`w-full ${gpsActive ? 'btn-primary bg-emerald-700 hover:bg-emerald-800' : 'btn-gold'}`}
                  >
                    <Navigation size={14} />
                    {gpsActive ? 'Live Lucknow GPS Active' : 'Share Live Arrival GPS'}
                  </button>
                  <a href={`tel:${delegate.liaisonPhone}`} className="btn-ghost w-full">
                    <Phone size={14} /> Call Liaison ({delegate.liaisonPhone})
                  </a>
                </div>
              </div>
            </section>

            {/* Open Help Alerts Summary if any */}
            {openHelpCount > 0 && (
              <section className="rounded-sharp border border-red-300 bg-red-50 p-4">
                <div className="label text-red-800">Active Help / Medical Requests ({openHelpCount})</div>
                <div className="mt-2 space-y-2">
                  {helpAlerts
                    .filter((h) => h.status !== 'RESOLVED')
                    .map((h) => (
                      <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 rounded bg-white p-3 text-[13px]">
                        <div>
                          <strong className="text-red-800">{h.category.replace('_', ' ')}</strong> · {h.message}
                          <div className="text-[11.5px] text-muted">Assigned: {h.assignedResponder}</div>
                        </div>
                        <span className="rounded-sharp bg-navy px-2.5 py-1 text-[11px] font-bold text-white">
                          {h.status}
                        </span>
                      </div>
                    ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* TAB 2: FLIGHTS & UNIVERSITY TEAM */}
        {activeTab === 'travel' && (
          <section className="grid gap-6 lg:grid-cols-12">
            {/* Flight & Return Travel */}
            <div className="iul-card p-6 lg:col-span-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="label text-gold">Travel Itinerary</div>
                  <h2 className="mt-1 font-serif text-[24px] text-navy">Arrival &amp; Return Schedule</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setEditTravel((v) => !v)}
                  className="text-[12.5px] font-semibold text-navy underline"
                >
                  {editTravel ? 'Cancel' : 'Edit Schedule'}
                </button>
              </div>

              {!editTravel ? (
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-sharp border border-[var(--hair)] bg-white p-4">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-gold">
                      <Plane size={13} /> Arrival
                    </div>
                    <div className="mt-2 font-semibold text-navy">{delegate.travel.arrivalCode}</div>
                    <div className="mt-0.5 text-[12.5px] text-muted">{delegate.travel.arrivalPoint}</div>
                    <div className="mt-2 text-[12.5px] font-semibold text-ink">{delegate.travel.arrivalTime}</div>
                  </div>
                  <div className="rounded-sharp border border-[var(--hair)] bg-white p-4">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-navy">
                      <Plane size={13} /> Return Departure
                    </div>
                    <div className="mt-2 font-semibold text-navy">{delegate.travel.departureCode}</div>
                    <div className="mt-0.5 text-[12.5px] text-muted">{delegate.travel.departurePoint}</div>
                    <div className="mt-2 text-[12.5px] font-semibold text-ink">{delegate.travel.departureTime}</div>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSaveTravel} className="mt-5 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select
                      value={travelDraft.arrivalMode}
                      onChange={(e) => setTravelDraft({ ...travelDraft, arrivalMode: e.target.value })}
                      className="iul-input"
                    >
                      <option value="FLIGHT">Mode: By Air (Flight)</option>
                      <option value="TRAIN">Mode: By Rail (Train)</option>
                      <option value="ROAD">Mode: By Road (Own / Official Car)</option>
                    </select>
                    <input
                      value={travelDraft.arrivalCode}
                      onChange={(e) => setTravelDraft({ ...travelDraft, arrivalCode: e.target.value })}
                      placeholder="Flight / Train No. (or Own Car No.)"
                      className="iul-input"
                    />
                    <input
                      value={travelDraft.arrivalPoint}
                      onChange={(e) => setTravelDraft({ ...travelDraft, arrivalPoint: e.target.value })}
                      placeholder="Arrival Airport / Station"
                      className="iul-input"
                    />
                    <input
                      value={travelDraft.arrivalTime}
                      onChange={(e) => setTravelDraft({ ...travelDraft, arrivalTime: e.target.value })}
                      placeholder="Arrival Date & Time"
                      className="iul-input"
                    />
                    <input
                      value={travelDraft.departureCode}
                      onChange={(e) => setTravelDraft({ ...travelDraft, departureCode: e.target.value })}
                      placeholder="Return Flight / Train"
                      className="iul-input"
                    />
                    <input
                      value={travelDraft.departureTime}
                      onChange={(e) => setTravelDraft({ ...travelDraft, departureTime: e.target.value })}
                      placeholder="Return Departure Date & Time"
                      className="iul-input"
                    />
                  </div>

                  {/* Accompanying Spouse / Guests Editor */}
                  <div className="rounded-sharp border border-[var(--hair)] bg-white p-3.5">
                    <div className="label text-gold">Spouse / Accompanying Guests</div>
                    {companionsDraft.length > 0 && (
                      <div className="mt-2 space-y-1.5">
                        {companionsDraft.map((c, idx) => (
                          <div key={idx} className="flex items-center justify-between rounded bg-paper px-3 py-1.5 text-[12.5px]">
                            <span>
                              <strong>{c.name}</strong> ({c.relation} · {c.roomPreference.replace('_', ' ')})
                            </span>
                            <button
                              type="button"
                              onClick={() => setCompanionsDraft(companionsDraft.filter((_, i) => i !== idx))}
                              className="text-[11px] font-semibold text-red-600"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                      <input
                        placeholder="Companion Name"
                        value={newCompanion.name}
                        onChange={(e) => setNewCompanion({ ...newCompanion, name: e.target.value })}
                        className="iul-input py-1.5 text-[12.5px]"
                      />
                      <select
                        value={newCompanion.relation}
                        onChange={(e) => setNewCompanion({ ...newCompanion, relation: e.target.value })}
                        className="iul-input py-1.5 text-[12.5px]"
                      >
                        <option value="SPOUSE">Spouse</option>
                        <option value="PA_OFFICER">PA / Officer</option>
                        <option value="SECURITY">Security / PSO</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          if (!newCompanion.name.trim()) return;
                          setCompanionsDraft([...companionsDraft, { ...newCompanion }]);
                          setNewCompanion({ name: '', relation: 'SPOUSE', phone: '', roomPreference: 'SHARED_SUITE' });
                        }}
                        className="rounded-sharp border border-navy px-3 py-1.5 text-[11.5px] font-semibold text-navy"
                      >
                        + Add Companion
                      </button>
                    </div>
                  </div>

                  <button type="submit" className="btn-primary">
                    Save &amp; Sync with Transport Desk
                  </button>
                </form>
              )}
            </div>

            {/* Institution Team Co-Pilot */}
            <div className="iul-card p-6 lg:col-span-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="label text-gold">University Workspace</div>
                  <h2 className="mt-1 font-serif text-[24px] text-navy">Your Institution Team</h2>
                </div>
                <Users size={18} className="text-navy" />
              </div>
              <p className="mt-1 text-[13px] text-muted">
                Share Team Code <strong className="text-navy">{institution?.institutionCode}</strong> so your PA,
                Registrar, or Protocol Officer can log in and manage updates for {delegate.universityName}.
              </p>

              <div className="mt-4 space-y-2.5">
                {team.length === 0 ? (
                  <div className="rounded-sharp border border-dashed border-[var(--hair)] bg-white p-4 text-[13px] text-muted">
                    No university team members have joined yet.
                  </div>
                ) : (
                  team.map((m) => (
                    <div
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-sharp border border-[var(--hair)] bg-white px-4 py-3 text-[13px]"
                    >
                      <div>
                        <div className="font-semibold text-navy">{m.name}</div>
                        <div className="text-[12px] text-muted">
                          {m.designation} · {m.email}
                        </div>
                      </div>
                      {m.status === 'PENDING_APPROVAL' ? (
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleTeamApprove(m.id, 'APPROVED')}
                            className="rounded-sharp bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTeamApprove(m.id, 'REJECTED')}
                            className="rounded-sharp bg-red-600 px-3 py-1 text-[11px] font-semibold text-white"
                          >
                            Deny
                          </button>
                        </div>
                      ) : (
                        <span className="rounded-sharp bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          {m.status}
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: SECURITY, PROTOCOL & HOSPITALITY PREFERENCES */}
        {activeTab === 'preferences' && (
          <section className="iul-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hair)] pb-4">
              <div>
                <div className="label text-gold">Post-Registration Setup</div>
                <h2 className="mt-1 font-serif text-[24px] text-navy">
                  Security Protocol, Dietary &amp; VIP Lounge Preferences
                </h2>
                <p className="mt-1 text-[13px] text-muted">
                  Tell us your escort/security protocol and refreshment or seating needs so Integral University arranges
                  everything seamlessly.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditLounge((v) => !v)}
                className="btn-ghost px-4 py-2 text-[11.5px]"
              >
                {editLounge ? 'View Summary' : 'Edit All Preferences'}
              </button>
            </div>

            {!editLounge ? (
              <div className="mt-5 grid gap-4 md:grid-cols-3">
                <div className="rounded-sharp border border-[var(--hair)] bg-white p-4">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-gold">
                    <Shield size={13} /> Security &amp; Escort
                  </div>
                  <div className="mt-2 text-[15px] font-semibold text-navy">
                    {SECURITY_TIER_LABEL[delegate.security.tier]}
                  </div>
                  {delegate.security.psoName && (
                    <div className="mt-1 text-[12.5px] text-ink">
                      PSO: {delegate.security.psoName} ({delegate.security.psoPhone})
                    </div>
                  )}
                  {delegate.security.escortVehicleNo && (
                    <div className="text-[12px] text-muted">Escort Car: {delegate.security.escortVehicleNo}</div>
                  )}
                  {delegate.security.restrictedPrivacy && (
                    <span className="mt-2 inline-block rounded-sharp bg-emerald-100 px-2 py-0.5 text-[10.5px] font-bold text-emerald-800">
                      Need-to-Know Privacy ON
                    </span>
                  )}
                </div>

                <div className="rounded-sharp border border-[var(--hair)] bg-white p-4">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-gold">
                    <Coffee size={13} /> Food, Sugar &amp; Beverage
                  </div>
                  <div className="mt-2 text-[15px] font-semibold text-navy">
                    {delegate.dietaryNotes} · {delegate.sugarPreference || 'Regular Sugar'}
                  </div>
                  <div className="mt-1 text-[13px] text-muted">Beverage: {delegate.loungeMemory.beveragePreference}</div>
                </div>

                <div className="rounded-sharp border border-[var(--hair)] bg-white p-4">
                  <div className="text-[11px] font-bold uppercase text-gold">Medical, Mobility &amp; Newspaper</div>
                  <div className="mt-2 text-[14px] font-semibold text-navy">{delegate.loungeMemory.mobilityAccess}</div>
                  <div className="mt-1 text-[12.5px] text-ink">
                    Medical / Notes: {delegate.medicalNotes || 'None reported'}
                  </div>
                  <div className="mt-1 text-[12.5px] text-muted">
                    Newspaper: {delegate.loungeMemory.newspaperPreference}
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveLounge} className="mt-5 space-y-5">
                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11.5px] font-semibold uppercase text-navy">
                      Security Protocol Level
                    </label>
                    <select
                      value={securityDraft.tier}
                      onChange={(e) => setSecurityDraft({ ...securityDraft, tier: e.target.value as SecurityTier })}
                      className="iul-input"
                    >
                      <option value="STANDARD_VIP">Standard VIP Protocol</option>
                      <option value="PSO_ACCOMPANYING">Accompanied by PSO</option>
                      <option value="STATE_POLICE_ESCORT">State Police / Pilot Escort</option>
                      <option value="ZY_CATEGORY">Z / Y-Category Protocol</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px] font-semibold uppercase text-navy">
                      Food Preference (Veg / Non-Veg)
                    </label>
                    <select
                      value={dietaryDraft}
                      onChange={(e) => setDietaryDraft(e.target.value)}
                      className="iul-input"
                    >
                      <option value="Vegetarian">Vegetarian</option>
                      <option value="Non-Vegetarian">Non-Vegetarian</option>
                      <option value="Eggetarian">Eggetarian</option>
                      <option value="Sattvic">Jain / Sattvic</option>
                      <option value="No Onion / No Garlic">No Onion / No Garlic</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px] font-semibold uppercase text-navy">
                      Sugar Preference
                    </label>
                    <select
                      value={sugarDraft}
                      onChange={(e) => setSugarDraft(e.target.value)}
                      className="iul-input"
                    >
                      <option value="Regular Sugar">Regular Sugar</option>
                      <option value="Sugar-Free">Sugar-Free (Diabetic Friendly)</option>
                      <option value="Low Sugar">Low Sugar</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11.5px] font-semibold uppercase text-navy">
                    Medical Issues, Allergies or Special Requirements
                  </label>
                  <textarea
                    rows={2}
                    value={medicalDraft}
                    onChange={(e) => setMedicalDraft(e.target.value)}
                    placeholder="e.g. Diabetic meal timing, nut/dairy allergy, blood pressure care, wheelchair/lift access"
                    className="iul-input"
                  />
                </div>

                {securityDraft.tier !== 'STANDARD_VIP' && (
                  <div className="grid gap-3 rounded-sharp border border-[var(--hair)] bg-white p-4 md:grid-cols-2">
                    <input
                      value={securityDraft.psoName}
                      onChange={(e) => setSecurityDraft({ ...securityDraft, psoName: e.target.value })}
                      placeholder="PSO Officer Name"
                      className="iul-input"
                    />
                    <input
                      value={securityDraft.psoPhone}
                      onChange={(e) => setSecurityDraft({ ...securityDraft, psoPhone: e.target.value })}
                      placeholder="PSO Mobile Phone"
                      className="iul-input"
                    />
                    <input
                      value={securityDraft.escortVehicleNo}
                      onChange={(e) => setSecurityDraft({ ...securityDraft, escortVehicleNo: e.target.value })}
                      placeholder="Escort / Pilot Vehicle Number"
                      className="iul-input"
                    />
                    <input
                      value={securityDraft.policeLiaisonContact}
                      onChange={(e) => setSecurityDraft({ ...securityDraft, policeLiaisonContact: e.target.value })}
                      placeholder="District Admin / Police Liaison Contact"
                      className="iul-input"
                    />
                    <label className="flex items-center gap-2 text-[13px] font-semibold text-navy md:col-span-2">
                      <input
                        type="checkbox"
                        checked={securityDraft.restrictedPrivacy}
                        onChange={(e) => setSecurityDraft({ ...securityDraft, restrictedPrivacy: e.target.checked })}
                      />
                      Enable Need-to-Know Privacy (Hide room number &amp; live GPS from general staff and peer lists)
                    </label>
                  </div>
                )}

                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11.5px] font-semibold uppercase text-navy">
                      Preferred Tea / Coffee
                    </label>
                    <input
                      value={loungeDraft.beveragePreference}
                      onChange={(e) => setLoungeDraft({ ...loungeDraft, beveragePreference: e.target.value })}
                      placeholder="e.g., Masala Tea, Kahwa, Black Coffee"
                      className="iul-input"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px] font-semibold uppercase text-navy">
                      Seating &amp; Mobility Access
                    </label>
                    <select
                      value={loungeDraft.mobilityAccess}
                      onChange={(e) => setLoungeDraft({ ...loungeDraft, mobilityAccess: e.target.value })}
                      className="iul-input"
                    >
                      <option value="Standard">Standard Seating</option>
                      <option value="Front-Row Ground-Floor Seating">Front-Row Ground-Floor Seating</option>
                      <option value="Wheelchair / Lift-Access Priority">Wheelchair / Lift-Access Priority</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px] font-semibold uppercase text-navy">
                      Morning Newspaper
                    </label>
                    <input
                      value={loungeDraft.newspaperPreference}
                      onChange={(e) => setLoungeDraft({ ...loungeDraft, newspaperPreference: e.target.value })}
                      placeholder="e.g., The Times of India, Hindustan Times"
                      className="iul-input"
                    />
                  </div>
                </div>

                <button type="submit" className="btn-primary">
                  Save Security &amp; Hospitality Preferences
                </button>
              </form>
            )}
          </section>
        )}

        {/* TAB 4: LIVE EVENT PULSE, SILENT PA & OFFLINE BRIEFCASE */}
        {activeTab === 'event' && (
          <section className="grid gap-6 lg:grid-cols-12">
            {/* Live Event Pulse + Silent PA */}
            <div className="space-y-6 lg:col-span-7">
              <div className="iul-card p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="label text-gold">Real-Time Updates</div>
                    <h2 className="mt-1 font-serif text-[22px] text-navy">Live Event Pulse &amp; Announcements</h2>
                  </div>
                  <Bell size={18} className="text-navy" />
                </div>
                <div className="mt-4 space-y-3">
                  {announcements.map((a) => (
                    <div
                      key={a.id}
                      className={`rounded-sharp border p-3.5 ${
                        a.priority === 'URGENT'
                          ? 'border-red-300 bg-red-50'
                          : a.priority === 'IMPORTANT'
                          ? 'border-gold/50 bg-white'
                          : 'border-[var(--hair)] bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-navy">{a.title}</span>
                        <span className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-gold">
                          {a.priority}
                        </span>
                      </div>
                      <p className="mt-1 text-[13px] leading-relaxed text-ink">{a.message}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="iul-card p-6">
                <div className="label text-gold">Silent PA &amp; Escort Mode</div>
                <h3 className="mt-1 font-serif text-[20px] text-navy">Quiet Requests During Sessions</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {SILENT_PA_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => sendSilentPaRequest(preset)}
                      className="rounded-sharp border border-[var(--hair)] bg-white px-3 py-1.5 text-[12px] font-medium text-navy hover:border-navy"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <input
                    value={silentNote}
                    onChange={(e) => setSilentNote(e.target.value)}
                    placeholder="Custom silent request for your LO..."
                    className="iul-input"
                  />
                  <button type="button" onClick={() => sendSilentPaRequest(silentNote)} className="btn-primary px-4">
                    <Send size={14} />
                  </button>
                </div>
                {silentRequests.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    {silentRequests.slice(0, 3).map((r) => (
                      <div key={r.id} className="flex items-center justify-between rounded bg-white px-3 py-2 text-[12px]">
                        <span>{r.actionText}</span>
                        <span className="font-bold text-navy">{r.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Offline Session Briefcase */}
            <div className="iul-card h-fit p-6 lg:col-span-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="label text-gold">Offline Documents Vault</div>
                  <h2 className="mt-1 font-serif text-[22px] text-navy">Session Briefcase</h2>
                </div>
                <BookOpen size={18} className="text-navy" />
              </div>
              <div className="mt-4 space-y-3">
                {briefcaseDocs.map((doc) => {
                  const isSaved = offlineSavedIds.includes(doc.id);
                  return (
                    <div key={doc.id} className="rounded-sharp border border-[var(--hair)] bg-white p-3.5">
                      <div className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-gold">
                        {doc.category} · {doc.updatedLabel}
                      </div>
                      <h4 className="mt-1 font-semibold text-navy">{doc.title}</h4>
                      <p className="mt-1 text-[12px] text-muted">{doc.summary}</p>
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveDoc(doc)}
                          className="rounded-sharp bg-navy px-3 py-1.5 text-[11px] font-semibold text-white"
                        >
                          Read Brief
                        </button>
                        <button
                          type="button"
                          onClick={() => saveBriefcaseOffline(doc)}
                          className={`inline-flex items-center gap-1 rounded-sharp border px-2.5 py-1.5 text-[11px] font-semibold ${
                            isSaved
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                              : 'border-[var(--hair)] text-navy'
                          }`}
                        >
                          <Download size={12} /> {isSaved ? 'Saved Offline ✓' : 'Save Offline'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* TAB 5: PRESS PHOTO DROP & FELLOW ATTENDING VCs */}
        {activeTab === 'community' && (
          <section className="grid gap-6 lg:grid-cols-12">
            {/* Press Photos */}
            <div className="iul-card p-6 lg:col-span-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="label text-gold">Official Media Desk</div>
                  <h2 className="mt-1 font-serif text-[22px] text-navy">University Press Photo Drop</h2>
                </div>
                <Camera size={18} className="text-navy" />
              </div>
              <div className="mt-4 space-y-3">
                {pressPhotos.length === 0 ? (
                  <div className="rounded-sharp border border-dashed border-[var(--hair)] bg-white p-5 text-[13px] text-muted">
                    Photos from your arrival and sessions will appear here automatically with a shareable press link
                    for your university PRO.
                  </div>
                ) : (
                  pressPhotos.map((p) => (
                    <div key={p.id} className="overflow-hidden rounded-sharp border border-[var(--hair)] bg-white">
                      <img src={p.imageUrl} alt={p.title} className="h-44 w-full object-cover" />
                      <div className="p-4">
                        <div className="font-semibold text-navy">{p.title}</div>
                        <p className="mt-0.5 text-[12.5px] text-muted">{p.caption}</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Link
                            href={`/press/${p.pressToken}`}
                            className="rounded-sharp bg-navy px-3 py-1.5 text-[11px] font-semibold text-white"
                          >
                            Open Press Page
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(`${window.location.origin}/press/${p.pressToken}`);
                              showNotice('Copied 1-Tap University Press Photo Link!');
                            }}
                            className="inline-flex items-center gap-1 rounded-sharp border border-[var(--hair)] px-2.5 py-1.5 text-[11px] font-semibold text-navy"
                          >
                            <Copy size={12} /> Copy Press Link
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Fellow Attending VCs */}
            <div className="iul-card p-6 lg:col-span-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="label text-gold">Chancellors&rsquo; Circle</div>
                  <h2 className="mt-1 font-serif text-[22px] text-navy">Fellow Attending VCs</h2>
                </div>
                <Building2 size={18} className="text-navy" />
              </div>
              <div className="mt-4 space-y-2.5">
                {peers.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 rounded-sharp border border-[var(--hair)] bg-white p-3"
                  >
                    <DelegateAvatar
                      name={p.vcName}
                      photoUrl={p.photoUrl}
                      className="h-12 w-12"
                      textClassName="text-[14px]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14px] font-semibold text-navy">{p.vcName}</div>
                      <div className="truncate text-[12px] text-muted">
                        {p.universityName} · {p.state}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Floating City-Wide Help Button */}
      <button
        type="button"
        onClick={() => setShowHelpModal(true)}
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-sharp border border-red-300 bg-red-600 px-4 py-3 text-[12px] font-bold uppercase tracking-[0.08em] text-white shadow-[0_12px_30px_rgba(220,38,38,0.4)] hover:bg-red-700"
      >
        <AlertTriangle size={16} /> Help / Medical Support
      </button>

      {/* Briefcase Document Reader Modal */}
      {activeDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-deep/80 p-4">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-sharp border border-gold bg-card p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[var(--hair)] pb-3">
              <div>
                <div className="label text-gold">{activeDoc.category}</div>
                <h3 className="mt-1 font-serif text-[22px] text-navy">{activeDoc.title}</h3>
              </div>
              <button type="button" onClick={() => setActiveDoc(null)}>
                <X size={20} />
              </button>
            </div>
            <pre className="mt-4 whitespace-pre-wrap font-sans text-[13.5px] leading-relaxed text-ink">
              {activeDoc.content}
            </pre>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => saveBriefcaseOffline(activeDoc)} className="btn-gold">
                <Download size={14} /> Save Offline
              </button>
              <button type="button" onClick={() => setActiveDoc(null)} className="btn-primary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Personal & University Profile Modal */}
      {showEditProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-deep/80 p-4">
          <form
            onSubmit={handleSaveProfile}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-sharp border border-gold bg-card p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--hair)] pb-3">
              <div>
                <div className="label text-gold">Update Your Information</div>
                <h3 className="mt-0.5 font-serif text-[22px] text-navy">Edit Delegate Profile</h3>
              </div>
              <button type="button" onClick={() => setShowEditProfile(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2 flex items-center gap-4">
                <DelegateAvatar
                  name={profileDraft.vcName || 'VC'}
                  photoUrl={profileDraft.photoUrl}
                  className="h-16 w-16"
                />
                <label className="flex-1 cursor-pointer rounded-sharp border border-dashed border-[var(--hair)] bg-white px-3.5 py-2.5 text-[12.5px] font-medium text-navy hover:border-navy">
                  Change Portrait Photo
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
                          setProfileDraft((prev) => ({ ...prev, photoUrl: reader.result as string }));
                        }
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-muted">Full Name</label>
                <input
                  required
                  value={profileDraft.vcName}
                  onChange={(e) => setProfileDraft({ ...profileDraft, vcName: e.target.value })}
                  className="iul-input mt-1"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-muted">Designation</label>
                <input
                  required
                  value={profileDraft.designation}
                  onChange={(e) => setProfileDraft({ ...profileDraft, designation: e.target.value })}
                  className="iul-input mt-1"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-muted">University / Institution</label>
                <input
                  required
                  value={profileDraft.universityName}
                  onChange={(e) => setProfileDraft({ ...profileDraft, universityName: e.target.value })}
                  className="iul-input mt-1"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-muted">State</label>
                <input
                  value={profileDraft.state}
                  onChange={(e) => setProfileDraft({ ...profileDraft, state: e.target.value })}
                  className="iul-input mt-1"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-muted">Official Email</label>
                <input
                  required
                  type="email"
                  value={profileDraft.email}
                  onChange={(e) => setProfileDraft({ ...profileDraft, email: e.target.value })}
                  className="iul-input mt-1"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-muted">Mobile Number</label>
                <input
                  required
                  value={profileDraft.phone}
                  onChange={(e) => setProfileDraft({ ...profileDraft, phone: e.target.value })}
                  className="iul-input mt-1"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setShowEditProfile(false)} className="btn-ghost">
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Save Profile Updates
              </button>
            </div>
          </form>
        </div>
      )}

      {/* VIP QR Pass Modal */}
      {showQr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-deep/80 p-4">
          <div className="w-full max-w-sm rounded-sharp border border-gold bg-card p-6 text-center shadow-2xl">
            <div className="flex justify-between">
              <span className="label text-gold">Official VIP Delegate Pass</span>
              <button type="button" onClick={() => setShowQr(false)}>
                <X size={18} />
              </button>
            </div>
            <h3 className="mt-3 font-serif text-[24px] text-navy">{delegate.vcName}</h3>
            <p className="text-[13px] text-muted">{delegate.universityName}</p>
            <div className="mx-auto mt-5 flex h-44 w-44 flex-col items-center justify-center rounded-sharp border-2 border-navy bg-white p-3">
              <QrCode size={120} className="text-navy" />
            </div>
            <div className="mt-3 font-mono text-[13px] font-bold tracking-wider text-navy">{delegate.qrToken}</div>
            <p className="mt-2 text-[11.5px] text-muted">
              Scan at LKO Airport Reception Desk, Hotel Check-In, or Integral University Central Auditorium.
            </p>
          </div>
        </div>
      )}

      {/* City-Wide Personal Help & Medical Support Modal */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-deep/80 p-4">
          <div className="w-full max-w-lg rounded-sharp border border-red-300 bg-card p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <div className="label text-red-700">24×7 Across-Lucknow Response</div>
                <h3 className="mt-1 font-serif text-[24px] text-navy">Personal Help &amp; Medical Support</h3>
              </div>
              <button type="button" onClick={() => setShowHelpModal(false)}>
                <X size={20} />
              </button>
            </div>
            <p className="mt-1 text-[13px] text-muted">
              Wherever you are in Lucknow, your live GPS location and request go immediately to Integral University&rsquo;s
              Hospitality &amp; IIMSR 1,100-Bed Medical Response Desk.
            </p>

            <form onSubmit={handleSubmitHelp} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-navy">
                  Type of Assistance Needed
                </label>
                <div className="grid gap-2">
                  {HELP_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setHelpForm({ ...helpForm, category: cat.id })}
                      className={`flex items-center justify-between rounded-sharp border px-3.5 py-2.5 text-left text-[13px] font-medium transition ${
                        helpForm.category === cat.id
                          ? cat.urgent
                            ? 'border-red-600 bg-red-50 text-red-900'
                            : 'border-navy bg-navy text-white'
                          : 'border-[var(--hair)] bg-white text-ink'
                      }`}
                    >
                      <span>{cat.label}</span>
                      {cat.urgent && <HeartPulse size={15} />}
                    </button>
                  ))}
                </div>
              </div>

              <input
                placeholder="Landmark / Area in Lucknow (auto-attaches GPS)"
                value={helpForm.areaLabel}
                onChange={(e) => setHelpForm({ ...helpForm, areaLabel: e.target.value })}
                className="iul-input"
              />
              <textarea
                required
                rows={3}
                placeholder="Briefly describe what you need (e.g., doctor visit, medicine, cab support, escort)..."
                value={helpForm.message}
                onChange={(e) => setHelpForm({ ...helpForm, message: e.target.value })}
                className="iul-input"
              />
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-sharp bg-red-600 px-5 py-3 text-[12px] font-bold uppercase tracking-[0.08em] text-white hover:bg-red-700"
              >
                <Send size={15} /> Send Immediate Alert with Live GPS
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function GuestPwaPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-paper p-8 text-center text-muted">Loading Delegate Portal...</div>}>
      <GuestPwaInner />
    </Suspense>
  );
}
