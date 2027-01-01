import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bomb,
  BookOpen,
  Check,
  Copy,
  Dices,
  Eraser,
  Eye,
  EyeOff,
  Flag,
  Grid3X3,
  Lightbulb,
  ListChecks,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  SquareDot,
  Theater,
  Trash2,
  Trophy,
  Type,
  X,
} from 'lucide-react';
import {
  ESM_FAMIL_FIELDS,
  HAFEZ_GHAZALS,
  PANTOMIME_CATEGORIES,
  PERSIAN_LETTERS,
  SUDOKU_PRESETS,
  VERIFIED_WORDLE_WORDS,
} from '../../data/negarenoData';
import { triggerHaptic } from '../../utils/eitaa';
import { playGameOver, playTap, playWin as playWinSfx } from '../../utils/soundFx';
import { recordGameResult } from '../../utils/leaderboardStore';

function playWin() {
  playWinSfx();
  recordGameResult('negareno', 75, { won: true });
}

type NegarenoGameId =
  | 'wordle'
  | 'pantomime'
  | 'esmfamil'
  | 'minesweeper'
  | 'sudoku'
  | 'dots'
  | 'hafez'
  | 'wheel';

const GAME_CARDS: Array<{
  id: NegarenoGameId;
  title: string;
  subtitle: string;
  gradient: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'wordle',
    title: 'وردل فارسی',
    subtitle: 'کلمه ۵ حرفی پنهان را در ۶ تلاش با راهنمای رنگی حدس بزنید',
    gradient: 'from-emerald-500 to-teal-700',
    icon: <Type className="w-6 h-6 text-white" />,
  },
  {
    id: 'pantomime',
    title: 'پانتومیم گروهی',
    subtitle: 'اجرای بی‌صدا با دسته‌بندی متنوع، تایمر و امتیازدهی دو تیم',
    gradient: 'from-fuchsia-500 to-purple-700',
    icon: <Theater className="w-6 h-6 text-white" />,
  },
  {
    id: 'esmfamil',
    title: 'اسم فامیل',
    subtitle: 'انتخاب تصادفی حرف الفبا، فرم قابل ویرایش، تایمر و شمارش امتیاز',
    gradient: 'from-sky-500 to-blue-700',
    icon: <ListChecks className="w-6 h-6 text-white" />,
  },
  {
    id: 'minesweeper',
    title: 'مین‌روب کلاسیک',
    subtitle: '۳ سطح سختی با ایمنی کلیک اول، حالت پرچم موبایل و تایمر',
    gradient: 'from-rose-500 to-red-700',
    icon: <Bomb className="w-6 h-6 text-white" />,
  },
  {
    id: 'sudoku',
    title: 'سودوکو',
    subtitle: 'جدول ۹×۹ با تشخیص خطا، یادداشت‌گذاری و راهنمای هوشمند',
    gradient: 'from-indigo-500 to-violet-700',
    icon: <Grid3X3 className="w-6 h-6 text-white" />,
  },
  {
    id: 'dots',
    title: 'نقطه بازی',
    subtitle: 'رقابت ۲ نفره یا با ربات برای تصاحب بیشترین مربع‌های صفحه',
    gradient: 'from-amber-500 to-orange-700',
    icon: <SquareDot className="w-6 h-6 text-white" />,
  },
  {
    id: 'hafez',
    title: 'فال حافظ',
    subtitle: 'نیت کنید، غزلی از دیوان خواجه شیراز بگیرید و تعبیرش را بخوانید',
    gradient: 'from-cyan-600 to-emerald-800',
    icon: <BookOpen className="w-6 h-6 text-white" />,
  },
  {
    id: 'wheel',
    title: 'گردونه شانس',
    subtitle: 'گزینه‌های دلخواهتان را بسازید و قرعه‌کشی را به چرخش درآورید',
    gradient: 'from-pink-500 to-amber-600',
    icon: <Dices className="w-6 h-6 text-white" />,
  },
];

