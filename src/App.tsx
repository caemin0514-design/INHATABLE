import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import {
  fetchReservations,
  fetchRestaurants,
  supabase,
} from './lib/supabase';
import { ChatScreen } from './screens/ChatScreen';
import { CheckInScreen } from './screens/CheckInScreen';
import { FeedScreen } from './screens/FeedScreen';
import { MyPageScreen } from './screens/MyPageScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { ReservationScreen } from './screens/ReservationScreen';
import type {
  BottomTabKey,
  ChatMessage,
  OnboardingPrefs,
  Reservation,
  ReservationWithRestaurant,
  Restaurant,
  ScreenKey,
} from './types/inha';

function formatTimeNow(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function buildStoreReply(
  userText: string,
  restaurantName: string,
  latestReservation: ReservationWithRestaurant | null,
): string {
  if (userText.includes('단체석')) {
    return `안녕하세요 인하공전 학우님! ${restaurantName} 6인석 1테이블 여유 있어요. 방문 10분 전까지 메뉴 알려주시면 도착 즉시 드실 수 있게 준비해 드릴게요 :)`;
  }
  if (userText.includes('선조리')) {
    const menuLabel = latestReservation?.preordered_menu ?? '선택하신 메뉴';
    const slotLabel = latestReservation?.slot_time ?? '도착 시간';
    return `${slotLabel} 방문 기준 ${menuLabel} 선조리 요청 접수되었어요! 공강 시간에 맞춰 도착 직후 바로 서빙해 드리겠습니다.`;
  }
  if (userText.includes('늦을') || userText.includes('연장')) {
    const qrLabel = latestReservation?.qr_code ?? '예약 좌석';
    return `확인했습니다! 수업 연장 사유로 ${qrLabel} 좌석 10분 추가 홀딩해 두었어요. 조심히 천천히 오세요 :)`;
  }
  return `네, ${restaurantName}입니다! 공강 시간 내 식사하실 수 있도록 바로 확인 후 안내해 드릴게요.`;
}

const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: 'init-1',
    sender: 'user',
    text: '혹시 내일 12시 30분에 5명 팀플 뒷풀이 단체석도 가능할까요? 메뉴 미리 주문도 되나요?',
    timestamp: '12:01',
  },
  {
    id: 'init-2',
    sender: 'store',
    text: '안녕하세요 인하공전 학우님! 내일 12:30 6인석 1테이블 비어 있어요. 12:15까지 메뉴 알려주시면 도착 즉시 드실 수 있게 선조리해 드립니다 :)',
    timestamp: '12:02',
  },
  {
    id: 'init-3',
    sender: 'queue',
    title: '실시간 대기열 호출',
    text: '방금 앞 팀이 착석했어요! 지금 이동하시면 대기 없이 바로 안내해 드릴게요.',
    timestamp: '12:04',
  },
];

