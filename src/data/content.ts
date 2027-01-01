import { GENERATED_ASSETS } from './assets';
import type { MusicTrack } from '../utils/musicEngine';

export const MUSIC_TRACKS: MusicTrack[] = [
  {
    id: 'midnight-tram',
    title: 'تراموای نیمه‌شب',
    artist: 'سهراب نادری',
    album: 'پاییز روی شیشه',
    genre: 'لوفای آرام',
    durationSec: 194,
    bpm: 78,
    rootMidi: 62,
    scale: [0, 2, 3, 7, 10], // Minor pentatonic
    mood: 'شبانه و آرام',
    accent: '#f59e0b',
    cover: GENERATED_ASSETS.musicMidnight,
    noteLine: 'مناسب برای تمرکز، مطالعه و رانندگی در شب‌های بارانی',
  },
  {
    id: 'shoor-dawn',
    title: 'سپیده‌دم در شور',
    artist: 'نیلوفر امینی',
    album: 'نغمه کویر',
    genre: 'ایرانی مدرن',
    durationSec: 218,
    bpm: 72,
    rootMidi: 60,
    scale: [0, 1, 3, 5, 7, 8, 10], // Phrygian / Persian-tinged
    mood: 'آرامش‌بخش',
    accent: '#0ea5e9',
    noteLine: 'ترکیب هارمونی الکترونیک با فواصل الهام‌گرفته از موسیقی دستگاهی ایران',
  },
  {
    id: 'cloud-harbor',
    title: 'بندر ابرها',
    artist: 'آرش کامروا',
    album: 'افق روشن',
    genre: 'امبینت',
    durationSec: 242,
    bpm: 66,
    rootMidi: 64,
    scale: [0, 2, 4, 7, 9], // Major pentatonic
    mood: 'سبک و هوایی',
    accent: '#14b8a6',
    noteLine: 'پدهای مخملی و ملودی‌های کوتاه برای ریلکس کردن',
  },
  {
    id: 'tehran-rain',
    title: 'باران ولیعصر',
    artist: 'مهسا شریفی',
    album: 'پیاده‌رو',
    genre: 'لوفای آرام',
    durationSec: 186,
    bpm: 84,
    rootMidi: 57,
    scale: [0, 2, 3, 5, 7, 10],
    mood: 'نوستالژیک',
    accent: '#6366f1',
    noteLine: 'ریتم نرم و فضای صمیمی برای لحظات استراحت عصرگاهی',
  },
  {
    id: 'cedar-lantern',
    title: 'فانوس سرو',
    artist: 'کیانوش فرهادی',
    album: 'کوچه‌باغ مه',
    genre: 'موسیقی متن',
    durationSec: 205,
    bpm: 74,
    rootMidi: 65,
    scale: [0, 2, 4, 6, 7, 9, 11], // Lydian dreamy
    mood: 'سینمایی',
    accent: '#e11d48',
    noteLine: 'الهام‌گرفته از موسیقی متن انیمه‌های کلاسیک کوهستانی',
  },
  {
    id: 'star-drift',
    title: 'عبور از مدار',
    artist: 'بهرام توسلی',
    album: 'آسمان بی‌مرز',
    genre: 'امبینت',
    durationSec: 230,
    bpm: 88,
    rootMidi: 59,
    scale: [0, 2, 3, 7, 9],
    mood: 'تمرکز عمیق',
    accent: '#8b5cf6',
    noteLine: 'ضرب‌آهنگ ملایم و پیوسته برای کدنویسی و بازی‌های فکری',
  },
];

export interface AnimeEpisode {
  num: number;
  title: string;
  duration: string;
  subtitleLine: string;
}

export interface AnimeSeries {
  id: string;
  title: string;
  originalTitle: string;
  year: number;
  rating: number;
  studio: string;
  genre: string;
  status: 'در حال پخش' | 'پایان‌یافته';
  airDay: string;
  cover?: string;
  gradient: string;
  synopsis: string;
  characters: Array<{ name: string; role: string }>;
  episodes: AnimeEpisode[];
}

