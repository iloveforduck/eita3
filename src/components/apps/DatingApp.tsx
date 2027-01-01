import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BadgeCheck,
  Bell,
  Briefcase,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  CreditCard,
  Crown,
  Filter,
  GraduationCap,
  Heart,
  MapPin,
  MessageCircle,
  Send,
  SlidersHorizontal,
  Sparkles,
  Star,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  ALL_INTERESTS,
  AVATAR_COLORS,
  EDUCATION_OPTIONS,
  GOAL_LABELS,
  IRAN_PROVINCES,
  SEED_COMMUNITY_PROFILES,
  STATUS_LABELS,
  SUBSCRIPTION_PLANS,
  type DatingGoal,
  type DatingProfile,
  type DatingStatus,
  type Gender,
} from '../../data/datingData';
import { useSocket, type ServerMessage } from '../../hooks/useSocket';
import { triggerHaptic } from '../../utils/eitaa';
import { buildIcebreakers, computeMatchCompatibility } from '../../utils/datingMatch';
import { DatingSwipeDeck } from './DatingSwipeDeck';
import { LayoutGrid, Layers } from 'lucide-react';

const PROFILE_KEY = 'eitaa_dating_profile_v1';
const AGE_VERIFIED_KEY = 'eitaa_dating_age_verified_v1';
const FAVS_KEY = 'eitaa_dating_favs_v1';
const LIKES_KEY = 'eitaa_dating_likes_v1';
const NOTIFS_KEY = 'eitaa_dating_notifs_v1';
const PLAN_KEY = 'eitaa_dating_plan_v1';
const THREADS_KEY = 'eitaa_dating_threads_v1';
const REQUESTS_KEY = 'eitaa_dating_requests_v1';

const DEMO_CARD_NUMBER = '6037-9971-4820-3519';
const DEMO_CARD_HOLDER = 'سامانه پرداخت ایتا او‌اس (نمونه)';

type DatingTab = 'discover' | 'chats' | 'favorites' | 'notifications' | 'profile' | 'plans';
type DiscoverScope = 'all' | 'nearby' | 'same_goal' | 'searching';

interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  timestamp: number;
}

interface ChatRequest {
  id: string;
  peerId: string;
  peerProfile: DatingProfile;
  direction: 'incoming' | 'outgoing';
  status: 'pending' | 'accepted' | 'rejected';
  timestamp: number;
}

interface DatingNotification {
  id: string;
  kind: 'like' | 'request' | 'accepted' | 'rejected' | 'plan';
  title: string;
  body: string;
  timestamp: number;
  read: boolean;
  peerId?: string;
}

interface PaymentReceipt {
  id: string;
  planId: string;
  planName: string;
  method: 'zarinpal' | 'card';
  amountToman: number;
  trackingCode: string;
  status: 'paid_preview' | 'pending_review';
  timestamp: number;
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

function formatToman(amount: number): string {
  if (amount <= 0) return 'رایگان';
  return `${new Intl.NumberFormat('fa-IR').format(amount)} تومان`;
}

function formatTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', { hour: '2-digit', minute: '2-digit' }).format(new Date(ts));
  } catch {
    return '';
  }
}

function statusDotClass(status: DatingStatus): string {
  if (status === 'searching') return 'bg-amber-400';
  if (status === 'chatting') return 'bg-rose-400';
  return 'bg-emerald-400';
}

const DEFAULT_PROFILE: DatingProfile = {
  id: 'me',
  name: '',
  gender: 'male',
  age: 24,
  province: 'تهران',
  city: 'تهران',
  education: 'کارشناسی',
  job: '',
  goal: 'friendship',
  interests: ['موسیقی', 'کتاب و مطالعه'],
  bio: '',
  avatarColor: AVATAR_COLORS[0],
  avatarEmoji: 'ک',
  status: 'online',
};

const SEED_AUTO_REPLIES = [
  'سلام! خوشحالم پیام دادی. در چه موردی دوست داری صحبت کنیم؟',
  'ممنون از پیام محترمانه‌ات! الان کمی آزادم، از خودت بگو.',
  'چه خوب که هم‌علاقه هستیم. آخر هفته برنامه‌ی خاصی داری؟',
  'خوشبختم از آشنایی با تو! چه شهری زندگی می‌کنی و کارت چیه؟',
];

