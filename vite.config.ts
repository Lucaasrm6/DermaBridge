import {defineConfig, type Plugin} from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://zrhuallwkmmzzomzcelg.supabase.co'

// Restrict network access in production builds. Dev keeps HMR websockets working.
function contentSecurityPolicy(): Plugin {
  return {
    name: 'dermabridge-csp',
    apply: 'build',
    transformIndexHtml(html) {
      const policy = `connect-src 'self' blob: data: ${supabaseUrl}`
      return html.replace('<!-- csp -->', `<meta http-equiv="Content-Security-Policy" content="${policy}">`)
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), contentSecurityPolicy()],
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900,
  },
  server: {port: 3020},
  preview: {port: 3020},
})
