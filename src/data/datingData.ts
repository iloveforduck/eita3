export type DatingGoal = 'friendship' | 'marriage' | 'business';
export type DatingStatus = 'online' | 'searching' | 'chatting';
export type Gender = 'male' | 'female';

export interface DatingProfile {
  id: string;
  name: string;
  gender: Gender;
  age: number;
  province: string;
  city: string;
  education: string;
  job: string;
  goal: DatingGoal;
  interests: string[];
  bio: string;
  avatarColor: string;
  avatarEmoji: string;
  status: DatingStatus;
  verified?: boolean;
  premium?: boolean;
  distanceKm?: number;
}

export const GOAL_LABELS: Record<DatingGoal, string> = {
  friendship: 'دوستیابی و هم‌صحبتی',
  marriage: 'آشنایی و ازدواج',
  business: 'کسب و کار و شبکه‌سازی',
};

export const STATUS_LABELS: Record<DatingStatus, string> = {
  online: 'آنلاین',
  searching: 'در صف جستجو',
  chatting: 'در حال چت',
};

export const IRAN_PROVINCES: Record<string, string[]> = {
  تهران: ['تهران', 'کرج', 'ری', 'شمیرانات', 'اسلامشهر', 'ورامین', 'پردیس'],
  اصفهان: ['اصفهان', 'کاشان', 'نجف‌آباد', 'خمینی‌شهر', 'شاهین‌شهر'],
  فارس: ['شیراز', 'مرودشت', 'جهرم', 'فسا', 'کازرون'],
  'خراسان رضوی': ['مشهد', 'نیشابور', 'سبزوار', 'تربت‌حیدریه'],
  'آذربایجان شرقی': ['تبریز', 'مراغه', 'مرند', 'اهر'],
  گیلان: ['رشت', 'بندرانزلی', 'لاهیجان', 'لنگرود'],
  مازندران: ['ساری', 'بابل', 'آمل', 'قائم‌شهر', 'چالوس', 'نوشهر'],
  خوزستان: ['اهواز', 'آبادان', 'دزفول', 'خرمشهر'],
  یزد: ['یزد', 'اردکان', 'میبد'],
  البرز: ['کرج', 'فردیس', 'هشتگرد', 'نظرآباد'],
  کرمانشاه: ['کرمانشاه', 'اسلام‌آباد غرب'],
  کرمان: ['کرمان', 'رفسنجان', 'سیرجان'],
  هرمزگان: ['بندرعباس', 'قشم', 'کیش'],
  قم: ['قم'],
  همدان: ['همدان', 'ملایر', 'نهاوند'],
};

export const ALL_INTERESTS = [
  'سفر و طبیعت‌گردی',
  'کتاب و مطالعه',
  'موسیقی',
  'ورزش و باشگاه',
  'عکاسی',
  'برنامه‌نویسی',
  'کافه‌گردی',
  'آشپزی',
  'سینما و سریال',
  'استارتاپ',
  'هنر و نقاشی',
  'کوهنوردی',
  'سرمایه‌گذاری',
  'بازی‌های فکری',
];

export const EDUCATION_OPTIONS = [
  'دیپلم',
  'کاردانی',
  'کارشناسی',
  'کارشناسی ارشد',
  'دکتری',
  'دانشجو',
];

export const AVATAR_COLORS = [
  '#0ea5e9',
  '#8b5cf6',
  '#ec4899',
  '#f59e0b',
  '#10b981',
  '#6366f1',
  '#f43f5e',
  '#14b8a6',
];

export const SUBSCRIPTION_PLANS = [
  {
    id: 'free',
    name: 'رایگان',
    priceToman: 0,
    duration: 'همیشگی',
    highlight: false,
    features: [
      '۵ درخواست چت در روز',
      'مشاهده کاربران همشهری',
      'ثبت پروفایل و علاقه‌مندی‌ها',
    ],
  },
  {
    id: 'silver',
    name: 'نقره‌ای',
    priceToman: 89000,
    duration: 'ماهیانه',
    highlight: false,
    features: [
      '۳۰ درخواست چت روزانه',
      'فیلتر جستجوی پیشرفته بر اساس سن و هدف',
      'مشاهده لیست لایک‌کنندگان',
    ],
  },
  {
    id: 'gold',
    name: 'طلایی ویژه',
    priceToman: 169000,
    duration: 'ماهیانه',
    highlight: true,
    features: [
      'درخواست چت نامحدود',
      'اولویت نمایش در صفحه کشف کاربران',
      'نشان ویژه در پروفایل + فیلتر شهر و استان',
      'چت مستقیم با کاربران در صف جستجو',
    ],
  },
  {
    id: 'vip',
    name: 'الماس VIP',
    priceToman: 390000,
    duration: '۳ ماهه',
    highlight: false,
    features: [
      'تمامی امکانات پلن طلایی',
      'حالت نامرئی و کنترل کامل حریم خصوصی',
      'پشتیبانی اختصاصی و تایید سریع پروفایل',
    ],
  },
] as const;