export default function App() {
  const [screen, setScreen] = useState<ScreenKey>('onboarding');
  const [prefs, setPrefs] = useState<OnboardingPrefs>({
    departureZone: '인하공전 후문',
    gapMinutes: 60,
    guestCount: 1,
    tags: ['#혼밥환영', '#가성비 1만원이하'],
  });

  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [restaurantsLoading, setRestaurantsLoading] = useState(true);
  const [restaurantsError, setRestaurantsError] = useState<string | null>(null);
  const [restaurantsErrorCode, setRestaurantsErrorCode] = useState<string | null>(null);

  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [reservationsLoading, setReservationsLoading] = useState(true);

  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [chatRestaurantId, setChatRestaurantId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(INITIAL_CHAT_MESSAGES);
  const [hasUnreadChat, setHasUnreadChat] = useState(false);

  const restaurantsRef = useRef<Restaurant[]>([]);
  restaurantsRef.current = restaurants;

  const processedEventsRef = useRef<Set<string>>(new Set());

  const loadAllData = useCallback(async () => {
    setRestaurantsLoading(true);
    setReservationsLoading(true);
    setRestaurantsError(null);
    setRestaurantsErrorCode(null);

    const [restRes, rsvRes] = await Promise.all([
      fetchRestaurants(),
      fetchReservations(),
    ]);

    if (restRes.errorMessage) {
      setRestaurantsError(restRes.errorMessage);
      setRestaurantsErrorCode(restRes.errorCode);
      setRestaurants([]);
    } else {
      setRestaurants(restRes.data ?? []);
    }
    setRestaurantsLoading(false);

    if (!rsvRes.errorMessage && rsvRes.data) {
      setReservations(rsvRes.data);
    }
    setReservationsLoading(false);
  }, []);

  useEffect(() => {
    void loadAllData();
  }, [loadAllData]);

  const restaurantsById = useMemo(() => {
    const map = new Map<string, Restaurant>();
    for (const r of restaurants) {
      map.set(r.id, r);
    }
    return map;
  }, [restaurants]);

  const joinedReservations: ReservationWithRestaurant[] = useMemo(
    () =>
      reservations.map((r) => ({
        ...r,
        restaurant: restaurantsById.get(r.restaurant_id) ?? null,
      })),
    [reservations, restaurantsById],
  );

  const latestReservation = useMemo(() => {
    return (
      joinedReservations.find((r) => r.status !== '취소') ??
      joinedReservations[0] ??
      null
    );
  }, [joinedReservations]);

  const pushRealtimeReservationMessage = useCallback(
    (eventType: 'INSERT' | 'UPDATE', row: Reservation) => {
      const eventSignature = `${eventType}-${row.id}-${row.status}-${row.slot_time}`;
      if (processedEventsRef.current.has(eventSignature)) return;
      processedEventsRef.current.add(eventSignature);

      const store = restaurantsRef.current.find((r) => r.id === row.restaurant_id);
      const storeName = store?.name ?? '예약 매장';
      const timeStr = formatTimeNow();

      if (eventType === 'INSERT') {
        setChatMessages((prev) => [
          ...prev,
          {
            id: `rt-ins-${row.id}-${Date.now()}`,
            sender: 'system',
            text: `오늘 ${row.slot_time} ${storeName} 예약(${row.qr_code})이 확정되었습니다. 요청: ${row.seat_type} · ${row.preordered_menu}`,
            timestamp: timeStr,
            restaurantId: row.restaurant_id,
          },
          {
            id: `rt-q-${row.id}-${Date.now()}`,
            sender: 'queue',
            title: '실시간 대기열 연동 완료',
            text: `${storeName} 주방과 좌석 대기열이 연결되었어요. 도착 후 ${row.qr_code} QR 체크인 시 바로 착석 안내됩니다.`,
            timestamp: timeStr,
            restaurantId: row.restaurant_id,
          },
        ]);
        setHasUnreadChat(true);
      } else if (eventType === 'UPDATE') {
        if (row.status === '체크인 완료') {
          setChatMessages((prev) => [
            ...prev,
            {
              id: `rt-upd-${row.id}-${Date.now()}`,
              sender: 'queue',
              title: 'QR 체크인 완료 · 즉시 착석 안내',
              text: `${row.qr_code} QR 체크인이 확인되었습니다! ${row.seat_type}으로 바로 착석해 주시면 ${row.preordered_menu} 서빙을 바로 시작할게요.`,
              timestamp: timeStr,
              restaurantId: row.restaurant_id,
            },
          ]);
          setHasUnreadChat(true);
        } else if (row.status === '취소') {
          setChatMessages((prev) => [
            ...prev,
            {
              id: `rt-can-${row.id}-${Date.now()}`,
              sender: 'system',
              text: `${storeName} 예약(${row.qr_code})이 취소 처리되었습니다.`,
              timestamp: timeStr,
              restaurantId: row.restaurant_id,
            },
          ]);
        }
      }
    },
    [],
  );

  // Supabase Realtime subscription on reservations & restaurants
  useEffect(() => {
    const channel = supabase
      .channel('inhatable-realtime-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reservations' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const inserted = payload.new as Reservation;
            setReservations((prev) => {
              if (prev.some((item) => item.id === inserted.id)) return prev;
              return [inserted, ...prev];
            });
            pushRealtimeReservationMessage('INSERT', inserted);
          } else if (payload.eventType === 'UPDATE') {
            const updated = payload.new as Reservation;
            setReservations((prev) =>
              prev.map((item) => (item.id === updated.id ? updated : item)),
            );
            pushRealtimeReservationMessage('UPDATE', updated);
          } else if (payload.eventType === 'DELETE') {
            const deletedId = (payload.old as { id?: string })?.id;
            if (deletedId) {
              setReservations((prev) => prev.filter((item) => item.id !== deletedId));
            }
          }
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'restaurants' },
        () => {
          void fetchRestaurants().then((res) => {
            if (!res.errorMessage && res.data) {
              setRestaurants(res.data);
            }
          });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [pushRealtimeReservationMessage]);

  const handleReservationCreated = (created: Reservation) => {
    setReservations((prev) => {
      if (prev.some((r) => r.id === created.id)) return prev;
      return [created, ...prev];
    });
    setChatRestaurantId(created.restaurant_id);
    pushRealtimeReservationMessage('INSERT', created);
    setScreen('checkin');
  };

  const handleStatusUpdated = (updatedId: string, nextStatus: string) => {
    setReservations((prev) =>
      prev.map((item) => {
        if (item.id !== updatedId) return item;
        const nextRow = { ...item, status: nextStatus };
        pushRealtimeReservationMessage('UPDATE', nextRow);
        return nextRow;
      }),
    );
  };

  const handleSendChatMessage = useCallback(
    (text: string) => {
      const targetRestaurant =
        (chatRestaurantId ? restaurantsById.get(chatRestaurantId) : null) ??
        latestReservation?.restaurant ??
        selectedRestaurant ??
        restaurants[0] ??
        null;

      const storeName = targetRestaurant?.name ?? '용현카츠 인하후문점';
      const timeStr = formatTimeNow();

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'user',
        text,
        timestamp: timeStr,
        restaurantId: targetRestaurant?.id,
      };

      setChatMessages((prev) => [...prev, userMsg]);

      setTimeout(() => {
        const replyText = buildStoreReply(text, storeName, latestReservation);
        const storeMsg: ChatMessage = {
          id: `store-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          sender: 'store',
          text: replyText,
          timestamp: formatTimeNow(),
          restaurantId: targetRestaurant?.id,
        };
        setChatMessages((prev) => [...prev, storeMsg]);
      }, 500);
    },
    [
      chatRestaurantId,
      restaurantsById,
      latestReservation,
      selectedRestaurant,
      restaurants,
    ],
  );

  const handleOpenChatFromCheckIn = (
    reservation: ReservationWithRestaurant,
    autoDelayNotice = false,
  ) => {
    setChatRestaurantId(reservation.restaurant_id);
    setHasUnreadChat(false);
    setScreen('chat');
    if (autoDelayNotice) {
      setTimeout(() => {
        handleSendChatMessage('교수님 수업이 조금 길어져서 10분 늦을 것 같아요!');
      }, 150);
    }
  };

  const activeChatRestaurant = useMemo(() => {
    if (chatRestaurantId) {
      const found = restaurantsById.get(chatRestaurantId);
      if (found) return found;
    }
    return latestReservation?.restaurant ?? selectedRestaurant ?? restaurants[0] ?? null;
  }, [
    chatRestaurantId,
    restaurantsById,
    latestReservation,
    selectedRestaurant,
    restaurants,
  ]);

  const upcomingCount = useMemo(
    () =>
      reservations.filter(
        (r) => r.status === '확정' || r.status === '체크인 완료',
      ).length,
    [reservations],
  );

  const showBottomNav = screen !== 'onboarding' && screen !== 'reservation';

  const currentBottomTab: BottomTabKey =
    screen === 'feed'
      ? 'feed'
      : screen === 'explore'
        ? 'explore'
        : screen === 'checkin'
          ? 'checkin'
          : screen === 'chat'
            ? 'chat'
            : 'mypage';

  const handleSelectBottomTab = (tab: BottomTabKey) => {
    if (tab === 'chat') {
      setHasUnreadChat(false);
    }
    setScreen(tab);
  };

  return (
    <div className="min-h-screen bg-[#F6F7FB]">
      {screen === 'onboarding' && (
        <OnboardingScreen
          prefs={prefs}
          onChangePrefs={setPrefs}
          restaurants={restaurants}
          onComplete={() => setScreen('feed')}
          onSkip={() => setScreen('feed')}
        />
      )}

      {(screen === 'feed' || screen === 'explore') && (
        <FeedScreen
          restaurants={restaurants}
          loading={restaurantsLoading}
          errorMessage={restaurantsError}
          errorCode={restaurantsErrorCode}
          onRetry={() => void loadAllData()}
          prefs={prefs}
          onChangePrefs={setPrefs}
          onSelectRestaurant={(rest) => {
            setSelectedRestaurant(rest);
            setScreen('reservation');
          }}
          onOpenOnboarding={() => setScreen('onboarding')}
          onOpenReservations={() => setScreen('checkin')}
          upcomingCount={upcomingCount}
          mode={screen === 'explore' ? 'explore' : 'home'}
        />
      )}

      {screen === 'reservation' && selectedRestaurant && (
        <ReservationScreen
          restaurant={selectedRestaurant}
          defaultGuestCount={prefs.guestCount}
          onBack={() => setScreen('feed')}
          onReservationCreated={handleReservationCreated}
        />
      )}

      {screen === 'checkin' && (
        <CheckInScreen
          reservations={joinedReservations}
          loading={reservationsLoading}
          onStatusUpdated={handleStatusUpdated}
          onOpenChatForReservation={handleOpenChatFromCheckIn}
          onBrowseRestaurants={() => setScreen('feed')}
        />
      )}

      {screen === 'chat' && (
        <ChatScreen
          restaurant={activeChatRestaurant}
          latestReservation={latestReservation}
          messages={chatMessages}
          onSendMessage={handleSendChatMessage}
          onBack={() => setScreen('feed')}
          onOpenReservationDetail={() => setScreen('checkin')}
        />
      )}

      {screen === 'mypage' && (
        <MyPageScreen
          restaurants={restaurants}
          reservations={joinedReservations}
          onSelectRestaurant={(rest) => {
            setSelectedRestaurant(rest);
            setScreen('reservation');
          }}
          onOpenOnboarding={() => setScreen('onboarding')}
        />
      )}

      {showBottomNav && (
        <BottomNav
          activeTab={currentBottomTab}
          onSelectTab={handleSelectBottomTab}
          upcomingCount={upcomingCount}
          hasUnreadChat={hasUnreadChat}
        />
      )}
    </div>
  );
}
