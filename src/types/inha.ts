export interface Restaurant {
  id: string;
  name: string;
  category: string;
  price_krw: number;
  rating: number;
  qr_verified_count: number;
  campus_zone: string;
  walk_minutes: number;
  avg_cook_minutes: number;
  seat_badge: string;
  discount_krw: number;
  image_url: string | null;
  created_at: string;
}

export interface Reservation {
  id: string;
  restaurant_id: string;
  slot_time: string;
  seat_type: string;
  preordered_menu: string;
  guest_count: number;
  status: string;
  qr_code: string;
  created_at: string;
}

export interface ReservationWithRestaurant extends Reservation {
  restaurant?: Restaurant | null;
}

export type ScreenKey =
  | 'onboarding'
  | 'feed'
  | 'explore'
  | 'reservation'
  | 'checkin'
  | 'chat'
  | 'mypage';

export type BottomTabKey = 'feed' | 'explore' | 'checkin' | 'chat' | 'mypage';

export type DepartureZone = '인하공전 정문' | '인하공전 후문' | '인하대역 방면';
export type GapDuration = 45 | 60 | 90 | 180; // 180 = 방과 후

export interface OnboardingPrefs {
  departureZone: DepartureZone;
  gapMinutes: GapDuration;
  guestCount: number;
  tags: string[];
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'store' | 'system' | 'queue';
  text: string;
  title?: string;
  timestamp: string;
  restaurantId?: string;
}
