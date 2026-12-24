import express from 'express';
import cors from 'cors';
import { EventStore } from './store.js';
import { LANDMARKS } from './seed.js';
import { DelegateRecord, HelpAlert, PressPhoto, ProtocolSlot, SilentPaRequest, TeamMember } from './types.js';

const PORT = Number(process.env.PORT || 4000);
const app = express();
const store = new EventStore();

app.use(cors());
app.use(express.json({ limit: '8mb' }));

// Health check
app.get('/api/v1/health', (_req, res) => {
  res.json({ ok: true, service: 'aiu-vc-meet-api', time: new Date().toISOString() });
});

// Real-time Server-Sent Events (SSE) stream
app.get('/api/v1/events/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const send = (event: string, data: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  send('connected', { time: new Date().toISOString() });
  const unsub = store.subscribe(send);
  const keepAlive = setInterval(() => res.write(': ping\n\n'), 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    unsub();
  });
});

// Public endpoint consumed by main website (live attending VCs & universities)
app.get('/api/v1/public/attendees', (_req, res) => {
  const s = store.getState();
  const visible = s.delegates
    .filter((d) => s.settings.autoPublishWebsite || d.websiteApproved)
    .map((d) => ({
      id: d.id,
      vcName: d.vcName,
      designation: d.designation,
      universityName: d.universityName,
      state: d.state,
      photoUrl: d.photoUrl,
      vipTier: d.vipTier,
      journeyStatus: d.journeyStatus,
      isSubstitute: d.isSubstitute,
      substitutedForName: d.substitutedForName,
    }));
  res.json({
    eventName: s.settings.eventName,
    autoPublishWebsite: s.settings.autoPublishWebsite,
    count: visible.length,
    attendees: visible,
  });
});

// Public Press Photo Drop link
app.get('/api/v1/public/press/:token', (req, res) => {
  const s = store.getState();
  const photo = s.pressPhotos.find((p) => p.pressToken === req.params.token);
  if (!photo) return res.status(404).json({ error: 'Press photo not found' });
  const allForUniversity = s.pressPhotos.filter((p) => p.delegateId === photo.delegateId);
  res.json({ photo, gallery: allForUniversity, eventName: s.settings.eventName });
});

// Searchable list of registered institutions
app.get('/api/v1/public/institutions', (_req, res) => {
  const s = store.getState();
  res.json({ institutions: s.institutions, hotels: s.hotels });
});

