import type { Metadata, Viewport } from 'next';
import { Baloo_Da_2, Galada, Hind_Siliguri } from 'next/font/google';
import './globals.css';

const baloo = Baloo_Da_2({ subsets: ['bengali', 'latin'], weight: ['500', '600', '700', '800'], variable: '--f-baloo', display: 'swap' });
const galada = Galada({ subsets: ['bengali', 'latin'], weight: '400', variable: '--f-galada', display: 'swap' });
const hind = Hind_Siliguri({ subsets: ['bengali', 'latin'], weight: ['400', '500', '600', '700'], variable: '--f-hind', display: 'swap' });

export const metadata: Metadata = {
  title: 'এসএসসি ২০০৬ — ২০ বছর পূর্তি',
  description: 'এসএসসি ২০০৬ ব্যাচের ২০ বছর পূর্তি পুনর্মিলনী — হাজিরা খাতা, চাঁদা, বন্ধুদের খাতা আর স্মৃতির অ্যালবাম।',
  openGraph: {
    title: 'এসএসসি ২০০৬ — ২০ বছর পূর্তি',
    description: 'টিফিনের ঘণ্টা বাজতে আর বাকি… তুমি আসছো তো?',
    locale: 'bn_BD',
    type: 'website',
  },
};

export const viewport: Viewport = { themeColor: '#1B2A4A', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn" className={`${baloo.variable} ${galada.variable} ${hind.variable}`}>
      <body>{children}</body>
    </html>
  );
}
