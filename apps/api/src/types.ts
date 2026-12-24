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
  password: string;
  status: 'APPROVED' | 'PENDING_APPROVAL' | 'REJECTED';
}

export interface AccompanyingGuest {
  name: string;
  relation: 'SPOUSE' | 'PA_OFFICER' | 'SECURITY' | 'OTHER';
  phone: string;
  roomPreference: 'SHARED_SUITE' | 'ADJACENT_ROOM';
}

export interface TravelInfo {
  arrivalMode: 'FLIGHT' | 'TRAIN' | 'ROAD';
  arrivalCode: string;
  arrivalPoint: string;
  arrivalTime: string;
  departureCode: string;
  departurePoint: string;
  departureTime: string;
}

export interface CabAssignment {
  carNumber: string;
  carModel: string;
  carColor: string;
  driverName: string;
  driverPhone: string;
  pickupPoint: string;
  pickupTime: string;
  tripStatus: 'NOT_ASSIGNED' | 'ASSIGNED' | 'DRIVER_EN_ROUTE' | 'GUEST_ONBOARD' | 'COMPLETED';
  returnCarNumber?: string;
  returnDriverName?: string;
  returnDriverPhone?: string;
  returnPickupTime?: string;
}

export interface HotelAllocation {
  hotelId: string;
  hotelName: string;
  hotelAddress: string;
  hotelPhone: string;
  roomNumber: string;
  roomType: string;
  checkInStatus: 'PENDING' | 'ASSIGNED' | 'REACHED_HOTEL' | 'CHECKED_IN' | 'CHECKED_OUT';
  reachedHotelAt?: string;
  checkedInAt?: string;
  luggagePickupRequested?: boolean;
}

export interface LiveLocation {
  lat: number;
  lng: number;
  areaLabel: string;
  source: 'GUEST_PWA' | 'DRIVER' | 'SIMULATION';
  updatedAt: string;
  distanceToHotelMeters?: number;
  distanceToCampusMeters?: number;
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
  password: string;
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
  accompanyingGuests: AccompanyingGuest[];
  travel: TravelInfo;
  cab: CabAssignment;
  hotel: HotelAllocation;
  location?: LiveLocation;
  createdAt: string;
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
  target: 'ALL' | 'VC_ONLY' | 'SPECIFIC_VC';
  targetDelegateId?: string;
  createdAt: string;
}

export interface StoreState {
  settings: {
    autoPublishWebsite: boolean;
    eventName: string;
    hostUniversity: string;
  };
  hotels: HotelProperty[];
  institutions: Institution[];
  teamMembers: TeamMember[];
  delegates: DelegateRecord[];
  protocolSlots: ProtocolSlot[];
  helpAlerts: HelpAlert[];
  silentRequests: SilentPaRequest[];
  pressPhotos: PressPhoto[];
  briefcaseDocs: BriefcaseDoc[];
  announcements: Announcement[];
}
