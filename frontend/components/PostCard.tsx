import { format } from 'date-fns';
import { Post, SocialAccount } from '@/lib/types';
import { PROVIDER_META } from '@/lib/providers';
import StatusBadge from './StatusBadge';

export default function PostCard({ post, onSchedule, onDelete, canEdit }: {
  post: Post;
  onSchedule: (id: string) => void;
  onDelete: (id: string) => void;
  canEdit: boolean;
}) {
  return (
    <div className="bg-ink-100 border border-white/5 rounded-xl p-4 hover:border-white/10 transition group">
      <div className="flex items-start justify-between gap-2 mb-2.5">
        <StatusBadge status={post.status} animate />
        <span className="font-mono text-[11px] text-ash-500">{format(new Date(post.scheduledFor), 'MMM d, HH:mm')}</span>
      </div>

      <p className="text-sm text-ash-100 leading-snug line-clamp-4 mb-3">{post.content}</p>

      {post.mediaUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`${process.env.NEXT_PUBLIC_API_URL}${post.mediaUrl}`} alt="attachment" className="rounded-lg mb-3 max-h-32 object-cover w-full" />
      )}

      <div className="flex items-center gap-1.5 flex-wrap mb-3">
        {post.targets.map((t, i) => {
          const account = t.account as SocialAccount;
          const meta = PROVIDER_META[account?.provider] || PROVIDER_META.twitter;
          return (
            <span
              key={i}
              title={`${account?.handle || ''} — ${t.status}`}
              className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded border"
              style={{ borderColor: `${meta.color}40`, color: meta.color }}
            >
              {meta.glyph}
              {t.attempts > 0 && <span className="opacity-60">·{t.attempts}</span>}
            </span>
          );
        })}
      </div>

      {canEdit && post.status === 'draft' && (
        <div className="flex gap-2 pt-2 border-t border-white/5 opacity-0 group-hover:opacity-100 transition">
          <button
            onClick={() => onSchedule(post._id)}
            className="text-xs font-medium text-signal-amber hover:underline"
          >
            Schedule →
          </button>
          <button onClick={() => onDelete(post._id)} className="text-xs font-medium text-ash-500 hover:text-signal-coral">
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
