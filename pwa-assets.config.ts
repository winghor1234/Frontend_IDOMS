import { defineConfig } from '@vite-pwa/assets-generator/config'

export default defineConfig({
  headLinkOptions: {
    preset: '2023',
  },
  preset: {
    transparent: {
      sizes: [64, 192, 512],
      favicons: [
        [48, 'favicon-48x48.png'],
        [32, 'favicon-32x32.png'],
        [16, 'favicon-16x16.png'],
      ],
    },
    maskable: {
      sizes: [512],
      padding: 0.3,
      resizeOptions: { background: '#0b6e5f' },
    },
    apple: {
      sizes: [180],
      resizeOptions: { background: '#0b6e5f' },
    },
  },
  images: ['public/icon.svg'],
})
