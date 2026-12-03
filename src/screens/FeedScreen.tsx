import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  ChevronDown,
  Clock,
  Coffee,
  Copy,
  MapPin,
  PiggyBank,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  UserRound,
  Users,
  Zap,
} from 'lucide-react';
import { RestaurantImage } from '../components/RestaurantImage';
import {
  fitsGapTime,
  getShortZoneLabel,
  matchesTag,
  matchesZone,
} from '../lib/filters';
import type { DepartureZone, OnboardingPrefs, Restaurant } from '../types/inha';

interface FeedScreenProps {
  restaurants: Restaurant[];
  loading: boolean;
  errorMessage: string | null;
  errorCode: string | null;
  onRetry: () => void;
  prefs: OnboardingPrefs;
  onChangePrefs: (next: OnboardingPrefs) => void;
  onSelectRestaurant: (restaurant: Restaurant) => void;
  onOpenOnboarding: () => void;
  onOpenReservations: () => void;
  upcomingCount: number;
  mode: 'home' | 'explore';
}

type FeedFilterChip =
  | '전체'
  | '지금 바로착석'
  | '공강 60분컷'
  | '혼밥환영'
  | '팀플·회식'
  | '가성비 1만원이하';

const FILTER_CHIPS: FeedFilterChip[] = [
  '전체',
  '지금 바로착석',
  '공강 60분컷',
  '혼밥환영',
  '팀플·회식',
  '가성비 1만원이하',
];

const ZONES: DepartureZone[] = ['인하공전 정문', '인하공전 후문', '인하대역 방면'];

