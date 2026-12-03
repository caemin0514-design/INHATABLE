import type { DepartureZone, OnboardingPrefs, Restaurant } from '../types/inha';

export const MOOD_TAGS = [
  '#혼밥환영',
  '#팀플·회식',
  '#가성비 1만원이하',
  '#감성카페·디저트',
  '#데이트',
  '#빠른서빙',
] as const;

export function getShortZoneLabel(zone: DepartureZone): string {
  if (zone === '인하공전 정문') return '공전 정문';
  if (zone === '인하공전 후문') return '공전 후문';
  return '인하대역';
}

export function matchesZone(campusZone: string, departureZone: DepartureZone): boolean {
  const normalized = (campusZone || '').trim();
  if (departureZone === '인하공전 정문') return normalized.includes('정문');
  if (departureZone === '인하공전 후문') return normalized.includes('후문');
  return normalized.includes('인하대') || normalized.includes('역');
}

export function fitsGapTime(restaurant: Restaurant, gapMinutes: number): boolean {
  if (gapMinutes >= 180) return true;
  const estimatedMinutes = restaurant.walk_minutes * 2 + restaurant.avg_cook_minutes + 20;
  return estimatedMinutes <= gapMinutes;
}

export function matchesTag(restaurant: Restaurant, tag: string): boolean {
  const badge = `${restaurant.seat_badge} ${restaurant.category} ${restaurant.name}`;
  switch (tag) {
    case '#혼밥환영':
      return (
        badge.includes('혼밥') ||
        badge.includes('1인') ||
        badge.includes('바로착석') ||
        restaurant.price_krw <= 10500
      );
    case '#팀플·회식':
      return (
        badge.includes('팀플') ||
        badge.includes('단체') ||
        badge.includes('마라') ||
        badge.includes('고기') ||
        restaurant.price_krw >= 10000
      );
    case '#가성비 1만원이하':
      return restaurant.price_krw <= 10000;
    case '#감성카페·디저트':
      return (
        badge.includes('카페') ||
        badge.includes('디저트') ||
        badge.includes('베이커리') ||
        badge.includes('커피')
      );
    case '#데이트':
      return restaurant.rating >= 4.7 || badge.includes('파스타') || badge.includes('일식');
    case '#빠른서빙':
      return restaurant.avg_cook_minutes <= 8;
    default:
      return true;
  }
}

export function filterRestaurantsByOnboarding(
  restaurants: Restaurant[],
  prefs: OnboardingPrefs,
): Restaurant[] {
  const filtered = restaurants.filter((item) => {
    const gapOk = fitsGapTime(item, prefs.gapMinutes);
    const zonePriority = matchesZone(item.campus_zone, prefs.departureZone);
    const tagOk =
      prefs.tags.length === 0 || prefs.tags.some((tag) => matchesTag(item, tag));
    return gapOk && (zonePriority || tagOk);
  });

  return filtered.length > 0 ? filtered : restaurants;
}

export function getSuggestedMenus(restaurant: Restaurant): { name: string; price: number }[] {
  const category = restaurant.category || '';
  const basePrice = restaurant.price_krw || 9000;

  if (category.includes('카츠') || category.includes('일식')) {
    return [
      { name: '등심카츠 정식', price: basePrice },
      { name: '치즈카츠 정식', price: basePrice + 1500 },
      { name: '미니우동 + 돈카츠 세트', price: basePrice + 1000 },
    ];
  }
  if (category.includes('정식') || category.includes('한식') || category.includes('백반')) {
    return [
      { name: '1인 제육쌈 정식', price: basePrice },
      { name: '순두부찌개 + 계란말이', price: basePrice - 500 },
      { name: '고등어구이 1인 반상', price: basePrice + 1000 },
    ];
  }
  if (category.includes('마라') || category.includes('중식')) {
    return [
      { name: '1인 맞춤 마라탕 (보통맛)', price: basePrice },
      { name: '마라샹궈 + 공기밥 세트', price: basePrice + 2000 },
      { name: '미니 꿔바로우 추가', price: basePrice + 3000 },
    ];
  }
  if (category.includes('카페') || category.includes('디저트')) {
    return [
      { name: '아메리카노 + 크로플 세트', price: basePrice },
      { name: '바닐라라떼 + 소금빵', price: basePrice + 1000 },
    ];
  }

  return [
    { name: `${restaurant.name} 대표 메뉴`, price: basePrice },
    { name: '공강 스피드 1인 세트', price: basePrice + 1000 },
  ];
}
