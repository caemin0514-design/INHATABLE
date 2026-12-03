import { useMemo, useState } from 'react';
import {
  Check,
  GraduationCap,
  Settings,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { matchesTag } from '../lib/filters';
import type { ReservationWithRestaurant, Restaurant } from '../types/inha';

interface MyPageScreenProps {
  restaurants: Restaurant[];
  reservations: ReservationWithRestaurant[];
  onSelectRestaurant: (restaurant: Restaurant) => void;
  onOpenOnboarding: () => void;
}

type RankingFilter = '종합' | '정문' | '후문' | '혼밥 1위' | '팀플 회식';

const RANKING_TABS: RankingFilter[] = [
  '종합',
  '정문',
  '후문',
  '혼밥 1위',
  '팀플 회식',
];

export function MyPageScreen({
  restaurants,
  reservations,
  onSelectRestaurant,
  onOpenOnboarding,
}: MyPageScreenProps) {
  const [rankingTab, setRankingTab] = useState<RankingFilter>('종합');

  const checkedInReservations = useMemo(
    () =>
      reservations.filter(
        (r) => r.status === '체크인 완료' || r.status === '방문 완료',
      ),
    [reservations],
  );

  const activeOrCompletedReservations = useMemo(
    () => reservations.filter((r) => r.status !== '취소'),
    [reservations],
  );

  const checkedInCount = checkedInReservations.length;
  const stamps = Math.min(10, 7 + checkedInCount);
  const stampsRemaining = Math.max(0, 10 - stamps);

  const totalVisits = 14 + checkedInCount;
  const savedMinutes = 195 + checkedInCount * 15;
  const dynamicDiscountTotal = activeOrCompletedReservations.reduce(
    (sum, r) => sum + (r.restaurant?.discount_krw ?? 0),
    0,
  );
  const totalDiscount = 18500 + dynamicDiscountTotal;

  const rankedRestaurants = useMemo(() => {
    const filtered = restaurants.filter((r) => {
      if (rankingTab === '정문') return r.campus_zone.includes('정문');
      if (rankingTab === '후문') return r.campus_zone.includes('후문');
      if (rankingTab === '혼밥 1위') return matchesTag(r, '#혼밥환영');
      if (rankingTab === '팀플 회식') return matchesTag(r, '#팀플·회식');
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      if (rankingTab === '혼밥 1위') {
        if (a.price_krw !== b.price_krw) return a.price_krw - b.price_krw;
      }
      if (b.rating !== a.rating) return b.rating - a.rating;
      return b.qr_verified_count - a.qr_verified_count;
    });

    return sorted.slice(0, 5);
  }, [restaurants, rankingTab]);

  const latestVisit = checkedInReservations[0] ?? activeOrCompletedReservations[0] ?? null;

  return (
    <div className="min-h-screen bg-[#F6F7FB] pb-24">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
            My Page
          </h1>
          <button
            type="button"
            aria-label="공강 맞춤 설정 다시하기"
            onClick={onOpenOnboarding}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-4 px-4 pt-4 sm:px-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Profile, Stamps, Metrics & Insight */}
          <div className="space-y-4 lg:col-span-5">
            {/* Profile + 10 Stamps */}
            <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div className="flex items-center gap-3.5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-[#4F46E5]">
                  <GraduationCap className="h-6 w-6" />
                </span>
                <div className="min-w-0">
                  <h2 className="truncate text-base font-extrabold text-slate-900 sm:text-lg">
                    인하공전 컴퓨터정보공학과 24학번
                  </h2>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#4F46E5]">
                    <span>#혼밥마스터</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span>#가성비파</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span>#후문단골</span>
                  </p>
                </div>
              </div>

              <div className="my-4 h-px bg-slate-100" />

              <div className="grid grid-cols-10 gap-1.5">
                {Array.from({ length: 10 }).map((_, idx) => {
                  const filled = idx < stamps;
                  return (
                    <div
                      key={idx}
                      className={`flex aspect-square items-center justify-center rounded-full transition-colors ${
                        filled
                          ? 'bg-[#4F46E5] text-white'
                          : 'bg-slate-100 text-transparent'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={3} />
                    </div>
                  );
                })}
              </div>

              <p className="mt-3 text-xs font-bold text-[#4F46E5] tabular-nums">
                {stampsRemaining > 0
                  ? `단골 스탬프 ${stamps}/10개 · ${stampsRemaining}개 더 모으면 5,000원 식사권!`
                  : '단골 스탬프 10/10개 달성! 5,000원 식사권 발급 완료'}
              </p>
            </section>

            {/* 3-Column Summary Metrics */}
            <section className="grid grid-cols-3 divide-x divide-slate-100 rounded-3xl border border-slate-200/80 bg-white py-4 text-center shadow-xs tabular-nums">
              <div className="px-2">
                <p className="text-xs font-medium text-slate-500">총 방문</p>
                <p className="mt-1 text-xl font-extrabold text-slate-900">
                  {totalVisits}회
                </p>
              </div>
              <div className="px-2">
                <p className="text-xs font-medium text-slate-500">아낀 대기시간</p>
                <p className="mt-1 text-xl font-extrabold text-[#4F46E5]">
                  {savedMinutes}분
                </p>
              </div>
              <div className="px-2">
                <p className="text-xs font-medium text-slate-500">누적 할인</p>
                <p className="mt-1 text-xl font-extrabold text-[#EA580C]">
                  {totalDiscount.toLocaleString()}원
                </p>
              </div>
            </section>

            {/* Insight Banner */}
            <div className="flex items-start gap-2.5 rounded-2xl bg-[#EEF2FF] px-4 py-3.5 text-xs font-semibold text-[#3730A3] sm:text-sm">
              <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5]" />
              <span>
                인하공전 학우의 74%가 웨이팅 대신 선예약으로 공강을 아끼고 있어요
              </span>
            </div>
          </div>

          {/* Right Column: Campus Ranking & Recent Visit */}
          <div className="space-y-4 lg:col-span-7">
            <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                인하공전 캠퍼스 맛집 랭킹
              </h2>

              <div className="no-scrollbar mt-3 flex items-center gap-2 overflow-x-auto pb-1">
                {RANKING_TABS.map((tab) => {
                  const active = rankingTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setRankingTab(tab)}
                      className={`min-h-[38px] shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#4F46E5] text-white'
                          : 'border border-slate-200 bg-white text-slate-700 hover:border-[#4F46E5]/40'
                      }`}
                    >
                      {tab}
                    </button>
                  );
                })}
              </div>

              {rankedRestaurants.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">
                  해당 조건의 랭킹 데이터가 없습니다.
                </p>
              ) : (
                <div className="mt-3 divide-y divide-slate-100">
                  {rankedRestaurants.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectRestaurant(item)}
                      className="flex min-h-[64px] w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-slate-50/80"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold tabular-nums ${
                            idx === 0
                              ? 'bg-[#4F46E5] text-white'
                              : 'bg-[#EEF2FF] text-[#4F46E5]'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-slate-900 sm:text-base">
                            {item.name}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-500 tabular-nums">
                            {item.campus_zone} · QR 인증 {item.qr_verified_count}건 · ★{' '}
                            {Number(item.rating).toFixed(1)} · 평균 {item.avg_cook_minutes}분
                          </p>
                        </div>
                      </div>

                      <span className="shrink-0 text-sm font-extrabold text-slate-900 tabular-nums">
                        {item.price_krw.toLocaleString()}원
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Clean Review & Recent Visit */}
            <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div className="flex items-start gap-2.5 rounded-2xl bg-[#ECFDF5] px-4 py-3 text-xs font-bold text-[#065F46] sm:text-sm">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                <span>
                  100% QR 체크인 실방문 기반 클린 리뷰 · 광고 협찬 필터링 완료
                </span>
              </div>

              <div className="mt-4">
                <h3 className="text-sm font-extrabold text-slate-900">내 최근 방문 기록</h3>
                {latestVisit ? (
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm tabular-nums">
                    오늘 {latestVisit.slot_time} ·{' '}
                    <strong className="font-bold text-slate-900">
                      {latestVisit.restaurant?.name ?? '인하공전 제휴 맛집'}
                    </strong>{' '}
                    · {latestVisit.preordered_menu} (
                    {Math.max(
                      0,
                      (latestVisit.restaurant?.price_krw ?? 9500) -
                        (latestVisit.restaurant?.discount_krw ?? 0),
                    ).toLocaleString()}
                    원) · {latestVisit.status}
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm tabular-nums">
                    11월 28일 방문 ·{' '}
                    <strong className="font-bold text-slate-900">인하소반 1인정식</strong> ·
                    8,000원 결제 · QR 리뷰 작성 완료(스탬프 +1)
                  </p>
                )}
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
