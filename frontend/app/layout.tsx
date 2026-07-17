import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Dispatch — Social Content Scheduler',
  description: 'Compose, schedule, and track social content publish jobs in real time.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-body bg-ink-200 min-h-screen">{children}</body>
    </html>
  );
}
