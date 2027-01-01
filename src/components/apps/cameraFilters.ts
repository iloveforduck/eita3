export type ColorPresetId =
  | 'normal'
  | 'golden'
  | 'cool'
  | 'vintage'
  | 'matte'
  | 'noir'
  | 'vivid'
  | 'rose'
  | 'emerald'
  | 'sunset';

export type ArtFilterId =
  | 'none'
  | 'cartoon'
  | 'comic'
  | 'anime'
  | 'sketch'
  | 'neon'
  | 'watercolor'
  | 'popart'
  | 'pixel';

export type AnimalMaskId =
  | 'none'
  | 'cat'
  | 'dog'
  | 'bunny'
  | 'fox'
  | 'panda'
  | 'bear'
  | 'lion'
  | 'crown'
  | 'shades'
  | 'hearts';

export type CameraResolution = '480p' | '720p' | '1080p' | '4k';
export type AspectRatioId = '9:16' | '3:4' | '1:1' | '16:9';
export type GridMode = 'off' | 'thirds' | 'golden' | 'level';
export type CaptureMode = 'photo' | 'video' | 'burst' | 'collage';
export type OutputFormat = 'image/jpeg' | 'image/png' | 'image/webp';
export type RingLightColor = 'white' | 'warm' | 'cool' | 'rose';

export interface ColorGrade {
  brightness: number; // -50..50
  contrast: number; // -50..50
  saturation: number; // -100..100
  warmth: number; // -50..50
  tint: number; // -50..50
  exposure: number; // -40..40
  sharpness: number; // 0..100
  vignette: number; // 0..100
  fade: number; // 0..60
  grain: number; // 0..60
  sepia: number; // 0..100
  hue: number; // -180..180
}

export interface MaskAnchor {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  scale: number; // 0.5..1.8
  rotation: number; // radians
}

export const DEFAULT_COLOR_GRADE: ColorGrade = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  warmth: 0,
  tint: 0,
  exposure: 0,
  sharpness: 0,
  vignette: 0,
  fade: 0,
  grain: 0,
  sepia: 0,
  hue: 0,
};

export const AUTO_ENHANCE_GRADE: ColorGrade = {
  brightness: 5,
  contrast: 16,
  saturation: 18,
  warmth: 6,
  tint: 2,
  exposure: 6,
  sharpness: 28,
  vignette: 14,
  fade: 0,
  grain: 0,
  sepia: 0,
  hue: 0,
};

export const COLOR_PRESETS: Array<{
  id: ColorPresetId;
  label: string;
  swatch: string;
  grade: ColorGrade;
}> = [
  { id: 'normal', label: 'اصلی', swatch: 'linear-gradient(135deg,#64748b,#cbd5e1)', grade: { ...DEFAULT_COLOR_GRADE } },
  {
    id: 'golden',
    label: 'گرم طلایی',
    swatch: 'linear-gradient(135deg,#f59e0b,#fef08a)',
    grade: { ...DEFAULT_COLOR_GRADE, brightness: 4, contrast: 12, saturation: 20, warmth: 28, exposure: 6, vignette: 18 },
  },
  {
    id: 'cool',
    label: 'سرد سینمایی',
    swatch: 'linear-gradient(135deg,#0284c7,#38bdf8)',
    grade: { ...DEFAULT_COLOR_GRADE, contrast: 16, saturation: -8, warmth: -26, tint: -8, fade: 8, vignette: 24 },
  },
  {
    id: 'vintage',
    label: 'فیلم کلاسیک',
    swatch: 'linear-gradient(135deg,#92400e,#fcd34d)',
    grade: { ...DEFAULT_COLOR_GRADE, contrast: -4, saturation: -18, warmth: 22, fade: 24, sepia: 32, grain: 24, vignette: 32 },
  },
  {
    id: 'matte',
    label: 'مات مینیمال',
    swatch: 'linear-gradient(135deg,#475569,#94a3b8)',
    grade: { ...DEFAULT_COLOR_GRADE, brightness: 6, contrast: -14, saturation: -20, fade: 34, warmth: -6 },
  },
  {
    id: 'noir',
    label: 'سیاه‌وسفید',
    swatch: 'linear-gradient(135deg,#09090b,#e2e8f0)',
    grade: { ...DEFAULT_COLOR_GRADE, contrast: 32, saturation: -100, brightness: -2, sharpness: 24, vignette: 36, grain: 14 },
  },
  {
    id: 'vivid',
    label: 'زنده HDR',
    swatch: 'linear-gradient(135deg,#2563eb,#ec4899)',
    grade: { ...DEFAULT_COLOR_GRADE, contrast: 20, saturation: 42, exposure: 4, sharpness: 40, vignette: 10 },
  },
  {
    id: 'rose',
    label: 'رز رمانتیک',
    swatch: 'linear-gradient(135deg,#e11d48,#fbcfe8)',
    grade: { ...DEFAULT_COLOR_GRADE, brightness: 6, contrast: 6, saturation: 12, warmth: 12, tint: 24, fade: 10 },
  },
  {
    id: 'emerald',
    label: 'زمردی',
    swatch: 'linear-gradient(135deg,#059669,#6ee7b7)',
    grade: { ...DEFAULT_COLOR_GRADE, contrast: 14, saturation: 16, warmth: -14, tint: -22, vignette: 20 },
  },
  {
    id: 'sunset',
    label: 'غروب',
    swatch: 'linear-gradient(135deg,#7c3aed,#fb923c)',
    grade: { ...DEFAULT_COLOR_GRADE, contrast: 14, saturation: 30, warmth: 32, tint: 18, exposure: -4, vignette: 28 },
  },
];

