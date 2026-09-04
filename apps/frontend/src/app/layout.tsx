import type { Metadata } from 'next';
import { Montserrat } from 'next/font/google';
import './globals.css';
import { APP_NAME, APP_TAGLINE } from '@/constants/app';
import { ToasterProvider } from '@/providers/ToasterProvider';
import { TooltipProvider } from '@/components/ui/tooltip';
import { QueryProvider } from '@/providers/QueryProvider';
import { SocketProvider } from '@/providers/SocketProvider';

const montserrat = Montserrat({
  subsets: ['latin'],
  display: 'swap',
  style: ['normal', 'italic'],
  variable: '--font-montserrat',
});

export const metadata: Metadata = {
  title: APP_NAME,
  description: APP_TAGLINE,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${montserrat.className} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                if (localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (_) {}
            `,
          }}
        />
      </head>

      <body className="min-h-full flex flex-col">
        <QueryProvider>
          <SocketProvider>
            <ToasterProvider />
            <TooltipProvider>{children}</TooltipProvider>
          </SocketProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