export function NegarenoGamesApp() {
  const [activeGame, setActiveGame] = useState<NegarenoGameId | null>(null);

  if (!activeGame) {
    return (
      <div className="min-h-full bg-slate-950 text-white p-4 sm:p-6">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl font-extrabold flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-amber-300" />
                <span>نگارنو گیمز</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                مجموعه‌ای از ۸ بازی محبوب فارسی و دورهمی — آماده اجرا به‌صورت آفلاین و روی موبایل
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {GAME_CARDS.map((card) => (
              <button
                key={card.id}
                onClick={() => {
                  playTap();
                  triggerHaptic('light');
                  setActiveGame(card.id);
                }}
                className="group rounded-2xl bg-slate-900 border border-white/10 hover:border-white/30 p-5 text-right flex flex-col gap-3.5 transition-all hover:-translate-y-1 shadow-xl"
              >
                <div
                  className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${card.gradient} flex items-center justify-center shadow-lg ring-1 ring-white/20`}
                >
                  {card.icon}
                </div>
                <div className="space-y-1 flex-1">
                  <h3 className="font-bold text-base">{card.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{card.subtitle}</p>
                </div>
                <div className="text-xs font-semibold text-amber-300 group-hover:text-amber-200 inline-flex items-center gap-1">
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>شروع بازی</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const currentCard = GAME_CARDS.find((g) => g.id === activeGame)!;

  return (
    <div className="min-h-full bg-slate-950 text-white flex flex-col">
      <div className="sticky top-0 z-20 bg-slate-950/95 backdrop-blur-xl border-b border-white/10 px-4 py-3 flex items-center justify-between gap-2">
        <button
          onClick={() => setActiveGame(null)}
          className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1.5 min-h-[40px]"
        >
          <ArrowRight className="w-4 h-4" />
          <span>فهرست بازی‌ها</span>
        </button>
        <div className="text-sm font-extrabold truncate">{currentCard.title}</div>
        <div className="w-20" />
      </div>

      <div className="flex-1 p-4 sm:p-6">
        <div className="max-w-4xl mx-auto">
          {activeGame === 'wordle' && <PersianWordleGame />}
          {activeGame === 'pantomime' && <PantomimeGame />}
          {activeGame === 'esmfamil' && <EsmFamilGame />}
          {activeGame === 'minesweeper' && <MinesweeperGame />}
          {activeGame === 'sudoku' && <SudokuGame />}
          {activeGame === 'dots' && <DotsAndBoxesGame />}
          {activeGame === 'hafez' && <HafezFalGame />}
          {activeGame === 'wheel' && <LuckyWheelGame />}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. PERSIAN WORDLE                                                          */
/* -------------------------------------------------------------------------- */
type TileState = 'correct' | 'present' | 'absent' | 'empty';

const WORDLE_ROWS = [
  ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج', 'چ'],
  ['ش', 'س', 'ی', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ک', 'گ'],
  ['ظ', 'ط', 'ز', 'ر', 'ذ', 'د', 'پ', 'و', 'آ'],
];

function evaluateWordleGuess(guess: string, target: string): TileState[] {
  const gChars = [...guess];
  const tChars = [...target];
  const result: TileState[] = Array(5).fill('absent');
  const remaining: Record<string, number> = {};

  for (let i = 0; i < 5; i++) {
    if (gChars[i] === tChars[i]) {
      result[i] = 'correct';
    } else {
      remaining[tChars[i]] = (remaining[tChars[i]] || 0) + 1;
    }
  }
  for (let i = 0; i < 5; i++) {
    if (result[i] === 'correct') continue;
    const ch = gChars[i];
    if (remaining[ch] && remaining[ch] > 0) {
      result[i] = 'present';
      remaining[ch] -= 1;
    }
  }
  return result;
}

function PersianWordleGame() {
  const [target, setTarget] = useState(
    () => VERIFIED_WORDLE_WORDS[Math.floor(Math.random() * VERIFIED_WORDLE_WORDS.length)]
  );
  const [guesses, setGuesses] = useState<string[]>([]);
  const [current, setCurrent] = useState('');
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [msg, setMsg] = useState('');

  const keyStates = useMemo(() => {
    const map: Record<string, TileState> = {};
    const rank: Record<TileState, number> = { empty: 0, absent: 1, present: 2, correct: 3 };
    for (const g of guesses) {
      const evals = evaluateWordleGuess(g, target);
      [...g].forEach((ch, idx) => {
        const next = evals[idx];
        if (!map[ch] || rank[next] > rank[map[ch]]) map[ch] = next;
      });
    }
    return map;
  }, [guesses, target]);

  const submitGuess = () => {
    if (status !== 'playing') return;
    if ([...current].length !== 5) {
      setMsg('کلمه باید دقیقاً ۵ حرف باشد.');
      return;
    }
    const nextGuesses = [...guesses, current];
    setGuesses(nextGuesses);
    setCurrent('');
    setMsg('');

    if (current === target) {
      setStatus('won');
      playWin();
      triggerHaptic('success');
    } else if (nextGuesses.length >= 6) {
      setStatus('lost');
      playGameOver();
      triggerHaptic('warning');
    } else {
      playTap();
    }
  };

  const handleKey = (ch: string) => {
    if (status !== 'playing') return;
    if (ch === 'BACK') {
      setCurrent((prev) => [...prev].slice(0, -1).join(''));
      return;
    }
    if (ch === 'ENTER') {
      submitGuess();
      return;
    }
    if ([...current].length < 5) {
      setCurrent((prev) => prev + ch);
      setMsg('');
    }
  };

  const reset = () => {
    setTarget(VERIFIED_WORDLE_WORDS[Math.floor(Math.random() * VERIFIED_WORDLE_WORDS.length)]);
    setGuesses([]);
    setCurrent('');
    setStatus('playing');
    setMsg('');
  };

  const tileColor = (s: TileState) => {
    if (s === 'correct') return 'bg-emerald-500 border-emerald-400 text-white';
    if (s === 'present') return 'bg-amber-500 border-amber-400 text-slate-950';
    if (s === 'absent') return 'bg-slate-700 border-slate-600 text-slate-200';
    return 'bg-slate-900 border-white/15 text-white';
  };

  return (
    <div className="space-y-5 max-w-md mx-auto">
      <div className="flex items-center justify-between text-xs text-slate-300">
        <span>۶ تلاش برای حدس کلمه ۵ حرفی</span>
        <button
          onClick={reset}
          className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>کلمه جدید</span>
        </button>
      </div>

      {/* Board */}
      <div className="space-y-2" dir="rtl">
        {Array.from({ length: 6 }).map((_, rIdx) => {
          const isSubmitted = rIdx < guesses.length;
          const isActive = rIdx === guesses.length && status === 'playing';
          const word = isSubmitted ? guesses[rIdx] : isActive ? current : '';
          const evals = isSubmitted ? evaluateWordleGuess(word, target) : null;
          const chars = [...word];

          return (
            <div key={rIdx} className="grid grid-cols-5 gap-2">
              {Array.from({ length: 5 }).map((__, cIdx) => (
                <div
                  key={cIdx}
                  className={`aspect-square rounded-xl border-2 flex items-center justify-center text-2xl font-extrabold transition-colors ${
                    evals
                      ? tileColor(evals[cIdx])
                      : chars[cIdx]
                        ? 'bg-slate-800 border-white/35 text-white'
                        : 'bg-slate-900/70 border-white/10 text-white'
                  }`}
                >
                  {chars[cIdx] || ''}
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {msg && <div className="text-center text-xs text-amber-300 font-semibold">{msg}</div>}

      {status !== 'playing' && (
        <div
          className={`rounded-2xl p-4 text-center space-y-2 border ${
            status === 'won'
              ? 'bg-emerald-500/15 border-emerald-400/40'
              : 'bg-rose-500/15 border-rose-400/40'
          }`}
        >
          <div className="font-extrabold text-base">
            {status === 'won' ? 'آفرین! درست حدس زدی' : `کلمه درست: ${target}`}
          </div>
          <button
            onClick={reset}
            className="px-5 py-2.5 rounded-xl bg-white text-slate-950 font-bold text-xs min-h-[42px]"
          >
            دور بعدی
          </button>
        </div>
      )}

      {/* Persian Virtual Keyboard */}
      <div className="space-y-1.5 pt-1">
        {WORDLE_ROWS.map((row, rIdx) => (
          <div key={rIdx} className="flex justify-center gap-1 flex-wrap">
            {row.map((ch) => (
              <button
                key={ch}
                onClick={() => handleKey(ch)}
                className={`min-w-[28px] sm:min-w-[34px] h-10 rounded-lg border text-xs sm:text-sm font-bold transition-colors ${tileColor(
                  keyStates[ch] || 'empty'
                )}`}
              >
                {ch}
              </button>
            ))}
          </div>
        ))}
        <div className="flex gap-2 justify-center pt-1">
          <button
            onClick={() => handleKey('ENTER')}
            className="px-5 h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
          >
            ثبت حدس
          </button>
          <button
            onClick={() => handleKey('BACK')}
            className="px-5 h-11 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs inline-flex items-center gap-1"
          >
            <Eraser className="w-4 h-4" />
            <span>حذف</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. PANTOMIME                                                               */
/* -------------------------------------------------------------------------- */
function PantomimeGame() {
  const categories = Object.keys(PANTOMIME_CATEGORIES);
  const [selectedCat, setSelectedCat] = useState(categories[0]);
  const [duration, setDuration] = useState(60);
  const [activeTeam, setActiveTeam] = useState<0 | 1>(0);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [word, setWord] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(true);
  const [timeLeft, setTimeLeft] = useState(60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playGameOver();
          triggerHaptic('warning');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const startRound = (cat = selectedCat) => {
    const list = PANTOMIME_CATEGORIES[cat] || [];
    const pick = list[Math.floor(Math.random() * list.length)] || 'پانتومیم';
    setWord(pick);
    setRevealed(true);
    setTimeLeft(duration);
    setRunning(true);
    playTap();
  };

  const handleOutcome = (won: boolean) => {
    setRunning(false);
    if (won) {
      playWin();
      triggerHaptic('success');
      setScores((prev) => {
        const next: [number, number] = [...prev] as [number, number];
        next[activeTeam] += 1;
        return next;
      });
    } else {
      playTap();
    }
    setActiveTeam((t) => (t === 0 ? 1 : 0));
    setWord(null);
  };

  return (
    <div className="space-y-5 max-w-xl mx-auto">
      <div className="grid grid-cols-2 gap-3">
        {[0, 1].map((idx) => (
          <div
            key={idx}
            className={`rounded-2xl p-4 text-center border transition-colors ${
              activeTeam === idx
                ? 'bg-fuchsia-500/20 border-fuchsia-400/50'
                : 'bg-slate-900 border-white/10'
            }`}
          >
            <div className="text-xs text-slate-300">تیم {idx + 1}</div>
            <div className="text-3xl font-extrabold font-num mt-1">{scores[idx]}</div>
            {activeTeam === idx && <div className="text-[11px] text-fuchsia-300 mt-1">نوبت اجرا</div>}
          </div>
        ))}
      </div>

      {!word ? (
        <div className="rounded-3xl bg-slate-900 border border-white/10 p-5 space-y-4">
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-300">انتخاب موضوع:</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCat(cat)}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold border min-h-[44px] ${
                    selectedCat === cat
                      ? 'bg-fuchsia-500 border-fuchsia-400 text-white'
                      : 'bg-slate-950 border-white/10 text-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-300">زمان اجرا:</div>
            <div className="grid grid-cols-3 gap-2">
              {[60, 90, 120].map((sec) => (
                <button
                  key={sec}
                  onClick={() => setDuration(sec)}
                  className={`py-2 rounded-xl text-xs font-bold font-num border min-h-[42px] ${
                    duration === sec
                      ? 'bg-white text-slate-950 border-white'
                      : 'bg-slate-950 border-white/10 text-slate-300'
                  }`}
                >
                  {sec} ثانیه
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => startRound()}
            className="w-full py-3.5 rounded-xl bg-gradient-to-l from-fuchsia-500 to-purple-600 font-extrabold text-sm min-h-[48px]"
          >
            نمایش کلمه و شروع تایمر برای تیم {activeTeam + 1}
          </button>
        </div>
      ) : (
        <div className="rounded-3xl bg-slate-900 border border-white/15 p-6 text-center space-y-5">
          <div className="text-4xl font-extrabold font-num text-amber-300">{timeLeft}s</div>
          <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-l from-fuchsia-400 to-amber-300 transition-all duration-1000"
              style={{ width: `${(timeLeft / duration) * 100}%` }}
            />
          </div>

          <div className="rounded-2xl bg-slate-950 border border-white/10 p-6 space-y-2">
            <div className="text-[11px] text-slate-400">{selectedCat}</div>
            <div className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {revealed ? word : '••••••••'}
            </div>
            <button
              onClick={() => setRevealed((v) => !v)}
              className="mt-2 px-3 py-1.5 rounded-lg bg-white/10 text-xs inline-flex items-center gap-1"
            >
              {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{revealed ? 'مخفی کردن کلمه' : 'نمایش کلمه'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => handleOutcome(true)}
              className="py-3 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-sm min-h-[48px]"
            >
              درست گفتند (+۱)
            </button>
            <button
              onClick={() => handleOutcome(false)}
              className="py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm min-h-[48px]"
            >
              رد / اتمام نوبت
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. ESM FAMIL                                                               */
/* -------------------------------------------------------------------------- */
function EsmFamilGame() {
  const [selectedFields, setSelectedFields] = useState<string[]>(ESM_FAMIL_FIELDS.slice(0, 7));
  const [letter, setLetter] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState(90);
  const [phase, setPhase] = useState<'setup' | 'playing' | 'summary'>('setup');

  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setPhase('summary');
          playWin();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const pickLetter = () => {
    setSpinning(true);
    let ticks = 0;
    const id = window.setInterval(() => {
      setLetter(PERSIAN_LETTERS[Math.floor(Math.random() * PERSIAN_LETTERS.length)]);
      ticks += 1;
      if (ticks >= 14) {
        window.clearInterval(id);
        setSpinning(false);
        setAnswers({});
        setTimeLeft(90);
        setPhase('playing');
        triggerHaptic('success');
      }
    }, 80);
  };

  const score = useMemo(() => {
    if (!letter) return 0;
    const firstMatches = (val: string) => {
      const clean = val.trim();
      if (!clean) return false;
      if (letter === 'آ') return clean.startsWith('آ') || clean.startsWith('ا');
      return clean.startsWith(letter);
    };
    return selectedFields.reduce((sum, f) => sum + (firstMatches(answers[f] || '') ? 10 : 0), 0);
  }, [answers, letter, selectedFields]);

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      {phase === 'setup' && (
        <div className="rounded-3xl bg-slate-900 border border-white/10 p-5 space-y-4">
          <div className="text-sm font-bold">ستون‌های بازی را انتخاب کنید:</div>
          <div className="flex flex-wrap gap-2">
            {ESM_FAMIL_FIELDS.map((field) => {
              const active = selectedFields.includes(field);
              return (
                <button
                  key={field}
                  onClick={() =>
                    setSelectedFields((prev) =>
                      prev.includes(field)
                        ? prev.length > 3
                          ? prev.filter((x) => x !== field)
                          : prev
                        : [...prev, field]
                    )
                  }
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border min-h-[40px] ${
                    active ? 'bg-sky-500 border-sky-400 text-white' : 'bg-slate-950 border-white/10 text-slate-300'
                  }`}
                >
                  {field}
                </button>
              );
            })}
          </div>

          <div className="py-4 text-center">
            {spinning && letter && (
              <div className="text-6xl font-extrabold text-amber-300 animate-pulse">{letter}</div>
            )}
          </div>

          <button
            disabled={spinning}
            onClick={pickLetter}
            className="w-full py-3.5 rounded-xl bg-gradient-to-l from-sky-500 to-blue-600 font-extrabold text-sm min-h-[48px]"
          >
            {spinning ? 'در حال انتخاب حرف...' : 'انتخاب تصادفی حرف و شروع'}
          </button>
        </div>
      )}

      {phase === 'playing' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-2xl bg-slate-900 border border-sky-400/30 p-4">
            <div>
              <div className="text-xs text-slate-400">حرف این دور</div>
              <div className="text-3xl font-extrabold text-amber-300">{letter}</div>
            </div>
            <div className="text-center">
              <div className="text-xs text-slate-400">زمان باقی‌مانده</div>
              <div className="text-2xl font-extrabold font-num">{timeLeft}s</div>
            </div>
            <button
              onClick={() => {
                setPhase('summary');
                playWin();
              }}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs min-h-[42px]"
            >
              استپ!
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {selectedFields.map((field) => (
              <label key={field} className="block space-y-1">
                <span className="text-xs text-slate-300 font-semibold">{field}</span>
                <input
                  value={answers[field] || ''}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [field]: e.target.value }))}
                  placeholder={`با حرف «${letter}»`}
                  className="w-full rounded-xl bg-slate-900 border border-white/15 px-3.5 py-2.5 text-sm focus:outline-none focus:border-sky-400 min-h-[44px]"
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {phase === 'summary' && (
        <div className="rounded-3xl bg-slate-900 border border-white/15 p-5 space-y-4">
          <div className="text-center space-y-1">
            <Trophy className="w-8 h-8 mx-auto text-amber-300" />
            <div className="text-xl font-extrabold">امتیاز تقریبی شما: {score}</div>
            <div className="text-xs text-slate-400">حرف دور: «{letter}» (۱۰ امتیاز برای هر پاسخ صحیح)</div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {selectedFields.map((f) => {
              const val = (answers[f] || '').trim();
              const ok = Boolean(
                val && letter && (letter === 'آ' ? val.startsWith('آ') || val.startsWith('ا') : val.startsWith(letter))
              );
              return (
                <div
                  key={f}
                  className={`rounded-xl p-3 border flex items-center justify-between text-xs ${
                    ok ? 'bg-emerald-500/10 border-emerald-400/30' : 'bg-slate-950 border-white/10'
                  }`}
                >
                  <span className="text-slate-400">{f}:</span>
                  <span className="font-bold">{val || '—'}</span>
                </div>
              );
            })}
          </div>

          <button
            onClick={() => setPhase('setup')}
            className="w-full py-3 rounded-xl bg-sky-500 text-white font-extrabold text-sm min-h-[46px]"
          >
            دور جدید
          </button>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. MINESWEEPER                                                             */
/* -------------------------------------------------------------------------- */
interface MineCell {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  adj: number;
}

const MINE_LEVELS = {
  easy: { label: 'آسان (۸×۸)', size: 8, mines: 10 },
  medium: { label: 'متوسط (۱۰×۱۰)', size: 10, mines: 18 },
  hard: { label: 'سخت (۱۲×۱۲)', size: 12, mines: 28 },
};

function MinesweeperGame() {
  const [level, setLevel] = useState<'easy' | 'medium' | 'hard'>('easy');
  const { size, mines } = MINE_LEVELS[level];
  const [grid, setGrid] = useState<MineCell[][]>(() =>
    Array.from({ length: size }, () =>
      Array.from({ length: size }, () => ({ mine: false, revealed: false, flagged: false, adj: 0 }))
    )
  );
  const [started, setStarted] = useState(false);
  const [flagMode, setFlagMode] = useState(false);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!started || status !== 'playing') return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [started, status]);

  const resetBoard = (lvl = level) => {
    const cfg = MINE_LEVELS[lvl];
    setLevel(lvl);
    setGrid(
      Array.from({ length: cfg.size }, () =>
        Array.from({ length: cfg.size }, () => ({ mine: false, revealed: false, flagged: false, adj: 0 }))
      )
    );
    setStarted(false);
    setStatus('playing');
    setSeconds(0);
  };

  const placeMines = (safeR: number, safeC: number): MineCell[][] => {
    const next: MineCell[][] = Array.from({ length: size }, () =>
      Array.from({ length: size }, () => ({ mine: false, revealed: false, flagged: false, adj: 0 }))
    );
    let placed = 0;
    while (placed < mines) {
      const r = Math.floor(Math.random() * size);
      const c = Math.floor(Math.random() * size);
      if (next[r][c].mine || (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1)) continue;
      next[r][c].mine = true;
      placed += 1;
    }
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (next[r][c].mine) continue;
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < size && nc >= 0 && nc < size && next[nr][nc].mine) count += 1;
          }
        }
        next[r][c].adj = count;
      }
    }
    return next;
  };

  const handleClick = (r: number, c: number) => {
    if (status !== 'playing') return;
    if (flagMode && started) {
      setGrid((prev) => {
        const next = prev.map((row) => row.map((cell) => ({ ...cell })));
        if (!next[r][c].revealed) next[r][c].flagged = !next[r][c].flagged;
        return next;
      });
      triggerHaptic('light');
      return;
    }

    let working = grid.map((row) => row.map((cell) => ({ ...cell })));
    if (!started) {
      working = placeMines(r, c);
      setStarted(true);
    }
    const target = working[r][c];
    if (target.revealed || target.flagged) return;

    if (target.mine) {
      for (const row of working) {
        for (const cell of row) {
          if (cell.mine) cell.revealed = true;
        }
      }
      setGrid(working);
      setStatus('lost');
      playGameOver();
      triggerHaptic('warning');
      return;
    }

    // Flood fill
    const stack: [number, number][] = [[r, c]];
    while (stack.length) {
      const [cr, cc] = stack.pop()!;
      const cell = working[cr][cc];
      if (cell.revealed || cell.flagged) continue;
      cell.revealed = true;
      if (cell.adj === 0) {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = cr + dr;
            const nc = cc + dc;
            if (nr >= 0 && nr < size && nc >= 0 && nc < size && !working[nr][nc].revealed) {
              stack.push([nr, nc]);
            }
          }
        }
      }
    }

    let hiddenSafe = 0;
    for (const row of working) {
      for (const cell of row) {
        if (!cell.mine && !cell.revealed) hiddenSafe += 1;
      }
    }
    setGrid(working);
    if (hiddenSafe === 0) {
      setStatus('won');
      playWin();
      triggerHaptic('success');
    } else {
      playTap();
    }
  };

  const numColors = ['', 'text-sky-400', 'text-emerald-400', 'text-rose-400', 'text-indigo-400', 'text-amber-400'];

  return (
    <div className="space-y-4 max-w-lg mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {(['easy', 'medium', 'hard'] as const).map((lvl) => (
            <button
              key={lvl}
              onClick={() => resetBoard(lvl)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border ${
                level === lvl ? 'bg-rose-500 border-rose-400 text-white' : 'bg-slate-900 border-white/10 text-slate-300'
              }`}
            >
              {MINE_LEVELS[lvl].label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 font-num text-xs">
          <span className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/10">⏱ {seconds}s</span>
          <button
            onClick={() => setFlagMode((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border inline-flex items-center gap-1 ${
              flagMode ? 'bg-amber-400 text-slate-950 border-amber-300 font-bold' : 'bg-slate-900 border-white/10'
            }`}
          >
            <Flag className="w-3.5 h-3.5" />
            <span>پرچم</span>
          </button>
          <button onClick={() => resetBoard(level)} className="p-1.5 rounded-lg bg-white/10">
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        dir="ltr"
        className="grid gap-1 bg-slate-900 p-2 rounded-2xl border border-white/10"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {grid.map((row, r) =>
          row.map((cell, c) => (
            <button
              key={`${r}-${c}`}
              onClick={() => handleClick(r, c)}
              className={`aspect-square rounded-md flex items-center justify-center text-xs sm:text-sm font-extrabold transition-colors ${
                cell.revealed
                  ? cell.mine
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-950/90 border border-white/5'
                  : 'bg-slate-700 hover:bg-slate-600 border border-white/15'
              }`}
            >
              {cell.revealed ? (
                cell.mine ? (
                  <Bomb className="w-3.5 h-3.5" />
                ) : cell.adj > 0 ? (
                  <span className={numColors[cell.adj] || 'text-white'}>{cell.adj}</span>
                ) : null
              ) : cell.flagged ? (
                <Flag className="w-3.5 h-3.5 text-amber-300" />
              ) : null}
            </button>
          ))
        )}
      </div>

      {status !== 'playing' && (
        <div
          className={`rounded-2xl p-4 text-center space-y-2 border ${
            status === 'won' ? 'bg-emerald-500/15 border-emerald-400/40' : 'bg-rose-500/15 border-rose-400/40'
          }`}
        >
          <div className="font-extrabold text-sm">
            {status === 'won' ? `تبریک! همه خانه‌ها را در ${seconds} ثانیه پاکسازی کردید` : 'انفجار مین! دوباره تلاش کنید'}
          </div>
          <button
            onClick={() => resetBoard(level)}
            className="px-4 py-2 rounded-xl bg-white text-slate-950 text-xs font-bold"
          >
            شروع مجدد
          </button>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. SUDOKU                                                                  */
/* -------------------------------------------------------------------------- */
function SudokuGame() {
  const [presetIdx, setPresetIdx] = useState(0);
  const preset = SUDOKU_PRESETS[presetIdx];
  const [values, setValues] = useState<string[]>(() => preset.puzzle.split(''));
  const [notes, setNotes] = useState<Record<number, number[]>>({});
  const [selected, setSelected] = useState<number | null>(null);
  const [noteMode, setNoteMode] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [won, setWon] = useState(false);

  const loadPreset = (idx: number) => {
    setPresetIdx(idx);
    setValues(SUDOKU_PRESETS[idx].puzzle.split(''));
    setNotes({});
    setSelected(null);
    setMistakes(0);
    setWon(false);
  };

  const applyDigit = (d: number) => {
    if (selected === null || won) return;
    if (preset.puzzle[selected] !== '0') return;
    if (noteMode) {
      setNotes((prev) => {
        const list = prev[selected] || [];
        return {
          ...prev,
          [selected]: list.includes(d) ? list.filter((x) => x !== d) : [...list, d].sort(),
        };
      });
      return;
    }
    const next = [...values];
    next[selected] = String(d);
    setValues(next);
    if (preset.solution[selected] !== String(d)) {
      setMistakes((m) => m + 1);
      triggerHaptic('warning');
    } else {
      playTap();
      if (next.join('') === preset.solution) {
        setWon(true);
        playWin();
        triggerHaptic('success');
      }
    }
  };

  const eraseCell = () => {
    if (selected === null || preset.puzzle[selected] !== '0') return;
    const next = [...values];
    next[selected] = '0';
    setValues(next);
  };

  const giveHint = () => {
    const emptyIdx = values.findIndex((v, i) => v === '0' || v !== preset.solution[i]);
    if (emptyIdx === -1) return;
    const next = [...values];
    next[emptyIdx] = preset.solution[emptyIdx];
    setValues(next);
    setSelected(emptyIdx);
    playTap();
    if (next.join('') === preset.solution) {
      setWon(true);
      playWin();
    }
  };

  return (
    <div className="space-y-4 max-w-md mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex gap-1.5">
          {SUDOKU_PRESETS.map((p, i) => (
            <button
              key={p.difficulty}
              onClick={() => loadPreset(i)}
              className={`px-3 py-1.5 rounded-lg font-bold border ${
                presetIdx === i ? 'bg-indigo-500 border-indigo-400 text-white' : 'bg-slate-900 border-white/10 text-slate-300'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <span className="font-num text-rose-300">خطاها: {mistakes}</span>
      </div>

      <div dir="ltr" className="grid grid-cols-9 bg-slate-900 border-2 border-indigo-400/50 rounded-xl overflow-hidden">
        {values.map((val, i) => {
          const r = Math.floor(i / 9);
          const c = i % 9;
          const fixed = preset.puzzle[i] !== '0';
          const isSel = selected === i;
          const wrong = !fixed && val !== '0' && val !== preset.solution[i];
          const thickR = (c + 1) % 3 === 0 && c < 8 ? 'border-r-2 border-r-indigo-400/50' : 'border-r border-r-white/10';
          const thickB = (r + 1) % 3 === 0 && r < 8 ? 'border-b-2 border-b-indigo-400/50' : 'border-b border-b-white/10';

          return (
            <button
              key={i}
              onClick={() => setSelected(i)}
              className={`aspect-square flex items-center justify-center text-sm sm:text-base font-num transition-colors ${thickR} ${thickB} ${
                isSel
                  ? 'bg-indigo-500/40'
                  : wrong
                    ? 'bg-rose-500/25 text-rose-300 font-bold'
                    : fixed
                      ? 'bg-slate-950/60 text-white font-extrabold'
                      : 'text-sky-300 font-semibold hover:bg-white/5'
              }`}
            >
              {val !== '0' ? (
                val
              ) : notes[i]?.length ? (
                <span className="text-[8px] leading-none text-slate-400">{notes[i].slice(0, 4).join('')}</span>
              ) : (
                ''
              )}
            </button>
          );
        })}
      </div>

      {won && (
        <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/40 p-3 text-center font-extrabold text-sm">
          عالی! سودوکو را کامل حل کردید.
        </div>
      )}

      <div className="grid grid-cols-9 gap-1">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
          <button
            key={d}
            onClick={() => applyDigit(d)}
            className="h-11 rounded-xl bg-slate-900 hover:bg-indigo-500/40 border border-white/15 font-num font-bold text-base"
          >
            {d}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2 text-xs font-bold">
        <button
          onClick={() => setNoteMode((v) => !v)}
          className={`py-2.5 rounded-xl border inline-flex items-center justify-center gap-1 min-h-[42px] ${
            noteMode ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-900 border-white/10'
          }`}
        >
          <Pencil className="w-3.5 h-3.5" />
          <span>یادداشت</span>
        </button>
        <button
          onClick={eraseCell}
          className="py-2.5 rounded-xl bg-slate-900 border border-white/10 inline-flex items-center justify-center gap-1 min-h-[42px]"
        >
          <Eraser className="w-3.5 h-3.5" />
          <span>پاک کن</span>
        </button>
        <button
          onClick={giveHint}
          className="py-2.5 rounded-xl bg-indigo-500 text-white inline-flex items-center justify-center gap-1 min-h-[42px]"
        >
          <Lightbulb className="w-3.5 h-3.5" />
          <span>راهنما</span>
        </button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. DOTS & BOXES                                                            */
/* -------------------------------------------------------------------------- */
function DotsAndBoxesGame() {
  const [size, setSize] = useState(4); // boxes per side = size - 1
  const [vsBot, setVsBot] = useState(true);
  const [hLines, setHLines] = useState<Record<string, number>>({});
  const [vLines, setVLines] = useState<Record<string, number>>({});
  const [boxes, setBoxes] = useState<Record<string, number>>({});
  const [turn, setTurn] = useState<0 | 1>(0);

  const reset = (newSize = size) => {
    setSize(newSize);
    setHLines({});
    setVLines({});
    setBoxes({});
    setTurn(0);
  };

  const countScores = (b: Record<string, number>): [number, number] => {
    let s0 = 0;
    let s1 = 0;
    for (const v of Object.values(b)) {
      if (v === 0) s0 += 1;
      else s1 += 1;
    }
    return [s0, s1];
  };

  const checkCompletedBoxes = (
    nh: Record<string, number>,
    nv: Record<string, number>,
    nb: Record<string, number>,
    player: 0 | 1
  ) => {
    let gained = 0;
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const key = `${r}-${c}`;
        if (nb[key] !== undefined) continue;
        if (nh[`${r}-${c}`] !== undefined && nh[`${r + 1}-${c}`] !== undefined && nv[`${r}-${c}`] !== undefined && nv[`${r}-${c + 1}`] !== undefined) {
          nb[key] = player;
          gained += 1;
        }
      }
    }
    return gained;
  };

  const playEdge = (kind: 'h' | 'v', key: string, actor: 0 | 1 = turn) => {
    if (kind === 'h' && hLines[key] !== undefined) return;
    if (kind === 'v' && vLines[key] !== undefined) return;
    const nh = kind === 'h' ? { ...hLines, [key]: actor } : { ...hLines };
    const nv = kind === 'v' ? { ...vLines, [key]: actor } : { ...vLines };
    const nb = { ...boxes };
    const gained = checkCompletedBoxes(nh, nv, nb, actor);
    setHLines(nh);
    setVLines(nv);
    setBoxes(nb);
    if (gained > 0) {
      playWin();
      triggerHaptic('success');
    } else {
      playTap();
      setTurn(actor === 0 ? 1 : 0);
    }
  };

  const totalBoxes = (size - 1) * (size - 1);
  const finished = Object.keys(boxes).length >= totalBoxes;
  const [s0, s1] = countScores(boxes);

  // Bot turn
  useEffect(() => {
    if (!vsBot || turn !== 1 || finished) return;
    const id = window.setTimeout(() => {
      const avail: Array<{ kind: 'h' | 'v'; key: string }> = [];
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size - 1; c++) {
          if (hLines[`${r}-${c}`] === undefined) avail.push({ kind: 'h', key: `${r}-${c}` });
        }
      }
      for (let r = 0; r < size - 1; r++) {
        for (let c = 0; c < size; c++) {
          if (vLines[`${r}-${c}`] === undefined) avail.push({ kind: 'v', key: `${r}-${c}` });
        }
      }
      if (!avail.length) return;
      // Prefer a completing edge
      for (const e of avail) {
        const nh = e.kind === 'h' ? { ...hLines, [e.key]: 1 } : { ...hLines };
        const nv = e.kind === 'v' ? { ...vLines, [e.key]: 1 } : { ...vLines };
        const nb = { ...boxes };
        if (checkCompletedBoxes(nh, nv, nb, 1) > 0) {
          playEdge(e.kind, e.key, 1);
          return;
        }
      }
      const pick = avail[Math.floor(Math.random() * avail.length)];
      playEdge(pick.kind, pick.key, 1);
    }, 450);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, vsBot, finished, hLines, vLines, boxes, size]);

  const gap = 64;
  const pad = 24;
  const dim = (size - 1) * gap + pad * 2;

  return (
    <div className="space-y-4 max-w-md mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex gap-1.5">
          <button
            onClick={() => setVsBot((v) => !v)}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-white/15 font-bold"
          >
            {vsBot ? 'مقابل ربات' : '۲ نفره محلی'}
          </button>
          {[4, 5].map((n) => (
            <button
              key={n}
              onClick={() => reset(n)}
              className={`px-3 py-1.5 rounded-lg border font-num font-bold ${
                size === n ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-900 border-white/10'
              }`}
            >
              {n}×{n}
            </button>
          ))}
        </div>
        <button onClick={() => reset(size)} className="p-2 rounded-lg bg-white/10">
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 text-center">
        <div className={`rounded-xl p-3 border ${turn === 0 && !finished ? 'bg-sky-500/20 border-sky-400' : 'bg-slate-900 border-white/10'}`}>
          <div className="text-[11px] text-sky-300 font-bold">بازیکن ۱ (آبی)</div>
          <div className="text-2xl font-extrabold font-num">{s0}</div>
        </div>
        <div className={`rounded-xl p-3 border ${turn === 1 && !finished ? 'bg-rose-500/20 border-rose-400' : 'bg-slate-900 border-white/10'}`}>
          <div className="text-[11px] text-rose-300 font-bold">{vsBot ? 'ربات (قرمز)' : 'بازیکن ۲ (قرمز)'}</div>
          <div className="text-2xl font-extrabold font-num">{s1}</div>
        </div>
      </div>

      <div className="rounded-2xl bg-slate-900 border border-white/10 p-3 flex justify-center">
        <svg viewBox={`0 0 ${dim} ${dim}`} className="w-full max-w-[340px] touch-manipulation">
          {/* Claimed Boxes */}
          {Array.from({ length: size - 1 }).map((_, r) =>
            Array.from({ length: size - 1 }).map((__, c) => {
              const owner = boxes[`${r}-${c}`];
              if (owner === undefined) return null;
              return (
                <rect
                  key={`b-${r}-${c}`}
                  x={pad + c * gap + 6}
                  y={pad + r * gap + 6}
                  width={gap - 12}
                  height={gap - 12}
                  rx={8}
                  fill={owner === 0 ? 'rgba(56,189,248,0.35)' : 'rgba(244,63,94,0.35)'}
                />
              );
            })
          )}
          {/* Horizontal edges */}
          {Array.from({ length: size }).map((_, r) =>
            Array.from({ length: size - 1 }).map((__, c) => {
              const key = `${r}-${c}`;
              const owner = hLines[key];
              return (
                <g key={`h-${key}`} onClick={() => (!vsBot || turn === 0 ? playEdge('h', key) : undefined)} className="cursor-pointer">
                  <line
                    x1={pad + c * gap}
                    y1={pad + r * gap}
                    x2={pad + (c + 1) * gap}
                    y2={pad + r * gap}
                    stroke="transparent"
                    strokeWidth={22}
                  />
                  <line
                    x1={pad + c * gap}
                    y1={pad + r * gap}
                    x2={pad + (c + 1) * gap}
                    y2={pad + r * gap}
                    stroke={owner === 0 ? '#38bdf8' : owner === 1 ? '#fb7185' : 'rgba(255,255,255,0.16)'}
                    strokeWidth={owner !== undefined ? 6 : 4}
                    strokeLinecap="round"
                  />
                </g>
              );
            })
          )}
          {/* Vertical edges */}
          {Array.from({ length: size - 1 }).map((_, r) =>
            Array.from({ length: size }).map((__, c) => {
              const key = `${r}-${c}`;
              const owner = vLines[key];
              return (
                <g key={`v-${key}`} onClick={() => (!vsBot || turn === 0 ? playEdge('v', key) : undefined)} className="cursor-pointer">
                  <line
                    x1={pad + c * gap}
                    y1={pad + r * gap}
                    x2={pad + c * gap}
                    y2={pad + (r + 1) * gap}
                    stroke="transparent"
                    strokeWidth={22}
                  />
                  <line
                    x1={pad + c * gap}
                    y1={pad + r * gap}
                    x2={pad + c * gap}
                    y2={pad + (r + 1) * gap}
                    stroke={owner === 0 ? '#38bdf8' : owner === 1 ? '#fb7185' : 'rgba(255,255,255,0.16)'}
                    strokeWidth={owner !== undefined ? 6 : 4}
                    strokeLinecap="round"
                  />
                </g>
              );
            })
          )}
          {/* Dots */}
          {Array.from({ length: size }).map((_, r) =>
            Array.from({ length: size }).map((__, c) => (
              <circle key={`d-${r}-${c}`} cx={pad + c * gap} cy={pad + r * gap} r={6} fill="#f8fafc" />
            ))
          )}
        </svg>
      </div>

      {finished && (
        <div className="rounded-2xl bg-amber-500/15 border border-amber-400/40 p-4 text-center space-y-2">
          <div className="font-extrabold">
            {s0 > s1 ? 'بازیکن ۱ برنده شد!' : s1 > s0 ? (vsBot ? 'ربات برنده شد!' : 'بازیکن ۲ برنده شد!') : 'بازی مساوی شد!'}
          </div>
          <button onClick={() => reset(size)} className="px-4 py-2 rounded-xl bg-white text-slate-950 text-xs font-bold">
            بازی دوباره
          </button>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. HAFEZ FAL                                                               */
/* -------------------------------------------------------------------------- */
function HafezFalGame() {
  const [fal, setFal] = useState<(typeof HAFEZ_GHAZALS)[number] | null>(null);
  const [copied, setCopied] = useState(false);

  const takeFal = () => {
    const pick = HAFEZ_GHAZALS[Math.floor(Math.random() * HAFEZ_GHAZALS.length)];
    setFal(pick);
    playWin();
    triggerHaptic('success');
  };

  const copyFal = () => {
    if (!fal) return;
    const text = `${fal.title}\n\n${fal.couplets.map((c) => `${c[0]} / ${c[1]}`).join('\n')}\n\nتعبیر: ${fal.interpretation}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="max-w-xl mx-auto">
      {!fal ? (
        <div className="rounded-3xl bg-gradient-to-b from-emerald-950/70 to-slate-900 border border-emerald-400/30 p-8 text-center space-y-5">
          <BookOpen className="w-12 h-12 mx-auto text-amber-300" />
          <div className="space-y-2">
            <h3 className="text-xl font-extrabold">ای حافظ شیرازی...</h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-sm mx-auto">
              در دل نیت کنید و سپس با کلیک بر روی دکمه زیر، فال خود را از دیوان خواجه شمس‌الدین محمد حافظ شیرازی بگیرید.
            </p>
          </div>
          <button
            onClick={takeFal}
            className="px-7 py-3.5 rounded-2xl bg-gradient-to-l from-amber-400 to-emerald-400 text-slate-950 font-extrabold text-sm min-h-[48px] shadow-xl"
          >
            نیت کردم، نمایش فال
          </button>
        </div>
      ) : (
        <div className="rounded-3xl bg-gradient-to-b from-slate-900 to-emerald-950/50 border border-amber-400/35 p-6 space-y-5 shadow-2xl">
          <div className="text-center space-y-1">
            <div className="text-xs text-amber-300 font-bold">فال حافظ شما</div>
            <h3 className="text-lg font-extrabold">{fal.title}</h3>
          </div>

          <div className="rounded-2xl bg-slate-950/70 border border-white/10 p-5 space-y-3 text-center">
            {fal.couplets.map((c, idx) => (
              <div key={idx} className="space-y-1 text-sm sm:text-base font-medium text-amber-100 leading-relaxed">
                <div>{c[0]}</div>
                <div className="text-amber-200/90">{c[1]}</div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/25 p-4 space-y-1.5">
            <div className="text-xs font-extrabold text-emerald-300">تعبیر فال:</div>
            <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">{fal.interpretation}</p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={takeFal}
              className="flex-1 py-3 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs min-h-[44px]"
            >
              گرفتن فال جدید
            </button>
            <button
              onClick={copyFal}
              className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1.5 min-h-[44px]"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'کپی شد' : 'کپی متن'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. LUCKY WHEEL                                                             */
/* -------------------------------------------------------------------------- */
const WHEEL_COLORS = ['#f43f5e', '#8b5cf6', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#14b8a6', '#6366f1'];

function LuckyWheelGame() {
  const [items, setItems] = useState<string[]>([
    'پیتزا امشب',
    'کافه‌گردی',
    'فیلم و سریال',
    'پیاده‌روی',
    'بازی گروهی',
    'شیرینی مهمان تو',
  ]);
  const [newItem, setNewItem] = useState('');
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const spin = () => {
    if (spinning || items.length < 2) return;
    setSpinning(true);
    setWinner(null);
    playTap();
    const extraSpins = 5 + Math.floor(Math.random() * 4);
    const chosenIdx = Math.floor(Math.random() * items.length);
    const segAngle = 360 / items.length;
    const targetMod = 360 - (chosenIdx * segAngle + segAngle / 2);
    const nextRot = rotation + extraSpins * 360 + ((targetMod - (rotation % 360) + 360) % 360);
    setRotation(nextRot);

    timerRef.current = window.setTimeout(() => {
      setSpinning(false);
      const picked = items[chosenIdx];
      setWinner(picked);
      setHistory((h) => [picked, ...h].slice(0, 6));
      playWin();
      triggerHaptic('success');
    }, 3600);
  };

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    const v = newItem.trim();
    if (!v || items.length >= 12) return;
    setItems((prev) => [...prev, v]);
    setNewItem('');
  };

  const segAngle = 360 / Math.max(1, items.length);
  const radius = 120;
  const cx = 140;
  const cy = 140;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 flex flex-col items-center gap-4">
        <div className="relative w-[290px] h-[290px] sm:w-[320px] sm:h-[320px] flex items-center justify-center">
          {/* Pointer */}
          <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow-lg" />
          <svg
            viewBox="0 0 280 280"
            className="w-full h-full drop-shadow-2xl"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning ? 'transform 3.5s cubic-bezier(0.15, 0.85, 0.25, 1)' : 'none',
            }}
          >
            {items.map((label, i) => {
              const startA = ((i * segAngle - 90) * Math.PI) / 180;
              const endA = (((i + 1) * segAngle - 90) * Math.PI) / 180;
              const x1 = cx + radius * Math.cos(startA);
              const y1 = cy + radius * Math.sin(startA);
              const x2 = cx + radius * Math.cos(endA);
              const y2 = cy + radius * Math.sin(endA);
              const large = segAngle > 180 ? 1 : 0;
              const midA = ((i * segAngle + segAngle / 2 - 90) * Math.PI) / 180;
              const tx = cx + (radius * 0.64) * Math.cos(midA);
              const ty = cy + (radius * 0.64) * Math.sin(midA);
              return (
                <g key={`${label}-${i}`}>
                  <path
                    d={`M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2} Z`}
                    fill={WHEEL_COLORS[i % WHEEL_COLORS.length]}
                    stroke="#0f172a"
                    strokeWidth="2"
                  />
                  <text
                    x={tx}
                    y={ty}
                    fill="#fff"
                    fontSize="11"
                    fontWeight="700"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${i * segAngle + segAngle / 2} ${tx} ${ty})`}
                  >
                    {label.length > 10 ? `${label.slice(0, 9)}…` : label}
                  </text>
                </g>
              );
            })}
            <circle cx={cx} cy={cy} r={20} fill="#0f172a" stroke="#fff" strokeWidth="3" />
          </svg>
        </div>

        <button
          disabled={spinning || items.length < 2}
          onClick={spin}
          className="px-8 py-3.5 rounded-2xl bg-gradient-to-l from-amber-400 to-pink-500 text-slate-950 font-extrabold text-sm min-h-[48px] shadow-xl disabled:opacity-50"
        >
          {spinning ? 'در حال چرخش...' : 'بچرخان!'}
        </button>

        {winner && (
          <div className="w-full max-w-sm rounded-2xl bg-emerald-500/15 border border-emerald-400/40 p-4 text-center">
            <div className="text-xs text-emerald-300">نتیجه قرعه‌کشی:</div>
            <div className="text-xl font-extrabold mt-1">{winner}</div>
          </div>
        )}
      </div>

      <div className="lg:col-span-5 space-y-4">
        <div className="rounded-2xl bg-slate-900 border border-white/10 p-4 space-y-3">
          <div className="text-sm font-bold">گزینه‌های گردونه ({items.length}/۱۲)</div>
          <form onSubmit={addItem} className="flex gap-2">
            <input
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              placeholder="گزینه جدید..."
              maxLength={24}
              className="flex-1 rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-xs min-h-[42px]"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-pink-500 text-white font-bold text-xs inline-flex items-center gap-1 min-h-[42px]"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن</span>
            </button>
          </form>

          <div className="space-y-1.5 max-h-60 overflow-y-auto">
            {items.map((it, idx) => (
              <div
                key={`${it}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-xl bg-slate-950 px-3 py-2 text-xs border border-white/5"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: WHEEL_COLORS[idx % WHEEL_COLORS.length] }}
                  />
                  <span className="truncate">{it}</span>
                </span>
                <button
                  disabled={items.length <= 2}
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-slate-400 hover:text-rose-400 disabled:opacity-30"
                  aria-label="حذف گزینه"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {history.length > 0 && (
          <div className="rounded-2xl bg-slate-900 border border-white/10 p-4 space-y-2">
            <div className="text-xs font-bold text-slate-300 flex items-center justify-between">
              <span>تاریخچه چرخش‌ها</span>
              <button onClick={() => setHistory([])} className="text-slate-500 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {history.map((h, i) => (
                <span key={`${h}-${i}`} className="px-2.5 py-1 rounded-lg bg-white/5 text-[11px] text-slate-200">
                  {h}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
