import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Footprints,
  MessageSquare,
  QrCode,
  Sparkles,
} from 'lucide-react';
import { QrCodeGraphic } from '../components/QrCodeGraphic';
import { updateReservationStatus } from '../lib/supabase';
import type { ReservationWithRestaurant } from '../types/inha';

interface CheckInScreenProps {
  reservations: ReservationWithRestaurant[];
  loading: boolean;
  onStatusUpdated: (updatedId: string, nextStatus: string) => void;
  onOpenChatForReservation: (
    reservation: ReservationWithRestaurant,
    autoDelayNotice?: boolean,
  ) => void;
  onBrowseRestaurants: () => void;
}

type ReservationTab = 'upcoming' | 'past' | 'cancelled';

export function CheckInScreen({
  reservations,
  loading,
  onStatusUpdated,
  onOpenChatForReservation,
  onBrowseRestaurants,
}: CheckInScreenProps) {
  const [activeTab, setActiveTab] = useState<ReservationTab>('upcoming');
  const [timetableSynced, setTimetableSynced] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const upcomingList = useMemo(
    () =>
      reservations.filter(
        (r) => r.status === '확정' || r.status === '체크인 완료',
      ),
    [reservations],
  );

  const pastList = useMemo(
    () => reservations.filter((r) => r.status === '체크인 완료' || r.status === '방문 완료'),
    [reservations],
  );

  const cancelledList = useMemo(
    () => reservations.filter((r) => r.status === '취소'),
    [reservations],
  );

  const visibleList =
    activeTab === 'upcoming'
      ? upcomingList
      : activeTab === 'past'
        ? pastList
        : cancelledList;

  const handleCheckIn = async (res: ReservationWithRestaurant) => {
    if (updatingId || res.status === '체크인 완료') return;
    setUpdatingId(res.id);
    setActionError(null);

    const { errorMessage } = await updateReservationStatus(res.id, '체크인 완료');
    setUpdatingId(null);

    if (errorMessage) {
      setActionError(errorMessage);
      return;
    }

    onStatusUpdated(res.id, '체크인 완료');
  };

  const handleCancelReservation = async (res: ReservationWithRestaurant) => {
    if (updatingId || res.status === '취소') return;
    setUpdatingId(res.id);
    setActionError(null);

    const { errorMessage } = await updateReservationStatus(res.id, '취소');
    setUpdatingId(null);

    if (errorMessage) {
      setActionError(errorMessage);
      return;
    }

    onStatusUpdated(res.id, '취소');
  };

  return (
    <div className="min-h-screen bg-[#F6F7FB] pb-24">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
            내 예약
          </h1>
          <button
            type="button"
            onClick={() => setTimetableSynced((prev) => !prev)}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
              timetableSynced
                ? 'bg-[#EEF2FF] text-[#4F46E5]'
                : 'border border-slate-200 bg-white text-slate-600'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>
              {timetableSynced ? '인하공전 시간표 연동 ON' : '시간표 연동 OFF'}
            </span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-4 px-4 pt-4 sm:px-6">
        {/* Segmented Tabs */}
        <div className="grid grid-cols-3 rounded-2xl bg-slate-200/60 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('upcoming')}
            className={`min-h-[42px] rounded-xl text-sm font-bold transition-all tabular-nums ${
              activeTab === 'upcoming'
                ? 'bg-white text-[#4F46E5] shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            다가오는 예약 ({upcomingList.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('past')}
            className={`min-h-[42px] rounded-xl text-sm font-bold transition-all tabular-nums ${
              activeTab === 'past'
                ? 'bg-white text-[#4F46E5] shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            지난 방문 ({pastList.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cancelled')}
            className={`min-h-[42px] rounded-xl text-sm font-bold transition-all tabular-nums ${
              activeTab === 'cancelled'
                ? 'bg-white text-[#4F46E5] shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            취소·변경 ({cancelledList.length})
          </button>
        </div>

        {actionError && (
          <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            <div className="h-80 animate-pulse rounded-3xl bg-white p-6" />
          </div>
        ) : visibleList.length === 0 ? (
          <div className="rounded-3xl border border-slate-200/80 bg-white p-8 text-center shadow-xs">
            <Sparkles className="mx-auto h-9 w-9 text-[#4F46E5]" />
            <h2 className="mt-3 text-base font-extrabold text-slate-900">
              {activeTab === 'upcoming'
                ? '아직 예약된 공강 식사가 없어요'
                : activeTab === 'past'
                  ? '체크인 완료된 방문 기록이 없습니다'
                  : '취소·변경된 예약이 없습니다'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              홈 피드에서 인하공전 주변 맛집을 고르고 바로 착석 예약해 보세요.
            </p>
            <button
              type="button"
              onClick={onBrowseRestaurants}
              className="mt-5 inline-flex min-h-[46px] items-center rounded-full bg-[#4F46E5] px-6 text-sm font-bold text-white shadow-md shadow-[#4F46E5]/25 hover:bg-[#4338CA]"
            >
              공강 맛집 둘러보기
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {visibleList.map((res) => {
              const restaurantName = res.restaurant?.name ?? '인하공전 제휴 맛집';
              const campusZone = res.restaurant?.campus_zone ?? '후문';
              const walkMinutes = res.restaurant?.walk_minutes ?? 4;
              const basePrice = res.restaurant?.price_krw ?? 9500;
              const discountKrw = res.restaurant?.discount_krw ?? 0;
              const finalPrice = Math.max(0, basePrice - discountKrw);
              const isCheckedIn = res.status === '체크인 완료';
              const isCancelled = res.status === '취소';

              return (
                <div
                  key={res.id}
                  className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start"
                >
                  {/* Pass Card */}
                  <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs lg:col-span-7">
                    <div
                      className={`h-1.5 w-full ${
                        isCheckedIn
                          ? 'bg-[#16A34A]'
                          : isCancelled
                            ? 'bg-slate-300'
                            : 'bg-[#4F46E5]'
                      }`}
                    />
                    <div className="p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold text-white tabular-nums ${
                            isCheckedIn
                              ? 'bg-[#16A34A]'
                              : isCancelled
                                ? 'bg-slate-500'
                                : 'bg-[#EA580C]'
                          }`}
                        >
                          D-Day {res.slot_time} {res.status}
                        </span>

                        <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-bold text-[#4F46E5] tabular-nums">
                          <Footprints className="h-3.5 w-3.5" />
                          <span>
                            {campusZone} 도보 {walkMinutes}분 · 지금 출발 권장
                          </span>
                        </span>
                      </div>

                      <h2 className="mt-4 text-xl font-extrabold tracking-tight text-slate-900">
                        {restaurantName}
                      </h2>
                      <p className="mt-1 text-sm text-slate-600 tabular-nums">
                        {res.seat_type}({res.guest_count}명) · 선주문{' '}
                        {res.preordered_menu}{' '}
                        <strong className="font-bold text-slate-900">
                          {finalPrice.toLocaleString()}원
                        </strong>
                      </p>
                      {discountKrw > 0 && (
                        <p className="mt-1 text-xs font-bold text-[#EA580C] tabular-nums">
                          선예약 {discountKrw.toLocaleString()}원 할인 적용
                        </p>
                      )}

                      {/* Dashed QR Box */}
                      <div className="mt-5 flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-[#F8FAFC] p-5 text-center">
                        <QrCodeGraphic code={res.qr_code} size={142} />
                        <p className="mt-4 text-sm font-bold text-slate-900">
                          매장 입구에서 스캔하면 웨이팅 없이 바로 착석해요
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500 tabular-nums">
                          <span className="font-bold text-[#4F46E5]">
                            예약번호 {res.qr_code}
                          </span>
                          <span aria-hidden="true">|</span>
                          <span>QR 체크인 시 단골 스탬프 +1 적립</span>
                        </div>

                        {!isCancelled && (
                          <button
                            type="button"
                            disabled={isCheckedIn || updatingId === res.id}
                            onClick={() => handleCheckIn(res)}
                            className={`mt-4 inline-flex min-h-[46px] w-full max-w-xs items-center justify-center gap-2 rounded-full px-5 text-sm font-bold transition-all ${
                              isCheckedIn
                                ? 'bg-[#ECFDF5] text-[#059669] ring-1 ring-emerald-200'
                                : 'bg-[#4F46E5] text-white shadow-md shadow-[#4F46E5]/20 hover:bg-[#4338CA]'
                            }`}
                          >
                            {isCheckedIn ? (
                              <>
                                <CheckCircle2 className="h-4 w-4" />
                                <span>체크인 완료 · 착석 확인됨</span>
                              </>
                            ) : updatingId === res.id ? (
                              <span>체크인 처리 중...</span>
                            ) : (
                              <>
                                <QrCode className="h-4 w-4" />
                                <span>QR 체크인 완료하기</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </section>

                  {/* Timeline & Actions Column */}
                  <div className="space-y-3 lg:col-span-5">
                    {timetableSynced && (
                      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-base font-extrabold text-slate-900">
                            공강 일정 연동 타임라인
                          </h3>
                          <span className="text-xs font-bold text-[#4F46E5] tabular-nums">
                            여유 10분 확보
                          </span>
                        </div>

                        <div className="mt-4 grid grid-cols-3 gap-2 tabular-nums">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="h-2.5 w-2.5 rounded-full bg-slate-500" />
                              <div className="h-0.5 flex-1 bg-slate-200" />
                            </div>
                            <p className="mt-2 text-sm font-extrabold text-slate-900">
                              11:50
                            </p>
                            <p className="text-xs text-slate-500">수업 종료</p>
                          </div>

                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="h-2.5 w-2.5 rounded-full bg-[#4F46E5]" />
                              <div className="h-0.5 flex-1 bg-[#4F46E5]" />
                            </div>
                            <p className="mt-2 text-sm font-extrabold text-[#4F46E5]">
                              {res.slot_time}
                            </p>
                            <p className="text-xs font-medium text-slate-600">
                              식사 예약(25분)
                            </p>
                          </div>

                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" />
                            </div>
                            <p className="mt-2 text-sm font-extrabold text-slate-900">
                              12:50
                            </p>
                            <p className="text-xs leading-snug text-slate-500">
                              다음 강의실 복귀 (여유 10분)
                            </p>
                          </div>
                        </div>
                      </section>
                    )}

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenChatForReservation(res, true)}
                        className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-full border border-[#4F46E5]/50 bg-white px-3 text-xs font-bold text-[#4F46E5] transition-colors hover:bg-[#EEF2FF] sm:text-sm whitespace-nowrap"
                      >
                        <Clock className="h-4 w-4 shrink-0" />
                        <span>수업 연장 (+10분 알림)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenChatForReservation(res, false)}
                        className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-50 sm:text-sm whitespace-nowrap"
                      >
                        <MessageSquare className="h-4 w-4 shrink-0" />
                        <span>1:1 매장 문의</span>
                      </button>
                    </div>

                    {!isCancelled && !isCheckedIn && (
                      <div className="flex items-center justify-center gap-3 pt-1 text-xs text-slate-400">
                        <span>15분 전까지 무료 변경·취소</span>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => handleCancelReservation(res)}
                          className="font-semibold text-slate-500 underline-offset-2 hover:text-rose-600 hover:underline"
                        >
                          예약 취소하기
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
