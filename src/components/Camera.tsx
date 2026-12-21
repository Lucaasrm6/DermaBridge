import {useState, useEffect, useRef, useCallback} from 'react'
import {X, SwitchCamera, ImagePlus, Sun, Volume2, VolumeX, Camera as Lens, LoaderCircle} from 'lucide-react'
import type {FaceDetector} from '@mediapipe/tasks-vision'
import {Mascot} from './Smile'
import type {Entry} from '../lib/data'
import type {Sample} from '../lib/faceScan'
import {classify} from '../lib/model'

let pendingDetector: Promise<FaceDetector> | undefined

function loadDetector() {
  return (pendingDetector ??= import('@mediapipe/tasks-vision')
    .then(async m =>
      m.FaceDetector.createFromOptions(await m.FilesetResolver.forVisionTasks('/wasm'), {
        baseOptions: {modelAssetPath: '/face.tflite'},
        minDetectionConfidence: 0.48,
      }),
    )
    .catch(err => {
      pendingDetector = undefined
      throw err
    }))
}

function checkFraming(model: FaceDetector, source: HTMLCanvasElement) {
  const faces = model.detect(source).detections
  const box = faces[0]?.boundingBox
  if (!box || faces.length !== 1) return 'Enquadre um rosto'
  if (
    Math.abs((box.originX + box.width / 2) / source.width - 0.5) > 0.14 ||
    Math.abs((box.originY + box.height / 2) / source.height - 0.5) > 0.16
  ) {
    return 'Centralize o rosto'
  }
  return box.width / source.width < 0.34 ? 'Aproxime o rosto' : 'Rosto centralizado'
}

