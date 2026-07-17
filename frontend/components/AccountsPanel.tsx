'use client';

import { useState } from 'react';
import { SocialAccount } from '@/lib/types';
import { PROVIDER_META } from '@/lib/providers';

export default function AccountsPanel({
  accounts,
  canManage,
  onConnect,
}: {
  accounts: SocialAccount[];
  canManage: boolean;
  onConnect: (provider: string, handle: string) => Promise<void>;
}) {
  const [provider, setProvider] = useState('twitter');
  const [handle, setHandle] = useState('');
  const [connecting, setConnecting] = useState(false);

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    if (!handle.trim()) return;
    setConnecting(true);
    try {
      await onConnect(provider, handle.startsWith('@') ? handle : `@${handle}`);
      setHandle('');
    } finally {
      setConnecting(false);
    }
  }

  return (
    <div>
      <h4 className="font-mono text-[11px] uppercase tracking-wide text-ash-500 mb-2.5">Connected accounts</h4>
      <div className="space-y-1.5 mb-3">
        {accounts.length === 0 && <p className="text-xs text-ash-700">None yet</p>}
        {accounts.map((acc) => {
          const meta = PROVIDER_META[acc.provider];
          return (
            <div key={acc._id} className="flex items-center gap-2 text-sm">
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
              <span className="text-ash-300">{acc.handle}</span>
              <span className="text-[10px] font-mono text-ash-700 ml-auto">{meta.glyph}</span>
            </div>
          );
        })}
      </div>

      {canManage && (
        <form onSubmit={handleConnect} className="space-y-2 pt-3 border-t border-white/5">
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            className="w-full bg-ink-200 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-signal-amber/50"
          >
            <option value="twitter">X / Twitter</option>
            <option value="instagram">Instagram</option>
            <option value="linkedin">LinkedIn</option>
          </select>
          <input
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder="@handle"
            className="w-full bg-ink-200 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-signal-amber/50"
          />
          <button
            type="submit"
            disabled={connecting}
            className="w-full text-xs font-medium bg-white/5 hover:bg-white/10 rounded-lg py-1.5 transition disabled:opacity-50"
          >
            {connecting ? 'Connecting…' : '+ Connect (mock OAuth)'}
          </button>
        </form>
      )}
    </div>
  );
}