export const ART_FILTERS: Array<{
  id: ArtFilterId;
  label: string;
  desc: string;
  accent: string;
}> = [
  { id: 'none', label: 'طبیعی', desc: 'بدون افکت', accent: '#64748b' },
  { id: 'cartoon', label: 'کارتون', desc: 'خطوط جوهر + رنگ سل', accent: '#f59e0b' },
  { id: 'comic', label: 'کمیک', desc: 'پاپ‌آرت و کنتراست', accent: '#ef4444' },
  { id: 'anime', label: 'انیمه', desc: 'پاستلی و درخشان', accent: '#ec4899' },
  { id: 'sketch', label: 'مدادی', desc: 'طراحی روی کاغذ', accent: '#cbd5e1' },
  { id: 'neon', label: 'نئون', desc: 'سایبر درخشان', accent: '#06b6d4' },
  { id: 'watercolor', label: 'آبرنگ', desc: 'نقاشی لطیف', accent: '#10b981' },
  { id: 'popart', label: 'پاپ‌آرت', desc: 'پوستر دوتونی', accent: '#a855f7' },
  { id: 'pixel', label: 'پیکسلی', desc: 'رترو ۸-بیت', accent: '#3b82f6' },
];

export const ANIMAL_MASKS: Array<{
  id: AnimalMaskId;
  label: string;
  emoji: string;
}> = [
  { id: 'none', label: 'بدون', emoji: '○' },
  { id: 'cat', label: 'گربه', emoji: '🐱' },
  { id: 'dog', label: 'سگ', emoji: '🐶' },
  { id: 'bunny', label: 'خرگوش', emoji: '🐰' },
  { id: 'fox', label: 'روباه', emoji: '🦊' },
  { id: 'panda', label: 'پاندا', emoji: '🐼' },
  { id: 'bear', label: 'خرس', emoji: '🐻' },
  { id: 'lion', label: 'شیر', emoji: '🦁' },
  { id: 'crown', label: 'تاج', emoji: '👑' },
  { id: 'shades', label: 'عینک', emoji: '😎' },
  { id: 'hearts', label: 'قلب‌ها', emoji: '💖' },
];

export const RESOLUTION_CONSTRAINTS: Record<CameraResolution, { width: number; height: number; label: string }> = {
  '480p': { width: 854, height: 480, label: 'SD 480p' },
  '720p': { width: 1280, height: 720, label: 'HD 720p' },
  '1080p': { width: 1920, height: 1080, label: 'Full HD 1080p' },
  '4k': { width: 3840, height: 2160, label: 'Ultra 4K' },
};

export const ASPECT_RATIOS: Record<AspectRatioId, { ratio: number; label: string }> = {
  '9:16': { ratio: 9 / 16, label: '۹:۱۶' },
  '3:4': { ratio: 3 / 4, label: '۳:۴' },
  '1:1': { ratio: 1, label: '۱:۱' },
  '16:9': { ratio: 16 / 9, label: '۱۶:۹' },
};

export const RING_LIGHT_COLORS: Record<RingLightColor, { hex: string; label: string }> = {
  white: { hex: '#ffffff', label: 'سفید خالص' },
  warm: { hex: '#ffe6c7', label: 'آفتابی گرم' },
  cool: { hex: '#dff4ff', label: 'سرد یخی' },
  rose: { hex: '#ffdce8', label: 'رز لطیف' },
};

