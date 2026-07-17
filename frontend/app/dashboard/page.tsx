'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, clearTokens, API_URL } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { Post, SocialAccount, Workspace } from '@/lib/types';
import QueueBoard from '@/components/QueueBoard';
import ComposeDrawer from '@/components/ComposeDrawer';
import AccountsPanel from '@/components/AccountsPanel';
import DispatchTicker, { TickerEvent } from '@/components/DispatchTicker';

export default function DashboardPage() {
  const router = useRouter();
  const [userName, setUserName] = useState<string>('');
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspace, setActiveWorkspace] = useState<Workspace | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [composeOpen, setComposeOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [ticker, setTicker] = useState<TickerEvent[]>([]);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [creatingWorkspace, setCreatingWorkspace] = useState(false);
  const [loading, setLoading] = useState(true);

  const canEdit = activeWorkspace ? ['owner', 'admin', 'member'].includes(activeWorkspace.role) : false;
  const canManageAccounts = activeWorkspace ? ['owner', 'admin'].includes(activeWorkspace.role) : false;

  const pushTicker = useCallback((text: string, tone: TickerEvent['tone']) => {
    setTicker((prev) => [{ id: `${Date.now()}-${Math.random()}`, text, tone }, ...prev].slice(0, 12));
  }, []);

  async function loadWorkspaceData(workspaceId: string) {
    const [postsRes, accountsRes] = await Promise.all([
      apiFetch(`/api/posts/${workspaceId}`),
      apiFetch(`/api/accounts/${workspaceId}`),
    ]);
    setPosts(postsRes.posts);
    setAccounts(accountsRes.accounts);
  }

  useEffect(() => {
    async function bootstrap() {
      try {
        const me = await apiFetch('/api/auth/me');
        setUserName(me.user.name);
        const wsRes = await apiFetch('/api/workspaces');
        setWorkspaces(wsRes.workspaces);
        if (wsRes.workspaces.length > 0) {
          setActiveWorkspace(wsRes.workspaces[0]);
        }
      } catch (err) {
        clearTokens();
        router.push('/');
      } finally {
        setLoading(false);
      }
    }
    bootstrap();
  }, [router]);

  useEffect(() => {
    if (!activeWorkspace) return;
    const workspaceId = activeWorkspace._id;
    loadWorkspaceData(workspaceId).catch(console.error);

    const socket = getSocket();
    socket.emit('workspace:join', workspaceId);

    function handleStatus(payload: any) {
      pushTicker(
        payload.status === 'failed'
          ? `Publish failed for post ${payload.postId?.slice(-6)} — ${payload.error || 'retrying'}`
          : `Post ${payload.postId?.slice(-6)} → ${payload.status}`,
        payload.status === 'failed' ? 'error' : payload.status === 'published' ? 'success' : 'info'
      );
      // Re-fetch the affected post's data to reflect target-level status changes.
      loadWorkspaceData(workspaceId).catch(console.error);
    }

    socket.on('post:status', handleStatus);
    return () => {
      socket.emit('workspace:leave', workspaceId);
      socket.off('post:status', handleStatus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeWorkspace?._id]);

  async function handleCreateWorkspace(e: React.FormEvent) {
    e.preventDefault();
    if (!newWorkspaceName.trim()) return;
    setCreatingWorkspace(true);
    try {
      const res = await apiFetch('/api/workspaces', {
        method: 'POST',
        body: JSON.stringify({ name: newWorkspaceName }),
      });
      const created = { ...res.workspace, role: 'owner' };
      setWorkspaces((prev) => [...prev, created]);
      setActiveWorkspace(created);
      setNewWorkspaceName('');
    } catch (err) {
      console.error(err);
    } finally {
      setCreatingWorkspace(false);
    }
  }

  async function handleUpload(file: File): Promise<string> {
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await apiFetch('/api/media/upload', { method: 'POST', body: form });
      return res.mediaUrl;
    } finally {
      setUploading(false);
    }
  }

  async function handleCreatePost(data: { content: string; mediaUrl: string | null; accountIds: string[]; scheduledFor: string }) {
    if (!activeWorkspace) return;
    await apiFetch(`/api/posts/${activeWorkspace._id}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    pushTicker('New draft added to the queue', 'info');
    await loadWorkspaceData(activeWorkspace._id);
  }

  async function handleSchedule(postId: string) {
    if (!activeWorkspace) return;
    await apiFetch(`/api/posts/${activeWorkspace._id}/${postId}/schedule`, { method: 'POST' });
    pushTicker(`Post ${postId.slice(-6)} scheduled`, 'info');
    await loadWorkspaceData(activeWorkspace._id);
  }

  async function handleDelete(postId: string) {
    if (!activeWorkspace) return;
    await apiFetch(`/api/posts/${activeWorkspace._id}/${postId}`, { method: 'DELETE' });
    await loadWorkspaceData(activeWorkspace._id);
  }

  async function handleConnectAccount(provider: string, handle: string) {
    if (!activeWorkspace) return;
    await apiFetch(`/api/accounts/${activeWorkspace._id}/connect`, {
      method: 'POST',
      body: JSON.stringify({ provider, handle }),
    });
    pushTicker(`Connected ${handle} (${provider})`, 'success');
    await loadWorkspaceData(activeWorkspace._id);
  }

  function handleLogout() {
    clearTokens();
    router.push('/');
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-ash-500 font-mono text-sm">
        Loading queue…
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-14">
      <div className="flex">
        {/* Sidebar */}
        <aside className="w-64 shrink-0 h-screen sticky top-0 border-r border-white/5 bg-ink-100/60 p-5 flex flex-col">
          <div className="flex items-center gap-2 mb-8">
            <span className="w-2 h-2 rounded-full bg-signal-teal animate-pulse_dot" />
            <h1 className="font-display font-semibold text-lg tracking-tight">Dispatch</h1>
          </div>

          <div className="mb-6">
            <h4 className="font-mono text-[11px] uppercase tracking-wide text-ash-500 mb-2">Workspace</h4>
            <div className="space-y-1">
              {workspaces.map((ws) => (
                <button
                  key={ws._id}
                  onClick={() => setActiveWorkspace(ws)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition ${
                    activeWorkspace?._id === ws._id ? 'bg-signal-amber/10 text-signal-amber' : 'text-ash-300 hover:bg-white/5'
                  }`}
                >
                  {ws.name}
                  <span className="block text-[10px] font-mono text-ash-700 uppercase">{ws.role}</span>
                </button>
              ))}
            </div>
            <form onSubmit={handleCreateWorkspace} className="mt-2 flex gap-1.5">
              <input
                value={newWorkspaceName}
                onChange={(e) => setNewWorkspaceName(e.target.value)}
                placeholder="New workspace"
                className="flex-1 bg-ink-200 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-signal-amber/50"
              />
              <button
                type="submit"
                disabled={creatingWorkspace}
                className="px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs disabled:opacity-50"
              >
                +
              </button>
            </form>
          </div>

          {activeWorkspace && (
            <div className="mb-6">
              <AccountsPanel accounts={accounts} canManage={canManageAccounts} onConnect={handleConnectAccount} />
            </div>
          )}

          <div className="mt-auto pt-4 border-t border-white/5">
            <p className="text-xs text-ash-500 mb-2">Signed in as {userName}</p>
            <button onClick={handleLogout} className="text-xs text-ash-700 hover:text-signal-coral">
              Sign out
            </button>
          </div>
        </aside>

        {/* Main */}
        <main className="flex-1 p-8">
          {!activeWorkspace ? (
            <div className="max-w-md mx-auto mt-24 text-center">
              <h2 className="font-display text-2xl font-semibold mb-2">Create your first workspace</h2>
              <p className="text-ash-500 text-sm mb-6">Workspaces keep each team&apos;s accounts, posts, and members separate.</p>
              <form onSubmit={handleCreateWorkspace} className="flex gap-2">
                <input
                  value={newWorkspaceName}
                  onChange={(e) => setNewWorkspaceName(e.target.value)}
                  placeholder="e.g. Marketing team"
                  className="flex-1 bg-ink-100 border border-white/10 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-signal-amber/50"
                />
                <button type="submit" className="bg-signal-amber text-ink-300 font-semibold rounded-lg px-4 text-sm">
                  Create
                </button>
              </form>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="font-display text-2xl font-semibold tracking-tight">{activeWorkspace.name}</h2>
                  <p className="text-ash-500 text-sm mt-1">Queue board — drafts move right as the worker processes them.</p>
                </div>
                {canEdit && (
                  <button
                    onClick={() => setComposeOpen(true)}
                    className="bg-signal-amber text-ink-300 font-semibold rounded-lg px-4 py-2.5 text-sm hover:brightness-110 transition"
                  >
                    + New dispatch
                  </button>
                )}
              </div>

              <QueueBoard posts={posts} onSchedule={handleSchedule} onDelete={handleDelete} canEdit={canEdit} />
            </>
          )}
        </main>
      </div>

      <ComposeDrawer
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        accounts={accounts}
        onSubmit={handleCreatePost}
        uploading={uploading}
        onUpload={handleUpload}
      />

      <DispatchTicker events={ticker} />
    </div>
  );
}