// VC Self-Registration (includes Security Tier & VIP Lounge Preferences)
app.post('/api/v1/auth/register/vc', (req, res) => {
  const s = store.getState();
  const {
    vcName,
    universityName,
    state,
    designation = 'Vice Chancellor',
    email,
    phone,
    password = 'demo123',
    photoUrl = '',
    arrivalCode = '',
    arrivalPoint = "Chaudhary Charan Singh Int'l Airport (LKO)",
    arrivalTime = '15 Mar 2027 · 06:00 PM',
    departureCode = '',
    departureTime = '17 Mar 2027 · 07:30 PM',
    spouseName = '',
    dietaryNotes = 'Vegetarian',
    sugarPreference = 'Regular Sugar',
    medicalNotes = '',
    securityTier = 'STANDARD_VIP',
    psoName = '',
    psoPhone = '',
    psoIdNumber = '',
    escortVehicleNo = '',
    policeLiaisonContact = '',
    restrictedPrivacy = false,
    beveragePreference = 'Masala Tea',
    mobilityAccess = 'Standard',
    newspaperPreference = 'The Times of India',
  } = req.body ?? {};

  if (!vcName || !universityName || !email || !phone) {
    return res.status(400).json({ error: 'vcName, universityName, email, and phone are required' });
  }

  const instId = `inst-${Date.now()}`;
  const shortCode = `IUL-${universityName.replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase() || 'UNI'}-27`;
  s.institutions.push({
    id: instId,
    name: universityName,
    shortName: universityName.split(' ').slice(0, 3).join(' '),
    type: 'UNIVERSITY',
    city: state || 'India',
    state: state || 'North Zone',
    institutionCode: shortCode,
  });

  const slug = vcName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 14);
  const magicToken = `vc-${slug}-${Math.floor(100 + Math.random() * 900)}`;
  const newDelegate: DelegateRecord = {
    id: `del-${Date.now()}`,
    institutionId: instId,
    universityName,
    state: state || 'North Zone',
    vcName,
    designation,
    email,
    phone,
    password,
    photoUrl: photoUrl || '',
    magicToken,
    qrToken: `AIU-VC-${Math.floor(1000 + Math.random() * 9000)}`,
    vipTier: 'VICE_CHANCELLOR',
    websiteApproved: s.settings.autoPublishWebsite,
    journeyStatus: 'REGISTERED',
    consentGps: true,
    kitCollected: false,
    dietaryNotes,
    sugarPreference,
    medicalNotes,
    liaisonName: 'Prof. Mohd. Haris Siddiqui',
    liaisonPhone: '+91 94554 55786',
    isSubstitute: false,
    security: {
      tier: securityTier,
      psoName,
      psoPhone,
      psoIdNumber,
      escortVehicleNo,
      policeLiaisonContact,
      restrictedPrivacy: Boolean(restrictedPrivacy),
    },
    loungeMemory: {
      beveragePreference,
      mobilityAccess,
      newspaperPreference,
    },
    loChecklist: {
      cabDispatched: false,
      metAtGate: false,
      reachedHotel: false,
      kitGiven: false,
    },
    accompanyingGuests: spouseName
      ? [{ name: spouseName, relation: 'SPOUSE', phone, roomPreference: 'SHARED_SUITE' }]
      : [],
    travel: {
      arrivalMode: 'FLIGHT',
      arrivalCode: arrivalCode || 'Flight Details Pending',
      arrivalPoint,
      arrivalTime,
      departureCode: departureCode || 'Return Details Pending',
      departurePoint: arrivalPoint,
      departureTime,
    },
    cab: {
      carNumber: 'Pending Assignment',
      carModel: 'To be assigned by IUL Transport Desk',
      carColor: '-',
      driverName: 'Assigning Shortly',
      driverPhone: '+91 94554 55786',
      pickupPoint: arrivalPoint,
      pickupTime: arrivalTime,
      tripStatus: 'NOT_ASSIGNED',
    },
    hotel: {
      hotelId: 'hotel-taj',
      hotelName: 'Hotel Allocation Pending',
      hotelAddress: 'Lucknow Hospitality Desk will assign shortly',
      hotelPhone: '+91 94554 55786',
      roomNumber: 'TBD',
      roomType: 'VIP Suite',
      checkInStatus: 'PENDING',
    },
    createdAt: new Date().toISOString(),
  };

  s.delegates.unshift(newDelegate);
  s.announcements.unshift({
    id: `ann-${Date.now()}`,
    title: `New Registration · ${vcName}`,
    message: `${vcName} (${universityName}) has registered for the AIU North Zone VC Meet 2026–27.`,
    priority: 'NORMAL',
    target: 'ALL',
    createdAt: new Date().toISOString(),
  });
  store.commit('vc_registered');

  res.status(201).json({
    delegate: newDelegate,
    institutionCode: shortCode,
    role: 'VC',
  });
});

// Institution Team Registration
app.post('/api/v1/auth/register/team', (req, res) => {
  const s = store.getState();
  const { institutionId, institutionCode, name, designation, email, phone, password = 'demo123' } = req.body ?? {};
  if (!name || !email || !phone) {
    return res.status(400).json({ error: 'name, email, and phone are required' });
  }

  let institution = s.institutions.find((i) => i.id === institutionId);
  let autoApproved = false;
  if (institutionCode) {
    const byCode = s.institutions.find(
      (i) => i.institutionCode.toUpperCase() === String(institutionCode).trim().toUpperCase()
    );
    if (!byCode) {
      return res.status(404).json({ error: 'Invalid Institution Code. Try selecting your university instead.' });
    }
    institution = byCode;
    autoApproved = true;
  }

  if (!institution) {
    return res.status(400).json({ error: 'Please provide an Institution Code or choose a registered university.' });
  }

  const member: TeamMember = {
    id: `tm-${Date.now()}`,
    institutionId: institution.id,
    name,
    designation: designation || 'University Official',
    email,
    phone,
    password,
    status: autoApproved ? 'APPROVED' : 'PENDING_APPROVAL',
  };
  s.teamMembers.unshift(member);
  store.commit('team_registered');

  const delegate = s.delegates.find((d) => d.institutionId === institution!.id);
  res.status(201).json({
    member,
    institution,
    delegateId: delegate?.id,
    autoApproved,
  });
});

