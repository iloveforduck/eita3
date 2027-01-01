import { useEffect, useRef, useState } from 'react';
import { Trophy } from 'lucide-react';
import { recordGameResult, type LeaderboardGameId } from '../../utils/leaderboardStore';

const FA = new Intl.NumberFormat('fa-IR');

export function useLeaderboardAward(
  gameId: LeaderboardGameId,
  roundFinished: boolean,
  rawScore: number,
  won?: boolean,
  roundKey?: string | number
): { awarded: number; isNewBest: boolean } | null {
  const [award, setAward] = useState<{ awarded: number; isNewBest: boolean } | null>(null);
  const lastKeyRef = useRef<string>('');

  useEffect(() => {
    if (!roundFinished) {
      lastKeyRef.current = '';
      setAward(null);
      return;
    }
    const sig = `${gameId}:${roundKey ?? 'done'}`;
    if (lastKeyRef.current === sig) return;
    lastKeyRef.current = sig;
    if (rawScore <= 0 && !won) {
      // Still reward minimal participation in online matches
      if (gameId !== 'spy' && gameId !== 'quiz' && gameId !== 'xo') return;
    }
    const res = recordGameResult(gameId, rawScore, { won });
    setAward({ awarded: res.awarded, isNewBest: res.isNewBest });
  }, [gameId, roundFinished, rawScore, won, roundKey]);

  return award;
}

export function LeaderboardAwardPill({
  award,
}: {
  award: { awarded: number; isNewBest: boolean } | null;
}) {
  if (!award) return null;
  return (
    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-200 text-[11px] font-extrabold shadow-sm animate-calm-fade">
      <Trophy className="w-3.5 h-3.5 text-amber-300" />
      <span className="font-num">+{FA.format(award.awarded)} امتیاز لیدربرد</span>
      {award.isNewBest && (
        <span className="px-1.5 py-0.5 rounded-full bg-amber-300 text-slate-950 text-[9px] font-black">
          رکورد جدید
        </span>
      )}
    </div>
  );
}
