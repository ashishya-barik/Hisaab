import './globals.css';

const description = 'Hisaab is an expenses management system: track daily expenses, income and loans, and see your balance till today.';
export const metadata = {
  // Set NEXT_PUBLIC_SITE_URL (for example https://hisaab.example.com) in production so share links use your real address
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: { default: 'Hisaab | Expenses Management System', template: '%s | Hisaab' },
  description,
  applicationName: 'Hisaab',
  openGraph: { type: 'website', siteName: 'Hisaab', title: 'Hisaab | Expenses Management System', description },
  twitter: { card: 'summary_large_image', title: 'Hisaab | Expenses Management System', description },
};
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "try{document.documentElement.dataset.theme=localStorage.getItem('theme')==='dark'?'dark':'light'}catch(e){}" }} />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}