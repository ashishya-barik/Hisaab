// Web app manifest: this is what lets a browser offer "Install Hisaab"
export default function manifest() {
  return {
    name: 'Hisaab | Expenses Management System',
    short_name: 'Hisaab',
    description: 'Track daily expenses, income and loans, and see your balance till today.',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#141414',
    theme_color: '#2b2b2b',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}