const STYLES: Record<string, { dot: string; text: string; label: string }> = {
  draft: { dot: 'bg-ash-500', text: 'text-ash-300', label: 'Draft' },
  scheduled: { dot: 'bg-signal-amber', text: 'text-signal-amber', label: 'Scheduled' },
  queued: { dot: 'bg-signal-amber', text: 'text-signal-amber', label: 'Queued' },
  pending: { dot: 'bg-ash-500', text: 'text-ash-300', label: 'Pending' },
  publishing: { dot: 'bg-signal-violet', text: 'text-signal-violet', label: 'Publishing' },
  processing: { dot: 'bg-signal-violet', text: 'text-signal-violet', label: 'Processing' },
  published: { dot: 'bg-signal-teal', text: 'text-signal-teal', label: 'Published' },
  failed: { dot: 'bg-signal-coral', text: 'text-signal-coral', label: 'Failed' },
};

export default function StatusBadge({ status, animate = false }: { status: string; animate?: boolean }) {
  const style = STYLES[status] || STYLES.draft;
  const isLive = animate && (status === 'publishing' || status === 'processing' || status === 'queued' || status === 'scheduled');

  return (
    <span className={`inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide ${style.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${style.dot} ${isLive ? 'animate-pulse_dot' : ''}`} />
      {style.label}
    </span>
  );
}
