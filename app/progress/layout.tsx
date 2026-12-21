import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Dein Fortschritt — SchachDeutsch',
  description: 'XP, Level, Lernserie, Abzeichen und Tagesaufgabe für alle fünf Spiele.',
};

export default function ProgressLayout({ children }: Readonly<{ children: React.ReactNode }>) { return children; }
