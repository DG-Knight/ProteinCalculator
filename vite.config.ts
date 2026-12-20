import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// การตั้งค่า Vite + Tailwind CSS v4 + Workbox PWA แบบรองรับทั้ง subpath และ root domain
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: null,
      manifestFilename: 'manifest.webmanifest',
      includeAssets: ['icons/favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        id: './',
        name: 'คำนวณโปรตีนต่อวัน — Smart Hybrid Protein',
        short_name: 'คำนวณโปรตีน',
        description:
          'คำนวณโปรตีนที่เหมาะกับร่างกาย บันทึกโปรตีนประจำวัน พร้อมคลังอาหารไทย ใช้งานออฟไลน์ได้ 100%',
        lang: 'th',
        dir: 'ltr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait-primary',
        theme_color: '#0F6B5D',
        background_color: '#F7F5F0',
        categories: ['health', 'fitness', 'lifestyle'],
        icons: [
          {
            src: './icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: './icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: './icons/icon-maskable-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: './icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        shortcuts: [
          {
            name: 'บันทึกโปรตีนวันนี้',
            short_name: 'บันทึก',
            url: './#tracker',
            icons: [{ src: './icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'คำนวณเป้าหมาย',
            short_name: 'คำนวณ',
            url: './#calculator',
            icons: [{ src: './icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'ไอเดียจัดมื้อ',
            short_name: 'จัดมื้อ',
            url: './#meals',
            icons: [{ src: './icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
        ],
      },
      workbox: {
        // จับเฉพาะไฟล์ bundle และฟอนต์ ส่วน manifest/icons/apple-touch-icon ถูก VitePWA precache ให้อัตโนมัติแล้วเพื่อไม่ให้ซ้ำ
        globPatterns: ['**/*.{js,css,html,woff2}'],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: false,
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    globals: true,
    css: false,
  },
});