// Unified Login
app.post('/api/v1/auth/login', (req, res) => {
  const s = store.getState();
  const { email, password } = req.body ?? {};
  const normalized = String(email || '').trim().toLowerCase();

  if (normalized === 'admin@iul.ac.in') {
    return res.json({ role: 'ADMIN', name: 'Integral University Admin', email: 'admin@iul.ac.in' });
  }

  const vc = s.delegates.find(
    (d) => d.email.toLowerCase() === normalized && (!password || d.password === password)
  );
  if (vc) {
    return res.json({ role: 'VC', delegateId: vc.id, institutionId: vc.institutionId, name: vc.vcName });
  }

  const tm = s.teamMembers.find(
    (m) => m.email.toLowerCase() === normalized && (!password || m.password === password)
  );
  if (tm) {
    const vcForInst = s.delegates.find((d) => d.institutionId === tm.institutionId);
    return res.json({
      role: 'TEAM_MEMBER',
      member: tm,
      delegateId: vcForInst?.id,
      institutionId: tm.institutionId,
      name: tm.name,
    });
  }

  return res.status(401).json({ error: 'Invalid credentials. Try any demo account or self-register.' });
});

// 1-Tap Magic Link
app.get('/api/v1/auth/magic/:token', (req, res) => {
  const s = store.getState();
  const vc = s.delegates.find((d) => d.magicToken === req.params.token);
  if (!vc) {
    return res.status(404).json({ error: 'Magic link not found or expired' });
  }
  res.json({ role: 'VC', delegateId: vc.id, institutionId: vc.institutionId, name: vc.vcName });
});

// Guest Dashboard (enforces restrictedPrivacy on Peer list!)
app.get('/api/v1/guest/:delegateId/dashboard', (req, res) => {
  const s = store.getState();
  const delegate = s.delegates.find((d) => d.id === req.params.delegateId);
  if (!delegate) return res.status(404).json({ error: 'Delegate not found' });

  const institution = s.institutions.find((i) => i.id === delegate.institutionId);
  const team = s.teamMembers.filter((m) => m.institutionId === delegate.institutionId);
  const protocol = s.protocolSlots.filter((p) => p.delegateId === delegate.id);
  const helpAlerts = s.helpAlerts.filter((a) => a.delegateId === delegate.id);
  const silentRequests = s.silentRequests.filter((r) => r.delegateId === delegate.id);
  const pressPhotos = s.pressPhotos.filter((p) => p.delegateId === delegate.id);
  const announcements = s.announcements.filter(
    (a) => a.target === 'ALL' || a.target === 'VC_ONLY' || a.targetDelegateId === delegate.id
  );
  // Respect restrictedPrivacy when exposing peer list
  const peers = s.delegates
    .filter((d) => d.id !== delegate.id && !d.security.restrictedPrivacy && (s.settings.autoPublishWebsite || d.websiteApproved))
    .map((d) => ({
      id: d.id,
      vcName: d.vcName,
      universityName: d.universityName,
      state: d.state,
      photoUrl: d.photoUrl,
      journeyStatus: d.journeyStatus,
    }));

  res.json({
    delegate,
    institution,
    team,
    protocol,
    helpAlerts,
    silentRequests,
    pressPhotos,
    briefcaseDocs: s.briefcaseDocs,
    announcements,
    peers,
    landmarks: LANDMARKS,
  });
});

