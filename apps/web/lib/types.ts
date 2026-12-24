export type JourneyStatus =
  | 'REGISTERED'
  | 'CONFIRMED'
  | 'IN_TRANSIT'
  | 'IN_LUCKNOW'
  | 'AT_AIRPORT'
  | 'MET_AT_TERMINAL'
  | 'EN_ROUTE_HOTEL'
  | 'REACHED_HOTEL'
  | 'CHECKED_IN'
  | 'AT_VENUE'
  | 'RETURN_EN_ROUTE'
  | 'DEPARTED';

export type SecurityTier =
  | 'STANDARD_VIP'
  | 'PSO_ACCOMPANYING'
  | 'STATE_POLICE_ESCORT'
  | 'ZY_CATEGORY';

export type StageReadiness =
  | 'EN_ROUTE'
  | 'IN_GREEN_ROOM'
  | 'SEATED_ON_DAIS'
  | 'MEMENTO_READY';

export const SECURITY_TIER_LABEL: Record<SecurityTier, string> = {
  STANDARD_VIP: 'Standard VIP Protocol',
  PSO_ACCOMPANYING: 'Accompanied by PSO',
  STATE_POLICE_ESCORT: 'State Police / Pilot Escort',
  ZY_CATEGORY: 'Z / Y-Category Protocol',
};

export const STAGE_READINESS_LABEL: Record<StageReadiness, string> = {
  EN_ROUTE: 'En Route',
  IN_GREEN_ROOM: 'In VIP Green Room',
  SEATED_ON_DAIS: 'Seated on Dais',
  MEMENTO_READY: 'Memento Ready',
};

export const JOURNEY_LABEL: Record<JourneyStatus, string> = {
  REGISTERED: 'Registered',
  CONFIRMED: 'Confirmed',
  IN_TRANSIT: 'In Transit to Lucknow',
  IN_LUCKNOW: 'Entered Lucknow',
  AT_AIRPORT: 'Landed at LKO Airport',
  MET_AT_TERMINAL: 'Met at Terminal Desk',
  EN_ROUTE_HOTEL: 'En Route to Hotel',
  REACHED_HOTEL: 'Reached Hotel',
  CHECKED_IN: 'Checked In',
  AT_VENUE: 'At Integral University',
  RETURN_EN_ROUTE: 'Return Departure',
  DEPARTED: 'Departed Safely',
};

export interface HotelProperty {
  id: string;
  name: string;
  area: string;
  address: string;
  phone: string;
  lat: number;
  lng: number;
  geofenceRadiusMeters: number;
}

export interface Institution {
  id: string;
  name: string;
  shortName: string;
  type: 'UNIVERSITY' | 'COLLEGE' | 'INSTITUTE';
  city: string;
  state: string;
  institutionCode: string;
}

export interface TeamMember {
  id: string;
  institutionId: string;
  name: string;
  designation: string;
  email: string;
  phone: string;
  status: 'APPROVED' | 'PENDING_APPROVAL' | 'REJECTED';
}

export interface SecurityProfile {
  tier: SecurityTier;
  psoName: string;
  psoPhone: string;
  psoIdNumber: string;
  escortVehicleNo: string;
  policeLiaisonContact: string;
  restrictedPrivacy: boolean;
}

export interface VipLoungeMemory {
  beveragePreference: string;
  mobilityAccess: string;
  newspaperPreference: string;
}

export interface LoChecklist {
  cabDispatched: boolean;
  metAtGate: boolean;
  reachedHotel: boolean;
  kitGiven: boolean;
}

export interface DelegateRecord {
  id: string;
  institutionId: string;
  universityName: string;
  state: string;
  vcName: string;
  designation: string;
  email: string;
  phone: string;
  photoUrl: string;
  magicToken: string;
  qrToken: string;
  vipTier: 'CHIEF_GUEST' | 'AIU_OFFICIAL' | 'VICE_CHANCELLOR';
  websiteApproved: boolean;
  journeyStatus: JourneyStatus;
  consentGps: boolean;
  kitCollected: boolean;
  dietaryNotes: string;
  sugarPreference: string;
  medicalNotes: string;
  liaisonName: string;
  liaisonPhone: string;
  isSubstitute: boolean;
  substitutedForName?: string;
  substitutedReason?: string;
  porchAlertSent?: boolean;
  porchAlertAt?: string;
  security: SecurityProfile;
  loungeMemory: VipLoungeMemory;
  loChecklist: LoChecklist;
  accompanyingGuests: Array<{
    name: string;
    relation: string;
    phone: string;
    roomPreference: string;
  }>;
  travel: {
    arrivalMode: string;
    arrivalCode: string;
    arrivalPoint: string;
    arrivalTime: string;
    departureCode: string;
    departurePoint: string;
    departureTime: string;
  };
  cab: {
    carNumber: string;
    carModel: string;
    carColor: string;
    driverName: string;
    driverPhone: string;
    pickupPoint: string;
    pickupTime: string;
    tripStatus: string;
    returnCarNumber?: string;
    returnDriverName?: string;
    returnDriverPhone?: string;
    returnPickupTime?: string;
  };
  hotel: {
    hotelId: string;
    hotelName: string;
    hotelAddress: string;
    hotelPhone: string;
    roomNumber: string;
    roomType: string;
    checkInStatus: string;
    reachedHotelAt?: string;
    checkedInAt?: string;
    luggagePickupRequested?: boolean;
  };
  location?: {
    lat: number;
    lng: number;
    areaLabel: string;
    source: string;
    updatedAt: string;
    distanceToHotelMeters?: number;
    distanceToCampusMeters?: number;
  };
}

export interface ProtocolSlot {
  id: string;
  sessionTitle: string;
  hall: string;
  timeSlot: string;
  delegateId?: string;
  speakerName: string;
  university: string;
  daisSeat: string;
  roleOnStage: string;
  mementoReady: boolean;
  notified: boolean;
  stageReadiness: StageReadiness;
}

export interface HelpAlert {
  id: string;
  delegateId: string;
  vcName: string;
  universityName: string;
  phone: string;
  category: 'MEDICAL_EMERGENCY' | 'PERSONAL_HELP' | 'SECURITY_ESCORT' | 'CAB_ISSUE' | 'HOTEL_ISSUE';
  message: string;
  areaLabel: string;
  lat: number;
  lng: number;
  status: 'OPEN' | 'DISPATCHED' | 'RESOLVED';
  assignedResponder: string;
  adminNote: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface SilentPaRequest {
  id: string;
  delegateId: string;
  vcName: string;
  universityName: string;
  requestedBy: string;
  actionText: string;
  status: 'PENDING' | 'ACKNOWLEDGED' | 'DONE';
  createdAt: string;
}

export interface PressPhoto {
  id: string;
  delegateId: string;
  vcName: string;
  universityName: string;
  title: string;
  caption: string;
  imageUrl: string;
  pressToken: string;
  createdAt: string;
}

export interface BriefcaseDoc {
  id: string;
  title: string;
  category: string;
  updatedLabel: string;
  summary: string;
  content: string;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  priority: 'NORMAL' | 'IMPORTANT' | 'URGENT';
  target: string;
  targetDelegateId?: string;
  createdAt: string;
}
