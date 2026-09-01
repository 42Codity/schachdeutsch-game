import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'WortBlitz — German speed game',
  description: 'Build German fluency through quick vocabulary and grammar challenges for levels A1 to B2.',
  openGraph: { images: [] },
  twitter: { images: [] },
};

export default function BlitzLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