// Update guest profile, travel, companions, lounge memory, or security
app.put('/api/v1/guest/:delegateId/travel', (req, res) => {
  const s = store.getState();
  const delegate = s.delegates.find((d) => d.id === req.params.delegateId);
  if (!delegate) return res.status(404).json({ error: 'Delegate not found' });

  const profileFields = ['vcName', 'designation', 'universityName', 'state', 'email', 'phone', 'photoUrl'] as const;
  for (const field of profileFields) {
    if (req.body[field] !== undefined) {
      delegate[field] = req.body[field];
    }
  }
  const inst = s.institutions.find((i) => i.id === delegate.institutionId);
  if (inst) {
    if (req.body.universityName) inst.name = req.body.universityName;
    if (req.body.state) inst.state = req.body.state;
  }
  if (req.body.vcName) {
    for (const slot of s.protocolSlots) {
      if (slot.delegateId === delegate.id) slot.speakerName = delegate.vcName;
    }
  }

  if (req.body.travel) delegate.travel = { ...delegate.travel, ...req.body.travel };
  if (req.body.accompanyingGuests) delegate.accompanyingGuests = req.body.accompanyingGuests;
  if (req.body.dietaryNotes !== undefined) delegate.dietaryNotes = req.body.dietaryNotes;
  if (req.body.sugarPreference !== undefined) delegate.sugarPreference = req.body.sugarPreference;
  if (req.body.medicalNotes !== undefined) delegate.medicalNotes = req.body.medicalNotes;
  if (req.body.loungeMemory) delegate.loungeMemory = { ...delegate.loungeMemory, ...req.body.loungeMemory };
  if (req.body.security) delegate.security = { ...delegate.security, ...req.body.security };
  if (typeof req.body.consentGps === 'boolean') delegate.consentGps = req.body.consentGps;

  store.commit('guest_updated');
  res.json({ delegate });
});

// Silent PA / Escort Request during sessions
app.post('/api/v1/guest/:delegateId/silent-request', (req, res) => {
  const s = store.getState();
  const delegate = s.delegates.find((d) => d.id === req.params.delegateId);
  if (!delegate) return res.status(404).json({ error: 'Delegate not found' });

  const item: SilentPaRequest = {
    id: `pa-${Date.now()}`,
    delegateId: delegate.id,
    vcName: delegate.vcName,
    universityName: delegate.universityName,
    requestedBy: req.body?.requestedBy || `${delegate.universityName} Team / PA`,
    actionText: req.body?.actionText || 'Assistance requested outside auditorium',
    status: 'PENDING',
    createdAt: new Date().toISOString(),
  };
  s.silentRequests.unshift(item);
  store.commit('silent_pa_request');
  res.status(201).json({ request: item });
});

// Guest manual arrival / checkout actions
app.post('/api/v1/guest/:delegateId/arrival-action', (req, res) => {
  const s = store.getState();
  const delegate = s.delegates.find((d) => d.id === req.params.delegateId);
  if (!delegate) return res.status(404).json({ error: 'Delegate not found' });

  const { action } = req.body ?? {};
  if (action === 'MARK_REACHED_HOTEL') {
    const hotel = s.hotels.find((h) => h.id === delegate.hotel.hotelId);
    if (hotel) {
      store.applyLocationPing(delegate, hotel.lat, hotel.lng, 'GUEST_PWA');
    } else {
      delegate.journeyStatus = 'REACHED_HOTEL';
      delegate.hotel.checkInStatus = 'REACHED_HOTEL';
      delegate.hotel.reachedHotelAt = new Date().toISOString();
      delegate.loChecklist.reachedHotel = true;
      store.commit('manual_reached_hotel');
    }
  } else if (action === 'REQUEST_LUGGAGE_CHECKOUT') {
    delegate.hotel.luggagePickupRequested = true;
    delegate.journeyStatus = 'RETURN_EN_ROUTE';
    s.announcements.unshift({
      id: `ann-${Date.now()}`,
      title: `Checkout & Return Cab Alert · ${delegate.vcName}`,
      message: `Requested luggage pickup & return cab coordination at ${delegate.hotel.hotelName}.`,
      priority: 'IMPORTANT',
      target: 'ALL',
      createdAt: new Date().toISOString(),
    });
    store.commit('checkout_requested');
  }
  res.json({ delegate });
});