function frameCanvas(src: HTMLVideoElement | HTMLImageElement, maxSize = 1024) {
  const live = src instanceof HTMLVideoElement
  let w = live ? src.videoWidth : src.naturalWidth
  let h = live ? src.videoHeight : src.naturalHeight
  let x = 0
  let y = 0
  if (live && src.clientWidth && src.clientHeight) {
    const ratio = src.clientWidth / src.clientHeight
    if (w / h > ratio) {
      x = (w - h * ratio) / 2
      w = h * ratio
    } else {
      y = (h - w / ratio) / 2
      h = w / ratio
    }
  }
  const scale = Math.min(1, maxSize / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  canvas.getContext('2d')!.drawImage(src, x, y, w, h, 0, 0, canvas.width, canvas.height)
  return canvas
}

function measureBrightness(canvas: HTMLCanvasElement) {
  const {width: w, height: h} = canvas
  const data = canvas.getContext('2d')!.getImageData(w * 0.2, h * 0.2, Math.max(1, w * 0.6), Math.max(1, h * 0.6)).data
  let sum = 0
  for (let i = 0; i < data.length; i += 4) {
    sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
  }
  return Math.round((4 * sum) / data.length)
}

const lightLabel = (n: number) =>
  n < 68 ? 'Ambiente escuro' : n > 206 ? 'Muita luz direta' : 'Iluminação ideal'

export function speak(text: string) {
  if (!window.speechSynthesis) return
  const msg = new SpeechSynthesisUtterance(text)
  msg.lang = 'pt-BR'
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(msg)
}

export default function Camera({
  sideView,
  inspect,
  guideStep,
  instruction,
  initial,
  goal,
  access,
  close,
  save,
  reference,
}: {
  sideView?: boolean
  inspect?: (canvas: HTMLCanvasElement) => Promise<Sample>
  guideStep?: string
  instruction?: string
  initial?: File
  reference?: string
  goal: number
  access: boolean
  close: () => void
  save: (entry: Entry, sample?: Sample) => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)
  const nativeRef = useRef<HTMLInputElement>(null)

  const area = goal === 3
  const [rear, setRear] = useState(area)
  const [voice, setVoice] = useState(access)
  const [photo, setPhoto] = useState('')
  const [error, setError] = useState('')
  const [failure, setFailure] = useState('')
  const [ready, setReady] = useState(false)
  const [retry, setRetry] = useState(0)
  const [lux, setLux] = useState(-1)
  const [faceStatus, setFaceStatus] = useState('Iniciando detector')
  const [busy, setBusy] = useState(false)
  const [importing, setImporting] = useState(!!initial)
  const [galleryOnly, setGalleryOnly] = useState(!!initial)
  const [ghost, setGhost] = useState(false)

  const capture = useCallback(
    (src: HTMLImageElement | HTMLVideoElement) => {
      if (src instanceof HTMLVideoElement && (src.readyState < 2 || src.videoWidth < 64 || src.videoHeight < 64)) {
        setError('Aguarde a câmera ficar pronta.')
        return
      }
      const pic = frameCanvas(src, inspect ? 1600 : 1024)
      setPhoto(pic.toDataURL('image/jpeg', inspect ? 0.94 : 0.8))
      setError('')
      setLux(measureBrightness(pic))
    },
    [inspect],
  )

  const handleUpload = useCallback(
    async (file?: File) => {
      if (!file) return
      const url = URL.createObjectURL(file)
      try {
        const img = new Image()
        img.src = url
        await img.decode()
        capture(img)
      } catch {
        setError('Use uma imagem válida, como JPEG ou PNG.')
      } finally {
        URL.revokeObjectURL(url)
      }
    },
    [capture],
  )

  useEffect(() => {
    if (initial) void handleUpload(initial).finally(() => setImporting(false))
  }, [initial, handleUpload])

  useEffect(() => {
    if (photo || importing || galleryOnly) return
    let stopped = false
    let stream: MediaStream | undefined
    let timer: number | undefined
    let model: FaceDetector | undefined
    const el = videoRef.current!

    setReady(false)
    setFailure('')
    setLux(-1)
    setFaceStatus('Iniciando detector')

    if (!area && !sideView) {
      loadDetector()
        .then(m => {
          model = m
        })
        .catch(() => {
          if (!stopped) setFaceStatus('Guia manual')
        })
    }

    async function openCamera() {
      if (!isSecureContext) {
        setFailure('A câmera ao vivo exige HTTPS ou localhost. Use a câmera do sistema ou a galeria.')
        return
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setFailure('Câmera ao vivo indisponível neste navegador.')
        return
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {facingMode: {ideal: rear ? 'environment' : 'user'}, width: {ideal: 1600}, height: {ideal: 1200}},
        })
        if (stopped) {
          stream.getTracks().forEach(t => t.stop())
          return
        }
        el.srcObject = stream
        await el.play()
        if (stopped) return
        let ticks = 0
        timer = window.setInterval(() => {
          if (el.readyState < 2 || el.videoWidth < 64 || el.videoHeight < 64) {
            setReady(false)
            if (++ticks > 18) {
              clearInterval(timer)
              stream?.getTracks().forEach(t => t.stop())
              setFailure('Sem imagem válida. Tente novamente ou use a galeria.')
            }
            return
          }
          ticks = 0
          setReady(true)
          const pic = frameCanvas(el, 320)
          setLux(measureBrightness(pic))
          if (model) {
            try {
              setFaceStatus(checkFraming(model, pic))
            } catch {
              model = undefined
              setFaceStatus('Guia manual')
            }
          }
        }, 500)
      } catch (e) {
        stream?.getTracks().forEach(t => t.stop())
        if (!stopped) {
          setFailure(
            (e as Error).name === 'NotAllowedError'
              ? 'Permissão negada. Libere a câmera nas configurações do aparelho e tente novamente.'
              : 'Não foi possível abrir a câmera. Feche outros apps ou use a câmera do sistema.',
          )
        }
      }
    }

    void openCamera()
    return () => {
      stopped = true
      clearInterval(timer)
      stream?.getTracks().forEach(t => t.stop())
      el.srcObject = null
    }
  }, [rear, photo, retry, importing, galleryOnly, area, sideView])

  const goodLight = lux >= 68 && lux <= 206
  const guide = photo
    ? 'Foto pronta. Confira antes de continuar.'
    : galleryOnly
      ? error || 'Abrindo imagem'
      : failure ||
        (lux < 0
          ? 'Preparando câmera'
          : lux < 68
            ? 'Ambiente escuro. Procure uma luz natural.'
            : lux > 206
              ? 'Muita luz direta. Vire um pouco o rosto.'
              : area
                ? 'Iluminação ideal. Centralize a área e clique para capturar.'
                : faceStatus === 'Rosto centralizado' || faceStatus === 'Guia manual'
                  ? 'Iluminação ideal. Mantenha o rosto no centro e clique para capturar.'
                  : `Iluminação ideal. ${faceStatus}`)

  useEffect(() => {
    if (voice) speak(!photo && !failure && instruction && goodLight ? instruction : guide)
    return () => window.speechSynthesis?.cancel()
  }, [voice, guide, instruction, photo, failure, goodLight])

  async function analyze() {
    setBusy(true)
    setError('')
    try {
      const img = new Image()
      img.src = photo
      await img.decode()
      const pic = frameCanvas(img, inspect ? 1600 : 1024)
      const brightnessValue = measureBrightness(pic)
      if (!area && (brightnessValue < 48 || brightnessValue > 218)) {
        throw new Error('Ajuste a iluminação e faça outra foto.')
      }
      const entry: Entry = {image: photo, goal, time: Date.now(), area, brightness: brightnessValue}
      const sample = await inspect?.(pic)
      if (!area && !sideView) {
        const model = await loadDetector().catch(() => {
          throw new Error('O detector facial não carregou. Reabra o app e tente novamente.')
        })
        const faces = model.detect(pic).detections
        const box = faces[0]?.boundingBox
        if (faces.length !== 1 || !box) {
          throw new Error('Use uma foto nítida com um único rosto visível, de frente.')
        }
        entry.analysis = await classify(pic, box)
      }
      save(entry, sample)
    } catch (e) {
      setError((e as Error).message || 'Tente novamente.')
      setBusy(false)
    }
  }

  return (
    <div className={photo ? 'camera preview' : 'camera'}>
      {importing && <p role="status">Abrindo imagem…</p>}
      {photo ? (
        <img src={photo} alt="Prévia da captura" />
      ) : (
        <video ref={videoRef} autoPlay playsInline muted style={{transform: rear ? '' : 'scaleX(-1)'}} />
      )}
      {!photo && reference && ghost && ready && (
        <img style={{opacity: 0.35, objectFit: 'cover', height: '100%'}} src={reference} alt="Referência" />
      )}
      {!galleryOnly && !importing && !photo && !failure && (
        <svg className="guide" viewBox="0 0 300 390">
          <g fill="none" stroke="white" strokeWidth="2" strokeDasharray="9 6">
            {area ? (
              <rect x="10" y="55" width="280" height="280" rx="24" />
            ) : (
              <ellipse cx="150" cy="195" rx="138" ry="184" />
            )}
          </g>
        </svg>
      )}
      <div className="top">
        <button aria-label="Fechar câmera" disabled={busy} onClick={close}>
          <X />
        </button>
        {area ? 'Pinta / Área específica' : guideStep || 'Rosto'}
        <button
          aria-label="Guia por voz"
          aria-pressed={voice}
          onClick={() => {
            if (!window.speechSynthesis) {
              setError('Voz indisponível neste navegador.')
              return
            }
            setVoice(!voice)
          }}
        >
          {voice ? <Volume2 /> : <VolumeX />}
        </button>
      </div>

      {galleryOnly && !importing && !photo && (
        <div className="fallback">
          <Mascot />
          <p role="alert">{error}</p>
          <button className="primary" onClick={() => galleryRef.current?.click()}>
            <ImagePlus />Escolher outra foto
          </button>
          <button onClick={close}>Voltar</button>
        </div>
      )}

      {failure && !photo && (
        <div className="fallback">
          <Mascot />
          <p role="status">{failure}</p>
          {error && <p role="alert">{error}</p>}
          <button className="primary" onClick={() => galleryRef.current?.click()}>
            <ImagePlus />Escolher da galeria
          </button>
          <button onClick={() => nativeRef.current?.click()}>
            <Lens />Câmera do sistema
          </button>
          <button onClick={() => setRetry(retry + 1)}>Tentar novamente</button>
          <button onClick={() => setRear(!rear)}>
            <SwitchCamera />Usar câmera {rear ? 'frontal' : 'traseira'}
          </button>
        </div>
      )}

      <div className="bottom" hidden={importing || ((galleryOnly || !!failure) && !photo)}>
        {error && <p role="alert">{error}</p>}
        {photo ? (
          <>
            <p>
              {instruction || (
                <>
                  {lightLabel(lux)} ·{' '}
                  {area ? 'Você poderá registrar sinais e medidas.' : 'Análise facial local com AAINA.'} Foto salva
                  somente neste aparelho.
                </>
              )}
            </p>
            <button className="primary" disabled={busy} aria-busy={busy} onClick={() => void analyze()}>
              {busy ? (
                <>
                  <LoaderCircle className="animate-spin" />Analisando…
                </>
              ) : area ? (
                'Registrar sinais'
              ) : inspect ? (
                'Verificar posição e luz'
              ) : (
                'Analisar esta foto'
              )}
            </button>
            <button
              disabled={busy}
              onClick={() => {
                setGalleryOnly(false)
                setPhoto('')
                setError('')
              }}
            >
              {galleryOnly ? 'Abrir câmera' : 'Tirar outra'}
            </button>
            <button disabled={busy} onClick={() => galleryRef.current?.click()}>
              Trocar foto
            </button>
          </>
        ) : (
          <>
            {reference && (
              <button onClick={() => setGhost(!ghost)}>
                {ghost ? 'Ocultar referência' : 'Sobrepor foto anterior'}
              </button>
            )}
            {!failure && (
              <div role="status">
                <Sun color={goodLight ? '#86efac' : '#fcd34d'} />
                {instruction && goodLight ? instruction : guide}
              </div>
            )}
            <div className="controls">
              <button onClick={() => galleryRef.current?.click()}>
                <ImagePlus />Galeria
              </button>
              <button
                className="shutter"
                disabled={!ready}
                aria-label="Capturar"
                onClick={() => capture(videoRef.current!)}
              />
              <button
                onClick={() => {
                  setReady(false)
                  setRear(!rear)
                }}
              >
                <SwitchCamera />{rear ? 'Frontal' : 'Traseira'}
              </button>
            </div>
          </>
        )}
      </div>

      <input
        type="file"
        hidden
        accept="image/*"
        ref={galleryRef}
        onChange={e => {
          void handleUpload(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <input
        type="file"
        hidden
        accept="image/*"
        capture={rear ? 'environment' : 'user'}
        ref={nativeRef}
        onChange={e => {
          void handleUpload(e.target.files?.[0])
          e.target.value = ''
        }}
      />
    </div>
  )
}
