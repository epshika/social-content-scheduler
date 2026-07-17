'use client';

export interface TickerEvent {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'error';
}

const TONE_COLOR: Record<TickerEvent['tone'], string> = {
  info: '#F5A623',
  success: '#3DDC97',
  error: '#FF5C5C',
};

export default function DispatchTicker({ events }: { events: TickerEvent[] }) {
  const items = events.length > 0 ? events : [{ id: 'idle', text: 'Waiting for queue activity…', tone: 'info' as const }];
  // Duplicate the list so the CSS marquee loops seamlessly.
  const loop = [...items, ...items];

  return (
    <div className="fixed bottom-0 left-0 right-0 h-9 bg-ink-300 border-t border-white/5 overflow-hidden flex items-center z-40">
      <div className="flex items-center gap-2 px-4 border-r border-white/10 h-full shrink-0 bg-ink-300 z-10">
        <span className="w-1.5 h-1.5 rounded-full bg-signal-teal animate-pulse_dot" />
        <span className="font-mono text-[10px] uppercase tracking-widest text-ash-500">Live</span>
      </div>
      <div className="flex items-center whitespace-nowrap animate-ticker">
        {loop.map((ev, i) => (
          <span key={`${ev.id}-${i}`} className="inline-flex items-center gap-2 px-6 font-mono text-[11px]" style={{ color: TONE_COLOR[ev.tone] }}>
            <span className="opacity-50">›</span>
            {ev.text}
          </span>
        ))}
      </div>
    </div>
  );
}
