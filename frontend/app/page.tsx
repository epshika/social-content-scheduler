'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiFetch, setTokens } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setTokens(data.accessToken, data.refreshToken);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none opacity-[0.07]"
        style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, #EDEFF5 1px, transparent 0)', backgroundSize: '28px 28px' }} />

      <div className="w-full max-w-sm relative">
        <div className="mb-10 text-center">
          <div className="inline-flex items-center gap-2 mb-6">
            <span className="w-2.5 h-2.5 rounded-full bg-signal-teal animate-pulse_dot" />
            <span className="font-mono text-xs tracking-widest text-ash-500 uppercase">Queue online</span>
          </div>
          <h1 className="font-display text-4xl font-semibold tracking-tight">Dispatch</h1>
          <p className="text-ash-500 mt-2 text-sm">Sign in to your content queue.</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-ink-100 border border-white/5 rounded-2xl p-7 shadow-panel space-y-4">
          {error && (
            <div className="text-signal-coral text-sm font-mono bg-signal-coral/10 border border-signal-coral/20 rounded-lg px-3 py-2">
              {error}
            </div>
          )}
          <div>
            <label className="block text-xs font-mono text-ash-500 mb-1.5 uppercase tracking-wide">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-ink-200 border border-white/10 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-signal-amber/50 focus:border-signal-amber/50"
              placeholder="you@studio.com"
            />
          </div>
          <div>
            <label className="block text-xs font-mono text-ash-500 mb-1.5 uppercase tracking-wide">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-ink-200 border border-white/10 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-signal-amber/50 focus:border-signal-amber/50"
              placeholder="••••••••"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-signal-amber text-ink-300 font-semibold rounded-lg py-2.5 text-sm hover:brightness-110 transition disabled:opacity-50"
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="text-center text-sm text-ash-500 mt-6">
          New here?{' '}
          <Link href="/signup" className="text-signal-amber hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}
