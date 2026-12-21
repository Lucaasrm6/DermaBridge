// Copies only the MediaPipe runtime files the app loads, straight from node_modules,
// so the WASM always matches the installed @mediapipe/tasks-vision version.
// FilesetResolver.forVisionTasks('/wasm') loads vision_wasm_internal.{js,wasm}
// (SIMD build). The *_module_internal and *_nosimd_internal variants are not used
// by the app and would only add ~15 MB each to the APK.
import {copyFileSync, mkdirSync, existsSync, rmSync} from 'node:fs'
import {createRequire} from 'node:module'
import {dirname, join} from 'node:path'

const require = createRequire(import.meta.url)
const entry = require.resolve('@mediapipe/tasks-vision')
const candidate = join(dirname(entry), 'wasm')
const source = existsSync(candidate)
  ? candidate
  : join(import.meta.dirname, '..', 'node_modules', '@mediapipe', 'tasks-vision', 'wasm')
const target = join(import.meta.dirname, '..', 'public', 'wasm')
const files = ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']

rmSync(target, {recursive: true, force: true})
mkdirSync(target, {recursive: true})
for (const file of files) {
  const from = join(source, file)
  if (!existsSync(from)) throw new Error(`MediaPipe file not found: ${from}`)
  copyFileSync(from, join(target, file))
}
console.log(`MediaPipe runtime copied to public/wasm (${files.length} files)`)
