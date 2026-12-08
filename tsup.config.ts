import { defineConfig } from 'tsup'
import { readFileSync, writeFileSync } from 'node:fs'

// 'use client' must be the first statement of the React entry so the
// component works in the Next.js App Router. We add it after bundling because
// esbuild drops module-level directives, and we do NOT want it on the core
// entry (that one has to stay usable from server code, e.g. isSakuraSeason()).
function addUseClient() {
  for (const file of ['dist/react.js', 'dist/react.cjs']) {
    const code = readFileSync(file, 'utf8')
    if (!code.startsWith("'use client'")) {
      writeFileSync(file, `'use client';\n${code}`)
    }
  }
}

export default defineConfig([
  {
    // npm build: ESM + CJS + types, two entry points sharing one chunk in ESM
    entry: { index: 'src/index.ts', react: 'src/react.tsx' },
    format: ['esm', 'cjs'],
    dts: true,
    treeshake: true,
    target: 'es2020',
    external: ['react'],
    onSuccess: async () => {
      addUseClient()
    },
  },
  {
    // <script> tag build: exposes window.SakuraRain and window.isSakuraSeason
    // tsup adds ".global" to IIFE files itself -> dist/sakura-rain.global.js
    entry: { 'sakura-rain': 'src/index.ts' },
    format: ['iife'],
    globalName: 'SakuraRainLib',
    minify: true,
    target: 'es2018',
    footer: {
      js: ';window.SakuraRain=SakuraRainLib.SakuraRain;window.isSakuraSeason=SakuraRainLib.isSakuraSeason;',
    },
  },
])
