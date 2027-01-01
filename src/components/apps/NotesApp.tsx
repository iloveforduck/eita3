import { useState, useEffect, useMemo } from 'react';
import { Pin, Plus, Search, Trash2 } from 'lucide-react';
import { triggerHaptic } from '../../utils/eitaa';

interface NoteItem {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  updatedAt: number;
}

const STORAGE_KEY = 'eitaaos_notes_v1';

const DEFAULT_NOTES: NoteItem[] = [
  {
    id: 'n-welcome',
    title: 'خوش آمدید به ایتا او‌اس',
    body: 'می‌توانید یادداشت‌های خود را اینجا ذخیره کنید. تمام تغییرات به‌صورت خودکار در دستگاه شما باقی می‌مانند.',
    pinned: true,
    updatedAt: Date.now(),
  },
  {
    id: 'n-spy',
    title: 'ایده سوالات بازی جاسوس',
    body: 'چند بار در ماه به اینجا سر می‌زنی؟\nآیا در این مکان لباس رسمی لازم است؟\nبهترین زمان روز برای رفتن به اینجا کی است؟',
    pinned: false,
    updatedAt: Date.now() - 3600_000,
  },
];

export function NotesApp() {
  const [notes, setNotes] = useState<NoteItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return DEFAULT_NOTES;
  });
  const [activeId, setActiveId] = useState<string>(() => notes[0]?.id || '');
  const [query, setQuery] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    } catch {
      // ignore
    }
  }, [notes]);

  const sortedNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...notes]
      .filter((n) => !q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
  }, [notes, query]);

  const activeNote = notes.find((n) => n.id === activeId) || sortedNotes[0] || null;

  const createNote = () => {
    triggerHaptic('light');
    const newNote: NoteItem = {
      id: `n-${Date.now()}`,
      title: 'یادداشت جدید',
      body: '',
      pinned: false,
      updatedAt: Date.now(),
    };
    setNotes((prev) => [newNote, ...prev]);
    setActiveId(newNote.id);
  };

  const updateNote = (id: string, patch: Partial<NoteItem>) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n))
    );
  };

  const deleteNote = (id: string) => {
    triggerHaptic('warning');
    setNotes((prev) => {
      const next = prev.filter((n) => n.id !== id);
      if (activeId === id) setActiveId(next[0]?.id || '');
      return next;
    });
  };

  return (
    <div className="min-h-full bg-amber-50/40 dark:bg-slate-950 text-slate-900 dark:text-slate-100 grid grid-cols-1 md:grid-cols-12">
      {/* Sidebar */}
      <aside className="md:col-span-4 border-b md:border-b-0 md:border-l border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">یادداشت‌ها</h2>
          <button
            onClick={createNote}
            aria-label="یادداشت جدید"
            className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors min-h-[36px]"
          >
            <Plus className="w-4 h-4" />
            <span>جدید</span>
          </button>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجو..."
            aria-label="جستجوی یادداشت"
            className="w-full pr-9 pl-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/50"
          />
        </div>

        <div className="space-y-1.5 max-h-[260px] md:max-h-[calc(100vh-220px)] overflow-y-auto os-scroll">
          {sortedNotes.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-8">یادداشتی یافت نشد.</div>
          ) : (
            sortedNotes.map((note) => {
              const selected = activeNote?.id === note.id;
              return (
                <button
                  key={note.id}
                  onClick={() => setActiveId(note.id)}
                  className={`w-full text-right p-3 rounded-xl transition-colors ${
                    selected
                      ? 'bg-amber-500/15 dark:bg-amber-500/20 text-amber-950 dark:text-amber-50'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm truncate">{note.title || 'بدون عنوان'}</span>
                    {note.pinned && <Pin className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-1">
                    {note.body || 'متن خالی...'}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Editor */}
      <main className="md:col-span-8 p-4 sm:p-6 flex flex-col">
        {activeNote ? (
          <div className="flex flex-col flex-1 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-num">
                آخرین ویرایش:{' '}
                {new Intl.DateTimeFormat('fa-IR', {
                  hour: '2-digit',
                  minute: '2-digit',
                  day: 'numeric',
                  month: 'short',
                }).format(new Date(activeNote.updatedAt))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => updateNote(activeNote.id, { pinned: !activeNote.pinned })}
                  aria-label="سنجاق کردن یادداشت"
                  className={`p-2 rounded-lg transition-colors ${
                    activeNote.pinned
                      ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  <Pin className="w-4 h-4" />
                </button>
                <button
                  onClick={() => deleteNote(activeNote.id)}
                  aria-label={`حذف یادداشت ${activeNote.title}`}
                  className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <input
              value={activeNote.title}
              onChange={(e) => updateNote(activeNote.id, { title: e.target.value })}
              placeholder="عنوان یادداشت..."
              className="w-full text-2xl font-bold bg-transparent focus:outline-none border-b border-slate-200/80 dark:border-slate-800 pb-3"
            />
            <textarea
              value={activeNote.body}
              onChange={(e) => updateNote(activeNote.id, { body: e.target.value })}
              placeholder="اینجا بنویسید..."
              className="flex-1 min-h-[260px] w-full bg-transparent resize-none leading-7 text-sm sm:text-base focus:outline-none"
            />
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500 gap-3 py-16">
            <p className="text-sm">یادداشتی انتخاب نشده است.</p>
            <button
              onClick={createNote}
              className="px-4 py-2 rounded-xl bg-amber-500 text-white text-sm font-medium"
            >
              ساخت اولین یادداشت
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