// Live GPS Ping + Geofencing Auto-Detection
app.post('/api/v1/tracking/ping', (req, res) => {
  const s = store.getState();
  const { delegateId, lat, lng, source = 'GUEST_PWA', areaLabel } = req.body ?? {};
  const delegate = s.delegates.find((d) => d.id === delegateId);
  if (!delegate) return res.status(404).json({ error: 'Delegate not found' });
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    return res.status(400).json({ error: 'Valid numeric lat and lng are required' });
  }
  const result = store.applyLocationPing(delegate, lat, lng, source, areaLabel);
  res.json(result);
});

// City-wide Personal Help & Medical Support Alert
app.post('/api/v1/help-alerts', (req, res) => {
  const s = store.getState();
  const { delegateId, category, message, lat, lng, areaLabel } = req.body ?? {};
  const delegate = s.delegates.find((d) => d.id === delegateId);
  if (!delegate) return res.status(404).json({ error: 'Delegate not found' });

  const resolvedLat = typeof lat === 'number' ? lat : delegate.location?.lat ?? LANDMARKS.IUL_CAMPUS.lat;
  const resolvedLng = typeof lng === 'number' ? lng : delegate.location?.lng ?? LANDMARKS.IUL_CAMPUS.lng;
  const resolvedArea = areaLabel || delegate.location?.areaLabel || 'Lucknow City';

  const alert: HelpAlert = {
    id: `help-${Date.now()}`,
    delegateId: delegate.id,
    vcName: delegate.vcName,
    universityName: delegate.universityName,
    phone: delegate.phone,
    category: category || 'PERSONAL_HELP',
    message: message || 'Immediate assistance requested.',
    areaLabel: resolvedArea,
    lat: resolvedLat,
    lng: resolvedLng,
    status: 'OPEN',
    assignedResponder:
      category === 'MEDICAL_EMERGENCY'
        ? 'IIMSR Medical Rapid Response (1,100-Bed NABH Hospital)'
        : `${delegate.liaisonName} · IUL City Hospitality Desk`,
    adminNote: 'Alert received by Integral University Control Room.',
    createdAt: new Date().toISOString(),
  };

  s.helpAlerts.unshift(alert);
  store.commit('help_alert_created');
  store.emit('urgent_help_alert', alert);
  res.status(201).json({ alert });
});

// ──────────────────────────────────────────────────────────────
// LIAISON OFFICER (/lo) POCKET CHECKLIST ENDPOINTS
// ──────────────────────────────────────────────────────────────
app.get('/api/v1/lo/dashboard', (req, res) => {
  const s = store.getState();
  const officers = Array.from(new Set(s.delegates.map((d) => d.liaisonName)));
  const selected = String(req.query.officer || officers[0] || '');
  const assigned = s.delegates.filter((d) => !selected || d.liaisonName === selected);
  const silentRequests = s.silentRequests.filter((r) => assigned.some((d) => d.id === r.delegateId));

  res.json({
    officers,
    selectedOfficer: selected,
    assignedDelegates: assigned,
    silentRequests,
  });
});

app.patch('/api/v1/lo/:delegateId/checklist', (req, res) => {
  const s = store.getState();
  const d = s.delegates.find((item) => item.id === req.params.delegateId);
  if (!d) return res.status(404).json({ error: 'Delegate not found' });

  d.loChecklist = { ...d.loChecklist, ...(req.body || {}) };
  if (d.loChecklist.kitGiven) d.kitCollected = true;
  if (d.loChecklist.reachedHotel && !['REACHED_HOTEL', 'CHECKED_IN', 'AT_VENUE'].includes(d.journeyStatus)) {
    d.journeyStatus = 'REACHED_HOTEL';
    d.hotel.checkInStatus = 'REACHED_HOTEL';
    d.hotel.reachedHotelAt = new Date().toISOString();
  }
  store.commit('lo_checklist_updated');
  res.json({ delegate: d });
});

// ──────────────────────────────────────────────────────────────
// DEDICATED ADMIN PANEL ENDPOINTS
// ──────────────────────────────────────────────────────────────
app.get('/api/v1/admin/overview', (_req, res) => {
  const s = store.getState();
  res.json({
    ...s,
    landmarks: LANDMARKS,
  });
});

