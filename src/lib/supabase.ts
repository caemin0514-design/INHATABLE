import { createClient } from '@supabase/supabase-js';
import type { Reservation, Restaurant } from '../types/inha';

export const SUPABASE_URL = 'https://qizzazgluozlpkygyjao.supabase.co/rest/v1/';
export const SUPABASE_ANON_KEY = 'sb_publishable_lv93-AlwiyxdbC6NHudD_g_S1JhIin8';

const SUPABASE_PROJECT_URL = SUPABASE_URL.replace(/\/rest\/v1\/?$/, '');

export const supabase = createClient(SUPABASE_PROJECT_URL, SUPABASE_ANON_KEY, {
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

export interface SupabaseQueryResult<T> {
  data: T | null;
  errorMessage: string | null;
  errorCode: string | null;
}

export async function fetchRestaurants(): Promise<SupabaseQueryResult<Restaurant[]>> {
  const { data, error } = await supabase
    .from('restaurants')
    .select(
      'id, name, category, price_krw, rating, qr_verified_count, campus_zone, walk_minutes, avg_cook_minutes, seat_badge, discount_krw, image_url, created_at',
    )
    .order('rating', { ascending: false });

  if (error) {
    return {
      data: null,
      errorMessage: error.message,
      errorCode: error.code ?? null,
    };
  }

  return {
    data: (data ?? []) as Restaurant[],
    errorMessage: null,
    errorCode: null,
  };
}

export async function fetchReservations(): Promise<SupabaseQueryResult<Reservation[]>> {
  const { data, error } = await supabase
    .from('reservations')
    .select(
      'id, restaurant_id, slot_time, seat_type, preordered_menu, guest_count, status, qr_code, created_at',
    )
    .order('created_at', { ascending: false });

  if (error) {
    return {
      data: null,
      errorMessage: error.message,
      errorCode: error.code ?? null,
    };
  }

  return {
    data: (data ?? []) as Reservation[],
    errorMessage: null,
    errorCode: null,
  };
}

export interface CreateReservationPayload {
  restaurant_id: string;
  slot_time: string;
  seat_type: string;
  preordered_menu: string;
  guest_count: number;
  status: string;
  qr_code: string;
}

export async function createReservation(
  payload: CreateReservationPayload,
): Promise<SupabaseQueryResult<Reservation>> {
  const { data, error } = await supabase
    .from('reservations')
    .insert([
      {
        restaurant_id: payload.restaurant_id,
        slot_time: payload.slot_time,
        seat_type: payload.seat_type,
        preordered_menu: payload.preordered_menu,
        guest_count: payload.guest_count,
        status: payload.status,
        qr_code: payload.qr_code,
      },
    ])
    .select(
      'id, restaurant_id, slot_time, seat_type, preordered_menu, guest_count, status, qr_code, created_at',
    )
    .single();

  if (error) {
    return {
      data: null,
      errorMessage: error.message,
      errorCode: error.code ?? null,
    };
  }

  return {
    data: data as Reservation,
    errorMessage: null,
    errorCode: null,
  };
}

export async function updateReservationStatus(
  reservationId: string,
  status: string,
): Promise<SupabaseQueryResult<Reservation>> {
  const { data, error } = await supabase
    .from('reservations')
    .update({ status })
    .eq('id', reservationId)
    .select(
      'id, restaurant_id, slot_time, seat_type, preordered_menu, guest_count, status, qr_code, created_at',
    )
    .single();

  if (error) {
    return {
      data: null,
      errorMessage: error.message,
      errorCode: error.code ?? null,
    };
  }

  return {
    data: data as Reservation,
    errorMessage: null,
    errorCode: null,
  };
}

export function generateQrCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `#IH-${num}`;
}