export function DatingApp({ defaultName }: { defaultName?: string }) {
  const [ageVerified, setAgeVerified] = useState<boolean>(() => loadJson(AGE_VERIFIED_KEY, false));
  const [ageBlocked, setAgeBlocked] = useState(false);
  const [ageInputMode, setAgeInputMode] = useState<'age' | 'birthYear'>('age');
  const [gateAge, setGateAge] = useState('24');
  const [gateBirthYear, setGateBirthYear] = useState('1380');
  const [gateError, setGateError] = useState('');

  const [profile, setProfile] = useState<DatingProfile>(() => {
    const saved = loadJson<DatingProfile | null>(PROFILE_KEY, null);
    if (saved) return saved;
    const initName = defaultName && defaultName !== 'مهمان ایتا' ? defaultName : '';
    return {
      ...DEFAULT_PROFILE,
      name: initName,
      avatarEmoji: initName ? initName[0] : 'ک',
    };
  });
  const [profileReady, setProfileReady] = useState<boolean>(() => {
    const saved = loadJson<DatingProfile | null>(PROFILE_KEY, null);
    return Boolean(saved && saved.name.trim() && saved.age >= 18);
  });

  const [tab, setTab] = useState<DatingTab>('discover');
  const [myClientId, setMyClientId] = useState<string>('me');
  const [liveUsers, setLiveUsers] = useState<DatingProfile[]>([]);
  const [favorites, setFavorites] = useState<string[]>(() => loadJson(FAVS_KEY, ['seed-1']));
  const [likes, setLikes] = useState<string[]>(() => loadJson(LIKES_KEY, []));
  const [notifications, setNotifications] = useState<DatingNotification[]>(() =>
    loadJson(NOTIFS_KEY, [
      {
        id: 'welcome-notif',
        kind: 'plan',
        title: 'خوش آمدید به چت و دوستیابی +۱۸',
        body: 'برای تجربه بهتر، پروفایل خود را کامل کنید تا کاربران همشهری و هم‌هدف شما را پیدا کنند.',
        timestamp: Date.now() - 120_000,
        read: false,
      },
    ])
  );
  const [requests, setRequests] = useState<ChatRequest[]>(() => loadJson(REQUESTS_KEY, []));
  const [threads, setThreads] = useState<Record<string, ChatMessage[]>>(() => loadJson(THREADS_KEY, {}));
  const [activePeerId, setActivePeerId] = useState<string | null>(null);
  const [draftMsg, setDraftMsg] = useState('');
  const [selectedProfileModal, setSelectedProfileModal] = useState<DatingProfile | null>(null);
  const [discoverView, setDiscoverView] = useState<'deck' | 'grid'>('deck');
  const [matchModal, setMatchModal] = useState<{ user: DatingProfile; score: number; superLike: boolean } | null>(null);

  // Filters
  const [scope, setScope] = useState<DiscoverScope>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterGender, setFilterGender] = useState<'all' | Gender>('all');
  const [filterGoal, setFilterGoal] = useState<'all' | DatingGoal>('all');
  const [filterProvince, setFilterProvince] = useState<string>('all');
  const [filterCity, setFilterCity] = useState<string>('all');
  const [filterMinAge, setFilterMinAge] = useState(18);
  const [filterMaxAge, setFilterMaxAge] = useState(60);

  // Subscription & checkout
  const [activePlanId, setActivePlanId] = useState<string>(() => loadJson(PLAN_KEY, 'free'));
  const [checkoutPlanId, setCheckoutPlanId] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'zarinpal' | 'card'>('zarinpal');
  const [cardTrackingCode, setCardTrackingCode] = useState('');
  const [cardCopied, setCardCopied] = useState(false);
  const [receipts, setReceipts] = useState<PaymentReceipt[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  // Profile form state
  const [formError, setFormError] = useState('');
  const [profileSavedFlag, setProfileSavedFlag] = useState(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const toastTimer = useRef<number | null>(null);
  const replyTimers = useRef<number[]>([]);

  const showNotice = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
      for (const id of replyTimers.current) window.clearTimeout(id);
    };
  }, []);

  useEffect(() => saveJson(FAVS_KEY, favorites), [favorites]);
  useEffect(() => saveJson(LIKES_KEY, likes), [likes]);
  useEffect(() => saveJson(NOTIFS_KEY, notifications), [notifications]);
  useEffect(() => saveJson(REQUESTS_KEY, requests), [requests]);
  useEffect(() => saveJson(THREADS_KEY, threads), [threads]);
  useEffect(() => saveJson(PLAN_KEY, activePlanId), [activePlanId]);

  const pushNotification = useCallback((n: Omit<DatingNotification, 'id' | 'timestamp' | 'read'>) => {
    setNotifications((prev) =>
      [
        {
          ...n,
          id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: Date.now(),
          read: false,
        },
        ...prev,
      ].slice(0, 40)
    );
  }, []);

  const handleSocketMsg = useCallback(
    (msg: ServerMessage) => {
      switch (msg.type) {
        case 'dating:self':
          if (typeof msg.id === 'string') setMyClientId(msg.id);
          break;
        case 'dating:users':
          if (Array.isArray(msg.users)) {
            setLiveUsers(msg.users as DatingProfile[]);
          }
          break;
        case 'dating:incoming_request': {
          const from = msg.from as DatingProfile | undefined;
          if (!from?.id) return;
          setRequests((prev) => {
            const exists = prev.find((r) => r.peerId === from.id && r.status === 'pending');
            if (exists) return prev;
            return [
              {
                id: `req-${Date.now()}`,
                peerId: from.id,
                peerProfile: from,
                direction: 'incoming',
                status: 'pending',
                timestamp: Date.now(),
              },
              ...prev,
            ];
          });
          pushNotification({
            kind: 'request',
            title: `درخواست چت از ${from.name}`,
            body: `${from.city} · ${GOAL_LABELS[from.goal]}`,
            peerId: from.id,
          });
          showNotice(`${from.name} برای شما درخواست چت فرستاد`);
          break;
        }
        case 'dating:request_result': {
          const from = msg.from as DatingProfile | undefined;
          if (!from?.id) return;
          const accepted = Boolean(msg.accepted);
          setRequests((prev) =>
            prev.map((r) => (r.peerId === from.id ? { ...r, status: accepted ? 'accepted' : 'rejected' } : r))
          );
          pushNotification({
            kind: accepted ? 'accepted' : 'rejected',
            title: accepted ? `${from.name} درخواست شما را پذیرفت` : `${from.name} فعلاً درخواست را رد کرد`,
            body: accepted ? 'اکنون می‌توانید گفت‌وگو را آغاز کنید.' : 'می‌توانید با سایر کاربران هم‌هدف آشنا شوید.',
            peerId: from.id,
          });
          if (accepted) {
            showNotice(`درخواست چت با ${from.name} پذیرفته شد`);
          }
          break;
        }
        case 'dating:liked_you': {
          const from = msg.from as DatingProfile | undefined;
          if (!from?.id) return;
          pushNotification({
            kind: 'like',
            title: `${from.name} پروفایل شما را لایک کرد`,
            body: `${from.age} ساله · ${from.city}`,
            peerId: from.id,
          });
          showNotice(`${from.name} شما را لایک کرد`);
          break;
        }
        case 'dating:message': {
          const fromId = String(msg.fromId || '');
          const text = String(msg.text || '');
          if (!fromId || !text) return;
          setThreads((prev) => ({
            ...prev,
            [fromId]: [
              ...(prev[fromId] || []),
              {
                id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                senderId: fromId,
                text,
                timestamp: Number(msg.timestamp || Date.now()),
              },
            ],
          }));
          break;
        }
        case 'dating:error':
          if (typeof msg.message === 'string') showNotice(msg.message);
          break;
      }
    },
    [pushNotification, showNotice]
  );

  const { status: socketStatus, send } = useSocket(handleSocketMsg);

  // Join dating presence room once verified & profile ready
  useEffect(() => {
    if (!ageVerified || !profileReady) return;
    send({
      type: 'dating:join',
      profile: {
        ...profile,
        age: Math.max(18, profile.age),
      },
    });
    return () => {
      send({ type: 'dating:leave' });
    };
    // Re-join only when readiness changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ageVerified, profileReady, send]);

  // Combined users list: real-time peers (excluding self) + curated seed profiles
  const allUsers = useMemo(() => {
    const othersLive = liveUsers
      .filter((u) => u.id !== myClientId)
      .map((u) => ({ ...u, verified: true }));
    const liveIds = new Set(othersLive.map((u) => u.id));
    const seedFiltered = SEED_COMMUNITY_PROFILES.filter((u) => !liveIds.has(u.id));
    return [...othersLive, ...seedFiltered];
  }, [liveUsers, myClientId]);

  const filteredUsers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return allUsers.filter((u) => {
      if (scope === 'nearby' && u.city !== profile.city && u.province !== profile.province) return false;
      if (scope === 'same_goal' && u.goal !== profile.goal) return false;
      if (scope === 'searching' && u.status !== 'searching') return false;
      if (filterGender !== 'all' && u.gender !== filterGender) return false;
      if (filterGoal !== 'all' && u.goal !== filterGoal) return false;
      if (filterProvince !== 'all' && u.province !== filterProvince) return false;
      if (filterCity !== 'all' && u.city !== filterCity) return false;
      if (u.age < filterMinAge || u.age > filterMaxAge) return false;
      if (q) {
        const hay = `${u.name} ${u.city} ${u.province} ${u.job} ${u.bio} ${u.interests.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allUsers, filterCity, filterGender, filterGoal, filterMaxAge, filterMinAge, filterProvince, profile.city, profile.goal, profile.province, scope, searchTerm]);

  const favoriteProfiles = useMemo(
    () => allUsers.filter((u) => favorites.includes(u.id)),
    [allUsers, favorites]
  );

  const unreadNotifs = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const pendingIncoming = useMemo(
    () => requests.filter((r) => r.direction === 'incoming' && r.status === 'pending').length,
    [requests]
  );

  const acceptedChats = useMemo(() => {
    const map = new Map<string, DatingProfile>();
    for (const r of requests) {
      if (r.status === 'accepted') map.set(r.peerId, r.peerProfile);
    }
    for (const peerId of Object.keys(threads)) {
      if (!map.has(peerId)) {
        const found = allUsers.find((u) => u.id === peerId);
        if (found) map.set(peerId, found);
      }
    }
    return Array.from(map.values());
  }, [allUsers, requests, threads]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activePeerId, threads]);

  const handleAgeGateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGateError('');
    let computedAge = 0;
    if (ageInputMode === 'age') {
      computedAge = Number(gateAge);
      if (!Number.isFinite(computedAge) || computedAge < 10 || computedAge > 99) {
        setGateError('لطفاً سن معتبر وارد کنید.');
        return;
      }
    } else {
      const year = Number(gateBirthYear);
      // Approximate current Solar Hijri year dynamically from Gregorian year
      const currentJalaliYear = new Date().getFullYear() - 621;
      if (!Number.isFinite(year) || year < 1310 || year > currentJalaliYear) {
        setGateError('لطفاً سال تولد شمسی معتبر وارد کنید (مثلاً ۱۳۷۹).');
        return;
      }
      computedAge = currentJalaliYear - year;
    }

    if (computedAge < 18) {
      setAgeBlocked(true);
      return;
    }

    triggerHaptic('success');
    saveJson(AGE_VERIFIED_KEY, true);
    setAgeVerified(true);
    setProfile((prev) => ({ ...prev, age: Math.round(computedAge) }));
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!profile.name.trim()) {
      setFormError('لطفاً نام نمایشی خود را وارد کنید.');
      return;
    }
    if (profile.age < 18 || profile.age > 85) {
      setFormError('سن باید بین ۱۸ تا ۸۵ سال باشد.');
      return;
    }
    const cleaned: DatingProfile = {
      ...profile,
      name: profile.name.trim(),
      job: profile.job.trim(),
      bio: profile.bio.trim(),
      avatarEmoji: profile.name.trim()[0] || 'ک',
    };
    setProfile(cleaned);
    saveJson(PROFILE_KEY, cleaned);
    setProfileReady(true);
    setProfileSavedFlag(true);
    window.setTimeout(() => setProfileSavedFlag(false), 2000);
    send({ type: 'dating:join', profile: cleaned });
    triggerHaptic('success');
    showNotice('پروفایل شما با موفقیت ذخیره شد');
    if (tab === 'profile' && !activePeerId) {
      // stay on profile
    }
  };

  const handleStatusChange = (status: DatingStatus) => {
    setProfile((prev) => {
      const next = { ...prev, status };
      saveJson(PROFILE_KEY, next);
      return next;
    });
    send({ type: 'dating:update_status', status });
    triggerHaptic('light');
    showNotice(`وضعیت شما به «${STATUS_LABELS[status]}» تغییر یافت`);
  };

  const toggleFavorite = (id: string) => {
    triggerHaptic('light');
    setFavorites((prev) => {
      const exists = prev.includes(id);
      showNotice(exists ? 'از مخاطبین دلخواه حذف شد' : 'به مخاطبین دلخواه اضافه شد');
      return exists ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  const toggleLike = (target: DatingProfile) => {
    triggerHaptic('light');
    setLikes((prev) => {
      if (prev.includes(target.id)) {
        return prev.filter((x) => x !== target.id);
      }
      if (!target.id.startsWith('seed-')) {
        send({ type: 'dating:like', targetId: target.id });
      }
      showNotice(`پروفایل ${target.name} لایک شد`);
      return [...prev, target.id];
    });
  };

  const handleRequestChat = (target: DatingProfile) => {
    triggerHaptic('medium');
    const existing = requests.find((r) => r.peerId === target.id);
    if (existing?.status === 'accepted') {
      setSelectedProfileModal(null);
      setActivePeerId(target.id);
      setTab('chats');
      return;
    }
    if (existing?.status === 'pending') {
      showNotice('درخواست چت قبلاً ارسال شده و در انتظار پاسخ است');
      setSelectedProfileModal(null);
      setTab('chats');
      return;
    }

    const newReq: ChatRequest = {
      id: `req-${Date.now()}`,
      peerId: target.id,
      peerProfile: target,
      direction: 'outgoing',
      status: 'pending',
      timestamp: Date.now(),
    };
    setRequests((prev) => [newReq, ...prev]);

    if (target.id.startsWith('seed-')) {
      showNotice(`درخواست چت برای ${target.name} ارسال شد`);
      const timerId = window.setTimeout(() => {
        setRequests((prev) =>
          prev.map((r) => (r.peerId === target.id ? { ...r, status: 'accepted' } : r))
        );
        pushNotification({
          kind: 'accepted',
          title: `${target.name} درخواست چت شما را پذیرفت`,
          body: 'اکنون می‌توانید وارد گفت‌وگو شوید.',
          peerId: target.id,
        });
        setThreads((prev) =>
          prev[target.id]?.length
            ? prev
            : {
                ...prev,
                [target.id]: [
                  {
                    id: `m-init-${Date.now()}`,
                    senderId: target.id,
                    text: `سلام ${profile.name || 'دوست عزیز'}! درخواستت رو پذیرفتم. خوشحالم آشنا می‌شیم.`,
                    timestamp: Date.now(),
                  },
                ],
              }
        );
      }, 1500);
      replyTimers.current.push(timerId);
    } else {
      send({ type: 'dating:request_chat', targetId: target.id });
      showNotice(`درخواست چت برای ${target.name} ارسال شد`);
    }
    setSelectedProfileModal(null);
    setTab('chats');
  };

  const handleRespondRequest = (req: ChatRequest, accepted: boolean) => {
    triggerHaptic('light');
    setRequests((prev) =>
      prev.map((r) => (r.id === req.id ? { ...r, status: accepted ? 'accepted' : 'rejected' } : r))
    );
    if (!req.peerId.startsWith('seed-')) {
      send({ type: 'dating:respond_chat', targetId: req.peerId, accepted });
    }
    if (accepted) {
      setActivePeerId(req.peerId);
      showNotice(`چت با ${req.peerProfile.name} آغاز شد`);
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draftMsg.trim();
    if (!text || !activePeerId) return;
    const myMsg: ChatMessage = {
      id: `m-${Date.now()}`,
      senderId: 'me',
      text,
      timestamp: Date.now(),
    };
    setThreads((prev) => ({
      ...prev,
      [activePeerId]: [...(prev[activePeerId] || []), myMsg],
    }));
    setDraftMsg('');

    if (activePeerId.startsWith('seed-')) {
      const peer = activePeerId;
      const timerId = window.setTimeout(() => {
        const reply = SEED_AUTO_REPLIES[Math.floor(Math.random() * SEED_AUTO_REPLIES.length)];
        setThreads((prev) => ({
          ...prev,
          [peer]: [
            ...(prev[peer] || []),
            {
              id: `m-reply-${Date.now()}`,
              senderId: peer,
              text: reply,
              timestamp: Date.now(),
            },
          ],
        }));
      }, 1100);
      replyTimers.current.push(timerId);
    } else {
      send({ type: 'dating:message', targetId: activePeerId, text });
    }
  };

  const handleCopyCard = () => {
    navigator.clipboard?.writeText(DEMO_CARD_NUMBER.replace(/-/g, '')).catch(() => {});
    setCardCopied(true);
    triggerHaptic('success');
    showNotice('شماره کارت کپی شد');
    window.setTimeout(() => setCardCopied(false), 1800);
  };

  const handleConfirmPayment = () => {
    const plan = SUBSCRIPTION_PLANS.find((p) => p.id === checkoutPlanId);
    if (!plan) return;
    if (paymentMethod === 'card' && cardTrackingCode.trim().length < 4) {
      showNotice('لطفاً کد پیگیری یا ۴ رقم آخر کارت واریزی را وارد کنید');
      return;
    }

    const receipt: PaymentReceipt = {
      id: `pay-${Date.now()}`,
      planId: plan.id,
      planName: plan.name,
      method: paymentMethod,
      amountToman: plan.priceToman,
      trackingCode:
        paymentMethod === 'zarinpal'
          ? `ZP-${Math.floor(100000 + Math.random() * 899999)}`
          : cardTrackingCode.trim(),
      status: paymentMethod === 'zarinpal' ? 'paid_preview' : 'pending_review',
      timestamp: Date.now(),
    };
    setReceipts((prev) => [receipt, ...prev]);

    if (paymentMethod === 'zarinpal') {
      setActivePlanId(plan.id);
      pushNotification({
        kind: 'plan',
        title: `پلن ${plan.name} فعال شد (پیش‌نمایش زرین‌پال)`,
        body: `کد رهگیری: ${receipt.trackingCode}`,
      });
      showNotice(`پلن ${plan.name} در حالت پیش‌نمایش فعال شد`);
    } else {
      pushNotification({
        kind: 'plan',
        title: `ثبت فیش کارت‌به‌کارت برای پلن ${plan.name}`,
        body: `کد پیگیری ${receipt.trackingCode} در انتظار بررسی و تایید است.`,
      });
      showNotice('اطلاعات واریز ثبت شد و در انتظار بررسی است');
    }
    setCardTrackingCode('');
    setCheckoutPlanId(null);
    triggerHaptic('success');
  };

  const toggleInterest = (interest: string) => {
    setProfile((prev) => {
      const exists = prev.interests.includes(interest);
      if (exists) return { ...prev, interests: prev.interests.filter((x) => x !== interest) };
      if (prev.interests.length >= 8) {
        showNotice('حداکثر ۸ علاقه‌مندی می‌توانید انتخاب کنید');
        return prev;
      }
      return { ...prev, interests: [...prev.interests, interest] };
    });
  };

  const provinceCities = IRAN_PROVINCES[profile.province] || [profile.province];
  const filterCities = filterProvince !== 'all' ? IRAN_PROVINCES[filterProvince] || [] : [];
  const activePeer = acceptedChats.find((u) => u.id === activePeerId) || allUsers.find((u) => u.id === activePeerId);
  const checkoutPlan = SUBSCRIPTION_PLANS.find((p) => p.id === checkoutPlanId) || null;
  const activePlan = SUBSCRIPTION_PLANS.find((p) => p.id === activePlanId) || SUBSCRIPTION_PLANS[0];

  // 1) STRICT 18+ AGE GATE
  if (!ageVerified) {
    return (
      <div className="min-h-full bg-[radial-gradient(ellipse_at_top,_rgba(244,63,94,0.16),_transparent_58%),linear-gradient(180deg,#060811_0%,#090a14_100%)] text-white p-4 sm:p-6 flex items-center justify-center">
        <div className="w-full max-w-md rounded-[30px] bg-white/[0.045] backdrop-blur-2xl border border-white/[0.12] p-6 sm:p-8 space-y-6 shadow-[0_24px_80px_rgba(0,0,0,0.45)] animate-calm-fade">
          <div className="flex flex-col items-center text-center gap-3.5">
            <div className="w-16 h-16 rounded-[22px] overflow-hidden shadow-[0_14px_34px_rgba(244,63,94,0.38)] ring-1 ring-white/30">
              <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
                <defs>
                  <linearGradient id="dtGateBg" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fb7185" />
                    <stop offset="50%" stopColor="#f43f5e" />
                    <stop offset="100%" stopColor="#c026d3" />
                  </linearGradient>
                  <radialGradient id="dtGateGlow" cx="30%" cy="22%" r="70%">
                    <stop offset="0%" stopColor="rgba(255,255,255,0.38)" />
                    <stop offset="100%" stopColor="rgba(255,255,255,0)" />
                  </radialGradient>
                </defs>
                <rect width="64" height="64" fill="url(#dtGateBg)" />
                <rect width="64" height="64" fill="url(#dtGateGlow)" />
                <path
                  d="M39.5 41.5S27.5 34 27.5 25.4c0-3.9 3.1-6.7 6.8-6.7 2.2 0 4.1 1.1 5.2 2.9 1.1-1.8 3-2.9 5.2-2.9 3.7 0 6.8 2.8 6.8 6.7 0 8.6-12 16.1-12 16.1Z"
                  fill="rgba(255,255,255,0.42)"
                />
                <path
                  d="M27.5 48S12.5 38.6 12.5 27.8c0-4.9 3.9-8.5 8.6-8.5 2.8 0 5.1 1.4 6.4 3.6 1.3-2.2 3.6-3.6 6.4-3.6 4.7 0 8.6 3.6 8.6 8.5C42.5 38.6 27.5 48 27.5 48Z"
                  fill="#ffffff"
                />
                <path
                  d="M47 12l1.2 2.8L51 16l-2.8 1.2L47 20l-1.2-2.8L43 16l2.8-1.2Z"
                  fill="#fef08a"
                />
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-extrabold tracking-tight">دوستیابی و هم‌صحبت</h2>
              <p className="text-xs sm:text-sm text-white/60 mt-1.5 leading-relaxed">
                بخش چت و دوستیابی تنها برای افراد بالای ۱۸ سال است. لطفاً پیش از ورود سن خود را تایید کنید.
              </p>
            </div>
          </div>

          {ageBlocked ? (
            <div className="rounded-2xl bg-rose-500/15 border border-rose-400/35 p-4 text-center space-y-2">
              <p className="text-sm font-bold text-rose-200">امکان ورود وجود ندارد</p>
              <p className="text-xs text-rose-100/85 leading-relaxed">
                بر اساس قوانین ایمنی کاربران، استفاده از این فضا فقط برای افراد ۱۸ سال به بالا مجاز است. می‌توانید از سایر بازی‌ها و ابزارهای ایتا او‌اس استفاده کنید.
              </p>
              <button
                onClick={() => setAgeBlocked(false)}
                className="mt-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium min-h-[44px]"
              >
                تصحیح اطلاعات
              </button>
            </div>
          ) : (
            <form onSubmit={handleAgeGateSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-950/70 border border-white/10">
                <button
                  type="button"
                  onClick={() => setAgeInputMode('age')}
                  className={`py-2 rounded-lg text-xs font-bold transition-colors min-h-[40px] ${
                    ageInputMode === 'age' ? 'bg-rose-500 text-white' : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  ورود سن
                </button>
                <button
                  type="button"
                  onClick={() => setAgeInputMode('birthYear')}
                  className={`py-2 rounded-lg text-xs font-bold transition-colors min-h-[40px] ${
                    ageInputMode === 'birthYear' ? 'bg-rose-500 text-white' : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  سال تولد شمسی
                </button>
              </div>

              {ageInputMode === 'age' ? (
                <label className="block space-y-1.5">
                  <span className="text-xs text-slate-300">سن فعلی شما (سال)</span>
                  <input
                    type="number"
                    min={10}
                    max={99}
                    value={gateAge}
                    onChange={(e) => setGateAge(e.target.value)}
                    className="w-full rounded-xl bg-slate-950 border border-white/15 px-4 py-3 text-base font-num text-center focus:outline-none focus:border-rose-400 min-h-[48px]"
                  />
                </label>
              ) : (
                <label className="block space-y-1.5">
                  <span className="text-xs text-slate-300">سال تولد شمسی (مثلاً ۱۳۷۸)</span>
                  <input
                    type="number"
                    min={1310}
                    max={1405}
                    value={gateBirthYear}
                    onChange={(e) => setGateBirthYear(e.target.value)}
                    className="w-full rounded-xl bg-slate-950 border border-white/15 px-4 py-3 text-base font-num text-center focus:outline-none focus:border-rose-400 min-h-[48px]"
                  />
                </label>
              )}

              {gateError && <p className="text-xs text-rose-300 text-center">{gateError}</p>}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-l from-rose-500 to-fuchsia-600 hover:from-rose-400 hover:to-fuchsia-500 text-white font-bold text-sm shadow-lg transition-all min-h-[48px]"
              >
                تایید می‌کنم بالای ۱۸ سال هستم
              </button>
              <p className="text-[11px] text-slate-400 text-center leading-relaxed">
                با ورود به این بخش، متعهد به رعایت ادب، احترام متقابل و حفظ حریم خصوصی دیگران هستید.
              </p>
            </form>
          )}
        </div>
      </div>
    );
  }

  // 2) FIRST-TIME PROFILE SETUP (when age verified but profile not saved yet)
  if (!profileReady) {
    return (
      <div className="min-h-full bg-[radial-gradient(ellipse_at_top,_rgba(244,63,94,0.12),_transparent_55%),#060811] text-white p-4 sm:p-6">
        <div className="max-w-xl mx-auto rounded-[28px] bg-white/[0.04] backdrop-blur-2xl border border-white/[0.1] p-5 sm:p-7 space-y-5 animate-calm-fade">
          <div className="text-center space-y-1">
            <h2 className="text-xl font-extrabold">ساخت پروفایل آشنایی</h2>
            <p className="text-xs text-slate-400">
              مشخصاتت رو دقیق وارد کن تا راحت‌تر افراد همشهری و هم‌هدف پیدا کنی.
            </p>
          </div>
          {renderProfileForm()}
        </div>
      </div>
    );
  }

  function renderProfileForm() {
    return (
      <form onSubmit={handleSaveProfile} className="space-y-4">
        <div className="flex items-center gap-3">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl font-extrabold text-white shrink-0 shadow-lg"
            style={{ backgroundColor: profile.avatarColor }}
          >
            {profile.name.trim()[0] || 'ک'}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {AVATAR_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setProfile((p) => ({ ...p, avatarColor: color }))}
                aria-label="انتخاب رنگ آواتار"
                className={`w-7 h-7 rounded-full transition-transform ${
                  profile.avatarColor === color ? 'ring-2 ring-white scale-110' : 'opacity-75'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1 block">
            <span className="text-xs text-slate-300">نام نمایشی *</span>
            <input
              value={profile.name}
              onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
              placeholder="مثلاً علیرضا یا مریم"
              maxLength={28}
              className="w-full rounded-xl bg-slate-950 border border-white/15 px-3.5 py-2.5 text-sm focus:outline-none focus:border-rose-400 min-h-[44px]"
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-xs text-slate-300">جنسیت</span>
            <div className="grid grid-cols-2 gap-2">
              {([
                { id: 'male', label: 'آقا' },
                { id: 'female', label: 'خانم' },
              ] as const).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setProfile((p) => ({ ...p, gender: g.id }))}
                  className={`py-2.5 rounded-xl text-xs font-bold border min-h-[44px] transition-colors ${
                    profile.gender === g.id
                      ? 'bg-rose-500 border-rose-400 text-white'
                      : 'bg-slate-950 border-white/15 text-slate-300'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="space-y-1 block">
            <span className="text-xs text-slate-300">سن (۱۸+)</span>
            <input
              type="number"
              min={18}
              max={85}
              value={profile.age}
              onChange={(e) => setProfile((p) => ({ ...p, age: Number(e.target.value) || 18 }))}
              className="w-full rounded-xl bg-slate-950 border border-white/15 px-3.5 py-2.5 text-sm font-num focus:outline-none focus:border-rose-400 min-h-[44px]"
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-xs text-slate-300">استان</span>
            <select
              value={profile.province}
              onChange={(e) => {
                const prov = e.target.value;
                setProfile((p) => ({ ...p, province: prov, city: IRAN_PROVINCES[prov]?.[0] || prov }));
              }}
              className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2.5 text-sm focus:outline-none focus:border-rose-400 min-h-[44px]"
            >
              {Object.keys(IRAN_PROVINCES).map((prov) => (
                <option key={prov} value={prov}>
                  {prov}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 block">
            <span className="text-xs text-slate-300">شهر</span>
            <select
              value={profile.city}
              onChange={(e) => setProfile((p) => ({ ...p, city: e.target.value }))}
              className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2.5 text-sm focus:outline-none focus:border-rose-400 min-h-[44px]"
            >
              {provinceCities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1 block">
            <span className="text-xs text-slate-300">تحصیلات</span>
            <select
              value={profile.education}
              onChange={(e) => setProfile((p) => ({ ...p, education: e.target.value }))}
              className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2.5 text-sm focus:outline-none focus:border-rose-400 min-h-[44px]"
            >
              {EDUCATION_OPTIONS.map((ed) => (
                <option key={ed} value={ed}>
                  {ed}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 block">
            <span className="text-xs text-slate-300">شغل / حوزه فعالیت</span>
            <input
              value={profile.job}
              onChange={(e) => setProfile((p) => ({ ...p, job: e.target.value }))}
              placeholder="مثلاً مهندس، طراح، دانشجو"
              maxLength={50}
              className="w-full rounded-xl bg-slate-950 border border-white/15 px-3.5 py-2.5 text-sm focus:outline-none focus:border-rose-400 min-h-[44px]"
            />
          </label>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs text-slate-300 block">هدف از آشنایی</span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(['friendship', 'marriage', 'business'] as DatingGoal[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setProfile((p) => ({ ...p, goal: g }))}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border min-h-[44px] transition-colors ${
                  profile.goal === g
                    ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-100'
                    : 'bg-slate-950 border-white/15 text-slate-300 hover:bg-white/5'
                }`}
              >
                {GOAL_LABELS[g]}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs text-slate-300 block">علاقه‌مندی‌ها (تا ۸ مورد)</span>
          <div className="flex flex-wrap gap-1.5">
            {ALL_INTERESTS.map((item) => {
              const selected = profile.interests.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleInterest(item)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
                    selected
                      ? 'bg-rose-500 border-rose-400 text-white'
                      : 'bg-slate-950 border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <label className="space-y-1 block">
          <span className="text-xs text-slate-300">درباره من</span>
          <textarea
            value={profile.bio}
            onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))}
            rows={3}
            maxLength={220}
            placeholder="چند خط کوتاه درباره شخصیت، علایق و معیارهایت بنویس..."
            className="w-full rounded-xl bg-slate-950 border border-white/15 px-3.5 py-2.5 text-sm focus:outline-none focus:border-rose-400 resize-none"
          />
        </label>

        {formError && <p className="text-xs text-rose-300">{formError}</p>}

        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-gradient-to-l from-rose-500 to-fuchsia-600 hover:from-rose-400 hover:to-fuchsia-500 text-white font-bold text-sm flex items-center justify-center gap-2 min-h-[48px] shadow-lg"
        >
          {profileSavedFlag ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>ذخیره شد</span>
            </>
          ) : (
            <span>ذخیره پروفایل</span>
          )}
        </button>
      </form>
    );
  }

  return (
    <div className="min-h-full bg-[radial-gradient(ellipse_at_top,_rgba(244,63,94,0.09),_transparent_50%),linear-gradient(180deg,#060811_0%,#080b14_100%)] text-white flex flex-col">
      {/* Compact Glass Header with live status switch */}
      <div className="sticky top-0 z-20 bg-slate-950/72 backdrop-blur-2xl border-b border-white/[0.07] px-4 py-3 space-y-2.5">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-2xl flex items-center justify-center font-bold text-white shrink-0 ring-1 ring-white/20 shadow-md"
              style={{ backgroundColor: profile.avatarColor }}
            >
              {profile.name[0] || 'ک'}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-extrabold truncate flex items-center gap-1.5">
                <span>چت و دوستیابی +۱۸</span>
                {activePlanId !== 'free' && <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
              </div>
              <div className="text-[11px] text-white/55 truncate">
                {profile.city} · {GOAL_LABELS[profile.goal]} ·{' '}
                {socketStatus === 'open' ? 'متصل' : 'حالت آفلاین'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 bg-white/[0.045] border border-white/[0.08] rounded-full p-1">
            {(['online', 'searching', 'chatting'] as DatingStatus[]).map((s) => (
              <button
                key={s}
                onClick={() => handleStatusChange(s)}
                className={`px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-medium inline-flex items-center gap-1.5 transition-all duration-200 whitespace-nowrap ${
                  profile.status === s ? 'bg-white/15 text-white shadow-sm' : 'text-white/55 hover:text-white'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${statusDotClass(s)}`} />
                <span className="hidden sm:inline">{STATUS_LABELS[s]}</span>
                <span className="sm:hidden">{s === 'online' ? 'آنلاین' : s === 'searching' ? 'جستجو' : 'چت'}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Navigation tabs */}
        <div className="max-w-5xl mx-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {([
            { id: 'discover', label: 'کشف کاربران', icon: <Compass className="w-3.5 h-3.5" /> },
            {
              id: 'chats',
              label: 'چت‌ها',
              icon: <MessageCircle className="w-3.5 h-3.5" />,
              badge: pendingIncoming,
            },
            { id: 'favorites', label: 'دلخواه‌ها', icon: <Star className="w-3.5 h-3.5" /> },
            {
              id: 'notifications',
              label: 'اعلان‌ها',
              icon: <Bell className="w-3.5 h-3.5" />,
              badge: unreadNotifs,
            },
            { id: 'profile', label: 'پروفایل', icon: <User className="w-3.5 h-3.5" /> },
            { id: 'plans', label: 'اشتراک', icon: <Crown className="w-3.5 h-3.5" /> },
          ] as Array<{ id: DatingTab; label: string; icon: React.ReactNode; badge?: number }>).map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setTab(item.id);
                if (item.id === 'notifications') {
                  setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                }
              }}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all duration-200 min-h-[36px] active:scale-95 ${
                tab === item.id
                  ? 'bg-gradient-to-l from-rose-500 to-pink-500 text-white shadow-[0_6px_18px_rgba(244,63,94,0.3)]'
                  : 'bg-white/[0.04] text-white/70 border border-white/[0.08] hover:bg-white/[0.09] hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge && item.badge > 0 ? (
                <span className="px-1.5 py-0.2 rounded-full bg-white text-slate-950 text-[10px] font-bold font-num">
                  {item.badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </div>

      {/* Inline Toast */}
      {toast && (
        <div className="fixed bottom-14 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-900/90 backdrop-blur-xl border border-rose-400/35 text-xs font-semibold text-white shadow-2xl whitespace-nowrap animate-toast-in">
          {toast}
        </div>
      )}

      {/* Body Content */}
      <div className="flex-1 p-4 sm:p-6">
        <div className="max-w-5xl mx-auto animate-calm-fade" key={tab}>
          {/* DISCOVER TAB */}
          {tab === 'discover' && (
            <div className="space-y-4">
              {/* Quick scope & filter toggle */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar flex-1">
                  {([
                    { id: 'all', label: 'همه کاربران' },
                    { id: 'nearby', label: 'همشهری و نزدیک' },
                    { id: 'same_goal', label: 'هم‌هدف من' },
                    { id: 'searching', label: 'در صف جستجو' },
                  ] as const).map((sc) => (
                    <button
                      key={sc.id}
                      onClick={() => setScope(sc.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 min-h-[40px] border transition-colors ${
                        scope === sc.id
                          ? 'bg-white text-slate-950 border-white'
                          : 'bg-slate-900 text-slate-300 border-white/10 hover:border-white/25'
                      }`}
                    >
                      {sc.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="inline-flex p-1 rounded-xl bg-slate-900 border border-white/12">
                    <button
                      type="button"
                      onClick={() => setDiscoverView('deck')}
                      aria-label="حالت کارت‌های سوایپی"
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-all ${
                        discoverView === 'deck' ? 'bg-gradient-to-r from-rose-500 to-fuchsia-500 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>کارت‌ها</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiscoverView('grid')}
                      aria-label="حالت شبکه‌ای"
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-all ${
                        discoverView === 'grid' ? 'bg-gradient-to-r from-rose-500 to-fuchsia-500 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span>لیست</span>
                    </button>
                  </div>
                  <button
                    onClick={() => setShowFilters((v) => !v)}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 border border-white/15 hover:border-rose-400/50 text-xs font-semibold inline-flex items-center justify-center gap-1.5 min-h-[40px]"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-rose-300" />
                    <span className="hidden sm:inline">فیلتر پیشرفته</span>
                  </button>
                </div>
              </div>

              {showFilters && (
                <div className="rounded-2xl bg-slate-900 border border-white/10 p-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <input
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="جستجوی نام، شغل یا علاقه..."
                      className="rounded-xl bg-slate-950 border border-white/15 px-3 py-2.5 text-xs focus:outline-none focus:border-rose-400 min-h-[42px]"
                    />
                    <select
                      value={filterGender}
                      onChange={(e) => setFilterGender(e.target.value as 'all' | Gender)}
                      className="rounded-xl bg-slate-950 border border-white/15 px-3 py-2.5 text-xs min-h-[42px]"
                    >
                      <option value="all">همه جنسیت‌ها</option>
                      <option value="female">خانم</option>
                      <option value="male">آقا</option>
                    </select>
                    <select
                      value={filterGoal}
                      onChange={(e) => setFilterGoal(e.target.value as 'all' | DatingGoal)}
                      className="rounded-xl bg-slate-950 border border-white/15 px-3 py-2.5 text-xs min-h-[42px]"
                    >
                      <option value="all">همه هدف‌ها</option>
                      <option value="friendship">{GOAL_LABELS.friendship}</option>
                      <option value="marriage">{GOAL_LABELS.marriage}</option>
                      <option value="business">{GOAL_LABELS.business}</option>
                    </select>
                    <select
                      value={filterProvince}
                      onChange={(e) => {
                        setFilterProvince(e.target.value);
                        setFilterCity('all');
                      }}
                      className="rounded-xl bg-slate-950 border border-white/15 px-3 py-2.5 text-xs min-h-[42px]"
                    >
                      <option value="all">همه استان‌ها</option>
                      {Object.keys(IRAN_PROVINCES).map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    {filterProvince !== 'all' && filterCities.length > 0 && (
                      <select
                        value={filterCity}
                        onChange={(e) => setFilterCity(e.target.value)}
                        className="rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-xs min-h-[40px]"
                      >
                        <option value="all">همه شهرهای {filterProvince}</option>
                        {filterCities.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    )}

                    <div className="flex items-center gap-2 text-xs text-slate-300 font-num">
                      <span>بازه سنی:</span>
                      <input
                        type="number"
                        min={18}
                        max={filterMaxAge}
                        value={filterMinAge}
                        onChange={(e) => setFilterMinAge(Math.max(18, Number(e.target.value) || 18))}
                        className="w-16 rounded-lg bg-slate-950 border border-white/15 px-2 py-1 text-center"
                      />
                      <span>تا</span>
                      <input
                        type="number"
                        min={filterMinAge}
                        max={85}
                        value={filterMaxAge}
                        onChange={(e) => setFilterMaxAge(Math.min(85, Number(e.target.value) || 60))}
                        className="w-16 rounded-lg bg-slate-950 border border-white/15 px-2 py-1 text-center"
                      />
                    </div>

                    <button
                      onClick={() => {
                        setSearchTerm('');
                        setFilterGender('all');
                        setFilterGoal('all');
                        setFilterProvince('all');
                        setFilterCity('all');
                        setFilterMinAge(18);
                        setFilterMaxAge(60);
                        setScope('all');
                      }}
                      className="text-xs text-rose-300 hover:text-rose-200 font-medium inline-flex items-center gap-1"
                    >
                      <Filter className="w-3.5 h-3.5" />
                      <span>پاک کردن فیلترها</span>
                    </button>
                  </div>
                </div>
              )}

              {/* User Swipe Deck or Cards Grid */}
              {filteredUsers.length === 0 ? (
                <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-10 text-center space-y-2">
                  <Users className="w-8 h-8 mx-auto text-slate-500" />
                  <p className="text-sm font-bold text-slate-200">کاربری با این فیلتر پیدا نشد</p>
                  <p className="text-xs text-slate-400">فیلترها را گسترده‌تر کنید یا بخش «همه کاربران» را ببینید.</p>
                </div>
              ) : discoverView === 'deck' ? (
                <DatingSwipeDeck
                  users={filteredUsers}
                  myProfile={profile}
                  goalLabel={GOAL_LABELS}
                  onOpenDetail={(u) => setSelectedProfileModal(u)}
                  onPass={() => {
                    triggerHaptic('light');
                  }}
                  onLike={(u, superLike) => {
                    triggerHaptic('success');
                    if (!likes.includes(u.id)) toggleLike(u);
                    const compat = computeMatchCompatibility(profile, u);
                    if (superLike || compat.score >= 70) {
                      setMatchModal({ user: u, score: compat.score, superLike: Boolean(superLike) });
                    } else {
                      showNotice(`لایک برای ${u.name} ارسال شد`);
                    }
                  }}
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredUsers.map((user) => {
                    const isLiked = likes.includes(user.id);
                    const isFav = favorites.includes(user.id);
                    const req = requests.find((r) => r.peerId === user.id);
                    const compat = computeMatchCompatibility(profile, user);
                    return (
                      <div
                        key={user.id}
                        className="rounded-2xl bg-gradient-to-b from-slate-900/95 to-slate-950/90 border border-white/12 hover:border-rose-400/45 p-4 flex flex-col gap-3.5 transition-all hover:-translate-y-0.5 shadow-lg"
                      >
                        <button
                          onClick={() => setSelectedProfileModal(user)}
                          className="flex items-start gap-3 text-right w-full"
                        >
                          <div className="relative shrink-0">
                            <div
                              className="w-13 h-13 rounded-2xl flex items-center justify-center text-xl font-extrabold text-white shadow-md ring-1 ring-white/20"
                              style={{ background: `linear-gradient(145deg, ${user.avatarColor}, #0f172a)` }}
                            >
                              {user.avatarEmoji || user.name[0]}
                            </div>
                            <span
                              title={STATUS_LABELS[user.status]}
                              className={`absolute -bottom-0.5 -left-0.5 w-3.5 h-3.5 rounded-full border-2 border-slate-900 ${statusDotClass(
                                user.status
                              )}`}
                            />
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center justify-between gap-1.5">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="font-bold text-sm truncate">{user.name}</span>
                                {user.verified && <BadgeCheck className="w-4 h-4 text-sky-400 shrink-0" />}
                                {user.premium && <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                              </div>
                              <span className="text-[10px] font-black font-num px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/35 text-rose-200 shrink-0">
                                {compat.score}٪
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 font-num flex items-center gap-1.5">
                              <span>{user.age} ساله</span>
                              <span>·</span>
                              <span className="truncate">{user.city}</span>
                              {typeof user.distanceKm === 'number' && (
                                <>
                                  <span>·</span>
                                  <span>{user.distanceKm} کیلومتر</span>
                                </>
                              )}
                            </div>
                            <div className="text-[11px] text-rose-200/90 font-medium pt-0.5">
                              {GOAL_LABELS[user.goal]} · {STATUS_LABELS[user.status]}
                            </div>
                          </div>
                        </button>

                        <p className="text-xs text-slate-300 leading-relaxed line-clamp-2 flex-1">
                          {user.bio || `${user.education}${user.job ? ` · ${user.job}` : ''}`}
                        </p>

                        <div className="text-[11px] text-slate-400 truncate">
                          {user.interests.slice(0, 3).join(' · ')}
                        </div>

                        <div className="flex items-center gap-2 pt-1 border-t border-white/5">
                          <button
                            onClick={() => handleRequestChat(user)}
                            className={`flex-1 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 min-h-[42px] transition-colors ${
                              req?.status === 'accepted'
                                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 hover:bg-emerald-500/30'
                                : 'bg-rose-500 hover:bg-rose-400 text-white'
                            }`}
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>
                              {req?.status === 'accepted'
                                ? 'ادامه چت'
                                : req?.status === 'pending'
                                  ? 'در انتظار پاسخ'
                                  : 'درخواست چت'}
                            </span>
                          </button>
                          <button
                            onClick={() => toggleLike(user)}
                            aria-label="لایک"
                            className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-colors ${
                              isLiked
                                ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                                : 'bg-slate-950 border-white/10 text-slate-400 hover:text-white'
                            }`}
                          >
                            <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                          </button>
                          <button
                            onClick={() => toggleFavorite(user.id)}
                            aria-label="افزودن به دلخواه‌ها"
                            className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-colors ${
                              isFav
                                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                                : 'bg-slate-950 border-white/10 text-slate-400 hover:text-white'
                            }`}
                          >
                            <Star className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* CHATS & REQUESTS TAB */}
          {tab === 'chats' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[480px]">
              {/* Requests & Conversations list */}
              <div className="lg:col-span-4 space-y-3">
                {requests.filter((r) => r.status === 'pending').length > 0 && (
                  <div className="rounded-2xl bg-slate-900 border border-amber-400/25 p-3.5 space-y-2.5">
                    <div className="text-xs font-bold text-amber-300">درخواست‌های چت در انتظار</div>
                    {requests
                      .filter((r) => r.status === 'pending')
                      .map((r) => (
                        <div key={r.id} className="rounded-xl bg-slate-950 p-3 space-y-2 border border-white/5">
                          <div className="flex items-center gap-2.5">
                            <div
                              className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white shrink-0"
                              style={{ backgroundColor: r.peerProfile.avatarColor }}
                            >
                              {r.peerProfile.name[0]}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold truncate">{r.peerProfile.name}</div>
                              <div className="text-[10px] text-slate-400">
                                {r.direction === 'incoming' ? 'درخواست ورودی' : 'درخواست ارسالی'} · {r.peerProfile.city}
                              </div>
                            </div>
                          </div>
                          {r.direction === 'incoming' && (
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleRespondRequest(r, true)}
                                className="flex-1 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold"
                              >
                                پذیرش
                              </button>
                              <button
                                onClick={() => handleRespondRequest(r, false)}
                                className="flex-1 py-1.5 rounded-lg bg-white/10 text-white text-xs font-medium"
                              >
                                رد کردن
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                )}

                <div className="rounded-2xl bg-slate-900 border border-white/10 p-3 space-y-1.5">
                  <div className="text-xs font-bold text-slate-300 px-1 pb-1">گفت‌وگوهای فعال</div>
                  {acceptedChats.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                      هنوز چت فعالی ندارید. از بخش «کشف کاربران» درخواست چت بفرستید.
                    </div>
                  ) : (
                    acceptedChats.map((peer) => {
                      const peerMsgs = threads[peer.id] || [];
                      const last = peerMsgs[peerMsgs.length - 1];
                      return (
                        <button
                          key={peer.id}
                          onClick={() => setActivePeerId(peer.id)}
                          className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl text-right transition-colors ${
                            activePeerId === peer.id ? 'bg-rose-500/20 border border-rose-400/40' : 'hover:bg-white/5 border border-transparent'
                          }`}
                        >
                          <div
                            className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white shrink-0"
                            style={{ backgroundColor: peer.avatarColor }}
                          >
                            {peer.name[0]}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold truncate">{peer.name}</div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {last ? last.text : 'گفت‌وگو را شروع کنید...'}
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Active Thread */}
              <div className="lg:col-span-8 rounded-2xl bg-slate-900 border border-white/10 flex flex-col overflow-hidden min-h-[400px]">
                {activePeer ? (
                  <>
                    <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white shrink-0"
                          style={{ backgroundColor: activePeer.avatarColor }}
                        >
                          {activePeer.name[0]}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold truncate">{activePeer.name}</div>
                          <div className="text-[11px] text-slate-400">
                            {activePeer.age} ساله · {activePeer.city} · {STATUS_LABELS[activePeer.status]}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => setSelectedProfileModal(activePeer)}
                        className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-medium"
                      >
                        مشاهده پروفایل
                      </button>
                    </div>

                    <div className="flex-1 p-4 space-y-2.5 overflow-y-auto max-h-[380px]">
                      {(threads[activePeer.id] || []).length === 0 ? (
                        <div className="text-center py-6 space-y-3">
                          <div className="text-xs text-slate-400">
                            با یک پیام شروع دوستانه گفت‌وگو را آغاز کنید:
                          </div>
                          <div className="flex flex-wrap items-center justify-center gap-2 max-w-md mx-auto">
                            {buildIcebreakers(
                              activePeer.name,
                              computeMatchCompatibility(profile, activePeer),
                              activePeer.city
                            ).map((tip, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setDraftMsg(tip)}
                                className="px-3 py-1.5 rounded-full bg-rose-500/12 hover:bg-rose-500/25 border border-rose-400/25 text-[11px] text-rose-100 transition-colors text-right"
                              >
                                {tip}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        (threads[activePeer.id] || []).map((m) => (
                          <div
                            key={m.id}
                            className={`flex ${m.senderId === 'me' ? 'justify-start' : 'justify-end'}`}
                          >
                            <div
                              className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm space-y-1 ${
                                m.senderId === 'me'
                                  ? 'bg-rose-500 text-white rounded-br-sm'
                                  : 'bg-slate-800 text-slate-100 rounded-bl-sm'
                              }`}
                            >
                              <p className="leading-relaxed break-words">{m.text}</p>
                              <div className="text-[10px] opacity-70 font-num text-left">
                                {formatTime(m.timestamp)}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                      <div ref={chatEndRef} />
                    </div>

                    <form onSubmit={handleSendChat} className="p-3 border-t border-white/10 flex items-center gap-2">
                      <input
                        value={draftMsg}
                        onChange={(e) => setDraftMsg(e.target.value)}
                        placeholder="پیام خود را بنویسید..."
                        maxLength={500}
                        className="flex-1 rounded-xl bg-slate-950 border border-white/15 px-3.5 py-2.5 text-sm focus:outline-none focus:border-rose-400 min-w-0 min-h-[44px]"
                      />
                      <button
                        type="submit"
                        disabled={!draftMsg.trim()}
                        className="px-4 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-40 text-white font-bold text-xs inline-flex items-center gap-1.5 min-h-[44px]"
                      >
                        <Send className="w-4 h-4 rotate-180" />
                        <span className="hidden sm:inline">ارسال</span>
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400 gap-2">
                    <MessageCircle className="w-10 h-10 opacity-40" />
                    <p className="text-sm font-semibold text-slate-200">یک گفت‌وگو انتخاب کنید</p>
                    <p className="text-xs">برای شروع چت خصوصی، ابتدا یک درخواست تاییدشده از فهرست انتخاب کنید.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* FAVORITES TAB */}
          {tab === 'favorites' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold">مخاطبین دلخواه شما</h3>
                <span className="text-xs text-slate-400 font-num">{favoriteProfiles.length} نفر</span>
              </div>
              {favoriteProfiles.length === 0 ? (
                <div className="rounded-2xl bg-slate-900 border border-white/10 p-10 text-center text-xs text-slate-400">
                  هنوز پروفایلی را ستاره‌دار نکرده‌اید.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {favoriteProfiles.map((u) => (
                    <div key={u.id} className="rounded-2xl bg-slate-900 border border-white/10 p-4 space-y-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-bold text-white"
                          style={{ backgroundColor: u.avatarColor }}
                        >
                          {u.name[0]}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-sm truncate">{u.name}</div>
                          <div className="text-[11px] text-slate-400 font-num">
                            {u.age} ساله · {u.city}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleRequestChat(u)}
                          className="flex-1 py-2 rounded-xl bg-rose-500 text-xs font-bold min-h-[40px]"
                        >
                          درخواست چت
                        </button>
                        <button
                          onClick={() => toggleFavorite(u.id)}
                          className="px-3 py-2 rounded-xl bg-white/10 text-xs text-amber-300 min-h-[40px]"
                        >
                          حذف
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* NOTIFICATIONS TAB */}
          {tab === 'notifications' && (
            <div className="space-y-3 max-w-2xl mx-auto">
              <h3 className="text-base font-extrabold">مرکز اعلان‌ها</h3>
              {notifications.length === 0 ? (
                <div className="rounded-2xl bg-slate-900 border border-white/10 p-10 text-center text-xs text-slate-400">
                  اعلان تازه‌ای ندارید.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-2xl bg-slate-900 border border-white/10 p-4 flex items-start gap-3"
                  >
                    <div className="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-300 flex items-center justify-center shrink-0">
                      {n.kind === 'like' ? (
                        <Heart className="w-4 h-4" />
                      ) : n.kind === 'accepted' ? (
                        <UserCheck className="w-4 h-4 text-emerald-300" />
                      ) : n.kind === 'plan' ? (
                        <Crown className="w-4 h-4 text-amber-300" />
                      ) : (
                        <Bell className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="text-xs sm:text-sm font-bold">{n.title}</div>
                      <p className="text-xs text-slate-400">{n.body}</p>
                    </div>
                    <span className="text-[10px] text-slate-500 font-num shrink-0">{formatTime(n.timestamp)}</span>
                  </div>
                ))
              )}
            </div>
          )}

          {/* PROFILE TAB */}
          {tab === 'profile' && (
            <div className="max-w-2xl mx-auto rounded-3xl bg-slate-900 border border-white/10 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-extrabold">ویرایش پروفایل من</h3>
                <span className="text-xs text-amber-300 font-medium">پلن فعلی: {activePlan.name}</span>
              </div>
              {renderProfileForm()}
            </div>
          )}

          {/* SUBSCRIPTION PLANS TAB */}
          {tab === 'plans' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-extrabold">پلن‌های اشتراک ویژه</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    امکان پرداخت آزمایشی زرین‌پال (پیش‌نمایش) و ثبت واریز کارت به کارت با کد پیگیری
                  </p>
                </div>
                <span className="text-xs text-emerald-300 font-semibold">پلن فعال: {activePlan.name}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {SUBSCRIPTION_PLANS.map((plan) => {
                  const isCurrent = activePlanId === plan.id;
                  return (
                    <div
                      key={plan.id}
                      className={`rounded-2xl p-5 flex flex-col gap-4 border ${
                        plan.highlight
                          ? 'bg-gradient-to-b from-amber-500/15 to-slate-900 border-amber-400/50'
                          : 'bg-slate-900 border-white/10'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold text-base">{plan.name}</span>
                          {plan.highlight && <Sparkles className="w-4 h-4 text-amber-300" />}
                        </div>
                        <div className="text-xl font-extrabold font-num text-white">
                          {formatToman(plan.priceToman)}
                        </div>
                        <div className="text-[11px] text-slate-400">{plan.duration}</div>
                      </div>

                      <ul className="space-y-2 flex-1">
                        {plan.features.map((f) => (
                          <li key={f} className="text-xs text-slate-200 flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>

                      <button
                        disabled={isCurrent}
                        onClick={() => {
                          if (plan.priceToman === 0) {
                            setActivePlanId('free');
                            return;
                          }
                          setCheckoutPlanId(plan.id);
                          setPaymentMethod('zarinpal');
                        }}
                        className={`w-full py-2.5 rounded-xl text-xs font-bold min-h-[44px] transition-colors ${
                          isCurrent
                            ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 cursor-default'
                            : plan.highlight
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                              : 'bg-white/10 hover:bg-white/20 text-white'
                        }`}
                      >
                        {isCurrent ? 'پلن فعال فعلی' : plan.priceToman === 0 ? 'انتخاب رایگان' : 'ارتقا و پرداخت'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {receipts.length > 0 && (
                <div className="rounded-2xl bg-slate-900 border border-white/10 p-4 space-y-2.5">
                  <h4 className="text-sm font-bold">سوابق پرداخت و سفارش‌ها</h4>
                  {receipts.map((r) => (
                    <div
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-950 rounded-xl p-3 border border-white/5"
                    >
                      <div className="space-y-0.5">
                        <div className="font-bold">
                          پلن {r.planName} · {formatToman(r.amountToman)}
                        </div>
                        <div className="text-slate-400 font-num">
                          کد پیگیری: {r.trackingCode} · {r.method === 'zarinpal' ? 'زرین‌پال (پیش‌نمایش)' : 'کارت به کارت'}
                        </div>
                      </div>
                      <span
                        className={`font-semibold ${
                          r.status === 'paid_preview' ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {r.status === 'paid_preview' ? 'فعال‌شده (آزمایشی)' : 'در انتظار بررسی و تایید'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* PROFILE DETAIL MODAL */}
      {selectedProfileModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm p-4 flex items-center justify-center"
          onClick={() => setSelectedProfileModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-slate-900 border border-white/15 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-extrabold text-white"
                  style={{ backgroundColor: selectedProfileModal.avatarColor }}
                >
                  {selectedProfileModal.name[0]}
                </div>
                <div>
                  <div className="flex items-center gap-1.5 font-extrabold text-lg">
                    <span>{selectedProfileModal.name}</span>
                    {selectedProfileModal.verified && <BadgeCheck className="w-4 h-4 text-sky-400" />}
                  </div>
                  <div className="text-xs text-slate-300 font-num">
                    {selectedProfileModal.age} ساله · {STATUS_LABELS[selectedProfileModal.status]}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setSelectedProfileModal(null)}
                className="p-2 rounded-full hover:bg-white/10"
                aria-label="بستن"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-200">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-rose-400" />
                <span>
                  استان {selectedProfileModal.province}، شهر {selectedProfileModal.city}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-sky-400" />
                <span>تحصیلات: {selectedProfileModal.education}</span>
              </div>
              {selectedProfileModal.job && (
                <div className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-amber-400" />
                  <span>شغل: {selectedProfileModal.job}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-fuchsia-400" />
                <span>هدف: {GOAL_LABELS[selectedProfileModal.goal]}</span>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed bg-slate-950/70 rounded-2xl p-3.5 border border-white/5">
              {selectedProfileModal.bio || 'توضیحات تکمیلی ثبت نشده است.'}
            </p>

            <div className="flex flex-wrap gap-1.5">
              {selectedProfileModal.interests.map((it) => (
                <span key={it} className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] text-slate-200">
                  {it}
                </span>
              ))}
            </div>

            <div className="flex gap-2 pt-1">
              <button
                onClick={() => handleRequestChat(selectedProfileModal)}
                className="flex-1 py-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold min-h-[44px]"
              >
                ارسال درخواست چت
              </button>
              <button
                onClick={() => toggleLike(selectedProfileModal)}
                className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold min-h-[44px]"
              >
                {likes.includes(selectedProfileModal.id) ? 'لغو لایک' : 'لایک'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CHECKOUT MODAL */}
      {checkoutPlan && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm p-4 flex items-center justify-center"
          onClick={() => setCheckoutPlanId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-slate-900 border border-white/15 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base">پرداخت اشتراک {checkoutPlan.name}</h3>
              <button onClick={() => setCheckoutPlanId(null)} className="p-1.5 rounded-full hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-950 p-3.5 border border-white/10 flex items-center justify-between text-sm">
              <span className="text-slate-400">مبلغ قابل پرداخت:</span>
              <span className="font-extrabold font-num text-amber-300">{formatToman(checkoutPlan.priceToman)}</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setPaymentMethod('zarinpal')}
                className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 min-h-[68px] justify-center ${
                  paymentMethod === 'zarinpal'
                    ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                    : 'bg-slate-950 border-white/10 text-slate-300'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>زرین‌پال (پیش‌نمایش)</span>
              </button>
              <button
                onClick={() => setPaymentMethod('card')}
                className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 min-h-[68px] justify-center ${
                  paymentMethod === 'card'
                    ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                    : 'bg-slate-950 border-white/10 text-slate-300'
                }`}
              >
                <CreditCard className="w-4 h-4" />
                <span>کارت به کارت</span>
              </button>
            </div>

            {paymentMethod === 'zarinpal' ? (
              <div className="rounded-2xl bg-amber-500/10 border border-amber-400/25 p-3.5 text-xs text-amber-100 leading-relaxed">
                این یک شبیه‌ساز پیش‌نمایش درگاه زرین‌پال است. با تایید، هیچ وجه واقعی کسر نمی‌شود و پلن به‌صورت آزمایشی فعال خواهد شد.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-2xl bg-slate-950 border border-white/10 p-3.5 space-y-2">
                  <div className="text-[11px] text-slate-400">شماره کارت مقصد (جهت پیش‌نمایش):</div>
                  <div className="flex items-center justify-between gap-2">
                    <span dir="ltr" className="font-mono font-bold text-sm tracking-wider text-white">
                      {DEMO_CARD_NUMBER}
                    </span>
                    <button
                      onClick={handleCopyCard}
                      className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] inline-flex items-center gap-1"
                    >
                      {cardCopied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{cardCopied ? 'کپی شد' : 'کپی'}</span>
                    </button>
                  </div>
                  <div className="text-[11px] text-slate-400">به نام: {DEMO_CARD_HOLDER}</div>
                </div>
                <label className="block space-y-1">
                  <span className="text-xs text-slate-300">کد پیگیری یا ۴ رقم آخر کارت واریزی</span>
                  <input
                    value={cardTrackingCode}
                    onChange={(e) => setCardTrackingCode(e.target.value)}
                    placeholder="مثلاً 847291"
                    className="w-full rounded-xl bg-slate-950 border border-white/15 px-3.5 py-2.5 text-sm font-num focus:outline-none focus:border-sky-400 min-h-[44px]"
                  />
                </label>
              </div>
            )}

            <button
              onClick={handleConfirmPayment}
              className="w-full py-3 rounded-xl bg-gradient-to-l from-amber-400 to-rose-500 text-slate-950 font-extrabold text-sm min-h-[48px]"
            >
              {paymentMethod === 'zarinpal' ? 'شبیه‌سازی پرداخت موفق زرین‌پال' : 'ثبت فیش جهت بررسی و تایید'}
            </button>
          </div>
        </div>
      )}

      {/* Match Celebration Modal */}
      {matchModal && (
        <div
          className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setMatchModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[32px] bg-gradient-to-b from-rose-950 via-slate-950 to-slate-950 border border-rose-400/40 p-6 text-center space-y-5 shadow-[0_28px_85px_rgba(244,63,94,0.35)] animate-os-sheet"
          >
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-r from-rose-500/30 to-amber-400/25 border border-rose-300/40 text-rose-100 text-xs font-black">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>{matchModal.superLike ? 'سوپر لایک ارسال شد!' : 'تطابق عالی!'}</span>
            </div>

            <div className="flex items-center justify-center -space-x-3 space-x-reverse">
              <div
                className="w-20 h-20 rounded-[26px] flex items-center justify-center text-3xl font-black text-white ring-4 ring-slate-950 shadow-xl"
                style={{ background: `linear-gradient(145deg, ${profile.avatarColor}, #0f172a)` }}
              >
                {profile.name[0]}
              </div>
              <div className="w-10 h-10 rounded-full bg-rose-500 text-white flex items-center justify-center z-10 shadow-lg ring-4 ring-slate-950">
                <Heart className="w-5 h-5 fill-current" />
              </div>
              <div
                className="w-20 h-20 rounded-[26px] flex items-center justify-center text-3xl font-black text-white ring-4 ring-slate-950 shadow-xl"
                style={{ background: `linear-gradient(145deg, ${matchModal.user.avatarColor}, #0f172a)` }}
              >
                {matchModal.user.avatarEmoji || matchModal.user.name[0]}
              </div>
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-black text-white">
                {matchModal.score}٪ همخوانی با {matchModal.user.name}!
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                همین الان می‌توانید درخواست چت بفرستید و با یک پیام شروع دوستانه آشنا شوید.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMatchModal(null)}
                className="flex-1 py-3 rounded-2xl bg-white/10 hover:bg-white/18 text-xs font-bold text-white"
              >
                ادامه مرور
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = matchModal.user;
                  setMatchModal(null);
                  handleRequestChat(target);
                }}
                className="flex-1 py-3 rounded-2xl bg-gradient-to-l from-rose-500 to-pink-500 hover:from-rose-400 hover:to-pink-400 text-xs font-extrabold text-white shadow-lg"
              >
                ارسال درخواست چت
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
