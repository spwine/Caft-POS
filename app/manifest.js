export default function manifest() {
  return {
    name: 'CAFT POS',
    short_name: 'CAFT',
    start_url: '/admin',
    display: 'standalone',
    background_color: '#faf3e8',
    theme_color: '#3b2a20',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
