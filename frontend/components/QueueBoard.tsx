import { Post, PostStatus } from '@/lib/types';
import PostCard from './PostCard';

const COLUMNS: { key: PostStatus; label: string }[] = [
  { key: 'draft', label: 'Draft' },
  { key: 'scheduled', label: 'Scheduled' },
  { key: 'publishing', label: 'Publishing' },
  { key: 'published', label: 'Published' },
  { key: 'failed', label: 'Failed' },
];

export default function QueueBoard({ posts, onSchedule, onDelete, canEdit }: {
  posts: Post[];
  onSchedule: (id: string) => void;
  onDelete: (id: string) => void;
  canEdit: boolean;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
      {COLUMNS.map((col) => {
        const items = posts.filter((p) => p.status === col.key);
        return (
          <div key={col.key} className="min-w-0">
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="font-display text-sm font-semibold text-ash-100">{col.label}</h3>
              <span className="font-mono text-xs text-ash-500">{items.length}</span>
            </div>
            <div className="space-y-3 min-h-[120px]">
              {items.length === 0 && (
                <div className="border border-dashed border-white/10 rounded-xl p-4 text-center text-xs text-ash-700 font-mono">
                  empty
                </div>
              )}
              {items.map((post) => (
                <PostCard key={post._id} post={post} onSchedule={onSchedule} onDelete={onDelete} canEdit={canEdit} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
