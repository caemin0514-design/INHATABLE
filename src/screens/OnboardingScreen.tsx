import { BadgeCheck, Minus, Plus, TrendingUp, Utensils } from 'lucide-react';
import { MOOD_TAGS, filterRestaurantsByOnboarding } from '../lib/filters';
import type { DepartureZone, GapDuration, OnboardingPrefs, Restaurant } from '../types/inha';

interface OnboardingScreenProps {
  prefs: OnboardingPrefs;
  onChangePrefs: (next: OnboardingPrefs) => void;
  restaurants: Restaurant[];
  onComplete: () => void;
  onSkip: () => void;
}

const DEPARTURE_OPTIONS: DepartureZone[] = [
  '인하공전 정문',
  '인하공전 후문',
  '인하대역 방면',
];

const GAP_OPTIONS: { value: GapDuration; label: string }[] = [
  { value: 45, label: '45분' },
  { value: 60, label: '60분·추천' },
  { value: 90, label: '90분' },
  { value: 180, label: '방과 후' },
];

export function OnboardingScreen({
  prefs,
  onChangePrefs,
  restaurants,
  onComplete,
  onSkip,
}: OnboardingScreenProps) {
  const matchedRestaurants = filterRestaurantsByOnboarding(restaurants, prefs);
  const matchedCount = restaurants.length > 0 ? matchedRestaurants.length : 0;

  const toggleTag = (tag: string) => {
    const exists = prefs.tags.includes(tag);
    const nextTags = exists
      ? prefs.tags.filter((t) => t !== tag)
      : [...prefs.tags, tag];
    onChangePrefs({ ...prefs, tags: nextTags });
  };

  const adjustGuest = (delta: number) => {
    const next = Math.min(8, Math.max(1, prefs.guestCount + delta));
    onChangePrefs({ ...prefs, guestCount: next });
  };

  const headlineGap = prefs.gapMinutes >= 180 ? '방과 후' : `공강 ${prefs.gapMinutes}분`;

  return (
    <div className="min-h-screen bg-[#F6F7FB] pb-28">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2 shrink-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4F46E5]">
              <Utensils className="h-4 w-4" strokeWidth={2.4} />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-[#4F46E5]">
              InhaTable
            </span>
          </div>

          <div className="flex flex-1 items-center justify-center gap-2.5 max-w-[180px]">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div className="h-full w-full rounded-full bg-[#4F46E5]" />
            </div>
            <span className="text-xs font-semibold text-slate-500 tabular-nums shrink-0">
              1/1
            </span>
          </div>

          <button
            type="button"
            onClick={onSkip}
            className="min-h-[44px] px-2 text-sm font-medium text-slate-500 transition-colors hover:text-slate-800 whitespace-nowrap shrink-0"
          >
            건너뛰기
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pt-6 sm:px-6 lg:pt-8">
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl text-balance">
            {headlineGap}, 줄 서다 끝내지 마세요
          </h1>
          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            인하공전 정문·후문에서 지금 바로 앉는 맛집만 골라드릴게요.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
          {/* Card 1: Departure & Gap Duration */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">어디서 출발하세요?</h2>
                <span className="text-xs text-slate-400">도보 시간 계산 기준</span>
              </div>
              <div className="mt-3.5 flex flex-wrap gap-2">
                {DEPARTURE_OPTIONS.map((zone) => {
                  const selected = prefs.departureZone === zone;
                  return (
                    <button
                      key={zone}
                      type="button"
                      onClick={() => onChangePrefs({ ...prefs, departureZone: zone })}
                      className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                        selected
                          ? 'bg-[#4F46E5] text-white shadow-sm shadow-[#4F46E5]/25'
                          : 'border border-slate-200 bg-white text-slate-700 hover:border-[#4F46E5]/40 hover:bg-slate-50'
                      }`}
                    >
                      {zone}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="my-5 h-px bg-slate-100" />

            <div>
              <h2 className="text-base font-bold text-slate-900">
                지금 공강 시간이 얼마나 되나요?
              </h2>
              <div className="mt-3.5 flex flex-wrap gap-2">
                {GAP_OPTIONS.map((opt) => {
                  const selected = prefs.gapMinutes === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChangePrefs({ ...prefs, gapMinutes: opt.value })}
                      className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                        selected
                          ? 'bg-[#4F46E5] text-white shadow-sm shadow-[#4F46E5]/25'
                          : 'border border-slate-200 bg-white text-slate-700 hover:border-[#4F46E5]/40 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-[#EEF2FF] px-3.5 py-3 text-xs font-medium text-[#3730A3] sm:text-sm">
              <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5]" />
              <span>
                인하공전 재학생의 74%가 60분 공강 기준 선예약을 사용 중이에요
              </span>
            </div>
          </section>

          {/* Card 2: Guest Count & Mood Tags */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">동행 인원</h2>
                <p className="mt-0.5 text-xs text-slate-400">최대 8명+ 선택 가능</p>
              </div>

              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-[#F8FAFC] p-1">
                <button
                  type="button"
                  aria-label="인원 줄이기"
                  onClick={() => adjustGuest(-1)}
                  disabled={prefs.guestCount <= 1}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-700 shadow-xs transition-colors hover:bg-slate-50 disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-[82px] text-center text-sm font-bold text-slate-900 tabular-nums">
                  {prefs.guestCount === 1
                    ? '1명 (혼밥)'
                    : prefs.guestCount >= 8
                      ? '8명+'
                      : `${prefs.guestCount}명`}
                </span>
                <button
                  type="button"
                  aria-label="인원 늘리기"
                  onClick={() => adjustGuest(1)}
                  disabled={prefs.guestCount >= 8}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-700 shadow-xs transition-colors hover:bg-slate-50 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="my-5 h-px bg-slate-100" />

            <div>
              <h2 className="text-base font-bold text-slate-900">
                오늘 원하는 분위기·조건
              </h2>
              <div className="mt-3.5 flex flex-wrap gap-2">
                {MOOD_TAGS.map((tag) => {
                  const selected = prefs.tags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`min-h-[44px] rounded-full px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                        selected
                          ? 'bg-[#4F46E5] text-white shadow-sm shadow-[#4F46E5]/25'
                          : 'border border-slate-200 bg-white text-slate-700 hover:border-[#4F46E5]/40 hover:bg-slate-50'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#EEF2FF] px-3.5 py-2 text-xs font-semibold text-[#4F46E5]">
              <TrendingUp className="h-3.5 w-3.5" />
              <span>오늘 인하공전 혼밥 예약 비중 68%</span>
            </div>
          </section>
        </div>
      </main>

      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/70 bg-white/95 p-4 backdrop-blur-md pb-safe">
        <div className="mx-auto max-w-4xl">
          <button
            type="button"
            onClick={onComplete}
            className="flex h-[52px] w-full items-center justify-center rounded-full bg-[#4F46E5] px-6 text-base font-bold text-white shadow-lg shadow-[#4F46E5]/25 transition-transform active:scale-[0.99] hover:bg-[#4338CA]"
          >
            {matchedCount > 0
              ? `내 공강 맞춤 맛집 ${matchedCount}곳 보기`
              : '내 공강 맞춤 맛집 보기'}
          </button>
        </div>
      </div>
    </div>
  );
}
