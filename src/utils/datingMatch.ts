export interface MatchProfileLike {
  age: number;
  province: string;
  city: string;
  goal: string;
  education?: string;
  interests: string[];
  status?: string;
}

export interface MatchCompatibility {
  score: number;
  label: string;
  sharedInterests: string[];
  sameCity: boolean;
  sameProvince: boolean;
  sameGoal: boolean;
}

export function computeMatchCompatibility(
  me: MatchProfileLike,
  other: MatchProfileLike
): MatchCompatibility {
  const myInterests = new Set((me.interests || []).map((i) => i.trim().toLowerCase()).filter(Boolean));
  const sharedInterests: string[] = [];
  for (const raw of other.interests || []) {
    const clean = raw.trim();
    if (clean && myInterests.has(clean.toLowerCase()) && !sharedInterests.includes(clean)) {
      sharedInterests.push(clean);
    }
  }

  const sameCity = Boolean(me.city && other.city && me.city.trim() === other.city.trim());
  const sameProvince = Boolean(me.province && other.province && me.province.trim() === other.province.trim());
  const sameGoal = Boolean(me.goal && other.goal && me.goal === other.goal);
  const ageDiff = Math.abs((me.age || 25) - (other.age || 25));

  let pts = 48; // Warm baseline so compatible local profiles feel inviting
  if (sameCity) pts += 18;
  else if (sameProvince) pts += 10;
  if (sameGoal) pts += 14;
  pts += Math.min(18, sharedInterests.length * 7);
  if (ageDiff <= 2) pts += 8;
  else if (ageDiff <= 5) pts += 4;
  else if (ageDiff >= 14) pts -= 8;
  if (other.status === 'searching' || other.status === 'online') pts += 3;

  const score = Math.max(38, Math.min(99, Math.round(pts)));
  const label =
    score >= 88
      ? 'تطابق عالی'
      : score >= 74
        ? 'همخوانی بالا'
        : score >= 60
          ? 'تناسب خوب'
          : 'آشنایی تازه';

  return {
    score,
    label,
    sharedInterests,
    sameCity,
    sameProvince,
    sameGoal,
  };
}

export function buildIcebreakers(
  otherName: string,
  compat: MatchCompatibility,
  otherCity?: string
): string[] {
  const tips: string[] = [];
  if (compat.sharedInterests[0]) {
    tips.push(`سلام ${otherName}! دیدم تو هم به «${compat.sharedInterests[0]}» علاقه‌مندی، چه جالب!`);
  }
  if (compat.sameCity && otherCity) {
    tips.push(`سلام ${otherName}، منم از ${otherCity} هستم! بهترین کافه یا جای دیدنی شهر از نظرت کجاست؟`);
  }
  tips.push(`سلام ${otherName}، روزت بخیر! چه چیزی این روزها بیشتر خوشحالت می‌کنه؟`);
  tips.push(`سلام ${otherName}! پروفایلت خیلی انرژی خوبی داشت، دوست داشتی بیشتر آشنا شیم؟`);
  return tips.slice(0, 4);
}
