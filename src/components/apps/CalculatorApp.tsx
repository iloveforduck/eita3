import { useState, useEffect, useCallback } from 'react';
import { Delete } from 'lucide-react';
import { playTap } from '../../utils/soundFx';
import { triggerHaptic } from '../../utils/eitaa';

export function CalculatorApp() {
  const [display, setDisplay] = useState('0');
  const [stored, setStored] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [waitingNext, setWaitingNext] = useState(false);

  const compute = (a: number, b: number, operator: string): number => {
    switch (operator) {
      case '+':
        return a + b;
      case '-':
        return a - b;
      case '*':
        return a * b;
      case '/':
        return b === 0 ? NaN : a / b;
      default:
        return b;
    }
  };

  const formatNum = (val: number): string => {
    if (!Number.isFinite(val)) return 'خطا';
    const rounded = Math.round(val * 1e9) / 1e9;
    return String(rounded).slice(0, 12);
  };

  const inputDigit = useCallback(
    (digit: string) => {
      playTap();
      triggerHaptic('light');
      if (waitingNext || display === 'خطا') {
        setDisplay(digit);
        setWaitingNext(false);
      } else {
        setDisplay((prev) => (prev === '0' ? digit : prev.length < 12 ? prev + digit : prev));
      }
    },
    [display, waitingNext]
  );

  const inputDot = useCallback(() => {
    playTap();
    if (waitingNext || display === 'خطا') {
      setDisplay('0.');
      setWaitingNext(false);
    } else if (!display.includes('.')) {
      setDisplay((prev) => prev + '.');
    }
  }, [display, waitingNext]);

  const clearAll = useCallback(() => {
    playTap();
    setDisplay('0');
    setStored(null);
    setOp(null);
    setWaitingNext(false);
  }, []);

  const backspace = useCallback(() => {
    playTap();
    if (waitingNext || display === 'خطا') {
      setDisplay('0');
      return;
    }
    setDisplay((prev) => (prev.length > 1 ? prev.slice(0, -1) : '0'));
  }, [display, waitingNext]);

  const chooseOp = useCallback(
    (nextOp: string) => {
      playTap();
      triggerHaptic('select');
      const current = Number(display);
      if (stored !== null && op && !waitingNext) {
        const result = compute(stored, current, op);
        setDisplay(formatNum(result));
        setStored(Number.isFinite(result) ? result : null);
      } else {
        setStored(Number.isFinite(current) ? current : null);
      }
      setOp(nextOp);
      setWaitingNext(true);
    },
    [display, op, stored, waitingNext]
  );

  const equals = useCallback(() => {
    playTap();
    triggerHaptic('medium');
    if (stored === null || !op) return;
    const current = Number(display);
    const result = compute(stored, current, op);
    setDisplay(formatNum(result));
    setStored(null);
    setOp(null);
    setWaitingNext(true);
  }, [display, op, stored]);

  const percent = () => {
    playTap();
    const val = Number(display);
    if (Number.isFinite(val)) setDisplay(formatNum(val / 100));
  };

  const toggleSign = () => {
    playTap();
    const val = Number(display);
    if (Number.isFinite(val) && val !== 0) setDisplay(formatNum(-val));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') inputDigit(e.key);
      else if (e.key === '.') inputDot();
      else if (e.key === '+' || e.key === '-' || e.key === '*' || e.key === '/') chooseOp(e.key);
      else if (e.key === 'Enter' || e.key === '=') equals();
      else if (e.key === 'Backspace') backspace();
      else if (e.key === 'Escape') clearAll();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [backspace, chooseOp, clearAll, equals, inputDigit, inputDot]);

  const keys: Array<{
    label: string | React.ReactNode;
    action: () => void;
    kind: 'fn' | 'op' | 'num';
    wide?: boolean;
    aria?: string;
    active?: boolean;
  }> = [
    { label: 'AC', action: clearAll, kind: 'fn', aria: 'پاک کردن همه' },
    { label: '±', action: toggleSign, kind: 'fn', aria: 'تغییر علامت' },
    { label: '%', action: percent, kind: 'fn', aria: 'درصد' },
    { label: '÷', action: () => chooseOp('/'), kind: 'op', active: op === '/' && waitingNext, aria: 'تقسیم' },
    { label: '7', action: () => inputDigit('7'), kind: 'num' },
    { label: '8', action: () => inputDigit('8'), kind: 'num' },
    { label: '9', action: () => inputDigit('9'), kind: 'num' },
    { label: '×', action: () => chooseOp('*'), kind: 'op', active: op === '*' && waitingNext, aria: 'ضرب' },
    { label: '4', action: () => inputDigit('4'), kind: 'num' },
    { label: '5', action: () => inputDigit('5'), kind: 'num' },
    { label: '6', action: () => inputDigit('6'), kind: 'num' },
    { label: '−', action: () => chooseOp('-'), kind: 'op', active: op === '-' && waitingNext, aria: 'تفریق' },
    { label: '1', action: () => inputDigit('1'), kind: 'num' },
    { label: '2', action: () => inputDigit('2'), kind: 'num' },
    { label: '3', action: () => inputDigit('3'), kind: 'num' },
    { label: '+', action: () => chooseOp('+'), kind: 'op', active: op === '+' && waitingNext, aria: 'جمع' },
    { label: <Delete className="w-5 h-5" />, action: backspace, kind: 'num', aria: 'حذف رقم آخر' },
    { label: '0', action: () => inputDigit('0'), kind: 'num' },
    { label: '.', action: inputDot, kind: 'num', aria: 'ممیز' },
    { label: '=', action: equals, kind: 'op', aria: 'مساوی' },
  ];

  return (
    <div className="min-h-full bg-slate-950 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-black/80 border border-white/10 p-5 space-y-4">
        <div className="text-left min-h-[104px] flex flex-col justify-end px-2" dir="ltr">
          <div className="text-sm text-slate-400 font-mono-num min-h-[20px]">
            {stored !== null && op ? `${stored} ${op === '*' ? '×' : op === '/' ? '÷' : op}` : ''}
          </div>
          <div
            data-testid="calc-display"
            className="text-5xl font-light font-mono-num tracking-tight truncate"
          >
            {display}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-3" dir="ltr">
          {keys.map((k, idx) => (
            <button
              key={idx}
              onClick={k.action}
              aria-label={k.aria || (typeof k.label === 'string' ? k.label : undefined)}
              className={`h-16 rounded-full text-2xl font-medium flex items-center justify-center transition-transform active:scale-95 ${
                k.kind === 'fn'
                  ? 'bg-slate-400/90 text-slate-950 hover:bg-slate-300'
                  : k.kind === 'op'
                    ? k.active
                      ? 'bg-white text-amber-500'
                      : 'bg-amber-500 text-white hover:bg-amber-400'
                    : 'bg-slate-800 text-white hover:bg-slate-700'
              }`}
            >
              {k.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
