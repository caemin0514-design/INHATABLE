import { CalendarCheck2, Compass, Home, MessageSquare, User } from 'lucide-react';
import type { BottomTabKey } from '../types/inha';

interface BottomNavProps {
  activeTab: BottomTabKey;
  onSelectTab: (tab: BottomTabKey) => void;
  upcomingCount: number;
  hasUnreadChat: boolean;
}

const NAV_ITEMS: { key: BottomTabKey; label: string; icon: typeof Home }[] = [
  { key: 'feed', label: '홈', icon: Home },
  { key: 'explore', label: '탐색', icon: Compass },
  { key: 'checkin', label: '내 예약', icon: CalendarCheck2 },
  { key: 'chat', label: '채팅', icon: MessageSquare },
  { key: 'mypage', label: '마이', icon: User },
];

export function BottomNav({
  activeTab,
  onSelectTab,
  upcomingCount,
  hasUnreadChat,
}: BottomNavProps) {
  return (
    <nav
      aria-label="하단 주 메뉴"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/80 bg-white/95 backdrop-blur-md pb-safe"
    >
      <div className="mx-auto grid h-16 max-w-5xl grid-cols-5 items-center">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectTab(item.key)}
              className={`relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] ${
                isActive
                  ? 'text-[#4F46E5]'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <span className="relative flex items-center justify-center">
                <Icon
                  className="h-[21px] w-[21px]"
                  strokeWidth={isActive ? 2.4 : 1.9}
                  fill={isActive && item.key === 'chat' ? '#4F46E5' : 'none'}
                />
                {item.key === 'checkin' && upcomingCount > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#EA580C] px-1 text-[10px] font-bold text-white tabular-nums">
                    {upcomingCount}
                  </span>
                )}
                {item.key === 'chat' && hasUnreadChat && (
                  <span className="absolute -right-1.5 -top-1 h-2 w-2 rounded-full bg-[#EA580C]" />
                )}
              </span>
              <span
                className={`text-[11px] leading-none tracking-tight whitespace-nowrap ${
                  isActive ? 'font-bold' : 'font-medium'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