export function buildCssFilter(grade: ColorGrade): string {
  const b = Math.max(0.3, 1 + (grade.brightness + grade.exposure * 0.75) / 100);
  const c = Math.max(0.3, 1 + grade.contrast / 100);
  const s = Math.max(0, 1 + grade.saturation / 100);
  const sep = Math.max(0, Math.min(1, grade.sepia / 100));
  const hue = grade.hue;
  return `brightness(${b.toFixed(3)}) contrast(${c.toFixed(3)}) saturate(${s.toFixed(3)}) sepia(${sep.toFixed(3)}) hue-rotate(${hue}deg)`;
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

/**
 * Fast real-time pixel post-processing for artistic/cartoon filters,
 * warmth/tint, fade, sharpness, and film grain.
 */
export function applyPixelEffects(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  grade: ColorGrade,
  artFilter: ArtFilterId,
  fullRes: boolean
): void {
  const needsWarmTint = grade.warmth !== 0 || grade.tint !== 0 || grade.fade > 0 || grade.grain > 0;
  const needsSharp = grade.sharpness > 0;
  const needsArt = artFilter !== 'none';

  if (needsArt || needsWarmTint || needsSharp) {
    if (artFilter === 'pixel') {
      const block = Math.max(4, Math.round(Math.min(w, h) / (fullRes ? 72 : 52)));
      const sw = Math.max(8, Math.round(w / block));
      const sh = Math.max(8, Math.round(h / block));
      const tmp = document.createElement('canvas');
      tmp.width = sw;
      tmp.height = sh;
      const tctx = tmp.getContext('2d');
      if (tctx) {
        tctx.imageSmoothingEnabled = true;
        tctx.drawImage(ctx.canvas, 0, 0, sw, sh);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(tmp, 0, 0, w, h);
        ctx.restore();
      }
      if (!needsWarmTint && !needsSharp) {
        drawVignette(ctx, w, h, grade.vignette);
        return;
      }
    }

    const img = ctx.getImageData(0, 0, w, h);
    const data = img.data;
    const len = data.length;

    // Copy original buffer only when neighborhood kernels are needed
    const needsCopy =
      artFilter === 'cartoon' ||
      artFilter === 'comic' ||
      artFilter === 'anime' ||
      artFilter === 'sketch' ||
      artFilter === 'neon' ||
      artFilter === 'watercolor' ||
      needsSharp;

    const src = needsCopy ? new Uint8ClampedArray(data) : null;

    if (artFilter === 'watercolor' && src) {
      // Soft painterly box blur + gentle saturation boost
      const radius = fullRes ? 2 : 1;
      for (let y = radius; y < h - radius; y++) {
        for (let x = radius; x < w - radius; x++) {
          let sr = 0;
          let sg = 0;
          let sb = 0;
          let cnt = 0;
          for (let dy = -radius; dy <= radius; dy++) {
            const row = (y + dy) * w;
            for (let dx = -radius; dx <= radius; dx++) {
              const p = (row + x + dx) * 4;
              sr += src[p];
              sg += src[p + 1];
              sb += src[p + 2];
              cnt++;
            }
          }
          const idx = (y * w + x) * 4;
          const ar = sr / cnt;
          const ag = sg / cnt;
          const ab = sb / cnt;
          // Gentle posterize + warm pigment lift
          data[idx] = clampByte(Math.round(ar / 14) * 14 + 6);
          data[idx + 1] = clampByte(Math.round(ag / 14) * 14 + 4);
          data[idx + 2] = clampByte(Math.round(ab / 14) * 14 - 2);
        }
      }
    } else if (artFilter === 'popart') {
      for (let i = 0; i < len; i += 4) {
        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        if (lum < 72) {
          data[i] = 28;
          data[i + 1] = 16;
          data[i + 2] = 68;
        } else if (lum < 142) {
          data[i] = 236;
          data[i + 1] = 56;
          data[i + 2] = 132;
        } else if (lum < 204) {
          data[i] = 34;
          data[i + 1] = 211;
          data[i + 2] = 238;
        } else {
          data[i] = 254;
          data[i + 1] = 240;
          data[i + 2] = 138;
        }
      }
    } else if ((artFilter === 'cartoon' || artFilter === 'comic' || artFilter === 'anime' || artFilter === 'sketch' || artFilter === 'neon') && src) {
      const levels = artFilter === 'comic' ? 5 : artFilter === 'cartoon' ? 6 : 8;
      const step = 255 / levels;
      const edgeThresh = artFilter === 'comic' ? 42 : artFilter === 'cartoon' ? 54 : artFilter === 'anime' ? 76 : artFilter === 'neon' ? 36 : 26;

      for (let y = 1; y < h - 1; y++) {
        const row = y * w;
        const rowU = (y - 1) * w;
        const rowD = (y + 1) * w;
        for (let x = 1; x < w - 1; x++) {
          const i = (row + x) * 4;
          const lR = (row + x + 1) * 4;
          const lL = (row + x - 1) * 4;
          const lU = (rowU + x) * 4;
          const lD = (rowD + x) * 4;

          const lumC = 0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2];
          const lumR = 0.299 * src[lR] + 0.587 * src[lR + 1] + 0.114 * src[lR + 2];
          const lumL = 0.299 * src[lL] + 0.587 * src[lL + 1] + 0.114 * src[lL + 2];
          const lumU = 0.299 * src[lU] + 0.587 * src[lU + 1] + 0.114 * src[lU + 2];
          const lumD = 0.299 * src[lD] + 0.587 * src[lD + 1] + 0.114 * src[lD + 2];

          const edge = Math.abs(lumR - lumL) + Math.abs(lumD - lumU);

          if (artFilter === 'sketch') {
            const ink = edge > edgeThresh ? Math.max(20, 245 - edge * 2.8) : Math.min(252, lumC * 0.45 + 168);
            const paper = ((x * 37 + y * 17) & 7) - 3;
            const v = clampByte(ink + paper);
            data[i] = v;
            data[i + 1] = clampByte(v - 2);
            data[i + 2] = clampByte(v - 6);
          } else if (artFilter === 'neon') {
            if (edge > edgeThresh) {
              const boost = Math.min(1, edge / 95);
              // Cyan on horizontal edges, magenta on vertical edges
              const mix = Math.abs(lumR - lumL) / Math.max(1, edge);
              data[i] = clampByte(30 + (1 - mix) * 235 * boost);
              data[i + 1] = clampByte(20 + mix * 235 * boost);
              data[i + 2] = clampByte(120 + 135 * boost);
            } else {
              data[i] = clampByte(src[i] * 0.16 + 8);
              data[i + 1] = clampByte(src[i + 1] * 0.18 + 10);
              data[i + 2] = clampByte(src[i + 2] * 0.28 + 26);
            }
          } else if (edge > edgeThresh && (artFilter === 'cartoon' || artFilter === 'comic' || artFilter === 'anime')) {
            const inkStrength = artFilter === 'anime' ? 0.35 : artFilter === 'comic' ? 0.08 : 0.16;
            data[i] = clampByte(src[i] * inkStrength + 10);
            data[i + 1] = clampByte(src[i + 1] * inkStrength + 10);
            data[i + 2] = clampByte(src[i + 2] * inkStrength + 16);
          } else {
            let r = Math.round(src[i] / step) * step;
            let g = Math.round(src[i + 1] / step) * step;
            let b = Math.round(src[i + 2] / step) * step;
            if (artFilter === 'anime') {
              // Pastel bright skin & luminous highlights
              r = r * 0.92 + 24;
              g = g * 0.92 + 20;
              b = b * 0.94 + 26;
            } else if (artFilter === 'comic') {
              // Halftone dots on mid-darks
              if (((x >> 2) + (y >> 2)) % 2 === 0 && lumC < 160 && lumC > 55) {
                r *= 0.86;
                g *= 0.86;
                b *= 0.86;
              }
              r = (r - 128) * 1.18 + 128;
              g = (g - 128) * 1.18 + 128;
              b = (b - 128) * 1.18 + 128;
            } else if (artFilter === 'cartoon') {
              const avg = (r + g + b) / 3;
              r = avg + (r - avg) * 1.24;
              g = avg + (g - avg) * 1.24;
              b = avg + (b - avg) * 1.24;
            }
            data[i] = clampByte(r);
            data[i + 1] = clampByte(g);
            data[i + 2] = clampByte(b);
          }
        }
      }
    }

    // Apply subtle sharpen on top when requested
    if (needsSharp && src && artFilter === 'none') {
      const k = (grade.sharpness / 100) * 0.85;
      for (let y = 1; y < h - 1; y++) {
        const row = y * w;
        const rowU = (y - 1) * w;
        const rowD = (y + 1) * w;
        for (let x = 1; x < w - 1; x++) {
          const i = (row + x) * 4;
          const u = (rowU + x) * 4;
          const d = (rowD + x) * 4;
          const l = (row + x - 1) * 4;
          const r = (row + x + 1) * 4;
          for (let c = 0; c < 3; c++) {
            const blur = (src[u + c] + src[d + c] + src[l + c] + src[r + c]) * 0.25;
            data[i + c] = clampByte(src[i + c] + (src[i + c] - blur) * k * 2.2);
          }
        }
      }
    }

    // Apply Warmth, Tint, Fade & Film Grain
    if (needsWarmTint) {
      const wr = grade.warmth * 1.1;
      const wb = -grade.warmth * 1.1;
      const tg = -grade.tint * 0.7;
      const fadeAmt = grade.fade * 0.9;
      const grainAmt = grade.grain * 0.55;
      const scaleFade = 1 - grade.fade / 240;

      for (let i = 0; i < len; i += 4) {
        let r = data[i] + wr;
        let g = data[i + 1] + tg;
        let b = data[i + 2] + wb;

        if (fadeAmt > 0) {
          r = r * scaleFade + fadeAmt;
          g = g * scaleFade + fadeAmt;
          b = b * scaleFade + fadeAmt * 1.06;
        }
        if (grainAmt > 0) {
          const noise = (((i * 1103515245 + 12345) >> 16) & 31) - 16;
          const n = (noise / 16) * grainAmt;
          r += n;
          g += n;
          b += n;
        }
        data[i] = clampByte(r);
        data[i + 1] = clampByte(g);
        data[i + 2] = clampByte(b);
      }
    }

    ctx.putImageData(img, 0, 0);
  }

  drawVignette(ctx, w, h, grade.vignette);
}

