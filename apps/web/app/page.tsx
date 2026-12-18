'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  KeyRound,
  LogIn,
  UserPlus,
  Users,
} from 'lucide-react';
import PortalNavbar from '@/components/PortalNavbar';
import DelegateAvatar from '@/components/DelegateAvatar';
import { apiFetch, subscribeLiveUpdates } from '@/lib/api';
import { Institution, JOURNEY_LABEL, JourneyStatus } from '@/lib/types';

interface PublicAttendee {
  id: string;
  vcName: string;
  designation: string;
  universityName: string;
  state: string;
  photoUrl: string;
  vipTier: string;
  journeyStatus: JourneyStatus;
  isSubstitute?: boolean;
  substitutedForName?: string;
}

export default function HomePortalPage() {
  const router = useRouter();
  const [tab, setTab] = useState<'vc' | 'team' | 'login'>('vc');
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [attendees, setAttendees] = useState<PublicAttendee[]>([]);
  const [autoPublish, setAutoPublish] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Clean VC Self-registration form (Security & Lounge preferences are asked AFTER registration inside Guest PWA)
  const [vcForm, setVcForm] = useState({
    vcName: '',
    universityName: '',
    state: 'Uttar Pradesh',
    designation: 'Vice Chancellor',
    email: '',
    phone: '',
    password: '',
    photoUrl: '',
    arrivalCode: '',
    spouseName: '',
  });

  // Team onboarding form
  const [teamMode, setTeamMode] = useState<'code' | 'dropdown'>('code');
  const [teamForm, setTeamForm] = useState({
    institutionCode: 'IUL-AMU-2027',
    institutionId: '',
    name: '',
    designation: 'PA / Registrar Representative',
    email: '',
    phone: '',
    password: '',
  });

  // Login form
  const [loginForm, setLoginForm] = useState({ email: 'vc@amu.ac.in', password: '' });

  const loadPublic = async () => {
    try {
      const [pub, instData] = await Promise.all([
        apiFetch<{ attendees: PublicAttendee[]; autoPublishWebsite: boolean }>('/public/attendees'),
        apiFetch<{ institutions: Institution[] }>('/public/institutions'),
      ]);
      setAttendees(pub.attendees);
      setAutoPublish(pub.autoPublishWebsite);
      setInstitutions(instData.institutions);
      if (instData.institutions.length && !teamForm.institutionId) {
        setTeamForm((f) => ({ ...f, institutionId: instData.institutions[0].id }));
      }
    } catch {
      // API may still be starting
    }
  };

  useEffect(() => {
    loadPublic();
    return subscribeLiveUpdates(() => {
      loadPublic();
    });
  }, []);

  const handleVcRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await apiFetch<{ delegate: { id: string; magicToken: string }; institutionCode: string }>(
        '/auth/register/vc',
        { method: 'POST', body: JSON.stringify(vcForm) }
      );
      localStorage.setItem('vc_portal_delegate_id', res.delegate.id);
      localStorage.setItem('vc_portal_role', 'VC');
      router.push(`/guest?id=${res.delegate.id}&newCode=${encodeURIComponent(res.institutionCode)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  const handleTeamRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const payload =
        teamMode === 'code'
          ? {
              institutionCode: teamForm.institutionCode,
              name: teamForm.name,
              designation: teamForm.designation,
              email: teamForm.email,
              phone: teamForm.phone,
              password: teamForm.password || 'demo123',
            }
          : {
              institutionId: teamForm.institutionId,
              name: teamForm.name,
              designation: teamForm.designation,
              email: teamForm.email,
              phone: teamForm.phone,
              password: teamForm.password || 'demo123',
            };
      const res = await apiFetch<{ delegateId?: string; autoApproved: boolean; institution: Institution }>(
        '/auth/register/team',
        { method: 'POST', body: JSON.stringify(payload) }
      );
      if (res.autoApproved && res.delegateId) {
        localStorage.setItem('vc_portal_delegate_id', res.delegateId);
        localStorage.setItem('vc_portal_role', 'TEAM_MEMBER');
        router.push(`/guest?id=${res.delegateId}`);
      } else {
        setInfo(
          `Access request submitted for ${res.institution.name}. Once approved in the Admin Panel, you can sign in with ${teamForm.email}.`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Team registration failed');
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await apiFetch<{ role: string; delegateId?: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(loginForm),
      });
      if (res.role === 'ADMIN') {
        router.push('/admin');
        return;
      }
      if (res.delegateId) {
        localStorage.setItem('vc_portal_delegate_id', res.delegateId);
        localStorage.setItem('vc_portal_role', res.role);
        router.push(`/guest?id=${res.delegateId}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <PortalNavbar />

      {/* Hero Band matching main iul.ac.in / event styling */}
      <header className="relative overflow-hidden border-b border-white/10 bg-navy-deep text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-20"
          style={{ backgroundImage: "url('/assets/campus-main.jpg')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-navy-deep/95 via-navy/90 to-navy-deep/95" />

        <div className="relative z-10 mx-auto flex max-w-[900px] flex-col items-center gap-8 px-5 py-12 md:px-8 lg:py-14">
          {/* Centered Event Branding */}
          <div className="text-center">
            <div className="label text-gold-soft">AIU North Zone VC Meet 2026–27 · 16–17 March 2027</div>
            <h1 className="mt-3 font-serif text-[clamp(32px,4.5vw,54px)] font-normal leading-[1.03] tracking-[-0.01em] text-white">
              Delegate &amp; Hospitality Portal
            </h1>
            <div className="mt-5 flex flex-wrap justify-center gap-3 text-[12px] font-semibold uppercase tracking-[0.1em] text-gold-soft">
              <span className="rounded-sharp border border-gold/30 bg-white/5 px-3.5 py-2">16–17 March 2027</span>
            </div>
          </div>

          {/* Centered Registration / Institution Team / Login Card */}
          <div className="mx-auto w-full max-w-[620px]">
            <div className="rounded-sharp border border-[var(--hair)] bg-card p-6 text-left text-ink shadow-[0_24px_60px_rgba(6,20,44,0.45)] md:p-7">
              {/* Tabs */}
              <div className="grid grid-cols-3 gap-1.5 rounded-sharp bg-paper p-1">
                <button
                  type="button"
                  onClick={() => {
                    setTab('vc');
                    setError('');
                    setInfo('');
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-sharp px-2 py-2.5 text-[11.5px] font-semibold uppercase tracking-[0.06em] transition ${
                    tab === 'vc' ? 'bg-navy text-white' : 'text-muted hover:text-navy'
                  }`}
                >
                  <UserPlus size={14} /> VC Register
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('team');
                    setError('');
                    setInfo('');
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-sharp px-2 py-2.5 text-[11.5px] font-semibold uppercase tracking-[0.06em] transition ${
                    tab === 'team' ? 'bg-navy text-white' : 'text-muted hover:text-navy'
                  }`}
                >
                  <Users size={14} /> Team Join
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('login');
                    setError('');
                    setInfo('');
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-sharp px-2 py-2.5 text-[11.5px] font-semibold uppercase tracking-[0.06em] transition ${
                    tab === 'login' ? 'bg-navy text-white' : 'text-muted hover:text-navy'
                  }`}
                >
                  <LogIn size={14} /> Sign In
                </button>
              </div>

              {error && (
                <div className="mt-4 rounded-sharp border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
                  {error}
                </div>
              )}
              {info && (
                <div className="mt-4 rounded-sharp border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[13px] text-emerald-800">
                  {info}
                </div>
              )}

              {/* Tab 1: VC Self-Registration (Clean & Quick) */}
              {tab === 'vc' && (
                <form onSubmit={handleVcRegister} className="mt-5 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-[22px] text-navy">Vice Chancellor Registration</h2>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gold">
                      Instant PWA Access
                    </span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      required
                      placeholder="Hon'ble VC Full Name *"
                      value={vcForm.vcName}
                      onChange={(e) => setVcForm({ ...vcForm, vcName: e.target.value })}
                      className="iul-input"
                    />
                    <input
                      required
                      placeholder="University / Institution Name *"
                      value={vcForm.universityName}
                      onChange={(e) => setVcForm({ ...vcForm, universityName: e.target.value })}
                      className="iul-input"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      required
                      type="email"
                      placeholder="Official Email *"
                      value={vcForm.email}
                      onChange={(e) => setVcForm({ ...vcForm, email: e.target.value })}
                      className="iul-input"
                    />
                    <input
                      required
                      placeholder="Mobile Number *"
                      value={vcForm.phone}
                      onChange={(e) => setVcForm({ ...vcForm, phone: e.target.value })}
                      className="iul-input"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <input
                      placeholder="State (e.g., Delhi)"
                      value={vcForm.state}
                      onChange={(e) => setVcForm({ ...vcForm, state: e.target.value })}
                      className="iul-input"
                    />
                    <input
                      placeholder="Flight / Train No."
                      value={vcForm.arrivalCode}
                      onChange={(e) => setVcForm({ ...vcForm, arrivalCode: e.target.value })}
                      className="iul-input"
                    />
                    <input
                      placeholder="Spouse / Companion (Opt.)"
                      value={vcForm.spouseName}
                      onChange={(e) => setVcForm({ ...vcForm, spouseName: e.target.value })}
                      className="iul-input"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="password"
                      placeholder="Create Password (Optional for demo)"
                      value={vcForm.password}
                      onChange={(e) => setVcForm({ ...vcForm, password: e.target.value })}
                      className="iul-input"
                    />
                    <div className="flex items-center gap-3">
                      <DelegateAvatar
                        name={vcForm.vcName || 'VC'}
                        photoUrl={vcForm.photoUrl}
                        className="h-10 w-10"
                        textClassName="text-[13px]"
                      />
                      <label className="flex-1 cursor-pointer rounded-sharp border border-dashed border-[var(--hair)] bg-white px-3 py-2 text-[12px] text-navy hover:border-navy">
                        {vcForm.photoUrl ? 'Portrait Selected ✓ (Change)' : 'Upload Portrait Photo (Optional)'}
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
                                setVcForm((prev) => ({ ...prev, photoUrl: reader.result as string }));
                              }
                            };
                            reader.readAsDataURL(file);
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <button disabled={busy} className="btn-primary w-full py-3.5">
                    {busy ? 'Creating Your University Workspace...' : 'Register & Launch Guest PWA'}
                    <ArrowRight size={15} />
                  </button>
                </form>
              )}

              {/* Tab 2: Dual-Path University Team Onboarding */}
              {tab === 'team' && (
                <form onSubmit={handleTeamRegister} className="mt-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-serif text-[22px] text-navy">University Team Onboarding</h2>
                    <div className="flex gap-1 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setTeamMode('code')}
                        className={`rounded-sharp px-2.5 py-1 font-semibold ${
                          teamMode === 'code' ? 'bg-navy text-white' : 'bg-paper text-muted'
                        }`}
                      >
                        Institution Code
                      </button>
                      <button
                        type="button"
                        onClick={() => setTeamMode('dropdown')}
                        className={`rounded-sharp px-2.5 py-1 font-semibold ${
                          teamMode === 'dropdown' ? 'bg-navy text-white' : 'bg-paper text-muted'
                        }`}
                      >
                        Request by University
                      </button>
                    </div>
                  </div>

                  {teamMode === 'code' ? (
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                        VC&rsquo;s Institution Code (Instant Access · Demo: IUL-AMU-2027)
                      </label>
                      <div className="relative">
                        <KeyRound size={15} className="absolute left-3 top-3 text-gold" />
                        <input
                          required
                          value={teamForm.institutionCode}
                          onChange={(e) => setTeamForm({ ...teamForm, institutionCode: e.target.value })}
                          className="iul-input pl-9 uppercase"
                          placeholder="e.g. IUL-AMU-2027"
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                        Select Registered University (Admin / VC Approves)
                      </label>
                      <select
                        value={teamForm.institutionId}
                        onChange={(e) => setTeamForm({ ...teamForm, institutionId: e.target.value })}
                        className="iul-input"
                      >
                        {institutions.map((inst) => (
                          <option key={inst.id} value={inst.id}>
                            {inst.name} ({inst.state})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      required
                      placeholder="Team Member Full Name *"
                      value={teamForm.name}
                      onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })}
                      className="iul-input"
                    />
                    <input
                      required
                      placeholder="Designation (PA / Registrar / Officer) *"
                      value={teamForm.designation}
                      onChange={(e) => setTeamForm({ ...teamForm, designation: e.target.value })}
                      className="iul-input"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      required
                      type="email"
                      placeholder="Work Email *"
                      value={teamForm.email}
                      onChange={(e) => setTeamForm({ ...teamForm, email: e.target.value })}
                      className="iul-input"
                    />
                    <input
                      required
                      placeholder="Mobile Number *"
                      value={teamForm.phone}
                      onChange={(e) => setTeamForm({ ...teamForm, phone: e.target.value })}
                      className="iul-input"
                    />
                  </div>
                  <button disabled={busy} className="btn-primary w-full py-3.5">
                    {teamMode === 'code' ? 'Join University Workspace Instantly' : 'Send Access Request'}
                    <ArrowRight size={15} />
                  </button>
                </form>
              )}

              {/* Tab 3: Sign In */}
              {tab === 'login' && (
                <form onSubmit={handleLogin} className="mt-5 space-y-3.5">
                  <h2 className="font-serif text-[22px] text-navy">Sign In with Credentials</h2>
                  <p className="text-[12.5px] text-muted">
                    Demo accounts: <code className="text-navy">vc@amu.ac.in</code> (VC),{' '}
                    <code className="text-navy">ps.vc@amu.ac.in</code> (Team), or{' '}
                    <code className="text-navy">admin@iul.ac.in</code> (Admin). Password optional in prototype.
                  </p>
                  <input
                    required
                    type="email"
                    placeholder="Registered Email"
                    value={loginForm.email}
                    onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                    className="iul-input"
                  />
                  <input
                    type="password"
                    placeholder="Password (Optional for demo)"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    className="iul-input"
                  />
                  <button disabled={busy} className="btn-primary w-full py-3.5">
                    Sign In <ArrowRight size={15} />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Live Sync Preview: What the Main Website & Audience See */}
      <section className="mx-auto max-w-[1280px] px-5 py-12 md:px-8">
        <div className="flex flex-col items-center border-b border-[var(--hair)] pb-5 text-center">
          <div className="label text-gold">Live Sync With Main Website · Public Roster</div>
          <h2 className="mt-2 font-serif text-[clamp(26px,3.5vw,40px)] leading-tight text-navy">
            Attending Vice Chancellors &amp; Universities
          </h2>
          <p className="mt-1 text-[14px] text-muted">
            Pulled live from <code className="rounded bg-white px-1.5 py-0.5 text-navy">GET /api/v1/public/attendees</code>{' '}
            — currently in{' '}
            <span className="font-semibold text-navy">
              {autoPublish ? 'Auto-Publish Mode' : '1-Click Admin Approval Mode'}
            </span>
            .
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-sharp border border-[var(--hair)] bg-card px-4 py-2 text-[12px] font-semibold text-navy">
            <CheckCircle2 size={15} className="text-emerald-600" />
            {attendees.length} Verified Universities Live on Website
          </div>
        </div>

        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {attendees.map((att) => (
            <div key={att.id} className="iul-card overflow-hidden transition hover:border-navy/40">
              <div className="flex items-center gap-3.5 p-4">
                <DelegateAvatar name={att.vcName} photoUrl={att.photoUrl} className="h-16 w-16" />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-gold">
                    {att.vipTier.replace('_', ' ')}
                  </div>
                  <h3 className="truncate font-serif text-[17px] text-navy">{att.vcName}</h3>
                  <p className="truncate text-[12.5px] font-medium text-ink">{att.universityName}</p>
                  {att.isSubstitute && att.substitutedForName && (
                    <p className="truncate text-[10.5px] font-semibold text-navy">
                      Representing {att.substitutedForName}
                    </p>
                  )}
                  <p className="text-[11px] text-muted">{att.state}</p>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--hair)] bg-white px-4 py-2 text-[11px]">
                <span className="flex items-center gap-1 text-muted">
                  <Building2 size={12} /> {att.designation}
                </span>
                <span className="rounded-sharp bg-navy/5 px-2 py-0.5 font-semibold text-navy">
                  {JOURNEY_LABEL[att.journeyStatus]}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
