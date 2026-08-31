import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'SchachDeutsch — Learn German through chess',
  description: 'Master German one chess move at a time with interactive lessons, pronunciation, and instant feedback.',
  openGraph: {
    title: 'SchachDeutsch — Learn German through chess',
    description: 'Ein Zug. Ein Wort. Learn German one chess move at a time.',
    images: ['/og.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SchachDeutsch — Learn German through chess',
    description: 'Ein Zug. Ein Wort. Learn German one chess move at a time.',
    images: ['/og.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
