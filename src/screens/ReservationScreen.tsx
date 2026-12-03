import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Flame,
  Footprints,
  Heart,
  Minus,
  Plus,
  QrCode,
  Share2,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { RestaurantImage } from '../components/RestaurantImage';
import { getSuggestedMenus } from '../lib/filters';
import { createReservation, generateQrCode } from '../lib/supabase';
import type { Reservation, Restaurant } from '../types/inha';

interface ReservationScreenProps {
  restaurant: Restaurant;
  defaultGuestCount: number;
  onBack: () => void;
  onReservationCreated: (created: Reservation) => void;
}

const TIME_SLOTS = [
  { time: '12:05', status: '1석 남음', hot: false },
  { time: '12:15', status: '2석 남음', hot: true },
  { time: '12:25', status: '4석', hot: false },
  { time: '12:35', status: '여유', hot: false },
];

const SEAT_TYPES = [
  { name: '창가 1인 혼밥석', badge: '잔여 1석', urgent: false },
  { name: '2~4인 일반 테이블', badge: '잔여 2석', urgent: false },
  { name: '콘센트 팀플 4인석', badge: '마감 임박', urgent: true },
];

export function ReservationScreen({
  restaurant,
  defaultGuestCount,
  onBack,
  onReservationCreated,
}: ReservationScreenProps) {
  const suggestedMenus = useMemo(() => getSuggestedMenus(restaurant), [restaurant]);

  const [slotTime, setSlotTime] = useState('12:15');
  const [seatType, setSeatType] = useState(
    defaultGuestCount === 1 ? '창가 1인 혼밥석' : '2~4인 일반 테이블',
  );
  const [guestCount, setGuestCount] = useState(defaultGuestCount);
  const [selectedMenu, setSelectedMenu] = useState(suggestedMenus[0].name);
  const [selectedMenuPrice, setSelectedMenuPrice] = useState(suggestedMenus[0].price);
  const [liked, setLiked] = useState(false);
  const [sharedNotice, setSharedNotice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const finalPrice = Math.max(0, selectedMenuPrice - (restaurant.discount_krw || 0));

  const handleShare = () => {
    const shareText = `[InhaTable] ${restaurant.name} (${restaurant.campus_zone} 도보 ${restaurant.walk_minutes}분)`;
    navigator.clipboard?.writeText(shareText).catch(() => {});
    setSharedNotice(true);
    setTimeout(() => setSharedNotice(false), 1800);
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    const qrCode = generateQrCode();
    const { data, errorMessage } = await createReservation({
      restaurant_id: restaurant.id,
      slot_time: slotTime,
      seat_type: seatType,
      preordered_menu: selectedMenu,
      guest_count: guestCount,
      status: '확정',
      qr_code: qrCode,
    });

    setSubmitting(false);

    if (errorMessage || !data) {
      setSubmitError(
        errorMessage || '예약 저장 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.',
      );
      return;
    }

    onReservationCreated(data);
  };

  return (
    <div className="min-h-screen bg-[#F6F7FB] pb-28">
      {/* Hero Media Header */}
      <div className="relative h-60 w-full overflow-hidden bg-slate-200 sm:h-72">
        <RestaurantImage
          src={restaurant.image_url}
          alt={restaurant.name}
          category={restaurant.category}
          className="h-full w-full"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-black/25" />

        <div className="absolute inset-x-0 top-0 mx-auto flex max-w-5xl items-center justify-between px-4 pt-4 sm:px-6">
          <button
            type="button"
            aria-label="뒤로 가기"
            onClick={onBack}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-slate-900 shadow-md backdrop-blur-xs transition-colors hover:bg-white"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="매장 정보 공유"
              onClick={handleShare}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-slate-800 shadow-md backdrop-blur-xs transition-colors hover:bg-white"
            >
              <Share2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="찜하기"
              onClick={() => setLiked((prev) => !prev)}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-slate-800 shadow-md backdrop-blur-xs transition-colors hover:bg-white"
            >
              <Heart
                className={`h-4 w-4 ${liked ? 'fill-rose-500 text-rose-500' : ''}`}
              />
            </button>
          </div>
        </div>

        {sharedNotice && (
          <div className="absolute right-4 top-16 rounded-full bg-slate-900/90 px-3 py-1.5 text-xs font-semibold text-white shadow-md">
            매장 정보가 복사되었습니다
          </div>
        )}

        <div className="absolute bottom-3 left-0 right-0 mx-auto max-w-5xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-bold text-slate-800 shadow-sm backdrop-blur-xs tabular-nums">
            <Footprints className="h-3.5 w-3.5 text-[#4F46E5]" />
            <span>
              {restaurant.campus_zone} 도보 {restaurant.walk_minutes}분 · QR 클린평점{' '}
              {Number(restaurant.rating).toFixed(1)}
            </span>
          </span>
        </div>
      </div>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl space-y-4 px-4 pt-4 sm:px-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Info, Review & Guarantee */}
          <div className="space-y-4 lg:col-span-5">
            <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                {restaurant.name}
              </h1>
              <p className="mt-1 text-sm text-slate-500 tabular-nums">
                {restaurant.category} · 대표 {restaurant.price_krw.toLocaleString()}원
              </p>

              {restaurant.discount_krw > 0 && (
                <div className="mt-4 flex items-center gap-2 rounded-2xl border border-[#FDBA74] bg-[#FFF1EC] px-3.5 py-2.5 text-xs font-bold text-[#C2410C] sm:text-sm tabular-nums">
                  <Tag className="h-4 w-4 shrink-0" />
                  <span>
                    선예약 {restaurant.discount_krw.toLocaleString()}원 즉시 할인 (오늘 잔여 3건)
                  </span>
                </div>
              )}

              <div className="mt-3.5 flex items-center gap-2 text-xs font-semibold text-[#4F46E5] sm:text-sm tabular-nums">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  도보 {restaurant.walk_minutes}분 + 평균 조리 {restaurant.avg_cook_minutes}분 →
                  다음 수업 전 여유 복귀 가능
                </span>
              </div>
            </section>

            <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div className="flex items-center gap-2 text-sm font-bold text-[#4F46E5]">
                <QrCode className="h-4 w-4" />
                <span>QR 실방문 인증 리뷰 ({restaurant.qr_verified_count}건)</span>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
                &ldquo;인하공전 2학년 · 혼밥하기 편하고 {restaurant.avg_cook_minutes}분 만에
                나와서 공강에 최고예요&rdquo;
              </p>
            </section>

            <section className="space-y-2 rounded-3xl bg-[#EEF2FF] p-5 text-xs font-semibold text-[#3730A3] sm:text-sm">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#4F46E5]" />
                <span>예약 보증금 0원 · 방문 15분 전까지 100% 무료 취소/변경</span>
              </div>
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 shrink-0 text-[#4F46E5]" />
                <span>노쇼 없이 QR 체크인 완료 시 단골 스탬프 +1 적립</span>
              </div>
            </section>
          </div>

          {/* Right Column: Time Slot, Seat Type, Guest Count & Preorder Menu */}
          <div className="lg:col-span-7">
            <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
              {/* Time Slots */}
              <div>
                <h2 className="text-base font-extrabold text-slate-900">방문 시간대 선택</h2>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {TIME_SLOTS.map((slot) => {
                    const selected = slotTime === slot.time;
                    return (
                      <button
                        key={slot.time}
                        type="button"
                        onClick={() => setSlotTime(slot.time)}
                        className={`flex min-h-[52px] items-center justify-between rounded-2xl border px-4 py-3 text-sm transition-all tabular-nums ${
                          selected
                            ? 'border-2 border-[#4F46E5] bg-[#EEF2FF]/60 font-bold text-[#4F46E5]'
                            : 'border-slate-200 bg-white font-semibold text-slate-800 hover:border-slate-300'
                        }`}
                      >
                        <span className="text-base">{slot.time}</span>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold ${
                            slot.hot
                              ? 'text-[#EA580C]'
                              : selected
                                ? 'text-[#4F46E5]'
                                : 'text-slate-500'
                          }`}
                        >
                          {slot.hot && <Flame className="h-3.5 w-3.5 fill-[#EA580C]" />}
                          {slot.status}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="my-5 h-px bg-slate-100" />

              {/* Seat Type */}
              <div>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-base font-extrabold text-slate-900">좌석 타입 선택</h2>
                  <div className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#F8FAFC] px-1.5 py-0.5">
                    <button
                      type="button"
                      aria-label="동행 인원 감소"
                      onClick={() => setGuestCount((g) => Math.max(1, g - 1))}
                      disabled={guestCount <= 1}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-700 shadow-xs disabled:opacity-40"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[44px] text-center text-xs font-bold text-slate-900 tabular-nums">
                      {guestCount}명
                    </span>
                    <button
                      type="button"
                      aria-label="동행 인원 증가"
                      onClick={() => setGuestCount((g) => Math.min(8, g + 1))}
                      disabled={guestCount >= 8}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-700 shadow-xs disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 space-y-2.5">
                  {SEAT_TYPES.map((seat) => {
                    const selected = seatType === seat.name;
                    return (
                      <button
                        key={seat.name}
                        type="button"
                        onClick={() => setSeatType(seat.name)}
                        className={`flex min-h-[54px] w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition-all ${
                          selected
                            ? 'border-2 border-[#4F46E5] bg-[#EEF2FF]/45'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                              selected ? 'border-[#4F46E5]' : 'border-slate-300'
                            }`}
                          >
                            {selected && (
                              <span className="h-2.5 w-2.5 rounded-full bg-[#4F46E5]" />
                            )}
                          </span>
                          <span className="text-sm font-bold text-slate-900">
                            {seat.name}
                          </span>
                        </div>
                        <span
                          className={`text-xs font-bold ${
                            seat.urgent ? 'text-[#EA580C]' : 'text-[#4F46E5]'
                          }`}
                        >
                          {seat.badge}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="my-5 h-px bg-slate-100" />

              {/* Pre-order Menu */}
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-extrabold text-slate-900">
                    도착 즉시 식사용 미리 고르기
                  </h2>
                  <span className="text-xs font-medium text-slate-400">선조리 선택</span>
                </div>

                <div className="mt-3 space-y-2">
                  {suggestedMenus.map((menu) => {
                    const selected = selectedMenu === menu.name;
                    return (
                      <button
                        key={menu.name}
                        type="button"
                        onClick={() => {
                          setSelectedMenu(menu.name);
                          setSelectedMenuPrice(menu.price);
                        }}
                        className={`flex min-h-[54px] w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition-all ${
                          selected
                            ? 'border-2 border-[#4F46E5] bg-[#EEF2FF]/45'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-full ${
                              selected
                                ? 'bg-[#4F46E5] text-white'
                                : 'border border-slate-300 bg-white'
                            }`}
                          >
                            {selected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                          </span>
                          <span className="text-sm font-bold text-slate-900">
                            {menu.name}
                          </span>
                        </div>
                        <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                          {menu.price.toLocaleString()}원
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {submitError && (
                <div className="mt-4 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-semibold text-rose-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      {/* Sticky Bottom Checkout Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-md pb-safe">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">예상 결제</p>
            <div className="flex items-baseline gap-1.5 tabular-nums">
              <span className="text-xl font-extrabold text-slate-900">
                {finalPrice.toLocaleString()}원
              </span>
              {restaurant.discount_krw > 0 && (
                <span className="text-xs font-bold text-[#EA580C]">
                  ({restaurant.discount_krw.toLocaleString()}원 할인)
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="flex min-h-[50px] flex-1 max-w-xs items-center justify-center rounded-full bg-[#4F46E5] px-5 text-sm font-bold text-white shadow-lg shadow-[#4F46E5]/25 transition-transform active:scale-[0.99] hover:bg-[#4338CA] disabled:opacity-60 sm:text-base whitespace-nowrap"
          >
            {submitting ? '예약 확정 중...' : `${slotTime} 좌석 바로 예약하기`}
          </button>
        </div>
      </div>
    </div>
  );
}
