'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiFetch, setTokens } from '@/lib/api';

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await apiFetch('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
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
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="mb-10 text-center">
          <h1 className="font-display text-4xl font-semibold tracking-tight">Dispatch</h1>
          <p className="text-ash-500 mt-2 text-sm">Set up your workspace queue.</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-ink-100 border border-white/5 rounded-2xl p-7 shadow-panel space-y-4">
          {error && (
            <div className="text-signal-coral text-sm font-mono bg-signal-coral/10 border border-signal-coral/20 rounded-lg px-3 py-2">
              {error}
            </div>
          )}
          <div>
            <label className="block text-xs font-mono text-ash-500 mb-1.5 uppercase tracking-wide">Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-ink-200 border border-white/10 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-signal-amber/50"
              placeholder="Deepshika M"
            />
          </div>
          <div>
            <label className="block text-xs font-mono text-ash-500 mb-1.5 uppercase tracking-wide">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-ink-200 border border-white/10 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-signal-amber/50"
              placeholder="you@studio.com"
            />
          </div>
          <div>
            <label className="block text-xs font-mono text-ash-500 mb-1.5 uppercase tracking-wide">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-ink-200 border border-white/10 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-signal-amber/50"
              placeholder="At least 8 characters"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-signal-amber text-ink-300 font-semibold rounded-lg py-2.5 text-sm hover:brightness-110 transition disabled:opacity-50"
          >
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="text-center text-sm text-ash-500 mt-6">
          Already have an account?{' '}
          <Link href="/" className="text-signal-amber hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