export function FeedScreen({
  restaurants,
  loading,
  errorMessage,
  errorCode,
  onRetry,
  prefs,
  onChangePrefs,
  onSelectRestaurant,
  onOpenOnboarding,
  onOpenReservations,
  upcomingCount,
  mode,
}: FeedScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeChip, setActiveChip] = useState<FeedFilterChip>('전체');
  const [zoneMenuOpen, setZoneMenuOpen] = useState(false);
  const [curationFilter, setCurationFilter] = useState<
    'none' | 'front-budget' | 'back-team' | 'station-cafe'
  >('none');
  const [copiedSql, setCopiedSql] = useState(false);

  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const currentTimeStr = `${hh}:${mm}`;
  const remainingMinutes = prefs.gapMinutes >= 180 ? 120 : Math.max(30, prefs.gapMinutes - 2);

  const filteredRestaurants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return restaurants.filter((item) => {
      if (q) {
        const hay = `${item.name} ${item.category} ${item.campus_zone} ${item.seat_badge}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (curationFilter === 'front-budget') {
        if (!item.campus_zone.includes('정문') || item.price_krw > 10000) return false;
      } else if (curationFilter === 'back-team') {
        if (
          !item.campus_zone.includes('후문') &&
          !item.seat_badge.includes('팀플') &&
          !item.seat_badge.includes('단체')
        ) {
          return false;
        }
      } else if (curationFilter === 'station-cafe') {
        if (!matchesTag(item, '#감성카페·디저트') && !item.campus_zone.includes('역')) {
          return false;
        }
      }

      if (activeChip === '지금 바로착석') {
        if (!item.seat_badge.includes('바로') && !item.seat_badge.includes('잔여') && !item.seat_badge.includes('0분')) {
          return false;
        }
      } else if (activeChip === '공강 60분컷') {
        if (!fitsGapTime(item, 60)) return false;
      } else if (activeChip === '혼밥환영') {
        if (!matchesTag(item, '#혼밥환영')) return false;
      } else if (activeChip === '팀플·회식') {
        if (!matchesTag(item, '#팀플·회식')) return false;
      } else if (activeChip === '가성비 1만원이하') {
        if (item.price_krw > 10000) return false;
      }

      if (mode === 'home' && activeChip === '전체' && curationFilter === 'none' && !q) {
        return fitsGapTime(item, prefs.gapMinutes);
      }

      return true;
    });
  }, [restaurants, searchQuery, curationFilter, activeChip, mode, prefs.gapMinutes]);

  const frontBudgetCount = useMemo(
    () =>
      restaurants.filter((r) => r.campus_zone.includes('정문') && r.price_krw <= 10000)
        .length,
    [restaurants],
  );

  const sortedForDisplay = useMemo(() => {
    return [...filteredRestaurants].sort((a, b) => {
      const aZone = matchesZone(a.campus_zone, prefs.departureZone) ? 0 : 1;
      const bZone = matchesZone(b.campus_zone, prefs.departureZone) ? 0 : 1;
      if (aZone !== bZone) return aZone - bZone;
      return b.rating - a.rating;
    });
  }, [filteredRestaurants, prefs.departureZone]);

  const sqlFix = `GRANT SELECT ON public.restaurants TO anon;\nGRANT SELECT, INSERT, UPDATE ON public.reservations TO anon;`;

  const handleCopySql = () => {
    navigator.clipboard?.writeText(sqlFix).catch(() => {});
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#F6F7FB] pb-24">
      {/* Top Location & Gap Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="relative flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setZoneMenuOpen((prev) => !prev)}
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-1.5 text-left transition-colors hover:bg-slate-100"
            >
              <MapPin className="h-4 w-4 shrink-0 text-[#4F46E5]" />
              <span className="truncate text-sm font-extrabold text-slate-900 sm:text-base">
                {getShortZoneLabel(prefs.departureZone)} · 도보
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
            </button>

            <button
              type="button"
              onClick={onOpenOnboarding}
              className="flex min-h-[34px] items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-bold text-[#4F46E5] transition-colors hover:bg-indigo-100 whitespace-nowrap shrink-0 tabular-nums"
            >
              <Clock className="h-3.5 w-3.5" />
              <span>
                {prefs.gapMinutes >= 180
                  ? '방과 후 자유 시간'
                  : `다음 수업까지 ${remainingMinutes}분 남음`}
              </span>
            </button>

            {zoneMenuOpen && (
              <div className="absolute left-0 top-12 z-50 w-52 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg">
                {ZONES.map((zone) => (
                  <button
                    key={zone}
                    type="button"
                    onClick={() => {
                      onChangePrefs({ ...prefs, departureZone: zone });
                      setZoneMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
                      prefs.departureZone === zone
                        ? 'bg-[#EEF2FF] text-[#4F46E5]'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{zone}</span>
                    {prefs.departureZone === zone && (
                      <span className="text-xs font-bold">선택됨</span>
                    )}
                  </button>
                ))}
                <div className="my-1 h-px bg-slate-100" />
                <button
                  type="button"
                  onClick={() => {
                    setZoneMenuOpen(false);
                    onOpenOnboarding();
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50"
                >
                  <span>공강 시간·인원 다시 설정</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            aria-label="내 예약 알림 보기"
            onClick={onOpenReservations}
            className="relative flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 shrink-0"
          >
            <Bell className="h-5 w-5" />
            {upcomingCount > 0 && (
              <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#EA580C]" />
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 pt-4 sm:px-6">
        {/* Search Input */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="메뉴, 정문·후문 식당명 검색 (예: 8,000원대 덮밥)"
            className="h-12 w-full rounded-full border border-slate-200/90 bg-white pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
          />
        </div>

        {/* Dynamic Time-fit Banner */}
        <div className="flex items-start gap-2.5 rounded-2xl bg-[#EEF2FF] px-4 py-3 text-xs font-semibold text-[#3730A3] sm:items-center sm:text-sm">
          <Zap className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5] sm:mt-0" />
          <span>
            {currentTimeStr} 기준 ·{' '}
            {prefs.gapMinutes >= 180
              ? '방과 후 여유롭게 즐기는 인하공전 주변 인기 매장을 모았어요'
              : `공강 ${prefs.gapMinutes}분 내 왕복+식사 완료 가능 매장만 모았어요`}
          </span>
        </div>

        {/* Filter Chips */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          {FILTER_CHIPS.map((chip) => {
            const active = activeChip === chip && curationFilter === 'none';
            return (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  setCurationFilter('none');
                  setActiveChip(chip);
                }}
                className={`min-h-[40px] rounded-full px-4 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#4F46E5] text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-[#4F46E5]/40'
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>

        {/* Campus Curation Cards */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
              캠퍼스 맞춤 큐레이션
            </h2>
            <span className="text-xs font-medium text-slate-400">인하공전 기준</span>
          </div>

          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-3 md:overflow-visible">
            <button
              type="button"
              onClick={() =>
                setCurationFilter((prev) =>
                  prev === 'front-budget' ? 'none' : 'front-budget',
                )
              }
              className={`flex min-w-[235px] flex-col justify-between rounded-2xl border p-4 text-left transition-all md:min-w-0 ${
                curationFilter === 'front-budget'
                  ? 'border-[#4F46E5] bg-[#EEF2FF]/60 shadow-sm'
                  : 'border-slate-200/80 bg-white hover:border-[#4F46E5]/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4F46E5]">
                  <PiggyBank className="h-5 w-5" />
                </span>
                <span className="text-xs font-bold text-[#4F46E5] tabular-nums">
                  {frontBudgetCount > 0 ? `${frontBudgetCount}곳` : '가성비'}
                </span>
              </div>
              <p className="mt-3 text-sm font-bold leading-snug text-slate-900">
                정문 도보 3분 · 1만원 이하 가성비
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                setCurationFilter((prev) => (prev === 'back-team' ? 'none' : 'back-team'))
              }
              className={`flex min-w-[235px] flex-col justify-between rounded-2xl border p-4 text-left transition-all md:min-w-0 ${
                curationFilter === 'back-team'
                  ? 'border-[#4F46E5] bg-[#EEF2FF]/60 shadow-sm'
                  : 'border-slate-200/80 bg-white hover:border-[#4F46E5]/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF1EC] text-[#EA580C]">
                  <Users className="h-5 w-5" />
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  콘센트·넓은 좌석
                </span>
              </div>
              <p className="mt-3 text-sm font-bold leading-snug text-slate-900">
                후문 먹자골목 · 4~8인 팀플 단체석
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                setCurationFilter((prev) =>
                  prev === 'station-cafe' ? 'none' : 'station-cafe',
                )
              }
              className={`flex min-w-[235px] flex-col justify-between rounded-2xl border p-4 text-left transition-all md:min-w-0 ${
                curationFilter === 'station-cafe'
                  ? 'border-[#4F46E5] bg-[#EEF2FF]/60 shadow-sm'
                  : 'border-slate-200/80 bg-white hover:border-[#4F46E5]/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#059669]">
                  <Coffee className="h-5 w-5" />
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  공강 카공·디저트
                </span>
              </div>
              <p className="mt-3 text-sm font-bold leading-snug text-slate-900">
                인하대역 · 감성카페·디저트
              </p>
            </button>
          </div>
        </section>

        {/* Restaurant Feed List */}
        <section>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
              {mode === 'explore'
                ? '인하공전 전체 제휴 맛집'
                : '지금 바로 예약 가능한 맛집'}
            </h2>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              {sortedForDisplay.length}곳
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-4"
                >
                  <div className="h-44 w-full animate-pulse rounded-2xl bg-slate-200/70" />
                  <div className="mt-4 h-5 w-2/3 animate-pulse rounded bg-slate-200/70" />
                  <div className="mt-2 h-4 w-1/2 animate-pulse rounded bg-slate-200/60" />
                  <div className="mt-4 h-9 w-full animate-pulse rounded-xl bg-slate-100" />
                </div>
              ))}
            </div>
          ) : errorMessage ? (
            <div className="rounded-3xl border border-orange-200 bg-white p-5 shadow-xs sm:p-6">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FFF1EC] text-[#EA580C]">
                  <AlertCircle className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-bold text-slate-900">
                    Supabase 데이터베이스 조회 권한 확인이 필요합니다
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    {errorCode ? `[${errorCode}] ` : ''}
                    {errorMessage}
                  </p>
                  {errorCode === '42501' && (
                    <div className="mt-3 rounded-2xl bg-slate-900 p-3 text-xs text-slate-100">
                      <div className="mb-1.5 flex items-center justify-between text-slate-400">
                        <span>Supabase SQL Editor에서 아래 권한을 허용해 주세요</span>
                        <button
                          type="button"
                          onClick={handleCopySql}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-xs font-semibold text-white hover:bg-slate-700"
                        >
                          <Copy className="h-3 w-3" />
                          <span>{copiedSql ? '복사됨' : 'SQL 복사'}</span>
                        </button>
                      </div>
                      <pre className="overflow-x-auto font-mono-num leading-relaxed">
                        {sqlFix}
                      </pre>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={onRetry}
                    className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#4F46E5] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#4338CA]"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>다시 불러오기</span>
                  </button>
                </div>
              </div>
            </div>
          ) : sortedForDisplay.length === 0 ? (
            <div className="rounded-3xl border border-slate-200/80 bg-white p-8 text-center">
              <Sparkles className="mx-auto h-8 w-8 text-[#4F46E5]" />
              <p className="mt-3 text-base font-bold text-slate-900">
                선택한 조건에 맞는 매장이 없습니다
              </p>
              <p className="mt-1 text-sm text-slate-500">
                검색어나 필터를 초기화하면 인하공전 전체 매장을 볼 수 있어요.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveChip('전체');
                  setCurationFilter('none');
                }}
                className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-[#EEF2FF] px-5 py-2 text-sm font-bold text-[#4F46E5] hover:bg-indigo-100"
              >
                필터 초기화
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {sortedForDisplay.map((restaurant) => {
                const isZeroWait =
                  restaurant.seat_badge.includes('0분') ||
                  restaurant.seat_badge.includes('바로');

                return (
                  <article
                    key={restaurant.id}
                    onClick={() => onSelectRestaurant(restaurant)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectRestaurant(restaurant);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    className="group cursor-pointer overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-[#4F46E5]/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]"
                  >
                    <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                      <RestaurantImage
                        src={restaurant.image_url}
                        alt={restaurant.name}
                        category={restaurant.category}
                        className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold text-white shadow-sm whitespace-nowrap ${
                            isZeroWait ? 'bg-[#16A34A]' : 'bg-[#EA580C]'
                          }`}
                        >
                          {restaurant.seat_badge}
                        </span>
                        <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-slate-800 shadow-sm backdrop-blur-xs whitespace-nowrap tabular-nums">
                          {restaurant.campus_zone} 도보 {restaurant.walk_minutes}분
                        </span>
                      </div>
                    </div>

                    <div className="p-4">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="truncate text-lg font-extrabold tracking-tight text-slate-900">
                          {restaurant.name}
                        </h3>
                        <span className="shrink-0 text-xs font-medium text-slate-500">
                          {restaurant.category}
                        </span>
                      </div>

                      <div className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600 tabular-nums">
                        <span>
                          대표{' '}
                          <strong className="font-bold text-slate-900">
                            {restaurant.price_krw.toLocaleString()}원
                          </strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        <span className="font-semibold text-slate-800">
                          {Number(restaurant.rating).toFixed(1)}
                        </span>
                        <span className="text-slate-500">
                          (QR 인증 {restaurant.qr_verified_count})
                        </span>
                      </div>

                      <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#EEF2FF] px-3 py-2 text-xs font-semibold text-[#4F46E5] tabular-nums">
                        {restaurant.seat_badge.includes('혼밥') ? (
                          <UserRound className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <Clock className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span className="truncate">
                          {prefs.gapMinutes >= 180
                            ? `평균 서빙 ${restaurant.avg_cook_minutes}분 · 빠른 식사 가능`
                            : `공강 ${prefs.gapMinutes}분 내 완료 가능 · 평균 서빙 ${restaurant.avg_cook_minutes}분`}
                        </span>
                      </div>

                      <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs tabular-nums">
                        <span className="text-slate-500">
                          오늘 인하공전 학우 예약 진행 중
                        </span>
                        {restaurant.discount_krw > 0 ? (
                          <span className="font-bold text-[#EA580C]">
                            선예약 {restaurant.discount_krw.toLocaleString()}원 할인
                          </span>
                        ) : (
                          <span className="font-bold text-[#4F46E5]">보증금 0원 확정</span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
