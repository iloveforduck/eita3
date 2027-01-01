import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  Camera,
  Check,
  Download,
  FlipHorizontal2,
  Grid3x3,
  Image as ImageIcon,
  Layers,
  Maximize2,
  Palette,
  RefreshCw,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Timer,
  Trash2,
  Upload,
  Video,
  Wand2,
  X,
  Zap,
  ZapOff,
} from 'lucide-react';
import {
  ANIMAL_MASKS,
  ART_FILTERS,
  ASPECT_RATIOS,
  AUTO_ENHANCE_GRADE,
  COLOR_PRESETS,
  DEFAULT_COLOR_GRADE,
  RESOLUTION_CONSTRAINTS,
  RING_LIGHT_COLORS,
  applyPixelEffects,
  buildCssFilter,
  createSamplePortraitCanvas,
  drawAnimalMask,
  drawCompositionGrid,
  type AnimalMaskId,
  type ArtFilterId,
  type AspectRatioId,
  type CameraResolution,
  type CaptureMode,
  type ColorGrade,
  type ColorPresetId,
  type GridMode,
  type MaskAnchor,
  type OutputFormat,
  type RingLightColor,
} from './cameraFilters';
import { triggerHaptic } from '../../utils/eitaa';

interface GalleryItem {
  id: string;
  url: string;
  kind: 'photo' | 'video';
  format: string;
  createdAt: number;
  label: string;
}

type StudioTab = 'none' | 'art' | 'animals' | 'color' | 'settings';
type SourceMode = 'prompt' | 'camera' | 'image' | 'sample';

interface NativeFaceDetector {
  detect(input: HTMLVideoElement | HTMLCanvasElement): Promise<Array<{ boundingBox: DOMRectReadOnly }>>;
}

declare global {
  interface Window {
    FaceDetector?: new (opts?: { fastMode?: boolean; maxDetectedFaces?: number }) => NativeFaceDetector;
  }
}

const GALLERY_KEY = 'eitaaos_camera_gallery_v1';
const SETTINGS_KEY = 'eitaaos_camera_settings_v1';

const COLOR_SLIDERS: Array<{
  key: keyof ColorGrade;
  label: string;
  min: number;
  max: number;
}> = [
  { key: 'brightness', label: 'روشنایی', min: -50, max: 50 },
  { key: 'contrast', label: 'کنتراست', min: -50, max: 50 },
  { key: 'saturation', label: 'اشباع رنگ', min: -100, max: 100 },
  { key: 'exposure', label: 'نوردهی', min: -40, max: 40 },
  { key: 'warmth', label: 'گرمای رنگ', min: -50, max: 50 },
  { key: 'tint', label: 'ته‌رنگ', min: -50, max: 50 },
  { key: 'sharpness', label: 'وضوح / شارپنس', min: 0, max: 100 },
  { key: 'vignette', label: 'تیرگی لبه‌ها', min: 0, max: 100 },
  { key: 'fade', label: 'محو سینمایی', min: 0, max: 60 },
  { key: 'grain', label: 'نویز فیلم', min: 0, max: 60 },
  { key: 'sepia', label: 'سپیا', min: 0, max: 100 },
  { key: 'hue', label: 'تغییر طیف (Hue)', min: -180, max: 180 },
];

function playShutterClick(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1100, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.055);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.07);
    window.setTimeout(() => void ctx.close().catch(() => {}), 150);
  } catch {}
}

function playCountdownBeep(finalBeep: boolean): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(finalBeep ? 980 : 620, ctx.currentTime);
    gain.gain.setValueAtTime(0.09, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
    window.setTimeout(() => void ctx.close().catch(() => {}), 180);
  } catch {}
}

function formatTimerSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function CameraApp() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const processCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const uploadedImgRef = useRef<HTMLImageElement | null>(null);
  const sampleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const faceDetectorRef = useRef<NativeFaceDetector | null>(null);
  const lastDetectTsRef = useRef(0);
  const lastHeavyTsRef = useRef(0);
  const draggingMaskRef = useRef(false);
  const countdownTimerRef = useRef<number | null>(null);
  const recordIntervalRef = useRef<number | null>(null);
  const collageShotsRef = useRef<HTMLCanvasElement[]>([]);

  const [sourceMode, setSourceMode] = useState<SourceMode>('prompt');
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [startingCamera, setStartingCamera] = useState(false);

  // Camera hardware settings (persisted)
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [resolution, setResolution] = useState<CameraResolution>('1080p');
  const [aspectRatio, setAspectRatio] = useState<AspectRatioId>('3:4');
  const [mirror, setMirror] = useState(true);
  const [gridMode, setGridMode] = useState<GridMode>('thirds');
  const [timerSec, setTimerSec] = useState<0 | 3 | 5 | 10>(0);
  const [flashMode, setFlashMode] = useState<'off' | 'ring' | 'torch'>('off');
  const [ringColor, setRingColor] = useState<RingLightColor>('white');
  const [shutterSound, setShutterSound] = useState(true);
  const [watermark, setWatermark] = useState(false);
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('image/jpeg');
  const [jpegQuality, setJpegQuality] = useState(92);
  const [zoom, setZoom] = useState(1);

  // Filters & Color Correction
  const [captureMode, setCaptureMode] = useState<CaptureMode>('photo');
  const [activeTab, setActiveTab] = useState<StudioTab>('art');
  const [presetId, setPresetId] = useState<ColorPresetId>('normal');
  const [grade, setGrade] = useState<ColorGrade>(DEFAULT_COLOR_GRADE);
  const [artFilter, setArtFilter] = useState<ArtFilterId>('none');
  const [animalMask, setAnimalMask] = useState<AnimalMaskId>('none');
  const [maskAnchor, setMaskAnchor] = useState<MaskAnchor>({ x: 0.5, y: 0.45, scale: 1, rotation: 0 });
  const [autoTrackFace, setAutoTrackFace] = useState(true);
  const [comparing, setComparing] = useState(false);

  // Interactive visual states
  const [flashPulse, setFlashPulse] = useState(false);
  const [countdownLeft, setCountdownLeft] = useState<number | null>(null);
  const [focusPoint, setFocusPoint] = useState<{ x: number; y: number; id: number } | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [collageProgress, setCollageProgress] = useState<number>(0);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [torchSupported, setTorchSupported] = useState(false);
  const [hwZoomRange, setHwZoomRange] = useState<{ min: number; max: number } | null>(null);

  // Gallery
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<GalleryItem | null>(null);
  const [gallery, setGallery] = useState<GalleryItem[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(GALLERY_KEY) || '[]');
      if (Array.isArray(saved)) return saved.slice(0, 12);
    } catch {}
    return [];
  });

  // Load saved camera preferences
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
      if (saved) {
        if (saved.resolution) setResolution(saved.resolution);
        if (saved.aspectRatio) setAspectRatio(saved.aspectRatio);
        if (saved.gridMode) setGridMode(saved.gridMode);
        if (typeof saved.shutterSound === 'boolean') setShutterSound(saved.shutterSound);
        if (typeof saved.watermark === 'boolean') setWatermark(saved.watermark);
        if (saved.outputFormat) setOutputFormat(saved.outputFormat);
        if (typeof saved.jpegQuality === 'number') setJpegQuality(saved.jpegQuality);
        if (saved.ringColor) setRingColor(saved.ringColor);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ resolution, aspectRatio, gridMode, shutterSound, watermark, outputFormat, jpegQuality, ringColor })
      );
    } catch {}
  }, [aspectRatio, gridMode, jpegQuality, outputFormat, resolution, ringColor, shutterSound, watermark]);

  const noticeTimerRef = useRef<number | null>(null);
  const notify = useCallback((msg: string) => {
    setStatusNotice(msg);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setStatusNotice(null);
      noticeTimerRef.current = null;
    }, 1800);
  }, []);

  // Persist photo items safely (skip blob videos across reload)
  useEffect(() => {
    try {
      const photosOnly = gallery.filter((g) => g.kind === 'photo').slice(0, 8);
      localStorage.setItem(GALLERY_KEY, JSON.stringify(photosOnly));
    } catch {}
  }, [gallery]);

  // Keep latest render settings in refs for 60fps Canvas loop without restarting stream
  const renderCfgRef = useRef({
    sourceMode,
    mirror,
    facingMode,
    aspectRatio,
    gridMode,
    grade,
    artFilter,
    animalMask,
    maskAnchor,
    autoTrackFace,
    comparing,
    zoom,
    watermark,
  });
  useEffect(() => {
    renderCfgRef.current = {
      sourceMode,
      mirror,
      facingMode,
      aspectRatio,
      gridMode,
      grade,
      artFilter,
      animalMask,
      maskAnchor,
      autoTrackFace,
      comparing,
      zoom,
      watermark,
    };
  }, [animalMask, artFilter, aspectRatio, autoTrackFace, comparing, facingMode, grade, gridMode, maskAnchor, mirror, sourceMode, watermark, zoom]);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {}
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setTorchSupported(false);
    setHwZoomRange(null);
  }, []);

  // Initialize optional native FaceDetector if available
  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.FaceDetector === 'function') {
      try {
        faceDetectorRef.current = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
      } catch {
        faceDetectorRef.current = null;
      }
    }
  }, []);

  const startCamera = useCallback(
    async (nextFacing: 'user' | 'environment' = facingMode, nextRes: CameraResolution = resolution) => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setPermissionError('مرورگر شما از دسترسی مستقیم به دوربین پشتیبانی نمی‌کند. می‌توانید عکس آپلود کنید یا از حالت استودیو استفاده کنید.');
        return;
      }
      setStartingCamera(true);
      setPermissionError(null);
      stopStream();

      const res = RESOLUTION_CONSTRAINTS[nextRes];
      const videoCandidates: MediaTrackConstraints[] = [
        { facingMode: { ideal: nextFacing }, width: { ideal: res.width }, height: { ideal: res.height } },
        { facingMode: { ideal: nextFacing }, width: { ideal: 1280 }, height: { ideal: 720 } },
        { facingMode: { ideal: nextFacing } },
        true as unknown as MediaTrackConstraints,
      ];

      let stream: MediaStream | null = null;
      let lastErr: unknown = null;
      for (const videoConstraint of videoCandidates) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: videoConstraint,
            audio: false,
          });
          break;
        } catch (err) {
          lastErr = err;
          if ((err as DOMException)?.name === 'NotAllowedError' || (err as DOMException)?.name === 'PermissionDeniedError') {
            break;
          }
        }
      }

      if (!stream) {
        setStartingCamera(false);
        const name = (lastErr as DOMException)?.name || '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setPermissionError('دسترسی به دوربین رد شد. از تنظیمات مرورگر اجازه دوربین را فعال کنید یا عکس از گالری انتخاب نمایید.');
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setPermissionError('دوربینی روی این دستگاه پیدا نشد. از حالت استودیو یا آپلود عکس استفاده کنید.');
        } else if (name === 'NotReadableError' || name === 'TrackStartError') {
          setPermissionError('دوربین در حال استفاده توسط برنامه دیگری است.');
        } else {
          setPermissionError('امکان اتصال به دوربین وجود ندارد. می‌توانید از حالت پیش‌نمایش استودیو یا آپلود عکس استفاده کنید.');
        }
        return;
      }

      streamRef.current = stream;
      const track = stream.getVideoTracks()[0];
      if (track && typeof track.getCapabilities === 'function') {
        try {
          const caps = track.getCapabilities() as MediaTrackCapabilities & {
            torch?: boolean;
            zoom?: { min: number; max: number };
          };
          setTorchSupported(Boolean(caps.torch));
          if (caps.zoom && typeof caps.zoom.max === 'number' && caps.zoom.max > 1) {
            setHwZoomRange({ min: caps.zoom.min || 1, max: Math.min(4, caps.zoom.max) });
          }
        } catch {}
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        try {
          await videoRef.current.play();
        } catch {}
      }

      setMirror(nextFacing === 'user');
      setSourceMode('camera');
      setStartingCamera(false);
    },
    [facingMode, resolution, stopStream]
  );

  // Sync hardware torch & zoom when supported
  useEffect(() => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || typeof track.applyConstraints !== 'function') return;
    if (torchSupported) {
      void track
        .applyConstraints({ advanced: [{ torch: flashMode === 'torch' } as MediaTrackConstraintSet] })
        .catch(() => {});
    }
  }, [flashMode, torchSupported]);

  useEffect(() => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || !hwZoomRange || typeof track.applyConstraints !== 'function') return;
    const clamped = Math.max(hwZoomRange.min, Math.min(hwZoomRange.max, zoom));
    void track.applyConstraints({ advanced: [{ zoom: clamped } as MediaTrackConstraintSet] }).catch(() => {});
  }, [hwZoomRange, zoom]);

  // Cleanup everything on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
      if (countdownTimerRef.current !== null) window.clearInterval(countdownTimerRef.current);
      if (recordIntervalRef.current !== null) window.clearInterval(recordIntervalRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {}
      }
      stopStream();
    };
  }, [stopStream]);

  // Helper to draw current frame cropped to target aspect ratio + zoom + mirror
  const drawSourceToCanvas = useCallback(
    (ctx: CanvasRenderingContext2D, dstW: number, dstH: number, applyMirror: boolean, zoomFactor: number) => {
      const cfg = renderCfgRef.current;
      let srcEl: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement | null = null;
      let srcW = 0;
      let srcH = 0;

      if (cfg.sourceMode === 'camera' && videoRef.current && videoRef.current.readyState >= 2) {
        srcEl = videoRef.current;
        srcW = videoRef.current.videoWidth;
        srcH = videoRef.current.videoHeight;
      } else if (cfg.sourceMode === 'image' && uploadedImgRef.current) {
        srcEl = uploadedImgRef.current;
        srcW = uploadedImgRef.current.naturalWidth;
        srcH = uploadedImgRef.current.naturalHeight;
      } else if (cfg.sourceMode === 'sample') {
        if (!sampleCanvasRef.current) {
          sampleCanvasRef.current = createSamplePortraitCanvas();
        }
        srcEl = sampleCanvasRef.current;
        srcW = sampleCanvasRef.current.width;
        srcH = sampleCanvasRef.current.height;
      }

      if (!srcEl || srcW === 0 || srcH === 0) return false;

      // Center-crop source to match target aspect ratio and digital zoom
      const targetRatio = dstW / dstH;
      const srcRatio = srcW / srcH;
      let cropW = srcW;
      let cropH = srcH;
      if (srcRatio > targetRatio) {
        cropW = srcH * targetRatio;
      } else {
        cropH = srcW / targetRatio;
      }
      // If hardware zoom isn't handling it, apply crisp digital crop zoom
      const effZoom = hwZoomRange ? 1 : Math.max(1, zoomFactor);
      cropW /= effZoom;
      cropH /= effZoom;
      const sx = (srcW - cropW) / 2;
      const sy = (srcH - cropH) / 2;

      ctx.save();
      if (applyMirror && cfg.sourceMode === 'camera') {
        ctx.translate(dstW, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(srcEl, sx, sy, cropW, cropH, 0, 0, dstW, dstH);
      ctx.restore();
      return true;
    },
    [hwZoomRange]
  );

  // Main real-time 60fps viewfinder render loop
  useEffect(() => {
    if (sourceMode === 'prompt') return;
    const startTs = performance.now();

    const tick = (now: number) => {
      const canvas = previewCanvasRef.current;
      const cfg = renderCfgRef.current;
      if (!canvas) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      const ratioVal = ASPECT_RATIOS[cfg.aspectRatio].ratio;
      // Preview working size tuned for silky 60fps & sharp visuals
      const isHeavyArt =
        cfg.artFilter === 'cartoon' ||
        cfg.artFilter === 'comic' ||
        cfg.artFilter === 'anime' ||
        cfg.artFilter === 'sketch' ||
        cfg.artFilter === 'neon' ||
        cfg.artFilter === 'watercolor';

      // Throttle heavy CPU pixel shaders cleanly to ~20fps so the UI stays 100% responsive
      if (isHeavyArt && !cfg.comparing && now - lastHeavyTsRef.current < 48) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      if (isHeavyArt && !cfg.comparing) {
        lastHeavyTsRef.current = now;
      }

      const maxEdge = isHeavyArt && !cfg.comparing ? 280 : 620;
      let pw = maxEdge;
      let ph = Math.round(maxEdge / ratioVal);
      if (ph > maxEdge) {
        ph = maxEdge;
        pw = Math.round(maxEdge * ratioVal);
      }
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.clearRect(0, 0, pw, ph);
        ctx.save();
        if (!cfg.comparing) {
          ctx.filter = buildCssFilter(cfg.grade);
        }
        const ok = drawSourceToCanvas(ctx, pw, ph, cfg.mirror, cfg.zoom);
        ctx.restore();

        if (ok && !cfg.comparing) {
          applyPixelEffects(ctx, pw, ph, cfg.grade, cfg.artFilter, false);

          // Optional native FaceDetector tracking every ~180ms when mask active
          if (
            cfg.animalMask !== 'none' &&
            cfg.autoTrackFace &&
            cfg.sourceMode === 'camera' &&
            !draggingMaskRef.current &&
            faceDetectorRef.current &&
            now - lastDetectTsRef.current > 180
          ) {
            lastDetectTsRef.current = now;
            void faceDetectorRef.current
              .detect(canvas)
              .then((faces) => {
                if (faces && faces.length > 0 && !draggingMaskRef.current) {
                  const box = faces[0].boundingBox;
                  const nx = (box.x + box.width / 2) / pw;
                  const ny = (box.y + box.height * 0.48) / ph;
                  const nScale = Math.max(0.65, Math.min(1.65, box.width / (Math.min(pw, ph) * 0.42)));
                  setMaskAnchor((prev) => ({
                    x: prev.x * 0.55 + nx * 0.45,
                    y: prev.y * 0.55 + ny * 0.45,
                    scale: prev.scale * 0.65 + nScale * 0.35,
                    rotation: 0,
                  }));
                }
              })
              .catch(() => {});
          }

          drawAnimalMask(ctx, pw, ph, cfg.animalMask, cfg.maskAnchor, (now - startTs) / 1000);
        }

        if (ok && cfg.gridMode !== 'off') {
          drawCompositionGrid(ctx, pw, ph, cfg.gridMode);
        }

        if (ok && cfg.watermark && !cfg.comparing) {
          ctx.save();
          ctx.font = `600 ${Math.max(11, Math.round(pw * 0.028))}px Vazirmatn, sans-serif`;
          ctx.fillStyle = 'rgba(255,255,255,0.78)';
          ctx.textAlign = 'left';
          ctx.shadowColor = 'rgba(0,0,0,0.6)';
          ctx.shadowBlur = 4;
          const stamp = new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
          ctx.fillText(`ایتا کمرا · ${stamp}`, 12, ph - 12);
          ctx.restore();
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [drawSourceToCanvas, sourceMode]);

  // Render full-resolution capture canvas (all filters, color grading & vector animal masks baked in!)
  const renderHighResCapture = useCallback((): HTMLCanvasElement | null => {
    const cfg = renderCfgRef.current;
    const ratioVal = ASPECT_RATIOS[cfg.aspectRatio].ratio;
    const resTarget = RESOLUTION_CONSTRAINTS[resolution];
    const maxEdge = cfg.artFilter !== 'none' ? Math.min(1280, resTarget.width) : Math.min(1920, resTarget.width);
    let cw = maxEdge;
    let ch = Math.round(maxEdge / ratioVal);
    if (ch > maxEdge) {
      ch = maxEdge;
      cw = Math.round(maxEdge * ratioVal);
    }

    const canvas = processCanvasRef.current || document.createElement('canvas');
    processCanvasRef.current = canvas;
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    ctx.save();
    ctx.filter = buildCssFilter(cfg.grade);
    const ok = drawSourceToCanvas(ctx, cw, ch, cfg.mirror, cfg.zoom);
    ctx.restore();
    if (!ok) return null;

    applyPixelEffects(ctx, cw, ch, cfg.grade, cfg.artFilter, true);
    drawAnimalMask(ctx, cw, ch, cfg.animalMask, cfg.maskAnchor, performance.now() / 1000);

    if (cfg.watermark) {
      ctx.save();
      ctx.font = `600 ${Math.max(16, Math.round(cw * 0.028))}px Vazirmatn, sans-serif`;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.textAlign = 'left';
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 6;
      const dateStr = new Date().toLocaleDateString('fa-IR');
      const timeStr = new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
      ctx.fillText(`ایتا کمرا · ${dateStr} ${timeStr}`, 22, ch - 22);
      ctx.restore();
    }

    // Clone to detached canvas so burst/collage doesn't overwrite
    const out = document.createElement('canvas');
    out.width = cw;
    out.height = ch;
    out.getContext('2d')?.drawImage(canvas, 0, 0);
    return out;
  }, [drawSourceToCanvas, resolution]);

  const saveCanvasToGallery = useCallback(
    (canvas: HTMLCanvasElement, label: string) => {
      const ext = outputFormat === 'image/png' ? 'png' : outputFormat === 'image/webp' ? 'webp' : 'jpg';
      const url = canvas.toDataURL(outputFormat, jpegQuality / 100);
      const item: GalleryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        url,
        kind: 'photo',
        format: ext,
        createdAt: Date.now(),
        label,
      };
      setGallery((prev) => [item, ...prev].slice(0, 16));
      return item;
    },
    [jpegQuality, outputFormat]
  );

  const performPhotoSnap = useCallback(
    (label = 'عکس') => {
      setFlashPulse(true);
      window.setTimeout(() => setFlashPulse(false), flashMode === 'ring' ? 280 : 140);
      if (shutterSound) playShutterClick();
      triggerHaptic('medium');

      const out = renderHighResCapture();
      if (!out) {
        notify('تصویری برای ثبت آماده نیست');
        return null;
      }
      saveCanvasToGallery(out, label);
      return out;
    },
    [flashMode, notify, renderHighResCapture, saveCanvasToGallery, shutterSound]
  );

  const stopVideoRecording = useCallback(() => {
    if (recordIntervalRef.current !== null) {
      window.clearInterval(recordIntervalRef.current);
      recordIntervalRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setIsRecording(false);
    setRecordSec(0);
    triggerHaptic('light');
  }, []);

  const startVideoRecording = useCallback(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') {
      notify('ضبط ویدیو در این مرورگر پشتیبانی نمی‌شود');
      return;
    }
    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : '';
      const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      recordedChunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: mimeType || 'video/webm' });
        const url = URL.createObjectURL(blob);
        const item: GalleryItem = {
          id: `vid-${Date.now()}`,
          url,
          kind: 'video',
          format: 'webm',
          createdAt: Date.now(),
          label: 'ویدیو',
        };
        setGallery((prev) => [item, ...prev].slice(0, 16));
        notify('ویدیو در گالری ذخیره شد');
      };
      rec.start();
      recorderRef.current = rec;
      setIsRecording(true);
      setRecordSec(0);
      triggerHaptic('medium');
      recordIntervalRef.current = window.setInterval(() => {
        setRecordSec((s) => s + 1);
      }, 1000);
    } catch {
      notify('شروع ضبط ویدیو با خطا مواجه شد');
    }
  }, [notify]);

  const executeShutterAction = useCallback(() => {
    if (captureMode === 'video') {
      if (isRecording) stopVideoRecording();
      else startVideoRecording();
      return;
    }

    if (captureMode === 'burst') {
      let shots = 0;
      notify('ثبت پیاپی ۳ عکس...');
      const shoot = () => {
        shots++;
        performPhotoSnap(`پیاپی ${shots}`);
        if (shots < 3) window.setTimeout(shoot, 280);
        else notify('۳ عکس پیاپی ذخیره شد');
      };
      shoot();
      return;
    }

    if (captureMode === 'collage') {
      if (collageProgress > 0) return;
      collageShotsRef.current = [];
      setCollageProgress(1);
      const takeNext = (idx: number) => {
        const snap = renderHighResCapture();
        if (snap) collageShotsRef.current.push(snap);
        setFlashPulse(true);
        window.setTimeout(() => setFlashPulse(false), 160);
        if (shutterSound) playShutterClick();

        if (idx < 4) {
          setCollageProgress(idx + 1);
          window.setTimeout(() => takeNext(idx + 1), 1050);
        } else {
          // Stitch 2x2 studio collage with clean frame gap
          const first = collageShotsRef.current[0];
          if (first) {
            const gap = 18;
            const tw = Math.min(720, first.width);
            const th = Math.round((first.height / first.width) * tw);
            const out = document.createElement('canvas');
            out.width = tw * 2 + gap * 3;
            out.height = th * 2 + gap * 3;
            const cctx = out.getContext('2d');
            if (cctx) {
              cctx.fillStyle = '#0f172a';
              cctx.fillRect(0, 0, out.width, out.height);
              collageShotsRef.current.forEach((shot, sIdx) => {
                const col = sIdx % 2;
                const row = Math.floor(sIdx / 2);
                const x = gap + col * (tw + gap);
                const y = gap + row * (th + gap);
                cctx.drawImage(shot, x, y, tw, th);
              });
              saveCanvasToGallery(out, 'کلاژ ۴تایی');
              notify('کلاژ ۴تایی ذخیره شد');
            }
          }
          setCollageProgress(0);
        }
      };
      takeNext(1);
      return;
    }

    performPhotoSnap('عکس');
    notify('عکس در گالری ذخیره شد');
  }, [
    captureMode,
    collageProgress,
    isRecording,
    notify,
    performPhotoSnap,
    renderHighResCapture,
    saveCanvasToGallery,
    shutterSound,
    startVideoRecording,
    stopVideoRecording,
  ]);

  const handleShutterPress = useCallback(() => {
    if (isRecording) {
      stopVideoRecording();
      return;
    }
    if (timerSec === 0 || captureMode === 'collage') {
      executeShutterAction();
      return;
    }
    if (countdownLeft !== null) return;
    let remaining = timerSec;
    setCountdownLeft(remaining);
    if (shutterSound) playCountdownBeep(false);
    countdownTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        if (countdownTimerRef.current !== null) {
          window.clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
        setCountdownLeft(null);
        if (shutterSound) playCountdownBeep(true);
        executeShutterAction();
      } else {
        setCountdownLeft(remaining);
        if (shutterSound) playCountdownBeep(false);
      }
    }, 1000);
  }, [captureMode, countdownLeft, executeShutterAction, isRecording, shutterSound, stopVideoRecording, timerSec]);

  const handleFlipCamera = useCallback(() => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    setFlashMode('off');
    if (sourceMode === 'camera') {
      void startCamera(next, resolution);
    } else {
      setMirror((m) => !m);
    }
    triggerHaptic('light');
  }, [facingMode, resolution, sourceMode, startCamera]);

  const handleUploadImage = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        uploadedImgRef.current = img;
        stopStream();
        setPermissionError(null);
        setSourceMode('image');
        setMirror(false);
        notify('عکس بارگذاری شد · فیلترها فعال‌اند');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleViewfinderPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0.05, Math.min(0.95, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0.05, Math.min(0.95, (e.clientY - rect.top) / rect.height));
    if (animalMask !== 'none') {
      draggingMaskRef.current = true;
      setMaskAnchor((prev) => ({ ...prev, x: nx, y: ny }));
      e.currentTarget.setPointerCapture(e.pointerId);
    } else {
      setFocusPoint({ x: nx * 100, y: ny * 100, id: Date.now() });
      window.setTimeout(() => setFocusPoint((prev) => (prev && Date.now() - prev.id >= 950 ? null : prev)), 1000);
    }
  };

  const handleViewfinderPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!draggingMaskRef.current || animalMask === 'none') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0.08, Math.min(0.92, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0.08, Math.min(0.92, (e.clientY - rect.top) / rect.height));
    setMaskAnchor((prev) => ({ ...prev, x: nx, y: ny }));
  };

  const handleViewfinderPointerUp = () => {
    draggingMaskRef.current = false;
  };

  const applyPreset = (id: ColorPresetId) => {
    const found = COLOR_PRESETS.find((p) => p.id === id);
    if (!found) return;
    setPresetId(id);
    setGrade({ ...found.grade });
    triggerHaptic('light');
  };

  const handleAutoEnhance = () => {
    setPresetId('normal');
    setGrade({ ...AUTO_ENHANCE_GRADE });
    notify('تصحیح رنگ هوشمند اعمال شد');
    triggerHaptic('success');
  };

  const handleResetAll = () => {
    setPresetId('normal');
    setGrade({ ...DEFAULT_COLOR_GRADE });
    setArtFilter('none');
    setAnimalMask('none');
    setMaskAnchor({ x: 0.5, y: 0.45, scale: 1, rotation: 0 });
    setZoom(1);
    notify('تنظیمات تصویر بازنشانی شد');
  };

  const downloadItem = (item: GalleryItem) => {
    const a = document.createElement('a');
    a.href = item.url;
    a.download = `eitaa-camera-${item.id}.${item.format}`;
    a.click();
    notify('فایل دانلود شد');
  };

  const shareItem = async (item: GalleryItem) => {
    try {
      if (navigator.share) {
        const res = await fetch(item.url);
        const blob = await res.blob();
        const file = new File([blob], `eitaa-camera.${item.format}`, { type: blob.type });
        await navigator.share({ files: [file], title: 'عکس دوربین ایتا او‌اس' });
        return;
      }
      downloadItem(item);
    } catch {}
  };

  const deleteItem = (id: string) => {
    setGallery((prev) => {
      const target = prev.find((x) => x.id === id);
      if (target && target.kind === 'video') URL.revokeObjectURL(target.url);
      return prev.filter((x) => x.id !== id);
    });
    if (selectedItem?.id === id) setSelectedItem(null);
  };

  const cycleFlash = () => {
    if (sourceMode === 'camera' && facingMode === 'environment' && torchSupported) {
      setFlashMode((m) => (m === 'off' ? 'torch' : 'off'));
    } else {
      setFlashMode((m) => (m === 'off' ? 'ring' : 'off'));
    }
    triggerHaptic('light');
  };

  const cycleTimer = () => {
    setTimerSec((t) => (t === 0 ? 3 : t === 3 ? 5 : t === 5 ? 10 : 0));
    triggerHaptic('light');
  };

  const cycleRatio = () => {
    const order: AspectRatioId[] = ['3:4', '9:16', '1:1', '16:9'];
    setAspectRatio((r) => order[(order.indexOf(r) + 1) % order.length]);
    triggerHaptic('light');
  };

  const cycleGrid = () => {
    const order: GridMode[] = ['off', 'thirds', 'golden', 'level'];
    setGridMode((g) => order[(order.indexOf(g) + 1) % order.length]);
    triggerHaptic('light');
  };

  const hasActiveGrade =
    Object.values(grade).some((v) => v !== 0) || artFilter !== 'none' || animalMask !== 'none';

  return (
    <div className="h-full min-h-[540px] flex flex-col bg-black text-white relative overflow-hidden select-none">
      {/* Hidden video source & file upload input */}
      <video ref={videoRef} playsInline muted className="hidden" />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleUploadImage}
        className="hidden"
      />

      {/* Screen Ring-Light Selfie Flash Overlay */}
      {flashMode === 'ring' && sourceMode !== 'prompt' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-200"
          style={{
            boxShadow: `inset 0 0 0 22px ${RING_LIGHT_COLORS[ringColor].hex}, inset 0 0 80px 18px ${RING_LIGHT_COLORS[ringColor].hex}`,
            opacity: flashPulse ? 1 : 0.65,
          }}
        />
      )}

      {/* Brief White Shutter Flash */}
      {flashPulse && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-40 bg-white/85 transition-opacity duration-150"
        />
      )}

      {/* Permission / Source Onboarding Screen */}
      {sourceMode === 'prompt' ? (
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-8 text-center gap-6 bg-gradient-to-b from-slate-950 via-zinc-950 to-black">
          <div className="relative">
            <div className="w-24 h-24 rounded-[28px] bg-gradient-to-br from-sky-500/25 via-indigo-500/20 to-fuchsia-500/25 border border-white/20 flex items-center justify-center shadow-[0_20px_60px_rgba(14,165,233,0.22)]">
              <Camera className="w-11 h-11 text-sky-300" />
            </div>
            <div className="w-8 h-8 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center absolute -bottom-2 -left-2 shadow-lg">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>

          <div className="space-y-2 max-w-sm">
            <h2 className="text-2xl font-extrabold tracking-tight">استودیو دوربین حرفه‌ای</h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              عکاسی و فیلم‌برداری با کیفیت بالا، تصحیح رنگ دقیق، فیلترهای کارتونی و ماسک‌های زنده حیوانات. برای شروع، اجازه دسترسی به دوربین را بدهید.
            </p>
          </div>

          {permissionError && (
            <div className="max-w-sm w-full rounded-2xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-xs text-rose-200 leading-relaxed">
              {permissionError}
            </div>
          )}

          <div className="w-full max-w-xs space-y-2.5">
            <button
              onClick={() => void startCamera(facingMode, resolution)}
              disabled={startingCamera}
              className="w-full py-3.5 px-5 rounded-2xl bg-white text-slate-950 font-bold text-sm hover:bg-sky-50 active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-xl disabled:opacity-60"
            >
              <Camera className="w-4 h-4" />
              <span>{startingCamera ? 'در حال اتصال به دوربین...' : 'فعال‌سازی دوربین (درخواست دسترسی)'}</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="py-3 px-3 rounded-2xl bg-white/10 hover:bg-white/16 border border-white/12 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>ویرایش عکس</span>
              </button>
              <button
                onClick={() => {
                  setPermissionError(null);
                  setSourceMode('sample');
                }}
                className="py-3 px-3 rounded-2xl bg-white/10 hover:bg-white/16 border border-white/12 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95"
              >
                <Wand2 className="w-3.5 h-3.5 text-amber-300" />
                <span>تست استودیو</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-zinc-500 max-w-sm">
            <span>کارتون و انیمه</span>
            <span aria-hidden="true">·</span>
            <span>ماسک حیوانات</span>
            <span aria-hidden="true">·</span>
            <span>تصحیح رنگ ۱۲‌کاناله</span>
            <span aria-hidden="true">·</span>
            <span>کلاژ و ویدیو</span>
          </div>
        </div>
      ) : (
        <>
          {/* Top Pro Control Bar */}
          <div className="relative z-30 flex items-center justify-between px-3 py-2 bg-black/75 border-b border-white/8 shrink-0">
            <div className="flex items-center gap-1">
              <button
                onClick={cycleFlash}
                title="فلاش / رینگ‌لایت سلفی"
                aria-label="فلاش"
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                  flashMode !== 'off' ? 'bg-amber-400 text-slate-950' : 'text-white/85 hover:bg-white/12'
                }`}
              >
                {flashMode === 'off' ? <ZapOff className="w-4 h-4" /> : <Zap className="w-4 h-4" />}
              </button>
              <button
                onClick={cycleTimer}
                title="تایمر شاتر"
                aria-label="تایمر"
                className={`h-9 px-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                  timerSec > 0 ? 'bg-amber-400 text-slate-950' : 'text-white/85 hover:bg-white/12'
                }`}
              >
                <Timer className="w-3.5 h-3.5" />
                <span>{timerSec > 0 ? `${timerSec}s` : '۰'}</span>
              </button>
              <button
                onClick={cycleRatio}
                title="نسبت تصویر"
                className="h-9 px-2.5 rounded-full text-xs font-bold text-white/90 hover:bg-white/12 transition-colors"
              >
                {ASPECT_RATIOS[aspectRatio].label}
              </button>
              <button
                onClick={cycleGrid}
                title="خطوط کادربندی"
                aria-label="خطوط کادربندی"
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                  gridMode !== 'off' ? 'bg-white/20 text-amber-300' : 'text-white/80 hover:bg-white/12'
                }`}
              >
                <Grid3x3 className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1">
              {hasActiveGrade && (
                <button
                  onPointerDown={() => setComparing(true)}
                  onPointerUp={() => setComparing(false)}
                  onPointerLeave={() => setComparing(false)}
                  onPointerCancel={() => setComparing(false)}
                  className={`h-8 px-2.5 rounded-full text-[11px] font-bold transition-colors ${
                    comparing ? 'bg-amber-400 text-slate-950' : 'bg-white/12 text-white hover:bg-white/20'
                  }`}
                >
                  مقایسه
                </button>
              )}
              {sourceMode !== 'camera' && (
                <button
                  onClick={() => void startCamera(facingMode, resolution)}
                  title="اتصال به دوربین زنده"
                  className="h-8 px-2.5 rounded-full bg-sky-500/25 border border-sky-400/40 text-sky-200 text-[11px] font-semibold hover:bg-sky-500/35 transition-colors inline-flex items-center gap-1"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">دوربین زنده</span>
                </button>
              )}
              <button
                onClick={() => fileInputRef.current?.click()}
                title="آپلود عکس از گالری"
                aria-label="آپلود عکس"
                className="w-9 h-9 rounded-full text-white/85 hover:bg-white/12 flex items-center justify-center transition-colors"
              >
                <Upload className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Responsive Stage: Vertical iOS Camera on Mobile · Side-by-Side Pro Studio on Desktop */}
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* Optical Live Viewfinder Canvas Stage */}
          <div className="flex-1 min-h-0 relative flex items-center justify-center bg-black overflow-hidden p-2 sm:p-3">
            <div
              className="relative max-h-full max-w-full flex items-center justify-center overflow-hidden rounded-2xl shadow-[0_12px_48px_rgba(0,0,0,0.85)]"
              style={{
                aspectRatio: `${ASPECT_RATIOS[aspectRatio].ratio}`,
                height: '100%',
                maxWidth: '100%',
              }}
            >
              <canvas
                ref={previewCanvasRef}
                onPointerDown={handleViewfinderPointerDown}
                onPointerMove={handleViewfinderPointerMove}
                onPointerUp={handleViewfinderPointerUp}
                onPointerCancel={handleViewfinderPointerUp}
                className={`w-full h-full object-cover touch-none ${animalMask !== 'none' ? 'cursor-move' : 'cursor-crosshair'}`}
              />

              {/* Subtle Top Status Readout (unboxed clean typography, never overlaps) */}
              {(isRecording || collageProgress > 0 || comparing || sourceMode !== 'camera') && (
                <div className="pointer-events-none absolute top-2.5 inset-x-2.5 flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-semibold text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
                  <span className="truncate">
                    {isRecording ? (
                      <span className="inline-flex items-center gap-1.5 text-rose-400">
                        <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                        REC {formatTimerSec(recordSec)}
                      </span>
                    ) : collageProgress > 0 ? (
                      `کلاژ ${collageProgress} از ۴`
                    ) : comparing ? (
                      'تصویر خام (قبل)'
                    ) : sourceMode === 'sample' ? (
                      'استودیو'
                    ) : (
                      'ویرایش'
                    )}
                  </span>
                  <span className="text-white/80 shrink-0 font-mono-num">{resolution.toUpperCase()}</span>
                </div>
              )}

              {/* Tap-to-focus reticle */}
              {focusPoint && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute w-14 h-14 -translate-x-1/2 -translate-y-1/2 border-2 border-amber-300 rounded-xl shadow-[0_0_12px_rgba(251,191,36,0.6)] animate-tile-pop"
                  style={{ left: `${focusPoint.x}%`, top: `${focusPoint.y}%` }}
                />
              )}

              {/* Timer Countdown Overlay */}
              {countdownLeft !== null && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                  <span className="text-7xl font-black text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)] animate-tile-pop">
                    {countdownLeft}
                  </span>
                </div>
              )}

              {/* Status Toast Inside Viewfinder */}
              {statusNotice && (
                <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-black/80 text-white text-xs font-medium whitespace-nowrap border border-white/15">
                  {statusNotice}
                </div>
              )}

              {/* Animal Mask Drag Hint */}
              {animalMask !== 'none' && !statusNotice && (
                <div className="pointer-events-none absolute bottom-2.5 inset-x-2 text-center text-[10px] text-white/80 drop-shadow-[0_1px_5px_rgba(0,0,0,0.9)] truncate">
                  ماسک را روی صورت بکشید و جابه‌جا کنید
                </div>
              )}
            </div>
          </div>

          {/* Expandable Studio Tray (Bottom drawer on mobile · Docked side inspector on desktop) */}
          {activeTab !== 'none' && (
            <div className="relative z-20 bg-zinc-950/96 border-t border-white/10 lg:border-t-0 lg:border-r lg:border-white/10 lg:w-[320px] xl:w-[350px] px-3 pt-2.5 pb-2.5 lg:p-4 max-h-[210px] lg:max-h-none overflow-y-auto no-scrollbar shrink-0">
              {activeTab === 'art' && (
                <div className="flex lg:grid lg:grid-cols-3 items-center gap-2 overflow-x-auto lg:overflow-x-visible no-scrollbar pb-1">
                  {ART_FILTERS.map((f) => {
                    const active = artFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        onClick={() => {
                          setArtFilter(f.id);
                          triggerHaptic('light');
                        }}
                        className={`shrink-0 w-[76px] lg:w-full rounded-2xl p-2 flex flex-col items-center gap-1.5 border transition-all active:scale-95 ${
                          active
                            ? 'bg-white/14 border-amber-400 shadow-[0_0_0_1px_rgba(251,191,36,0.4)]'
                            : 'bg-white/5 border-white/8 hover:bg-white/10'
                        }`}
                      >
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-black text-sm shadow-inner"
                          style={{ background: f.accent }}
                        >
                          <Sparkles className="w-4 h-4" />
                        </div>
                        <span className="text-[11px] font-bold text-white leading-none">{f.label}</span>
                        <span className="text-[9px] text-zinc-400 leading-none truncate max-w-full">{f.desc}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {activeTab === 'animals' && (
                <div className="space-y-3">
                  <div className="flex lg:grid lg:grid-cols-4 items-center gap-2 overflow-x-auto lg:overflow-x-visible no-scrollbar pb-0.5">
                    {ANIMAL_MASKS.map((m) => {
                      const active = animalMask === m.id;
                      return (
                        <button
                          key={m.id}
                          onClick={() => {
                            setAnimalMask(m.id);
                            triggerHaptic('light');
                          }}
                          className={`shrink-0 w-[64px] lg:w-full rounded-2xl py-2 px-1 flex flex-col items-center gap-1 border transition-all active:scale-95 ${
                            active
                              ? 'bg-white/16 border-amber-400'
                              : 'bg-white/5 border-white/8 hover:bg-white/10'
                          }`}
                        >
                          <span className="text-2xl leading-none">{m.emoji}</span>
                          <span className="text-[10px] font-semibold text-white">{m.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {animalMask !== 'none' && (
                    <div className="flex items-center gap-2.5 px-1">
                      <span className="text-[11px] text-zinc-300 shrink-0">اندازه</span>
                      <input
                        type="range"
                        min={0.55}
                        max={1.75}
                        step={0.05}
                        value={maskAnchor.scale}
                        onChange={(e) =>
                          setMaskAnchor((prev) => ({ ...prev, scale: Number(e.target.value) }))
                        }
                        className="ios-slider flex-1"
                      />
                      <button
                        onClick={() => setAutoTrackFace((t) => !t)}
                        className={`text-[10px] font-semibold px-2 py-1 rounded-lg transition-colors shrink-0 ${
                          autoTrackFace ? 'bg-emerald-500/25 text-emerald-300' : 'bg-white/10 text-zinc-400'
                        }`}
                      >
                        ردیابی
                      </button>
                      <button
                        onClick={() => setMaskAnchor({ x: 0.5, y: 0.45, scale: 1, rotation: 0 })}
                        title="مرکز"
                        className="p-1.5 rounded-lg bg-white/10 text-zinc-200 hover:bg-white/20 shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'color' && (
                <div className="space-y-3">
                  {/* Presets strip + Auto Enhance */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 lg:flex-wrap">
                    <button
                      onClick={handleAutoEnhance}
                      className="shrink-0 h-9 px-3 rounded-xl bg-amber-400/20 border border-amber-400/45 text-amber-200 text-[11px] font-bold inline-flex items-center gap-1 active:scale-95 transition-transform"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>بهبود خودکار</span>
                    </button>
                    {COLOR_PRESETS.map((p) => {
                      const active = presetId === p.id;
                      return (
                        <button
                          key={p.id}
                          onClick={() => applyPreset(p.id)}
                          className={`shrink-0 h-9 px-2.5 rounded-xl flex items-center gap-1.5 border transition-all active:scale-95 ${
                            active ? 'bg-white/16 border-white' : 'bg-white/5 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          <span className="w-4 h-4 rounded-full shrink-0 border border-white/30" style={{ background: p.swatch }} />
                          <span className="text-[11px] font-semibold text-white whitespace-nowrap">{p.label}</span>
                        </button>
                      );
                    })}
                    <button
                      onClick={handleResetAll}
                      className="shrink-0 h-9 px-2.5 rounded-xl bg-white/8 text-zinc-300 hover:bg-white/14 text-[11px] font-semibold inline-flex items-center gap-1"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>بازنشانی</span>
                    </button>
                  </div>

                  {/* Full 12-channel color correction sliders */}
                  <div className="grid grid-cols-1 gap-y-2.5 px-1">
                    {COLOR_SLIDERS.map((s) => (
                      <label key={s.key} className="flex items-center gap-2.5 text-[11px]">
                        <span className="w-24 text-zinc-300 truncate shrink-0">{s.label}</span>
                        <input
                          type="range"
                          min={s.min}
                          max={s.max}
                          value={grade[s.key]}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setGrade((prev) => ({ ...prev, [s.key]: val }));
                          }}
                          className="ios-slider flex-1"
                        />
                        <span dir="ltr" className="w-8 text-left font-mono-num text-[10px] text-amber-300 shrink-0">
                          {grade[s.key] > 0 ? `+${grade[s.key]}` : grade[s.key]}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'settings' && (
                <div className="space-y-3 text-xs px-1">
                  {/* Resolution / Quality */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-zinc-300 font-semibold">کیفیت تصویر</span>
                    <div className="flex items-center gap-1 bg-white/6 p-1 rounded-xl">
                      {(Object.keys(RESOLUTION_CONSTRAINTS) as CameraResolution[]).map((r) => (
                        <button
                          key={r}
                          onClick={() => {
                            setResolution(r);
                            if (sourceMode === 'camera') void startCamera(facingMode, r);
                          }}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                            resolution === r ? 'bg-amber-400 text-slate-950' : 'text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          {r.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Format & Compression Quality */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-zinc-300 font-semibold">فرمت خروجی</span>
                    <div className="flex items-center gap-1 bg-white/6 p-1 rounded-xl">
                      {(
                        [
                          { id: 'image/jpeg', label: 'JPEG' },
                          { id: 'image/png', label: 'PNG' },
                          { id: 'image/webp', label: 'WebP' },
                        ] as Array<{ id: OutputFormat; label: string }>
                      ).map((fmt) => (
                        <button
                          key={fmt.id}
                          onClick={() => setOutputFormat(fmt.id)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                            outputFormat === fmt.id ? 'bg-sky-400 text-slate-950' : 'text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          {fmt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="flex items-center gap-3">
                    <span className="text-zinc-300 w-24 shrink-0">کیفیت ذخیره</span>
                    <input
                      type="range"
                      min={70}
                      max={100}
                      value={jpegQuality}
                      onChange={(e) => setJpegQuality(Number(e.target.value))}
                      className="ios-slider flex-1"
                    />
                    <span className="font-mono-num text-[11px] text-amber-300 w-9 text-left">{jpegQuality}%</span>
                  </label>

                  {/* Ring light color */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-zinc-300 font-semibold">رنگ رینگ‌لایت</span>
                    <div className="flex items-center gap-1.5">
                      {(Object.keys(RING_LIGHT_COLORS) as RingLightColor[]).map((c) => (
                        <button
                          key={c}
                          onClick={() => {
                            setRingColor(c);
                            setFlashMode('ring');
                          }}
                          title={RING_LIGHT_COLORS[c].label}
                          className={`w-6 h-6 rounded-full border-2 transition-transform ${
                            ringColor === c ? 'border-amber-400 scale-110' : 'border-white/30'
                          }`}
                          style={{ background: RING_LIGHT_COLORS[c].hex }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Quick Toggles */}
                  <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                    <button
                      onClick={() => setMirror((m) => !m)}
                      className={`py-2 rounded-xl text-[11px] font-semibold border transition-colors ${
                        mirror ? 'bg-white/16 border-white/30 text-white' : 'bg-white/5 border-white/10 text-zinc-400'
                      }`}
                    >
                      آینه سلفی
                    </button>
                    <button
                      onClick={() => setShutterSound((s) => !s)}
                      className={`py-2 rounded-xl text-[11px] font-semibold border transition-colors ${
                        shutterSound ? 'bg-white/16 border-white/30 text-white' : 'bg-white/5 border-white/10 text-zinc-400'
                      }`}
                    >
                      صدای شاتر
                    </button>
                    <button
                      onClick={() => setWatermark((w) => !w)}
                      className={`py-2 rounded-xl text-[11px] font-semibold border transition-colors ${
                        watermark ? 'bg-white/16 border-white/30 text-white' : 'bg-white/5 border-white/10 text-zinc-400'
                      }`}
                    >
                      واترمارک
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
          </div>

          {/* Bottom Shutter & Mode Control Deck */}
          <div className="relative z-30 bg-black border-t border-white/8 px-3 pt-2 pb-3 space-y-2 shrink-0">
            {/* Zoom pills + Studio Tab Selector */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {[1, 1.5, 2, 3].map((z) => (
                  <button
                    key={z}
                    onClick={() => setZoom(z)}
                    className={`h-7 px-2 rounded-full text-[11px] font-mono-num font-bold transition-colors ${
                      zoom === z ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {z}x
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'art', label: 'کارتون', icon: Sparkles },
                    { id: 'animals', label: 'حیوانات', icon: Smile },
                    { id: 'color', label: 'رنگ', icon: Palette },
                    { id: 'settings', label: 'تنظیمات', icon: SlidersHorizontal },
                  ] as Array<{ id: StudioTab; label: string; icon: typeof Sparkles }>
                ).map((t) => {
                  const Icon = t.icon;
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setActiveTab((prev) => (prev === t.id ? 'none' : t.id))}
                      className={`h-8 px-2.5 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                        active ? 'bg-white/18 text-amber-300' : 'text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Capture Mode Switcher */}
            <div className="flex items-center justify-center gap-4 text-xs font-bold">
              {(
                [
                  { id: 'photo', label: 'عکس' },
                  { id: 'video', label: 'ویدیو' },
                  { id: 'burst', label: 'پیاپی' },
                  { id: 'collage', label: 'کلاژ ۴تایی' },
                ] as Array<{ id: CaptureMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    if (isRecording) stopVideoRecording();
                    setCaptureMode(m.id);
                    triggerHaptic('light');
                  }}
                  className={`transition-colors pb-0.5 ${
                    captureMode === m.id ? 'text-amber-300 border-b-2 border-amber-400' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Iconic Shutter Row */}
            <div className="flex items-center justify-between max-w-sm mx-auto px-2 pt-0.5">
              {/* Gallery Thumbnail Button */}
              <button
                onClick={() => setGalleryOpen(true)}
                aria-label="گالری عکس‌ها"
                className="relative w-12 h-12 rounded-2xl overflow-hidden bg-zinc-900 border border-white/25 flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
              >
                {gallery[0] && gallery[0].kind === 'photo' ? (
                  <img src={gallery[0].url} alt="آخرین عکس" className="w-full h-full object-cover" />
                ) : gallery[0] && gallery[0].kind === 'video' ? (
                  <Video className="w-5 h-5 text-rose-400" />
                ) : (
                  <ImageIcon className="w-5 h-5 text-zinc-400" />
                )}
                {gallery.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black flex items-center justify-center">
                    {gallery.length}
                  </span>
                )}
              </button>

              {/* Double-Ring Shutter Button */}
              <button
                onClick={handleShutterPress}
                aria-label={captureMode === 'video' ? (isRecording ? 'توقف ضبط' : 'شروع ضبط') : 'ثبت عکس'}
                className="w-[70px] h-[70px] rounded-full border-[3.5px] border-white p-1 flex items-center justify-center active:scale-92 transition-transform"
              >
                <span
                  className={`block transition-all duration-200 ${
                    captureMode === 'video'
                      ? isRecording
                        ? 'w-6 h-6 rounded-md bg-rose-500'
                        : 'w-full h-full rounded-full bg-rose-500'
                      : captureMode === 'collage'
                        ? 'w-full h-full rounded-full bg-gradient-to-tr from-sky-300 to-white flex items-center justify-center text-slate-950'
                        : 'w-full h-full rounded-full bg-white'
                  }`}
                >
                  {captureMode === 'collage' && <Layers className="w-6 h-6" />}
                </span>
              </button>

              {/* Flip Camera Button */}
              <button
                onClick={handleFlipCamera}
                aria-label="تغییر دوربین جلو و عقب"
                className="w-12 h-12 rounded-full bg-zinc-900 border border-white/20 flex items-center justify-center text-white hover:bg-zinc-800 active:scale-95 transition-all"
              >
                <FlipHorizontal2 className="w-5 h-5" />
              </button>
            </div>
          </div>
        </>
      )}

      {/* In-App Gallery Drawer */}
      {galleryOpen && (
        <div className="absolute inset-0 z-50 bg-black/96 flex flex-col">
          <div className="h-12 px-4 border-b border-white/10 flex items-center justify-between shrink-0">
            <span className="font-bold text-sm">گالری دوربین ({gallery.length})</span>
            <button
              onClick={() => {
                setSelectedItem(null);
                setGalleryOpen(false);
              }}
              aria-label="بستن گالری"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {selectedItem ? (
            <div className="flex-1 flex flex-col min-h-0 p-3 gap-3">
              <div className="flex-1 min-h-0 flex items-center justify-center bg-zinc-950 rounded-2xl overflow-hidden">
                {selectedItem.kind === 'video' ? (
                  <video src={selectedItem.url} controls playsInline className="max-h-full max-w-full rounded-xl" />
                ) : (
                  <img src={selectedItem.url} alt={selectedItem.label} className="max-h-full max-w-full object-contain" />
                )}
              </div>
              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={() => setSelectedItem(null)}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold"
                >
                  بازگشت
                </button>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => void shareItem(selectedItem)}
                    className="px-3.5 py-2.5 rounded-xl bg-sky-500/25 border border-sky-400/40 text-sky-200 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>اشتراک</span>
                  </button>
                  <button
                    onClick={() => downloadItem(selectedItem)}
                    className="px-3.5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>دانلود</span>
                  </button>
                  <button
                    onClick={() => deleteItem(selectedItem.id)}
                    aria-label="حذف"
                    className="p-2.5 rounded-xl bg-rose-500/20 text-rose-300 hover:bg-rose-500/35"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ) : gallery.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-zinc-500 gap-2 p-6 text-center">
              <ImageIcon className="w-10 h-10 opacity-40" />
              <p className="text-sm font-medium">هنوز عکسی ثبت نشده است</p>
              <p className="text-xs">با زدن دکمه شاتر، عکس‌ها و ویدیوهایتان اینجا ذخیره می‌شوند.</p>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto no-scrollbar p-3 grid grid-cols-3 sm:grid-cols-4 gap-2 content-start">
              {gallery.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setSelectedItem(item)}
                  className="relative aspect-[3/4] rounded-xl overflow-hidden bg-zinc-900 border border-white/10 group"
                >
                  {item.kind === 'video' ? (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-1 bg-zinc-900 text-rose-400">
                      <Video className="w-6 h-6" />
                      <span className="text-[10px] font-semibold">ویدیو</span>
                    </div>
                  ) : (
                    <img src={item.url} alt={item.label} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  )}
                  <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/70 text-[9px] text-white font-semibold inline-flex items-center gap-0.5">
                    {item.kind === 'photo' ? <Check className="w-2.5 h-2.5 text-emerald-400" /> : <Maximize2 className="w-2.5 h-2.5" />}
                    {item.label}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
