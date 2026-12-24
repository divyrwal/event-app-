import fs from 'node:fs';
import path from 'node:path';
import { createInitialSeed, LANDMARKS } from './seed.js';
import { DelegateRecord, StoreState } from './types.js';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'runtime-store.json');

export function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export class EventStore {
  private state: StoreState;
  private listeners: Set<(event: string, payload: unknown) => void> = new Set();

  constructor() {
    this.state = this.load();
  }

  private load(): StoreState {
    try {
      if (fs.existsSync(STORE_PATH)) {
        const raw = fs.readFileSync(STORE_PATH, 'utf-8');
        const parsed = JSON.parse(raw) as StoreState;
        if (parsed.delegates?.[0]?.security && parsed.briefcaseDocs && parsed.delegates[0].sugarPreference !== undefined) {
          return parsed;
        }
      }
    } catch {
      // fall back to fresh seed
    }
    const seed = createInitialSeed();
    this.save(seed);
    return seed;
  }

  private save(nextState: StoreState = this.state) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_PATH, JSON.stringify(nextState, null, 2), 'utf-8');
  }

  getState(): StoreState {
    return this.state;
  }

  resetDemo(): StoreState {
    this.state = createInitialSeed();
    this.save();
    this.emit('state_updated', { reason: 'reset' });
    return this.state;
  }

  subscribe(fn: (event: string, payload: unknown) => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(event: string, payload: unknown) {
    for (const fn of this.listeners) {
      fn(event, payload);
    }
  }

  commit(reason = 'mutation') {
    this.save();
    this.emit('state_updated', { reason, at: new Date().toISOString() });
  }

  applyLocationPing(
    delegate: DelegateRecord,
    lat: number,
    lng: number,
    source: 'GUEST_PWA' | 'DRIVER' | 'SIMULATION',
    customLabel?: string
  ) {
    const hotel = this.state.hotels.find((h) => h.id === delegate.hotel.hotelId);
    const distToHotel = hotel ? distanceMeters(lat, lng, hotel.lat, hotel.lng) : undefined;
    const distToAirport = distanceMeters(lat, lng, LANDMARKS.LKO_AIRPORT.lat, LANDMARKS.LKO_AIRPORT.lng);
    const distToCampus = distanceMeters(lat, lng, LANDMARKS.IUL_CAMPUS.lat, LANDMARKS.IUL_CAMPUS.lng);

    let areaLabel = customLabel || 'En Route in Lucknow';
    let autoTransition: string | null = null;

    if (hotel && distToHotel !== undefined && distToHotel <= hotel.geofenceRadiusMeters) {
      areaLabel = `${hotel.name} (Reached Hotel)`;
      const postHotelStatuses = ['REACHED_HOTEL', 'CHECKED_IN', 'AT_VENUE', 'RETURN_EN_ROUTE', 'DEPARTED'];
      if (!postHotelStatuses.includes(delegate.journeyStatus)) {
        delegate.journeyStatus = 'REACHED_HOTEL';
        delegate.hotel.checkInStatus = 'REACHED_HOTEL';
        delegate.hotel.reachedHotelAt = new Date().toISOString();
        delegate.cab.tripStatus = 'COMPLETED';
        delegate.loChecklist.reachedHotel = true;
        autoTransition = `Auto-marked REACHED_HOTEL for ${delegate.vcName} at ${hotel.name}`;
        this.state.announcements.unshift({
          id: `ann-${Date.now()}`,
          title: `Warm Welcome to ${hotel.name}, ${delegate.vcName}`,
          message: `Arrival geofence confirmed at ${hotel.name}. Your room (${delegate.hotel.roomNumber}) is ready for express check-in.`,
          priority: 'IMPORTANT',
          target: 'SPECIFIC_VC',
          targetDelegateId: delegate.id,
          createdAt: new Date().toISOString(),
        });
      }
    } else if (distToCampus <= 500) {
      areaLabel = 'Integral University Campus, Kursi Road';
      if (['REACHED_HOTEL', 'CHECKED_IN', 'EN_ROUTE_HOTEL', 'IN_LUCKNOW'].includes(delegate.journeyStatus)) {
        delegate.journeyStatus = 'AT_VENUE';
        autoTransition = `Arrived at Integral University Campus`;
      }
    } else if (distToCampus <= 2000) {
      areaLabel = 'Kursi Road Approach (< 2 km from Integral University)';
      if (!delegate.porchAlertSent) {
        delegate.porchAlertSent = true;
        delegate.porchAlertAt = new Date().toISOString();
        autoTransition = `5-Minute Porch Alert: ${delegate.vcName} is ~5 mins from Integral University Gate!`;
        this.emit('porch_alert', {
          delegateId: delegate.id,
          vcName: delegate.vcName,
          universityName: delegate.universityName,
          liaisonName: delegate.liaisonName,
          distanceMeters: distToCampus,
        });
      }
    } else if (distToAirport <= 1200) {
      areaLabel = 'LKO Airport Terminal 3, Lucknow';
      if (['REGISTERED', 'CONFIRMED', 'IN_TRANSIT', 'IN_LUCKNOW'].includes(delegate.journeyStatus)) {
        delegate.journeyStatus = 'AT_AIRPORT';
        autoTransition = `Entered LKO Airport Arrival Zone`;
      }
    } else if (['REGISTERED', 'CONFIRMED', 'IN_TRANSIT'].includes(delegate.journeyStatus)) {
      delegate.journeyStatus = 'IN_LUCKNOW';
      autoTransition = `Entered Lucknow City Limits`;
    }

    delegate.location = {
      lat,
      lng,
      areaLabel,
      source,
      updatedAt: new Date().toISOString(),
      distanceToHotelMeters: distToHotel,
      distanceToCampusMeters: distToCampus,
    };

    this.save();
    this.emit('location_updated', {
      delegateId: delegate.id,
      location: delegate.location,
      journeyStatus: delegate.journeyStatus,
      autoTransition,
    });
    return { delegate, autoTransition };
  }
}