app.patch('/api/v1/admin/settings', (req, res) => {
  const s = store.getState();
  if (typeof req.body.autoPublishWebsite === 'boolean') {
    s.settings.autoPublishWebsite = req.body.autoPublishWebsite;
  }
  store.commit('settings_updated');
  res.json({ settings: s.settings });
});

app.patch('/api/v1/admin/delegates/:id', (req, res) => {
  const s = store.getState();
  const d = s.delegates.find((item) => item.id === req.params.id);
  if (!d) return res.status(404).json({ error: 'Delegate not found' });

  const fields = [
    'vcName',
    'universityName',
    'designation',
    'state',
    'phone',
    'email',
    'vipTier',
    'websiteApproved',
    'journeyStatus',
    'kitCollected',
    'dietaryNotes',
    'sugarPreference',
    'medicalNotes',
    'liaisonName',
    'liaisonPhone',
    'photoUrl',
  ] as const;
  for (const f of fields) {
    if (req.body[f] !== undefined) {
      // @ts-expect-error dynamic field patch
      d[f] = req.body[f];
    }
  }
  if (req.body.kitCollected !== undefined) {
    d.loChecklist.kitGiven = Boolean(req.body.kitCollected);
  }
  if (req.body.security) d.security = { ...d.security, ...req.body.security };
  if (req.body.loungeMemory) d.loungeMemory = { ...d.loungeMemory, ...req.body.loungeMemory };
  if (req.body.travel) d.travel = { ...d.travel, ...req.body.travel };
  if (req.body.cab) d.cab = { ...d.cab, ...req.body.cab };
  if (req.body.hotel) {
    const targetHotel = s.hotels.find((h) => h.id === req.body.hotel.hotelId);
    d.hotel = {
      ...d.hotel,
      ...req.body.hotel,
      ...(targetHotel
        ? {
            hotelId: targetHotel.id,
            hotelName: targetHotel.name,
            hotelAddress: targetHotel.address,
            hotelPhone: targetHotel.phone,
          }
        : {}),
    };
  }

  store.commit('admin_delegate_updated');
  res.json({ delegate: d });
});

// Proxy / Nominee Substitution (preserves Hotel, Cab, Driver, LO, Travel!)
app.post('/api/v1/admin/delegates/:id/substitute', (req, res) => {
  const s = store.getState();
  const d = s.delegates.find((item) => item.id === req.params.id);
  if (!d) return res.status(404).json({ error: 'Delegate not found' });

  const { nomineeName, nomineeDesignation = 'Pro-Vice Chancellor', nomineePhone, nomineeEmail, reason } = req.body ?? {};
  if (!nomineeName) return res.status(400).json({ error: 'nomineeName is required' });

  if (!d.isSubstitute) {
    d.substitutedForName = d.vcName;
  }
  d.isSubstitute = true;
  d.vcName = nomineeName;
  d.designation = `${nomineeDesignation} (Representing ${d.substitutedForName})`;
  if (nomineePhone) d.phone = nomineePhone;
  if (nomineeEmail) d.email = nomineeEmail;
  d.substitutedReason = reason || 'Nominated official university representative';
  d.qrToken = `AIU-NOM-${Math.floor(1000 + Math.random() * 9000)}`;

  // Update protocol slots referencing this delegate
  for (const slot of s.protocolSlots) {
    if (slot.delegateId === d.id) {
      slot.speakerName = d.vcName;
    }
  }

  s.announcements.unshift({
    id: `ann-${Date.now()}`,
    title: `Delegate Substitution Updated · ${d.universityName}`,
    message: `${d.vcName} will represent ${d.universityName}. Existing hotel (${d.hotel.hotelName}) and cab (${d.cab.carNumber}) remain intact.`,
    priority: 'NORMAL',
    target: 'ALL',
    createdAt: new Date().toISOString(),
  });

  store.commit('delegate_substituted');
  res.json({ delegate: d });
});

