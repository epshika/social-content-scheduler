'use client';

import { useState } from 'react';
import { SocialAccount } from '@/lib/types';
import { PROVIDER_META } from '@/lib/providers';

export default function ComposeDrawer({
  open,
  onClose,
  accounts,
  onSubmit,
  uploading,
  onUpload,
}: {
  open: boolean;
  onClose: () => void;
  accounts: SocialAccount[];
  onSubmit: (data: { content: string; mediaUrl: string | null; accountIds: string[]; scheduledFor: string }) => Promise<void>;
  uploading: boolean;
  onUpload: (file: File) => Promise<string>;
}) {
  const [content, setContent] = useState('');
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [selectedAccounts, setSelectedAccounts] = useState<string[]>([]);
  const [scheduledFor, setScheduledFor] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleAccount(id: string) {
    setSelectedAccounts((prev) => (prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]));
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await onUpload(file);
      setMediaUrl(url);
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!content.trim()) return setError('Write something first.');
    if (!scheduledFor) return setError('Pick a publish time.');
    setSubmitting(true);
    try {
      await onSubmit({ content, mediaUrl, accountIds: selectedAccounts, scheduledFor });
      setContent('');
      setMediaUrl(null);
      setSelectedAccounts([]);
      setScheduledFor('');
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-ink-100 border-l border-white/10 h-full overflow-y-auto p-6 shadow-panel">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-xl font-semibold">New dispatch</h2>
          <button onClick={onClose} className="text-ash-500 hover:text-ash-100 text-sm">
            Close
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="text-signal-coral text-sm font-mono bg-signal-coral/10 border border-signal-coral/20 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-mono text-ash-500 mb-1.5 uppercase tracking-wide">Content</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={2000}
              rows={5}
              className="w-full bg-ink-200 border border-white/10 rounded-lg px-3 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-signal-amber/50"
              placeholder="What do you want to say?"
            />
            <div className="text-right text-[11px] font-mono text-ash-700 mt-1">{content.length}/2000</div>
          </div>

          <div>
            <label className="block text-xs font-mono text-ash-500 mb-1.5 uppercase tracking-wide">Media (optional)</label>
            <input type="file" accept="image/*" onChange={handleFileChange} className="text-sm text-ash-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-white/10 file:text-ash-100 file:text-xs" />
            {uploading && <p className="text-xs text-ash-500 mt-1">Uploading…</p>}
            {mediaUrl && <p className="text-xs text-signal-teal mt-1 font-mono">✓ attached</p>}
          </div>

          <div>
            <label className="block text-xs font-mono text-ash-500 mb-1.5 uppercase tracking-wide">Accounts</label>
            {accounts.length === 0 && <p className="text-xs text-ash-700">No connected accounts yet — connect one from the sidebar.</p>}
            <div className="space-y-1.5">
              {accounts.map((acc) => {
                const meta = PROVIDER_META[acc.provider];
                const checked = selectedAccounts.includes(acc._id);
                return (
                  <label
                    key={acc._id}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border cursor-pointer transition ${
                      checked ? 'border-signal-amber/50 bg-signal-amber/5' : 'border-white/10 hover:border-white/20'
                    }`}
                  >
                    <input type="checkbox" checked={checked} onChange={() => toggleAccount(acc._id)} className="accent-signal-amber" />
                    <span className="text-xs font-mono px-1.5 py-0.5 rounded" style={{ color: meta.color, border: `1px solid ${meta.color}40` }}>
                      {meta.glyph}
                    </span>
                    <span className="text-sm">{acc.handle}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono text-ash-500 mb-1.5 uppercase tracking-wide">Publish time</label>
            <input
              type="datetime-local"
              value={scheduledFor}
              onChange={(e) => setScheduledFor(e.target.value)}
              className="w-full bg-ink-200 border border-white/10 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-signal-amber/50 [color-scheme:dark]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-signal-amber text-ink-300 font-semibold rounded-lg py-2.5 text-sm hover:brightness-110 transition disabled:opacity-50"
          >
            {submitting ? 'Saving…' : 'Save as draft'}
          </button>
          <p className="text-[11px] text-ash-700 text-center">
            Drafts appear on the board — schedule them from there when ready.
          </p>
        </form>
      </div>
    </div>
  );
}
