import {normalize} from './learn.ts'

// Browser port of AAINA (MIT). See public/AAINA-LICENSE.txt.
// Input is a cropped face. Model layout is documented in extract.py.

let cachedParams: Promise<Float64Array> | undefined

function loadParams() {
  return (cachedParams ??= fetch('/aaina.bin')
    .then(async res => {
      if (!res.ok) throw new Error('Não foi possível carregar o AAINA.')
      return new Float64Array(await res.arrayBuffer())
    })
    .catch(err => {
      cachedParams = undefined
      throw err
    }))
}

export function features(rgba: Uint8ClampedArray) {
  const channels: number[][] = [[], [], []]
  const gray: number[] = []
  const f: number[] = []

  for (let i = 0; i < rgba.length; i += 4) {
    for (let c = 0; c < 3; c++) channels[c].push(rgba[i + c] / 255)
    gray.push((0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]) / 255)
  }

  function pushStats(values: number[]) {
    const mean = values.reduce((a, b) => a + b, 0) / values.length
    const std = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length)
    f.push(mean, std)
  }

  channels.forEach(pushStats)
  for (const channel of channels) {
    const bins = Array<number>(8).fill(0)
    for (const v of channel) bins[Math.min(7, Math.floor(v * 8))] += 1 / 4096
    f.push(...bins)
  }

  const grad: number[] = []
  const variance: number[] = []
  const reflect = (x: number) => (x < 0 ? -x - 1 : x >= 64 ? 127 - x : x)

  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const n = y * 64 + x
      if (x < 63 && y < 63) {
        grad.push(Math.hypot(gray[n + 1] - gray[n], gray[n + 64] - gray[n]))
      }
      let sum = 0
      let sq = 0
      for (let j = -3; j <= 3; j++) {
        for (let i = -3; i <= 3; i++) {
          const v = gray[reflect(y + j) * 64 + reflect(x + i)]
          sum += v
          sq += v * v
        }
      }
      variance.push(sq / 49 - (sum / 49) ** 2)
    }
  }

  pushStats(grad)
  pushStats(variance)
  f.push(f[0] / (f[2] + 1e-7), f[0] / (f[4] + 1e-7), f[2] / (f[4] + 1e-7))
  return f
}

export function predict(f: number[], w: Float64Array) {
  if (w.length !== 18291 || f.length !== 37) throw new Error('Modelo local inválido.')
  const z = f.map((x, i) => (x - w[1 + i]) / w[38 + i])
  const kernel = Array.from({length: 467}, (_, n) => {
    let distSq = 0
    for (let i = 0; i < 37; i++) distSq += (z[i] - w[1012 + n * 37 + i]) ** 2
    return Math.exp(-w[0] * distSq)
  })
  const votes = [0, 0, 0]
  const offset = [0, 171, 324, 467]
  let k = 75
  for (let a = 0; a < 3; a++) {
    for (let b = a + 1; b < 3; b++) {
      let margin = w[k++]
      for (let i = offset[a]; i < offset[a + 1]; i++) margin += w[78 + (b - 1) * 467 + i] * kernel[i]
      for (let i = offset[b]; i < offset[b + 1]; i++) margin += w[78 + a * 467 + i] * kernel[i]
      votes[margin > 0 ? a : b]++
    }
  }
  return votes.indexOf(2)
}

export async function classify(
  source: HTMLCanvasElement,
  box: {originX: number; originY: number; width: number; height: number},
) {
  const {originX: x, originY: y, width: w, height: h} = box
  if (w < 90 || h < 90) throw new Error('Aproxime o rosto e tente novamente.')

  const crop = document.createElement('canvas')
  crop.width = crop.height = 64
  const ctx = crop.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  const sx = Math.max(0, x)
  const sy = Math.max(0, y)
  ctx.drawImage(source, sx, sy, Math.min(w, source.width - sx), Math.min(h, source.height - sy), 0, 0, 64, 64)

  const pixels = ctx.getImageData(0, 0, 64, 64).data
  const f = features(pixels)
  const params = await loadParams()
  const result = predict(f, params)

  const lum = (k: number) => 0.299 * pixels[k] + 0.587 * pixels[k + 1] + 0.114 * pixels[k + 2]
  const zones = [
    [32, 10],
    [32, 32],
    [15, 36],
    [49, 36],
    [32, 54],
  ].map(([zx, zy]) => {
    let light = 0
    let detail = 0
    let red = 0
    let count = 0
    for (let i = zy - 4; i <= zy + 4; i++) {
      for (let j = zx - 5; j <= zx + 5; j++) {
        const k = 4 * (i * 64 + j)
        const r = pixels[k]
        const g = pixels[k + 1]
        const b = pixels[k + 2]
        light += lum(k)
        detail += Math.hypot(lum(k) - lum(k - 4), lum(k) - lum(k - 256))
        red += r / Math.max(1, r + g + b)
        count++
      }
    }
    return [
      Math.round(light / count / 2.55),
      Math.min(100, Math.round((detail / count) * 3)),
      Math.round((100 * red) / count),
    ]
  })

  return {
    result,
    zones,
    vector: normalize(f, params),
    contrast: Math.round(f[30] * 255),
    tone: Math.round((f[0] - f[2]) * 255),
  }
}