// Approve or reject Institution Team access request
app.patch('/api/v1/admin/team/:memberId', (req, res) => {
  const s = store.getState();
  const tm = s.teamMembers.find((m) => m.id === req.params.memberId);
  if (!tm) return res.status(404).json({ error: 'Team member not found' });
  if (req.body.status) tm.status = req.body.status;
  store.commit('team_status_updated');
  res.json({ member: tm });
});

// Airport Reception Desk QR Scan
app.post('/api/v1/admin/scan-qr', (req, res) => {
  const s = store.getState();
  const { qrToken, action = 'MET_AT_TERMINAL' } = req.body ?? {};
  const d = s.delegates.find((item) => item.qrToken === qrToken || item.id === qrToken);
  if (!d) return res.status(404).json({ error: 'QR Pass not recognized' });

  if (action === 'MET_AT_TERMINAL') {
    d.journeyStatus = 'MET_AT_TERMINAL';
    d.cab.tripStatus = 'GUEST_ONBOARD';
    d.loChecklist.metAtGate = true;
  } else if (action === 'COLLECT_KIT') {
    d.kitCollected = true;
    d.loChecklist.kitGiven = true;
    d.journeyStatus = 'AT_VENUE';
  }
  store.commit('qr_scanned');
  res.json({ delegate: d });
});

// Manage Protocol & Dais Seating + Stage Whisper Readiness
app.post('/api/v1/admin/protocol', (req, res) => {
  const s = store.getState();
  const slot: ProtocolSlot = {
    id: `prot-${Date.now()}`,
    sessionTitle: req.body.sessionTitle || 'General Session',
    hall: req.body.hall || 'Central Auditorium',
    timeSlot: req.body.timeSlot || '16 Mar 2027 · 11:00 AM',
    delegateId: req.body.delegateId,
    speakerName: req.body.speakerName || 'Speaker',
    university: req.body.university || 'University',
    daisSeat: req.body.daisSeat || 'Dais Seat 05',
    roleOnStage: req.body.roleOnStage || 'Keynote Remarks',
    mementoReady: Boolean(req.body.mementoReady),
    notified: false,
    stageReadiness: req.body.stageReadiness || 'EN_ROUTE',
  };
  s.protocolSlots.push(slot);
  store.commit('protocol_added');
  res.status(201).json({ slot });
});

app.patch('/api/v1/admin/protocol/:id', (req, res) => {
  const s = store.getState();
  const slot = s.protocolSlots.find((p) => p.id === req.params.id);
  if (!slot) return res.status(404).json({ error: 'Protocol slot not found' });
  Object.assign(slot, req.body);

  if (req.body.notifyStageTurn && slot.delegateId) {
    slot.notified = true;
    s.announcements.unshift({
      id: `ann-${Date.now()}`,
      title: `Stage Protocol Alert · ${slot.daisSeat}`,
      message: `${slot.speakerName}: Your session "${slot.sessionTitle}" is preparing at ${slot.hall} (${slot.timeSlot}). Role: ${slot.roleOnStage}.`,
      priority: 'URGENT',
      target: 'SPECIFIC_VC',
      targetDelegateId: slot.delegateId,
      createdAt: new Date().toISOString(),
    });
  }
  store.commit('protocol_updated');
  res.json({ slot });
});

// Upload & tag University Press Photo Drop
app.post('/api/v1/admin/press-photos', (req, res) => {
  const s = store.getState();
  const { delegateId, title, caption, imageUrl } = req.body ?? {};
  const d = s.delegates.find((item) => item.id === delegateId);
  if (!d) return res.status(404).json({ error: 'Delegate not found' });

  const photo: PressPhoto = {
    id: `press-${Date.now()}`,
    delegateId: d.id,
    vcName: d.vcName,
    universityName: d.universityName,
    title: title || 'Session Moment · AIU VC Meet 2026–27',
    caption: caption || `${d.vcName} (${d.universityName}) at Integral University, Lucknow.`,
    imageUrl: imageUrl || '/assets/campus-main.jpg',
    pressToken: `press-${d.id.replace('del-', '')}-${Math.floor(100 + Math.random() * 900)}`,
    createdAt: new Date().toISOString(),
  };
  s.pressPhotos.unshift(photo);
  s.announcements.unshift({
    id: `ann-${Date.now()}`,
    title: `Press Photo Ready · ${d.universityName}`,
    message: `New official photo "${photo.title}" is available in your Guest PWA & Press Link.`,
    priority: 'NORMAL',
    target: 'SPECIFIC_VC',
    targetDelegateId: d.id,
    createdAt: new Date().toISOString(),
  });
  store.commit('press_photo_added');
  res.status(201).json({ photo });
});

