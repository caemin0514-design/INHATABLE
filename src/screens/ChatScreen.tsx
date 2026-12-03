import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BellRing,
  Megaphone,
  Send,
} from 'lucide-react';
import { RestaurantImage } from '../components/RestaurantImage';
import type {
  ChatMessage,
  ReservationWithRestaurant,
  Restaurant,
} from '../types/inha';

interface ChatScreenProps {
  restaurant: Restaurant | null;
  latestReservation: ReservationWithRestaurant | null;
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  onBack: () => void;
  onOpenReservationDetail: () => void;
}

const QUICK_CHIPS = [
  '단체석(4~8인) 문의',
  '메뉴 선조리 요청',
  '10분 늦을 것 같아요',
];

export function ChatScreen({
  restaurant,
  latestReservation,
  messages,
  onSendMessage,
  onBack,
  onOpenReservationDetail,
}: ChatScreenProps) {
  const [inputText, setInputText] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const storeName =
    latestReservation?.restaurant?.name ?? restaurant?.name ?? '용현카츠 인하후문점';
  const storeImage =
    latestReservation?.restaurant?.image_url ?? restaurant?.image_url ?? null;
  const storeCategory =
    latestReservation?.restaurant?.category ?? restaurant?.category ?? '식당';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setInputText('');
  };

  const renderRealtimeBannerText = () => {
    if (!latestReservation) {
      return '실시간 호출 알림: 선예약 시 대기 없이 바로 좌석으로 안내해 드려요';
    }
    if (latestReservation.status === '체크인 완료') {
      return `실시간 호출 알림: QR 체크인 완료! ${latestReservation.seat_type}으로 바로 착석해 주세요 (${latestReservation.preordered_menu} 조리 시작)`;
    }
    if (latestReservation.status === '취소') {
      return `실시간 알림: 예약(${latestReservation.qr_code})이 취소 처리되었습니다.`;
    }
    return `실시간 호출 알림: 내 앞 대기 1팀 · 예상 입장 4분 후 (5분 내 ${latestReservation.qr_code} QR 체크인 시 우선 입장 보장)`;
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F7FB] pb-[136px]">
      {/* Store Chat Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="뒤로 가기"
              onClick={onBack}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-slate-200">
              <RestaurantImage
                src={storeImage}
                alt={storeName}
                category={storeCategory}
                className="h-full w-full"
              />
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-base font-extrabold text-slate-900">
                {storeName}
              </h1>
              <p className="truncate text-xs font-semibold text-[#16A34A]">
                영업 중 · 평균 응답 2분 이내
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenReservationDetail}
            className="min-h-[38px] shrink-0 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-200 whitespace-nowrap"
          >
            예약 상세
          </button>
        </div>
      </header>

      {/* Top Sticky Real-time Alert & Reservation Summary */}
      <div className="mx-auto w-full max-w-4xl space-y-3 px-4 pt-3 sm:px-6">
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#FDBA74] bg-[#FFF1EC] px-4 py-3 text-xs font-bold text-[#9A3412] sm:text-sm">
          <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" />
          <span className="leading-snug">{renderRealtimeBannerText()}</span>
        </div>

        {latestReservation ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-2.5 text-center text-xs font-medium text-slate-600 shadow-xs tabular-nums">
            오늘{' '}
            <strong className="font-bold text-slate-900">
              {latestReservation.slot_time}
            </strong>{' '}
            예약(
            <strong className="font-bold text-[#4F46E5]">
              {latestReservation.qr_code}
            </strong>
            ) · {latestReservation.seat_type} · {latestReservation.preordered_menu} ·{' '}
            <strong
              className={
                latestReservation.status === '체크인 완료'
                  ? 'text-[#16A34A]'
                  : latestReservation.status === '취소'
                    ? 'text-slate-500'
                    : 'text-[#EA580C]'
              }
            >
              {latestReservation.status}
            </strong>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-2.5 text-center text-xs font-medium text-slate-500">
            아직 확정된 예약이 없습니다. 매장 선택 후 예약하면 실시간 대기열과 연동됩니다.
          </div>
        )}
      </div>

      {/* Messages Stream */}
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-3.5 px-4 pt-4 sm:px-6">
        {messages.map((msg) => {
          if (msg.sender === 'system') {
            return (
              <div
                key={msg.id}
                className="mx-auto max-w-md rounded-2xl border border-slate-200/80 bg-white px-4 py-2.5 text-center text-xs font-medium text-slate-600 shadow-xs"
              >
                {msg.text}
              </div>
            );
          }

          if (msg.sender === 'queue') {
            return (
              <div key={msg.id} className="flex items-start gap-2.5">
                <span className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#FDBA74] bg-[#FFF1EC] text-[#EA580C]">
                  <Megaphone className="h-4 w-4" />
                </span>
                <div className="max-w-[85%] rounded-2xl border border-[#FDBA74] bg-[#FFF1EC] px-4 py-3 text-sm text-slate-800 shadow-xs sm:max-w-lg">
                  <p className="text-xs font-extrabold text-[#C2410C]">
                    {msg.title ?? '실시간 대기열 호출'}
                  </p>
                  <p className="mt-1 leading-relaxed text-slate-800">{msg.text}</p>
                  <p className="mt-1.5 text-[11px] font-medium text-[#C2410C]/70 tabular-nums">
                    {msg.timestamp}
                  </p>
                </div>
              </div>
            );
          }

          if (msg.sender === 'user') {
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[82%] rounded-2xl rounded-tr-sm bg-[#4F46E5] px-4 py-3 text-sm leading-relaxed text-white shadow-xs sm:max-w-md">
                  <p>{msg.text}</p>
                  <p className="mt-1 text-right text-[11px] text-indigo-100/80 tabular-nums">
                    {msg.timestamp}
                  </p>
                </div>
              </div>
            );
          }

          return (
            <div key={msg.id} className="flex items-start gap-2.5">
              <div className="mt-1 h-9 w-9 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-white">
                <RestaurantImage
                  src={storeImage}
                  alt={storeName}
                  category={storeCategory}
                  className="h-full w-full"
                />
              </div>
              <div className="max-w-[82%] rounded-2xl rounded-tl-sm border border-slate-200/80 bg-white px-4 py-3 text-sm leading-relaxed text-slate-800 shadow-xs sm:max-w-md">
                <p>{msg.text}</p>
                <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
                  {msg.timestamp}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </main>

      {/* Fixed Quick Chips + Input Bar above BottomNav */}
      <div className="fixed bottom-16 left-0 right-0 z-30 border-t border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-4xl px-4 py-2.5 sm:px-6">
          <div className="no-scrollbar mb-2 flex items-center gap-2 overflow-x-auto">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => onSendMessage(chip)}
                className="min-h-[34px] shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1 text-xs font-bold text-slate-700 transition-colors hover:border-[#4F46E5]/50 hover:bg-[#EEF2FF] hover:text-[#4F46E5] whitespace-nowrap"
              >
                {chip}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="매장에 궁금한 점을 입력하세요..."
              className="h-11 flex-1 rounded-full border border-slate-200 bg-[#F8FAFC] px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              aria-label="메시지 전송"
              disabled={!inputText.trim()}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#4F46E5] text-white shadow-sm transition-colors hover:bg-[#4338CA] disabled:opacity-45"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
