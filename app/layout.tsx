import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Public_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { FirebaseProvider } from '@/components/FirebaseProvider';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
});

const publicSans = Public_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'PDN Projetos — Engenharia BIM & Portfólio B2B',
  description:
    'Hub de engenharia estrutural, instalações prediais (MEP) e compatibilização OpenBIM/IFC para escritórios de arquitetura, engenheiros e construtoras.',
  openGraph: {
    title: 'PDN Projetos — Engenharia BIM & Portfólio B2B',
    description:
      'Hub de engenharia estrutural, instalações prediais (MEP) e compatibilização OpenBIM/IFC para escritórios de arquitetura, engenheiros e construtoras.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PDN Projetos — Engenharia BIM & Portfólio B2B',
    description:
      'Hub de engenharia estrutural, instalações prediais (MEP) e compatibilização OpenBIM/IFC para escritórios de arquitetura, engenheiros e construtoras.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${plusJakarta.variable} ${publicSans.variable} ${jetbrainsMono.variable}`}
    >
      <body suppressHydrationWarning className="min-h-screen bg-[#F8FAFC] text-slate-900">
        <FirebaseProvider>{children}</FirebaseProvider>
      </body>
    </html>
  );
}
