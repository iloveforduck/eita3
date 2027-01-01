import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  Copy,
  RotateCcw,
  Sparkles,
  Square,
  AlertCircle,
} from 'lucide-react';
import { apiUrl } from '../../utils/api';
import { triggerHaptic } from '../../utils/eitaa';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
}

const WELCOME_PROMPTS = [
  { title: 'برنامه هفتگی', prompt: 'یک برنامه آرام و کاربردی برای مدیریت کارهای این هفته بچین.' },
  { title: 'ایده دورهمی', prompt: '۳ بازی یا سرگرمی جذاب برای دورهمی دوستانه پیشنهاد بده.' },
  { title: 'متن کوتاه ایتا', prompt: 'یک متن کوتاه، صمیمی و تمیز برای معرفی کانال در ایتا بنویس.' },
  { title: 'خلاصه و توضیح ساده', prompt: 'مفهوم هوش مصنوعی مولد را خیلی ساده و در چند خط توضیح بده.' },
];

export function AiChatApp() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, streaming]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [input]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const stopStream = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
  };

  const resetChat = () => {
    stopStream();
    setMessages([]);
    setInput('');
    triggerHaptic('light');
  };

  const copyMessage = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    triggerHaptic('light');
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
  };

  const sendMessage = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || streaming) return;

    triggerHaptic('light');
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    const userMsg: ChatMessage = {
      id: `u-${Date.now().toString(36)}`,
      role: 'user',
      content: text,
    };
    const assistantId = `a-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    const historyPayload = [...messages.filter((m) => !m.isError), userMsg].map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg, { id: assistantId, role: 'assistant', content: '' }]);
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch(apiUrl('/api/chat'), {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        body: JSON.stringify({ messages: historyPayload, stream: true }),
      });

      if (!res.ok) {
        const errJson = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(errJson?.error || 'دریافت پاسخ از سرور با خطا مواجه شد.');
      }

      if (!res.body) {
        const json = (await res.json()) as { reply?: string; error?: string };
        if (json.error || !json.reply) throw new Error(json.error || 'پاسخی دریافت نشد.');
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: json.reply! } : m))
        );
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let currentEvent = 'message';
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const rawLine of lines) {
          const line = rawLine.trimEnd();
          if (line.startsWith('event:')) {
            currentEvent = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            const payloadRaw = line.slice(5).trim();
            if (!payloadRaw) continue;
            let payload: { text?: string; reply?: string; error?: string } = {};
            try {
              payload = JSON.parse(payloadRaw);
            } catch {
              continue;
            }
            if (currentEvent === 'delta' && payload.text) {
              accumulated += payload.text;
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, content: accumulated } : m))
              );
            } else if (currentEvent === 'done' && payload.reply && !accumulated) {
              accumulated = payload.reply;
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, content: accumulated } : m))
              );
            } else if (currentEvent === 'error') {
              throw new Error(payload.error || 'خطا در تولید پاسخ.');
            }
          }
        }
      }

      if (!accumulated.trim()) {
        throw new Error('پاسخی از سرویس هوشمند دریافت نشد.');
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        setMessages((prev) =>
          prev.filter((m) => m.id !== assistantId || m.content.trim().length > 0)
        );
      } else {
        const message = err instanceof Error ? err.message : 'ارتباط با دستیار هوشمند برقرار نشد.';
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: message, isError: true } : m
          )
        );
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setStreaming(false);
    }
  };

  return (
    <div className="h-full bg-[radial-gradient(ellipse_at_top,_rgba(14,165,233,0.12),_transparent_55%),linear-gradient(180deg,#060a14_0%,#090e1c_100%)] text-white flex flex-col overflow-hidden">
      {/* Minimal Calm Header */}
      <header className="px-4 sm:px-6 h-13 border-b border-white/[0.06] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-sky-400 to-teal-400 flex items-center justify-center shadow-[0_0_20px_rgba(56,189,248,0.28)] shrink-0">
            <Sparkles className="w-4 h-4 text-slate-950" />
          </div>
          <span className="text-sm font-bold tracking-tight truncate">چت هوشمند</span>
        </div>

        {messages.length > 0 && (
          <button
            onClick={resetChat}
            className="px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.08] text-xs text-white/80 hover:text-white inline-flex items-center gap-1.5 transition-all duration-200 active:scale-95"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>گفت‌وگوی جدید</span>
          </button>
        )}
      </header>

      {/* Main Message Canvas */}
      <div className="flex-1 overflow-y-auto os-scroll px-4 sm:px-6 py-6">
        <div className="max-w-2xl mx-auto min-h-full flex flex-col">
          {messages.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 animate-calm-fade">
              <div className="w-16 h-16 rounded-[22px] bg-gradient-to-br from-sky-400/20 via-cyan-300/15 to-teal-400/20 border border-white/15 flex items-center justify-center mb-5 shadow-[0_12px_40px_rgba(56,189,248,0.18)]">
                <Sparkles className="w-8 h-8 text-sky-300" />
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                چطور می‌تونم کمکتون کنم؟
              </h2>
              <p className="text-xs sm:text-sm text-white/55 mt-2 max-w-md leading-relaxed">
                سؤال بپرسید، متن بنویسید یا ایده‌پردازی کنید؛ سریع، ساده و بدون شلوغی.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-xl mt-8">
                {WELCOME_PROMPTS.map((item) => (
                  <button
                    key={item.title}
                    onClick={() => void sendMessage(item.prompt)}
                    className="group text-right p-4 rounded-2xl bg-white/[0.035] hover:bg-white/[0.07] border border-white/[0.08] hover:border-sky-300/25 transition-all duration-200 active:scale-[0.985]"
                  >
                    <div className="text-xs font-bold text-white/90 group-hover:text-sky-200 transition-colors">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-white/50 mt-1 leading-relaxed line-clamp-2">
                      {item.prompt}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6 pb-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex animate-calm-fade ${
                    msg.role === 'user' ? 'justify-start' : 'justify-end'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <div className="max-w-[85%] sm:max-w-[76%] rounded-[22px] rounded-tr-md bg-gradient-to-br from-sky-500/90 to-cyan-600/85 text-white px-4 py-3 text-sm leading-7 shadow-[0_8px_24px_rgba(2,132,199,0.22)] whitespace-pre-wrap break-words">
                      {msg.content}
                    </div>
                  ) : (
                    <div className="w-full flex items-start gap-3">
                      <div className="w-7 h-7 rounded-xl bg-white/[0.08] border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
                        {msg.isError ? (
                          <AlertCircle className="w-4 h-4 text-rose-300" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 text-sky-300" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        {msg.content === '' && streaming ? (
                          <div className="flex items-center gap-1.5 h-7">
                            <span className="w-1.5 h-1.5 rounded-full bg-sky-300/80 animate-bounce [animation-delay:0ms]" />
                            <span className="w-1.5 h-1.5 rounded-full bg-sky-300/80 animate-bounce [animation-delay:140ms]" />
                            <span className="w-1.5 h-1.5 rounded-full bg-sky-300/80 animate-bounce [animation-delay:280ms]" />
                          </div>
                        ) : (
                          <div
                            className={`text-sm leading-8 whitespace-pre-wrap break-words ${
                              msg.isError
                                ? 'rounded-2xl bg-rose-500/12 border border-rose-400/25 px-4 py-3 text-rose-200'
                                : 'text-white/90'
                            }`}
                          >
                            {msg.content}
                          </div>
                        )}
                        {!msg.isError && msg.content && !streaming && (
                          <button
                            onClick={() => copyMessage(msg.id, msg.content)}
                            className="mt-2 inline-flex items-center gap-1 text-[11px] text-white/40 hover:text-white/80 transition-colors"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-300" />
                                <span className="text-emerald-300">کپی شد</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>کپی</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
              <div ref={endRef} />
            </div>
          )}
        </div>
      </div>

      {/* Floating Minimal Input Composer */}
      <div className="px-4 sm:px-6 pb-4 pt-2 shrink-0 bg-gradient-to-t from-[#070b15] via-[#070b15]/92 to-transparent">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="max-w-2xl mx-auto rounded-[26px] bg-white/[0.06] border border-white/[0.12] focus-within:border-sky-300/40 focus-within:bg-white/[0.08] backdrop-blur-xl px-4 py-2 flex items-end gap-2.5 transition-all duration-200 shadow-[0_12px_36px_rgba(0,0,0,0.32)]"
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendMessage();
              }
            }}
            placeholder="پیام خود را بنویسید..."
            className="flex-1 bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none resize-none py-1.5 leading-6 max-h-[132px]"
          />
          {streaming ? (
            <button
              type="button"
              onClick={stopStream}
              aria-label="توقف پاسخ"
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 transition-all active:scale-95"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="ارسال پیام"
              className="w-9 h-9 rounded-full bg-sky-400 hover:bg-sky-300 disabled:bg-white/10 disabled:text-white/30 text-slate-950 flex items-center justify-center shrink-0 transition-all active:scale-95"
            >
              <ArrowUp className="w-4 h-4 stroke-[2.5]" />
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
