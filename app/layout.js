import './globals.css';
import BrandProvider from '@/components/BrandProvider';
import PwaSetup from '@/components/Install';
import { getBranding } from '@/lib/branding';

export const dynamic = 'force-dynamic'; // the website images come from the database

const description = 'Hisaab is an expenses management system: track daily expenses, income and loans, and see your balance till today.';
const title = 'Hisaab | Expenses Management System';

// Favicon and share image: the super admin's upload when there is one, otherwise the built-in images in /public
export async function generateMetadata() {
  const b = await getBranding();
  const share = b.share ? `/brand/share?v=${b.share}` : '/brand-default/share.png';
  const custom = b.favicon ? `/brand/favicon?v=${b.favicon}` : null;
  return {
    // Set NEXT_PUBLIC_SITE_URL (for example https://hisaab.example.com) in production so share links use your real address
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
    title: { default: title, template: '%s | Hisaab' },
    description,
    applicationName: 'Hisaab',
    appleWebApp: { capable: true, title: 'Hisaab', statusBarStyle: 'black-translucent' },
    icons: custom ? { icon: custom, apple: custom } : { icon: [{ url: '/brand-default/icon.svg', type: 'image/svg+xml' }, { url: '/favicon.ico', sizes: 'any' }], apple: '/brand-default/apple-icon.png' },
    openGraph: { type: 'website', siteName: 'Hisaab', title, description, images: [{ url: share, width: 1200, height: 630, alt: 'Hisaab' }] },
    twitter: { card: 'summary_large_image', title, description, images: [share] },
  };
}
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#2b2b2b' };

export default async function RootLayout({ children }) {
  const brand = await getBranding();
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "try{document.documentElement.dataset.theme=localStorage.getItem('theme')==='dark'?'dark':'light'}catch(e){}" }} />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" />
      </head>
      <body><BrandProvider brand={brand}>{children}</BrandProvider><PwaSetup /></body>
    </html>
  );
}