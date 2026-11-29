import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  Edit3,
  Plus,
  Search,
  Shield,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { LoreCategory, LoreRecord } from '../types/studio';

interface LoreBibleProps {
  lore: LoreRecord[];
  onSaveLore: (entry: LoreRecord) => Promise<void>;
}

const CATEGORY_META: Array<{
  id: LoreCategory | 'all';
  label: string;
  icon: typeof BookOpen;
  pillClass: string;
}> = [
  { id: 'all', label: 'All Entries', icon: BookOpen, pillClass: 'text-slate-200 border-slate-600/60 bg-slate-800/60' },
  { id: 'belt', label: 'Belts', icon: Award, pillClass: 'text-amber-200 border-amber-400/40 bg-amber-400/12' },
  { id: 'pattern', label: 'Patterns (Tul)', icon: Sparkles, pillClass: 'text-violet-200 border-violet-400/40 bg-violet-400/12' },
  { id: 'tenet', label: 'Tenets & Oath', icon: BookOpen, pillClass: 'text-emerald-200 border-emerald-400/40 bg-emerald-400/12' },
  { id: 'safety', label: 'Safety (SD-01..25)', icon: Shield, pillClass: 'text-sky-200 border-sky-400/40 bg-sky-400/12' },
  { id: 'character', label: 'Cast & World', icon: Users, pillClass: 'text-rose-200 border-rose-400/40 bg-rose-400/12' },
];

