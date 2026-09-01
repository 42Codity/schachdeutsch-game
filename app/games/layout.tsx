import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'DeutschArcade — Five games to learn German',
  description: 'Play five different German-learning games for levels A1 to B2.',
  openGraph: { images: [] },
  twitter: { images: [] },
};

export default function GamesLayout({ children }: Readonly<{ children: React.ReactNode }>) { return children; }
