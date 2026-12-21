import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Fehlerheft — SchachDeutsch',
  description: 'Wiederhole die Fragen, bei denen du dich geirrt hast, in klugen Abständen.',
};

export default function FehlerheftLayout({ children }: Readonly<{ children: React.ReactNode }>) { return children; }