export function LoreBible({ lore, onSaveLore }: LoreBibleProps) {
  const [category, setCategory] = useState<LoreCategory | 'all'>('all');
  const [verifyFilter, setVerifyFilter] = useState<'all' | 'verified' | 'verify'>('all');
  const [search, setSearch] = useState('');
  const [selectedSlug, setSelectedSlug] = useState<string>(lore[0]?.slug ?? '');
  const [editing, setEditing] = useState<LoreRecord | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lore.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (verifyFilter === 'verified' && !item.verified) return false;
      if (verifyFilter === 'verify' && item.verified) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.body_md.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q)
      );
    });
  }, [lore, category, verifyFilter, search]);

  const activeEntry =
    filtered.find((l) => l.slug === selectedSlug) ?? filtered[0] ?? null;

  function openNewEntry() {
    setEditing({
      slug: '',
      category: category === 'all' ? 'pattern' : category,
      title: '',
      summary: '',
      body_md: '',
      verified: false,
    });
  }

  async function handleSubmitEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    const slug =
      editing.slug.trim() ||
      `${editing.category}-${editing.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')}`;
    setIsSaving(true);
    try {
      await onSaveLore({ ...editing, slug });
      setSelectedSlug(slug);
      setEditing(null);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Search & Category Bar */}
      <section className="studio-surface rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-50">ITF Lore & Safety Bible</h2>
            <p className="text-xs text-slate-400">
              Verified reference library from <code className="font-mono text-amber-200">references/itf/*</code> & cast bible — synced with <code className="font-mono text-slate-300">pbm_lore</code>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search belts, patterns, SD-01, Kai..."
                className="w-60 rounded-lg border border-slate-700/80 bg-slate-950/80 py-1.5 pr-3 pl-8 text-xs text-slate-100 placeholder-slate-500 focus:border-amber-400/60 focus:outline-none"
              />
            </div>

            <select
              aria-label="Verification status filter"
              value={verifyFilter}
              onChange={(e) => setVerifyFilter(e.target.value as 'all' | 'verified' | 'verify')}
              className="rounded-lg border border-slate-700/80 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-amber-400/60 focus:outline-none"
            >
              <option value="all">All Verification</option>
              <option value="verified">Verified Only</option>
              <option value="verify">[VERIFY] Pending</option>
            </select>

            <button
              type="button"
              onClick={openNewEntry}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Lore Entry
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {CATEGORY_META.map((cat) => {
            const Icon = cat.icon;
            const count =
              cat.id === 'all'
                ? lore.length
                : lore.filter((item) => item.category === cat.id).length;
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-amber-400/50 bg-amber-400/15 text-amber-100'
                    : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {cat.label}
                <span className="font-mono text-[10px] opacity-75">({count})</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Master-Detail Lore Reader */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-5">
          <div className="max-h-[680px] space-y-2 overflow-y-auto pr-1">
            {filtered.length === 0 ? (
              <div className="studio-surface rounded-2xl p-8 text-center text-xs text-slate-400">
                No lore entries match your search.
              </div>
            ) : (
              filtered.map((item) => {
                const active = activeEntry?.slug === item.slug;
                const meta = CATEGORY_META.find((c) => c.id === item.category);
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => setSelectedSlug(item.slug)}
                    className={`w-full rounded-xl border p-3.5 text-left transition ${
                      active
                        ? 'border-amber-400/55 bg-amber-400/10'
                        : 'border-slate-800/90 bg-slate-950/60 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          meta?.pillClass ?? ''
                        }`}
                      >
                        {item.category}
                      </span>
                      {item.verified ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-300">
                          <AlertTriangle className="h-3 w-3" /> [VERIFY]
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-slate-100">{item.title}</h3>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-400">{item.summary}</p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-7">
          {activeEntry ? (
            <article className="studio-surface rounded-2xl p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-slate-400">{activeEntry.slug}</span>
                    {activeEntry.verified ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Verified against references/itf/
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/45 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                        <AlertTriangle className="h-3.5 w-3.5" /> [VERIFY] Keep off-screen until checked
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-xl font-bold text-slate-50">{activeEntry.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    {activeEntry.summary}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setEditing({ ...activeEntry })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-400/40"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Entry
                </button>
              </div>

              <div className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-200">
                {activeEntry.body_md.split('\n').map((line, idx) => {
                  const t = line.trim();
                  if (!t) return <div key={idx} className="h-1.5" />;
                  if (t.startsWith('## ')) {
                    return (
                      <h4 key={idx} className="mt-3 text-base font-bold text-amber-200">
                        {t.slice(3)}
                      </h4>
                    );
                  }
                  if (t.startsWith('- ')) {
                    return (
                      <p key={idx} className="flex gap-2 text-xs leading-relaxed text-slate-200">
                        <span className="text-amber-400">•</span>
                        <span>{t.slice(2).replace(/\*\*/g, '')}</span>
                      </p>
                    );
                  }
                  return (
                    <p key={idx} className="text-xs leading-relaxed text-slate-300">
                      {t.replace(/\*\*/g, '')}
                    </p>
                  );
                })}
              </div>
            </article>
          ) : null}
        </div>
      </div>

      {/* Add / Edit Lore Modal */}
      {editing ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSubmitEdit}
            className="studio-surface w-full max-w-xl rounded-2xl p-5"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-100">
                {editing.id || editing.slug ? `Edit Lore: ${editing.slug || 'New'}` : 'Add Verified Lore Entry'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300">Category</label>
                  <select
                    value={editing.category}
                    onChange={(e) =>
                      setEditing({ ...editing, category: e.target.value as LoreCategory })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-slate-100"
                  >
                    <option value="belt">Belt</option>
                    <option value="pattern">Pattern (Tul)</option>
                    <option value="tenet">Tenet & Oath</option>
                    <option value="safety">Safety Lesson</option>
                    <option value="character">Character / World</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-300">Slug (unique key)</label>
                  <input
                    type="text"
                    value={editing.slug}
                    onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                    placeholder="e.g. pattern-saju-jirugi"
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 font-mono text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300">Title *</label>
                <input
                  type="text"
                  required
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300">Summary</label>
                <input
                  type="text"
                  value={editing.summary}
                  onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300">Full Reference Notes (Markdown)</label>
                <textarea
                  rows={6}
                  value={editing.body_md}
                  onChange={(e) => setEditing({ ...editing, body_md: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 font-mono text-slate-100"
                />
              </div>

              <label className="flex items-center gap-2 text-slate-200">
                <input
                  type="checkbox"
                  checked={editing.verified}
                  onChange={(e) => setEditing({ ...editing, verified: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-600 accent-emerald-400"
                />
                Verified against authoritative ITF sources (`references/itf/sources.md`)
              </label>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="rounded-lg bg-amber-400 px-4 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
              >
                {isSaving ? 'Saving...' : 'Save Lore Entry'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