export const SEED_COMMUNITY_PROFILES: DatingProfile[] = [
  {
    id: 'seed-1',
    name: 'سارا محمدی',
    gender: 'female',
    age: 26,
    province: 'تهران',
    city: 'تهران',
    education: 'کارشناسی ارشد',
    job: 'طراح محصول',
    goal: 'marriage',
    interests: ['کتاب و مطالعه', 'کافه‌گردی', 'سفر و طبیعت‌گردی', 'عکاسی'],
    bio: 'علاقه‌مند به گفت‌وگوی عمیق، پیاده‌روی عصرگاهی و یادگیری مهارت‌های تازه.',
    avatarColor: '#ec4899',
    avatarEmoji: 'س',
    status: 'searching',
    verified: true,
    premium: true,
    distanceKm: 4,
  },
  {
    id: 'seed-2',
    name: 'امیرحسین رضایی',
    gender: 'male',
    age: 29,
    province: 'تهران',
    city: 'تهران',
    education: 'کارشناسی',
    job: 'مهندس نرم‌افزار',
    goal: 'business',
    interests: ['برنامه‌نویسی', 'استارتاپ', 'ورزش و باشگاه', 'کوهنوردی'],
    bio: 'روی محصولات وب و هوش مصنوعی کار می‌کنم؛ مشتاق آشنایی با افراد خلاق و هم‌مسیر.',
    avatarColor: '#0ea5e9',
    avatarEmoji: 'ا',
    status: 'online',
    verified: true,
    distanceKm: 6,
  },
  {
    id: 'seed-3',
    name: 'نگار کریمی',
    gender: 'female',
    age: 24,
    province: 'اصفهان',
    city: 'اصفهان',
    education: 'کارشناسی',
    job: 'معمار',
    goal: 'friendship',
    interests: ['هنر و نقاشی', 'سینما و سریال', 'موسیقی', 'کافه‌گردی'],
    bio: 'عاشق عکاسی شهری، موسیقی آرام و پیدا کردن دوستای جدید برای گپ و تبادل ایده.',
    avatarColor: '#8b5cf6',
    avatarEmoji: 'ن',
    status: 'searching',
    distanceKm: 340,
  },
  {
    id: 'seed-4',
    name: 'مازیار احمدی',
    gender: 'male',
    age: 31,
    province: 'فارس',
    city: 'شیراز',
    education: 'کارشناسی ارشد',
    job: 'مشاور بازاریابی',
    goal: 'marriage',
    interests: ['سفر و طبیعت‌گردی', 'آشپزی', 'کتاب و مطالعه', 'موسیقی'],
    bio: 'دنبال یک آشنایی محترمانه، صادقانه و پایدار با فردی اهل فرهنگ و سفر.',
    avatarColor: '#10b981',
    avatarEmoji: 'م',
    status: 'online',
    verified: true,
    premium: true,
    distanceKm: 690,
  },
  {
    id: 'seed-5',
    name: 'مهسا شریفی',
    gender: 'female',
    age: 27,
    province: 'خراسان رضوی',
    city: 'مشهد',
    education: 'دکتری',
    job: 'داروساز',
    goal: 'marriage',
    interests: ['کتاب و مطالعه', 'ورزش و باشگاه', 'سفر و طبیعت‌گردی'],
    bio: 'به نظم، صداقت و احترام متقابل اهمیت زیادی می‌دهم. اوقات فراغت را با کتاب و سفر پر می‌کنم.',
    avatarColor: '#f43f5e',
    avatarEmoji: 'م',
    status: 'chatting',
    verified: true,
    distanceKm: 750,
  },
  {
    id: 'seed-6',
    name: 'پارسا نوری',
    gender: 'male',
    age: 25,
    province: 'تهران',
    city: 'کرج',
    education: 'دانشجو',
    job: 'عکاس و تدوینگر',
    goal: 'friendship',
    interests: ['عکاسی', 'سینما و سریال', 'کوهنوردی', 'بازی‌های فکری'],
    bio: 'پایه کوهنوردی آخر هفته، بردگیم و گپ زدن درباره فیلم و موزیک.',
    avatarColor: '#f59e0b',
    avatarEmoji: 'پ',
    status: 'searching',
    distanceKm: 32,
  },
  {
    id: 'seed-7',
    name: 'الهام کاظمی',
    gender: 'female',
    age: 30,
    province: 'گیلان',
    city: 'رشت',
    education: 'کارشناسی ارشد',
    job: 'مدیر فروش آنلاین',
    goal: 'business',
    interests: ['استارتاپ', 'سرمایه‌گذاری', 'کتاب و مطالعه', 'کافه‌گردی'],
    bio: 'فعال حوزه تجارت الکترونیک و برندینگ. خوشحال می‌شم با همکاران و کارآفرین‌ها آشنا بشم.',
    avatarColor: '#14b8a6',
    avatarEmoji: 'ا',
    status: 'online',
    verified: true,
    distanceKm: 245,
  },
  {
    id: 'seed-8',
    name: 'کیارش فرهادی',
    gender: 'male',
    age: 28,
    province: 'آذربایجان شرقی',
    city: 'تبریز',
    education: 'کارشناسی',
    job: 'تحلیلگر مالی',
    goal: 'business',
    interests: ['سرمایه‌گذاری', 'ورزش و باشگاه', 'سفر و طبیعت‌گردی', 'بازی‌های فکری'],
    bio: 'علاقه‌مند به بازارهای مالی، شبکه سازی حرفه‌ای و شطرنج.',
    avatarColor: '#6366f1',
    avatarEmoji: 'ک',
    status: 'online',
    distanceKm: 530,
  },
];