function drawVignette(ctx: CanvasRenderingContext2D, w: number, h: number, vignette: number): void {
  if (vignette <= 0) return;
  const cx = w / 2;
  const cy = h / 2;
  const maxR = Math.hypot(cx, cy);
  const grad = ctx.createRadialGradient(cx, cy, maxR * 0.38, cx, cy, maxR);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.82, vignette / 115).toFixed(3)})`);
  ctx.save();
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/**
 * Crisp scalable vector animal & fun face overlays rendered directly onto canvas
 * so they preview at 60fps and bake cleanly into saved photos and videos.
 */
export function drawAnimalMask(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  maskId: AnimalMaskId,
  anchor: MaskAnchor,
  timeSec: number
): void {
  if (maskId === 'none') return;
  const faceW = Math.min(w, h) * 0.44 * anchor.scale;
  const cx = anchor.x * w;
  const cy = anchor.y * h;
  const earBob = Math.sin(timeSec * 3.2) * faceW * 0.015;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(anchor.rotation);

  const drawBlush = (color = 'rgba(251, 113, 133, 0.36)') => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(-faceW * 0.36, faceW * 0.14, faceW * 0.14, faceW * 0.075, 0, 0, Math.PI * 2);
    ctx.ellipse(faceW * 0.36, faceW * 0.14, faceW * 0.14, faceW * 0.075, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawWhiskers = (color = 'rgba(255,255,255,0.9)') => {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, faceW * 0.018);
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * faceW * 0.18, faceW * 0.08);
      ctx.lineTo(side * faceW * 0.56, faceW * 0.02);
      ctx.moveTo(side * faceW * 0.18, faceW * 0.13);
      ctx.lineTo(side * faceW * 0.6, faceW * 0.14);
      ctx.moveTo(side * faceW * 0.16, faceW * 0.18);
      ctx.lineTo(side * faceW * 0.54, faceW * 0.25);
      ctx.stroke();
    }
  };

  switch (maskId) {
    case 'cat': {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * faceW * 0.36, -faceW * 0.5 + earBob);
        ctx.rotate(side * 0.24);
        ctx.fillStyle = '#1f2937';
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = faceW * 0.016;
        ctx.beginPath();
        ctx.moveTo(-faceW * 0.2, faceW * 0.2);
        ctx.quadraticCurveTo(0, -faceW * 0.28, faceW * 0.2, faceW * 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fda4af';
        ctx.beginPath();
        ctx.moveTo(-faceW * 0.11, faceW * 0.15);
        ctx.quadraticCurveTo(0, -faceW * 0.14, faceW * 0.11, faceW * 0.15);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      drawBlush();
      drawWhiskers();
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.moveTo(0, faceW * 0.11);
      ctx.lineTo(-faceW * 0.065, faceW * 0.045);
      ctx.quadraticCurveTo(0, faceW * 0.025, faceW * 0.065, faceW * 0.045);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'dog': {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * faceW * 0.52, -faceW * 0.3 + earBob * 1.4);
        ctx.rotate(side * 0.38);
        ctx.fillStyle = '#92400e';
        ctx.beginPath();
        ctx.ellipse(0, faceW * 0.16, faceW * 0.18, faceW * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.ellipse(0, faceW * 0.22, faceW * 0.11, faceW * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      drawBlush('rgba(251, 146, 60, 0.25)');
      // Glossy puppy nose
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.ellipse(0, faceW * 0.08, faceW * 0.12, faceW * 0.085, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(-faceW * 0.038, faceW * 0.055, faceW * 0.035, faceW * 0.018, -0.3, 0, Math.PI * 2);
      ctx.fill();
      // Playful tongue
      const tongueWave = Math.sin(timeSec * 5) * faceW * 0.025;
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.roundRect(-faceW * 0.08, faceW * 0.22, faceW * 0.16, faceW * 0.2 + tongueWave, [0, 0, faceW * 0.09, faceW * 0.09]);
      ctx.fill();
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = Math.max(1.5, faceW * 0.012);
      ctx.beginPath();
      ctx.moveTo(0, faceW * 0.23);
      ctx.lineTo(0, faceW * 0.35 + tongueWave * 0.6);
      ctx.stroke();
      break;
    }

    case 'bunny': {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * faceW * 0.24, -faceW * 0.52 + earBob);
        ctx.rotate(side * 0.16);
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(0, -faceW * 0.22, faceW * 0.14, faceW * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath();
        ctx.ellipse(0, -faceW * 0.2, faceW * 0.075, faceW * 0.31, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      drawBlush('rgba(244, 114, 182, 0.34)');
      drawWhiskers('rgba(255,255,255,0.85)');
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.ellipse(0, faceW * 0.08, faceW * 0.06, faceW * 0.042, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'fox': {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * faceW * 0.38, -faceW * 0.48 + earBob);
        ctx.rotate(side * 0.3);
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.moveTo(-faceW * 0.22, faceW * 0.22);
        ctx.lineTo(0, -faceW * 0.34);
        ctx.lineTo(faceW * 0.22, faceW * 0.22);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#1f2937';
        ctx.beginPath();
        ctx.moveTo(-faceW * 0.08, -faceW * 0.12);
        ctx.lineTo(0, -faceW * 0.34);
        ctx.lineTo(faceW * 0.08, -faceW * 0.12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffedd5';
        ctx.beginPath();
        ctx.moveTo(-faceW * 0.1, faceW * 0.18);
        ctx.lineTo(0, -faceW * 0.08);
        ctx.lineTo(faceW * 0.1, faceW * 0.18);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.moveTo(0, faceW * 0.12);
      ctx.lineTo(-faceW * 0.08, faceW * 0.04);
      ctx.lineTo(faceW * 0.08, faceW * 0.04);
      ctx.closePath();
      ctx.fill();
      drawBlush('rgba(249, 115, 22, 0.26)');
      break;
    }

    case 'panda': {
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.arc(side * faceW * 0.42, -faceW * 0.48 + earBob * 0.5, faceW * 0.19, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.beginPath();
        ctx.ellipse(side * faceW * 0.23, -faceW * 0.1, faceW * 0.14, faceW * 0.11, side * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      drawBlush('rgba(251, 113, 133, 0.28)');
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.ellipse(0, faceW * 0.09, faceW * 0.09, faceW * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'bear': {
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.arc(side * faceW * 0.42, -faceW * 0.46 + earBob * 0.5, faceW * 0.19, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.arc(side * faceW * 0.42, -faceW * 0.46 + earBob * 0.5, faceW * 0.11, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(254, 243, 199, 0.65)';
      ctx.beginPath();
      ctx.ellipse(0, faceW * 0.12, faceW * 0.19, faceW * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.ellipse(0, faceW * 0.075, faceW * 0.085, faceW * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'lion': {
      // Open lion ears & whiskers; golden mane ring renders on outer stroke pass so face stays completely clear
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#b45309';
        ctx.beginPath();
        ctx.arc(side * faceW * 0.44, -faceW * 0.5 + earBob * 0.5, faceW * 0.14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(side * faceW * 0.44, -faceW * 0.5 + earBob * 0.5, faceW * 0.075, 0, Math.PI * 2);
        ctx.fill();
      }
      drawWhiskers('rgba(254, 243, 199, 0.92)');
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.moveTo(0, faceW * 0.11);
      ctx.lineTo(-faceW * 0.08, faceW * 0.03);
      ctx.lineTo(faceW * 0.08, faceW * 0.03);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'crown': {
      const yTop = -faceW * 0.56 + earBob;
      const g = ctx.createLinearGradient(0, yTop - faceW * 0.36, 0, yTop + faceW * 0.1);
      g.addColorStop(0, '#fef08a');
      g.addColorStop(0.55, '#f59e0b');
      g.addColorStop(1, '#b45309');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = Math.max(2, faceW * 0.014);
      ctx.beginPath();
      ctx.moveTo(-faceW * 0.38, yTop);
      ctx.lineTo(-faceW * 0.44, yTop - faceW * 0.3);
      ctx.lineTo(-faceW * 0.19, yTop - faceW * 0.14);
      ctx.lineTo(0, yTop - faceW * 0.42);
      ctx.lineTo(faceW * 0.19, yTop - faceW * 0.14);
      ctx.lineTo(faceW * 0.44, yTop - faceW * 0.3);
      ctx.lineTo(faceW * 0.38, yTop);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Jewels
      const jewels: Array<[number, number, string]> = [
        [0, yTop - faceW * 0.08, '#f43f5e'],
        [-faceW * 0.22, yTop - faceW * 0.07, '#38bdf8'],
        [faceW * 0.22, yTop - faceW * 0.07, '#34d399'],
      ];
      for (const [jx, jy, col] of jewels) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(jx, jy, faceW * 0.042, 0, Math.PI * 2);
        ctx.fill();
      }
      // Twinkling sparkles
      drawSparkle(ctx, -faceW * 0.56, yTop - faceW * 0.22, faceW * (0.06 + 0.02 * Math.sin(timeSec * 5)), '#fef08a');
      drawSparkle(ctx, faceW * 0.58, yTop - faceW * 0.32, faceW * (0.055 + 0.02 * Math.cos(timeSec * 4)), '#ffffff');
      break;
    }

    case 'shades': {
      const yEye = -faceW * 0.11;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = faceW * 0.036;
      ctx.beginPath();
      ctx.moveTo(-faceW * 0.52, yEye - faceW * 0.02);
      ctx.lineTo(-faceW * 0.42, yEye);
      ctx.moveTo(-faceW * 0.08, yEye);
      ctx.lineTo(faceW * 0.08, yEye);
      ctx.moveTo(faceW * 0.42, yEye);
      ctx.lineTo(faceW * 0.52, yEye - faceW * 0.02);
      ctx.stroke();

      for (const side of [-1, 1]) {
        const lg = ctx.createLinearGradient(0, yEye - faceW * 0.12, 0, yEye + faceW * 0.15);
        lg.addColorStop(0, '#0f172a');
        lg.addColorStop(0.5, '#1e3a8a');
        lg.addColorStop(1, '#0284c7');
        ctx.fillStyle = lg;
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = Math.max(2, faceW * 0.018);
        ctx.beginPath();
        ctx.roundRect(
          side * faceW * 0.25 - faceW * 0.19,
          yEye - faceW * 0.11,
          faceW * 0.38,
          faceW * 0.24,
          [faceW * 0.04, faceW * 0.04, faceW * 0.14, faceW * 0.14]
        );
        ctx.fill();
        ctx.stroke();
        // Gloss stripe
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath();
        ctx.moveTo(side * faceW * 0.25 - faceW * 0.11, yEye - faceW * 0.09);
        ctx.lineTo(side * faceW * 0.25 - faceW * 0.02, yEye - faceW * 0.09);
        ctx.lineTo(side * faceW * 0.25 - faceW * 0.12, yEye + faceW * 0.1);
        ctx.lineTo(side * faceW * 0.25 - faceW * 0.17, yEye + faceW * 0.1);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'hearts': {
      drawBlush('rgba(244, 114, 182, 0.34)');
      const count = 7;
      for (let i = 0; i < count; i++) {
        const ang = -Math.PI * 0.92 + (i / (count - 1)) * Math.PI * 0.84;
        const r = faceW * (0.64 + Math.sin(timeSec * 3 + i) * 0.04);
        const hx = Math.cos(ang) * r;
        const hy = Math.sin(ang) * r - faceW * 0.14;
        drawMiniHeart(ctx, hx, hy, faceW * (0.075 + (i % 2) * 0.02), i % 2 === 0 ? '#fb7185' : '#f472b6');
      }
      drawSparkle(ctx, -faceW * 0.56, -faceW * 0.05, faceW * 0.055, '#fef08a');
      drawSparkle(ctx, faceW * 0.56, -faceW * 0.1, faceW * 0.055, '#fbcfe8');
      break;
    }
  }

  ctx.restore();

  // Special transparent-center Lion mane overlay drawn on separate non-destructive pass
  if (maskId === 'lion') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(anchor.rotation);
    const spikes = 14;
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = faceW * 0.22;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i <= spikes * 2; i++) {
      const ang = (i * Math.PI) / spikes;
      const r = i % 2 === 0 ? faceW * 0.62 : faceW * 0.52;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r - faceW * 0.04;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

function drawSparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.quadraticCurveTo(0, 0, 0, r);
  ctx.quadraticCurveTo(0, 0, -r, 0);
  ctx.quadraticCurveTo(0, 0, 0, -r);
  ctx.fill();
  ctx.restore();
}

function drawMiniHeart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.55);
  ctx.bezierCurveTo(-s, -s * 0.1, -s * 0.85, -s, 0, -s * 0.3);
  ctx.bezierCurveTo(s * 0.85, -s, s, -s * 0.1, 0, s * 0.55);
  ctx.fill();
  ctx.restore();
}

export function drawCompositionGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  grid: GridMode
): void {
  if (grid === 'off') return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.34)';
  ctx.lineWidth = 1;

  if (grid === 'thirds') {
    ctx.beginPath();
    ctx.moveTo(w / 3, 0);
    ctx.lineTo(w / 3, h);
    ctx.moveTo((w * 2) / 3, 0);
    ctx.lineTo((w * 2) / 3, h);
    ctx.moveTo(0, h / 3);
    ctx.lineTo(w, h / 3);
    ctx.moveTo(0, (h * 2) / 3);
    ctx.lineTo(w, (h * 2) / 3);
    ctx.stroke();
  } else if (grid === 'golden') {
    const phi = 0.382;
    ctx.beginPath();
    ctx.moveTo(w * phi, 0);
    ctx.lineTo(w * phi, h);
    ctx.moveTo(w * (1 - phi), 0);
    ctx.lineTo(w * (1 - phi), h);
    ctx.moveTo(0, h * phi);
    ctx.lineTo(w, h * phi);
    ctx.moveTo(0, h * (1 - phi));
    ctx.lineTo(w, h * (1 - phi));
    ctx.stroke();
  } else if (grid === 'level') {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.2, h / 2);
    ctx.lineTo(w * 0.42, h / 2);
    ctx.moveTo(w * 0.58, h / 2);
    ctx.lineTo(w * 0.8, h / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Generates a clean studio portrait canvas so users without a webcam
 * (or before granting permission) can test every cartoon filter, animal mask,
 * and color grading control live at full fidelity.
 */
export function createSamplePortraitCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 720;
  c.height = 960;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // Lush twilight studio bokeh background
  const bg = ctx.createLinearGradient(0, 0, 720, 960);
  bg.addColorStop(0, '#0ea5e9');
  bg.addColorStop(0.42, '#3b82f6');
  bg.addColorStop(0.75, '#7c3aed');
  bg.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 720, 960);

  // Soft optical bokeh orbs
  const orbs: Array<[number, number, number, string]> = [
    [120, 200, 140, 'rgba(254, 240, 138, 0.22)'],
    [600, 160, 160, 'rgba(186, 230, 253, 0.28)'],
    [540, 620, 190, 'rgba(244, 114, 182, 0.24)'],
    [150, 720, 170, 'rgba(52, 211, 153, 0.2)'],
  ];
  for (const [ox, oy, or, col] of orbs) {
    const rg = ctx.createRadialGradient(ox, oy, 10, ox, oy, or);
    rg.addColorStop(0, col);
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(ox, oy, or, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shoulders / jacket
  const jg = ctx.createLinearGradient(360, 640, 360, 960);
  jg.addColorStop(0, '#1e293b');
  jg.addColorStop(1, '#09090b');
  ctx.fillStyle = jg;
  ctx.beginPath();
  ctx.ellipse(360, 920, 260, 250, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(620, 960);
  ctx.lineTo(100, 960);
  ctx.closePath();
  ctx.fill();

  // Warm scarf accent
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.ellipse(360, 710, 108, 44, 0, 0, Math.PI * 2);
  ctx.fill();

  // Neck
  ctx.fillStyle = '#e8b694';
  ctx.fillRect(322, 608, 76, 98);

  // Back hair
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.ellipse(360, 445, 165, 195, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ears
  ctx.fillStyle = '#e8b694';
  ctx.beginPath();
  ctx.ellipse(222, 468, 22, 34, -0.1, 0, Math.PI * 2);
  ctx.ellipse(498, 468, 22, 34, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Face oval with gentle studio lighting
  const fg = ctx.createRadialGradient(330, 410, 30, 360, 465, 185);
  fg.addColorStop(0, '#ffe0c7');
  fg.addColorStop(0.65, '#f1c29f');
  fg.addColorStop(1, '#d89b72');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.ellipse(360, 470, 134, 168, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair fringe
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.ellipse(360, 342, 142, 74, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(222, 365);
  ctx.quadraticCurveTo(320, 290, 445, 340);
  ctx.quadraticCurveTo(490, 355, 496, 405);
  ctx.quadraticCurveTo(465, 345, 370, 355);
  ctx.quadraticCurveTo(280, 345, 224, 412);
  ctx.closePath();
  ctx.fill();

  // Eyebrows
  ctx.strokeStyle = '#292524';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(278, 424);
  ctx.quadraticCurveTo(306, 412, 332, 422);
  ctx.moveTo(388, 422);
  ctx.quadraticCurveTo(414, 412, 442, 424);
  ctx.stroke();

  // Eyes
  for (const ex of [306, 414]) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ex, 458, 24, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(ex, 458, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(ex, 458, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 4, 454, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft blush
  ctx.fillStyle = 'rgba(244, 114, 182, 0.24)';
  ctx.beginPath();
  ctx.ellipse(278, 502, 26, 13, 0, 0, Math.PI * 2);
  ctx.ellipse(442, 502, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Nose
  ctx.strokeStyle = '#c4835b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(360, 466);
  ctx.quadraticCurveTo(348, 508, 360, 514);
  ctx.quadraticCurveTo(370, 516, 375, 508);
  ctx.stroke();

  // Smile
  ctx.strokeStyle = '#b45353';
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(324, 548);
  ctx.quadraticCurveTo(360, 578, 396, 548);
  ctx.stroke();

  return c;
}