// Silent PA Request status update
app.patch('/api/v1/admin/silent-requests/:id', (req, res) => {
  const s = store.getState();
  const item = s.silentRequests.find((r) => r.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Request not found' });
  if (req.body.status) item.status = req.body.status;
  store.commit('silent_request_updated');
  res.json({ request: item });
});

// Manage Help / Medical Alerts
app.patch('/api/v1/admin/help-alerts/:id', (req, res) => {
  const s = store.getState();
  const alert = s.helpAlerts.find((a) => a.id === req.params.id);
  if (!alert) return res.status(404).json({ error: 'Help alert not found' });
  if (req.body.status) alert.status = req.body.status;
  if (req.body.assignedResponder) alert.assignedResponder = req.body.assignedResponder;
  if (req.body.adminNote !== undefined) alert.adminNote = req.body.adminNote;
  if (req.body.status === 'RESOLVED') alert.resolvedAt = new Date().toISOString();
  store.commit('help_alert_updated');
  res.json({ alert });
});

// Broadcast announcement
app.post('/api/v1/admin/announcements', (req, res) => {
  const s = store.getState();
  const ann = {
    id: `ann-${Date.now()}`,
    title: req.body.title || 'Event Update',
    message: req.body.message || '',
    priority: req.body.priority || 'IMPORTANT',
    target: req.body.target || 'ALL',
    targetDelegateId: req.body.targetDelegateId,
    createdAt: new Date().toISOString(),
  };
  s.announcements.unshift(ann);
  store.commit('announcement_pushed');
  res.status(201).json({ announcement: ann });
});

// Simulate GPS movement step (steps 0..3 = LKO -> Hotel; step 4 = 2km Kursi Rd 5-min Porch Alert)
app.post('/api/v1/tracking/simulate-step/:delegateId', (req, res) => {
  const s = store.getState();
  const d = s.delegates.find((item) => item.id === req.params.delegateId);
  if (!d) return res.status(404).json({ error: 'Delegate not found' });

  const hotel = s.hotels.find((h) => h.id === d.hotel.hotelId) || s.hotels[0];
  const step = Number(req.body?.step ?? 0);
  const waypoints = [
    { lat: LANDMARKS.LKO_AIRPORT.lat, lng: LANDMARKS.LKO_AIRPORT.lng, label: 'LKO Airport Terminal 3' },
    { lat: LANDMARKS.SHAHEED_PATH.lat, lng: LANDMARKS.SHAHEED_PATH.lng, label: 'Shaheed Path Highway, Lucknow' },
    { lat: (LANDMARKS.SHAHEED_PATH.lat + hotel.lat) / 2, lng: (LANDMARKS.SHAHEED_PATH.lng + hotel.lng) / 2, label: 'Approaching Gomti Nagar' },
    { lat: hotel.lat, lng: hotel.lng, label: hotel.name },
    { lat: LANDMARKS.TEDHI_PULIA_APPROACH.lat, lng: LANDMARKS.TEDHI_PULIA_APPROACH.lng, label: 'Kursi Road (<2 km to Integral Univ.)' },
  ];
  const idx = Math.min(Math.max(step, 0), waypoints.length - 1);
  const wp = waypoints[idx];
  const result = store.applyLocationPing(d, wp.lat, wp.lng, 'SIMULATION', wp.label);
  res.json({ ...result, step: idx, totalSteps: waypoints.length });
});

app.post('/api/v1/admin/reset-demo', (_req, res) => {
  const fresh = store.resetDemo();
  res.json(fresh);
});

app.listen(PORT, () => {
  console.log(`AIU VC Meet API Server running at http://localhost:${PORT}/api/v1`);
});
