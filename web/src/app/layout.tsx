import type { Metadata, Viewport } from 'next';
import { Header } from '@/components/Header';
import './globals.css';

export const metadata: Metadata = {
  title: 'Mini Morning Brief',
  description: 'A short, fact-only brief for the stocks on your watchlist.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Header />
        <main className="page">{children}</main>
        <footer className="footer">
          Figures are calculated from end-of-day sample data for fictional stocks. This is not
          investment advice.
        </footer>
      </body>
    </html>
  );
}