export const ANIME_CATALOG: AnimeSeries[] = [
  {
    id: 'coastal-express',
    title: 'قطار ساحلی باد',
    originalTitle: 'Kaze no Umibe',
    year: 2025,
    rating: 9.1,
    studio: 'استودیو هارو',
    genre: 'ماجراجویی · درام',
    status: 'در حال پخش',
    airDay: 'چهارشنبه',
    cover: GENERATED_ASSETS.animeWind,
    gradient: 'from-sky-700 via-teal-600 to-amber-500',
    synopsis:
      'دو دانش‌آموز در تابستانی بی‌انتها سوار بر آخرین خط قطار ساحلی می‌شوند که فقط هنگام جزر دریا از میان ابرها می‌گذرد تا نامه گمشده‌ای را به جزیره شمالی برسانند.',
    characters: [
      { name: 'هاروکا ساکورای', role: 'راوی و عکاس جوان' },
      { name: 'رن تاکاهاشی', role: 'نقشه‌کش ایستگاه ساحلی' },
      { name: 'مینامی آئوکی', role: 'راهنمای قطار قدیمی' },
    ],
    episodes: [
      { num: 1, title: 'ایستگاهی رو به ابرهای تابستانی', duration: '۲۴ دقیقه', subtitleLine: 'صدای زنگ ایستگاه قدیمی میان امواج دریا طنین انداخت...' },
      { num: 2, title: 'بلیط بی‌تاریخ', duration: '۲۴ دقیقه', subtitleLine: 'روی پشت بلیط، نام شهری نوشته شده که در هیچ نقشه‌ای نیست.' },
      { num: 3, title: 'تونل نمک و نور', duration: '۲۳ دقیقه', subtitleLine: 'قطار وارد مه صبحگاهی شد و آسمان ناگهان دو رنگ گرفت.' },
      { num: 4, title: 'نامه‌ای که خشک نشد', duration: '۲۵ دقیقه', subtitleLine: 'اگر دیر برسیم، جزر تمام می‌شود و پل بسته خواهد ماند.' },
      { num: 5, title: 'فانوس دریایی خاموش', duration: '۲۴ دقیقه', subtitleLine: 'در دوردست، نخستین نشانه از جزیره سر برآورد.' },
    ],
  },
  {
    id: 'lantern-valley',
    title: 'دره فانوس‌های کاغذی',
    originalTitle: 'Akari no Tani',
    year: 2024,
    rating: 8.9,
    studio: 'استودیو کیوتو',
    genre: 'فانتزی · آرامش‌بخش',
    status: 'پایان‌یافته',
    airDay: 'دوشنبه',
    cover: GENERATED_ASSETS.animeLantern,
    gradient: 'from-slate-800 via-blue-900 to-amber-600',
    synopsis:
      'در روستایی مه‌آلود میان کوهستان، فانوس‌ساز جوانی هر شب خاطرات فراموش‌شده مسافران را در دل فانوس‌های کاغذی روشن می‌کند تا راه خانه را بیابند.',
    characters: [
      { name: 'سویا موری', role: 'استاد جوان فانوس‌سازی' },
      { name: 'کایو هانا', role: 'مسافر کوچ‌نشین' },
      { name: 'پدربزرگ کنجی', role: 'نگهبان پل سنگی' },
    ],
    episodes: [
      { num: 1, title: 'پله‌های سنگی در مه', duration: '۲۴ دقیقه', subtitleLine: 'هر فانوس تنها زمانی روشن می‌شود که صاحبش حقیقتی را به یاد آورد.' },
      { num: 2, title: 'چتر آبی در باران', duration: '۲۴ دقیقه', subtitleLine: 'مسافری با صدایی آشنا از پیچ آخر کوچه پایین آمد.' },
      { num: 3, title: 'شعله‌ای که خاموش نمی‌شود', duration: '۲۳ دقیقه', subtitleLine: 'باد کوهستان همه چراغ‌ها را برد، جز آن یکی که بالای معبد بود.' },
      { num: 4, title: 'صبح بعد از جشن', duration: '۲۵ دقیقه', subtitleLine: 'وقتی آفتاب بر بام‌ها تابید، روستا آرام‌تر از همیشه به نظر رسید.' },
    ],
  },
  {
    id: 'sky-observatory',
    title: 'رصدخانه بالای ابرها',
    originalTitle: 'Sora no Tenmondai',
    year: 2026,
    rating: 9.3,
    studio: 'استودیو نووا',
    genre: 'علمی‌تخیلی · معمایی',
    status: 'در حال پخش',
    airDay: 'جمعه',
    cover: GENERATED_ASSETS.animeObservatory,
    gradient: 'from-cyan-700 via-blue-700 to-indigo-900',
    synopsis:
      'در ارتفاع ۱۲ هزار متری، مهندسان یک رصدخانه شیشه‌ای شناور متوجه سیگنالی می‌شوند که تنها هر ده سال یک‌بار از لایه پایین‌تر ابرها مخابره می‌شود.',
    characters: [
      { name: 'آکیرا فوجی', role: 'مهندس ارشد اپتیک' },
      { name: 'یونا شیمیزو', role: 'تحلیلگر امواج رادیویی' },
      { name: 'کاپیتان دایچی', role: 'فرمانده سکوی شناور' },
    ],
    episodes: [
      { num: 1, title: 'طلوع در ارتفاع دوازده هزار', duration: '۲۶ دقیقه', subtitleLine: 'گنبد شیشه‌ای با نخستین پرتو آفتاب از خواب بیدار شد.' },
      { num: 2, title: 'صدایی از زیر مه سفید', duration: '۲۴ دقیقه', subtitleLine: 'این فرکانس نمی‌تواند طبیعی باشد؛ کسی دارد زمان را می‌شمارد.' },
      { num: 3, title: 'اتاق نقشه‌های قدیمی', duration: '۲۴ دقیقه', subtitleLine: 'پشت تلسکوپ اصلی، دفترچه‌ای از بیست سال قبل پیدا شد.' },
      { num: 4, title: 'عبور از برج ابر', duration: '۲۵ دقیقه', subtitleLine: 'باید پیش از توفان، آنتن جنوبی را هم‌راستا کنیم.' },
    ],
  },
  {
    id: 'crimson-clock',
    title: 'ساعت‌ساز کوچه شرقی',
    originalTitle: 'Higashi no Tokeiya',
    year: 2024,
    rating: 8.6,
    studio: 'استودیو کازه',
    genre: 'معمایی · درام',
    status: 'پایان‌یافته',
    airDay: 'سه‌شنبه',
    gradient: 'from-rose-900 via-stone-800 to-amber-700',
    synopsis:
      'کارگاهی کوچک در انتهای کوچه شرقی، ساعت‌هایی را تعمیر می‌کند که هرکدام تنها یک دقیقه از لحظات مهم صاحبانشان را نگه داشته‌اند.',
    characters: [
      { name: 'نارومی اینوئه', role: 'ساعت‌ساز ارشد' },
      { name: 'تاکویا اودا', role: 'خبرنگار آزاد' },
    ],
    episodes: [
      { num: 1, title: 'عقربه‌ای که برعکس رفت', duration: '۲۴ دقیقه', subtitleLine: 'این ساعت دقیقاً همان شب برفی از حرکت ایستاده است.' },
      { num: 2, title: 'کلید برنجی', duration: '۲۴ دقیقه', subtitleLine: 'اگر کوکش کنید، دیگر نمی‌توانید صداهایش را نادیده بگیرید.' },
      { num: 3, title: 'زنگ نیمه‌شب', duration: '۲۴ دقیقه', subtitleLine: 'آخرین چرخ‌دنده سر جایش نشست و همه چیز روشن شد.' },
    ],
  },
  {
    id: 'jade-archipelago',
    title: 'مجمع‌الجزایر یشم',
    originalTitle: 'Hisui Shoto',
    year: 2025,
    rating: 8.8,
    studio: 'استودیو سول',
    genre: 'ماجراجویی · فانتزی',
    status: 'در حال پخش',
    airDay: 'پنج‌شنبه',
    gradient: 'from-emerald-900 via-teal-800 to-cyan-700',
    synopsis:
      'یک کاپیتان جوان و پرنده دریایی‌اش در میان هفت جزیره شناور به دنبال قطب‌نمای گمشده پدرش می‌گردند تا مسیر بادهای موسمی را بازگردانند.',
    characters: [
      { name: 'کای رین', role: 'کاپیتان کشتی بادی' },
      { name: 'لینا ماتسو', role: 'نقشه‌بردار دریایی' },
    ],
    episodes: [
      { num: 1, title: 'نقشه بادهای آرام', duration: '۲۴ دقیقه', subtitleLine: 'قطب‌نما همیشه شمال را نشان می‌دهد، اما این یکی به خانه اشاره دارد.' },
      { num: 2, title: 'بندر یشم سبز', duration: '۲۴ دقیقه', subtitleLine: 'بازار روی آب درست پیش از طلوع شلوغ‌ترین جای دنیاست.' },
      { num: 3, title: 'موج‌های خاموش', duration: '۲۳ دقیقه', subtitleLine: 'در سکوت دریا، صدای دوردست‌ترین جزیره شنیده می‌شود.' },
    ],
  },
  {
    id: 'winter-note',
    title: 'یادداشت‌های برفی',
    originalTitle: 'Yuki no Note',
    year: 2023,
    rating: 8.5,
    studio: 'استودیو آئو',
    genre: 'آرامش‌بخش · درام',
    status: 'پایان‌یافته',
    airDay: 'شنبه',
    gradient: 'from-indigo-950 via-slate-800 to-sky-700',
    synopsis:
      'داستان کوتاه و صمیمی دو همسایه در شهری شمالی که در تمام طول زمستان یادداشت‌ها و کتاب‌هایشان را با سبد کوچکی بین بالکن‌ها ردوبدل می‌کنند.',
    characters: [
      { name: 'میو ساساکی', role: 'نویسنده داستان کوتاه' },
      { name: 'هیروشی کاتو', role: 'نوازنده پیانو' },
    ],
    episodes: [
      { num: 1, title: 'اولین برف آذر', duration: '۲۳ دقیقه', subtitleLine: 'لای کتابی که امانت داده بودم، یک برگه موسیقی پیدا کردم.' },
      { num: 2, title: 'چای دارچین در بالکن', duration: '۲۳ دقیقه', subtitleLine: 'هوای سرد باعث می‌شود صدای پیانو گرم‌تر به گوش برسد.' },
      { num: 3, title: 'آب شدن برف‌بام', duration: '۲۴ دقیقه', subtitleLine: 'بهار همیشه بی‌صدا از راه می‌رسد.' },
    ],
  },
];
