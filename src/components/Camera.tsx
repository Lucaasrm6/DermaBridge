import {useState, useEffect, useRef, useCallback} from 'react'
import {
  X, SwitchCamera, ImagePlus, Sun, Volume2, VolumeX,
  Camera as Lens, LoaderCircle, Sparkles, CheckCircle2, Upload,
} from 'lucide-react'
import type {FaceDetector} from '@mediapipe/tasks-vision'
import {Mascot} from './Smile'
import type {Entry} from '../lib/data'
import type {LivePose, Sample} from '../lib/faceScan'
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

function checkFraming(model: FaceDetector, source: HTMLCanvasElement): LivePose {
  const faces = model.detect(source).detections
  const box = faces[0]?.boundingBox
  if (!box || faces.length !== 1) return {ready: false, message: 'Enquadre um rosto'}
  if (
    Math.abs((box.originX + box.width / 2) / source.width - 0.5) > 0.14 ||
    Math.abs((box.originY + box.height / 2) / source.height - 0.5) > 0.16
  ) {
    return {ready: false, message: 'Centralize o rosto'}
  }
  if (box.width / source.width < 0.34) return {ready: false, message: 'Aproxime o rosto'}
  return {ready: true, message: 'Rosto centralizado'}
}

function drawFrame(
  src: HTMLVideoElement | HTMLImageElement,
  target?: HTMLCanvasElement,
  maxSize = 1024,
) {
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
  const canvas = target ?? document.createElement('canvas')
  const nextW = Math.max(1, Math.round(w * scale))
  const nextH = Math.max(1, Math.round(h * scale))
  if (canvas.width !== nextW) canvas.width = nextW
  if (canvas.height !== nextH) canvas.height = nextH
  canvas.getContext('2d', {willReadFrequently: true})!.drawImage(src, x, y, w, h, 0, 0, nextW, nextH)
  return canvas
}

function measureBrightness(canvas: HTMLCanvasElement) {
  const {width: w, height: h} = canvas
  const data = canvas
    .getContext('2d', {willReadFrequently: true})!
    .getImageData(w * 0.2, h * 0.2, Math.max(1, w * 0.6), Math.max(1, h * 0.6)).data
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

const AUTO_FRAMES = 4

export default function Camera({
  sideView,
  inspect,
  liveCheck,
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
  liveCheck?: (canvas: HTMLCanvasElement) => Promise<LivePose>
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
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const liveCheckRef = useRef(liveCheck)

  useEffect(() => {
    liveCheckRef.current = liveCheck
  }, [liveCheck])

  const area = goal === 3
  const [rear, setRear] = useState(area)
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  const [deviceIndex, setDeviceIndex] = useState(-1)
  const [dragging, setDragging] = useState(false)
  const [voice, setVoice] = useState(access)
  const [autoCapture, setAutoCapture] = useState(false)
  const [stability, setStability] = useState(0)
  const [flashing, setFlashing] = useState(false)
  const [photo, setPhoto] = useState('')
  const [error, setError] = useState('')
  const [failure, setFailure] = useState('')
  const [ready, setReady] = useState(false)
  const [retry, setRetry] = useState(0)
  const [lux, setLux] = useState(-1)
  const [poseState, setPoseState] = useState<LivePose>({ready: false, message: 'Iniciando detector'})
  const [busy, setBusy] = useState(false)
  const [importing, setImporting] = useState(!!initial)
  const [galleryOnly, setGalleryOnly] = useState(!!initial)
  const [ghost, setGhost] = useState(false)
  const [ghostOpacity, setGhostOpacity] = useState(38)

  const selectedDeviceId = deviceIndex >= 0 && devices[deviceIndex] ? devices[deviceIndex].deviceId : undefined

  const capture = useCallback(
    (src: HTMLImageElement | HTMLVideoElement) => {
      if (src instanceof HTMLVideoElement && (src.readyState < 2 || src.videoWidth < 64 || src.videoHeight < 64)) {
        setError('Aguarde a câmera ficar pronta.')
        return
      }
      if (src instanceof HTMLVideoElement) {
        setFlashing(true)
        window.setTimeout(() => setFlashing(false), 180)
      }
      const pic = drawFrame(src, undefined, inspect ? 1600 : 1024)
      setPhoto(pic.toDataURL('image/jpeg', inspect ? 0.94 : 0.82))
      setError('')
      setStability(0)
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
    let rafId = 0
    let timeoutId = 0
    let model: FaceDetector | undefined
    const el = videoRef.current!
    if (!previewCanvasRef.current) previewCanvasRef.current = document.createElement('canvas')
    const scratch = previewCanvasRef.current

    setReady(false)
    setFailure('')
    setLux(-1)
    setStability(0)
    setPoseState({ready: area, message: area ? 'Área livre' : 'Iniciando detector'})

    if (!area && !liveCheckRef.current && !sideView) {
      loadDetector()
        .then(m => {
          model = m
        })
        .catch(() => {
          if (!stopped) setPoseState({ready: true, message: 'Guia manual'})
        })
    }

    async function tick(ticks: number) {
      if (stopped) return
      if (el.readyState < 2 || el.videoWidth < 64 || el.videoHeight < 64) {
        setReady(false)
        if (ticks > 36) {
          stream?.getTracks().forEach(t => t.stop())
          setFailure('Sem imagem válida. Tente novamente ou use a galeria.')
          return
        }
        timeoutId = window.setTimeout(() => {
          rafId = requestAnimationFrame(() => void tick(ticks + 1))
        }, 240)
        return
      }

      setReady(true)
      const pic = drawFrame(el, scratch, liveCheckRef.current ? 480 : 320)
      const currentLux = measureBrightness(pic)
      setLux(currentLux)

      if (liveCheckRef.current) {
        try {
          const live = await liveCheckRef.current(pic)
          if (!stopped) setPoseState(live)
        } catch {
          if (!stopped) setPoseState({ready: true, message: 'Guia manual'})
        }
      } else if (model) {
        try {
          setPoseState(checkFraming(model, pic))
        } catch {
          model = undefined
          setPoseState({ready: true, message: 'Guia manual'})
        }
      } else if (area) {
        setPoseState({ready: true, message: 'Centralize na marcação'})
      }

      if (!stopped) {
        timeoutId = window.setTimeout(() => {
          rafId = requestAnimationFrame(() => void tick(0))
        }, 220)
      }
    }

    async function requestStream(): Promise<MediaStream> {
      const videoConstraints: MediaTrackConstraints = selectedDeviceId
        ? {deviceId: {exact: selectedDeviceId}, width: {ideal: 1600}, height: {ideal: 1200}}
        : {facingMode: {ideal: rear ? 'environment' : 'user'}, width: {ideal: 1600}, height: {ideal: 1200}}
      try {
        return await navigator.mediaDevices.getUserMedia({audio: false, video: videoConstraints})
      } catch (err) {
        const name = (err as Error).name
        if (name === 'OverconstrainedError' || name === 'NotFoundError') {
          return await navigator.mediaDevices.getUserMedia({audio: false, video: true})
        }
        throw err
      }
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
        stream = await requestStream()
        if (stopped) {
          stream.getTracks().forEach(t => t.stop())
          return
        }
        if (navigator.mediaDevices.enumerateDevices) {
          navigator.mediaDevices
            .enumerateDevices()
            .then(list => {
              if (!stopped) setDevices(list.filter(d => d.kind === 'videoinput'))
            })
            .catch(() => {})
        }
        el.srcObject = stream
        await el.play()
        if (stopped) return
        rafId = requestAnimationFrame(() => void tick(0))
      } catch (e) {
        stream?.getTracks().forEach(t => t.stop())
        if (!stopped) {
          setFailure(
            (e as Error).name === 'NotAllowedError'
              ? 'Permissão negada. Libere a câmera nas configurações do aparelho ou navegador e tente novamente.'
              : 'Não foi possível abrir a câmera. Feche outros apps ou arraste uma foto aqui.',
          )
        }
      }
    }

    void openCamera()
    return () => {
      stopped = true
      cancelAnimationFrame(rafId)
      clearTimeout(timeoutId)
      stream?.getTracks().forEach(t => t.stop())
      el.srcObject = null
    }
  }, [rear, selectedDeviceId, photo, retry, importing, galleryOnly, area, sideView])

  const goodLight = lux >= 68 && lux <= 206
  const aligned = ready && goodLight && poseState.ready

  useEffect(() => {
    if (!autoCapture || photo || !ready || failure || !aligned) {
      setStability(0)
      return
    }
    const id = window.setTimeout(() => {
      if (stability + 1 >= AUTO_FRAMES) {
        if (videoRef.current) capture(videoRef.current)
      } else {
        setStability(s => s + 1)
      }
    }, 280)
    return () => clearTimeout(id)
  }, [autoCapture, aligned, stability, photo, ready, failure, capture])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (photo || !ready || failure || importing || galleryOnly) return
      const active = document.activeElement
      if (active instanceof HTMLButtonElement || active instanceof HTMLInputElement) return
      if (event.code === 'Space' || event.code === 'Enter') {
        event.preventDefault()
        if (videoRef.current) capture(videoRef.current)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [photo, ready, failure, importing, galleryOnly, capture])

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
                ? 'Iluminação ideal. Centralize a área e capture.'
                : poseState.ready
                  ? `${poseState.message}. Mantenha firme e capture.`
                  : poseState.message)

  useEffect(() => {
    if (voice) speak(!photo && !failure && instruction && goodLight && poseState.ready ? instruction : guide)
    return () => window.speechSynthesis?.cancel()
  }, [voice, guide, instruction, photo, failure, goodLight, poseState.ready])

  async function analyze() {
    setBusy(true)
    setError('')
    try {
      const img = new Image()
      img.src = photo
      await img.decode()
      const pic = drawFrame(img, undefined, inspect ? 1600 : 1024)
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

  function switchCamera() {
    setReady(false)
    if (devices.length > 1) {
      setDeviceIndex(current => (current + 1) % devices.length)
      setRear(prev => !prev)
    } else {
      setRear(prev => !prev)
    }
  }

  const guideStroke = aligned ? '#34d399' : lux >= 0 && !goodLight ? '#fbbf24' : '#ffffff'

  return (
    <div
      className={`camera${photo ? ' preview' : ''}${dragging ? ' isDragging' : ''}`}
      onDragOver={e => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={e => {
        if (e.currentTarget === e.target) setDragging(false)
      }}
      onDrop={e => {
        e.preventDefault()
        setDragging(false)
        const file = e.dataTransfer.files?.[0]
        if (file) void handleUpload(file)
      }}
    >
      {flashing && <div className="cameraFlash" aria-hidden="true" />}

      <div className="cameraStage">
        {importing && <p className="camStatusBadge" role="status">Abrindo imagem…</p>}
        {photo ? (
          <img src={photo} alt="Prévia da captura" />
        ) : (
          <video ref={videoRef} autoPlay playsInline muted style={{transform: rear ? '' : 'scaleX(-1)'}} />
        )}
        {!photo && reference && ghost && ready && (
          <img
            className="ghostOverlay"
            style={{opacity: ghostOpacity / 100}}
            src={reference}
            alt="Referência"
          />
        )}
        {!galleryOnly && !importing && !photo && !failure && (
          <svg className={aligned ? 'guide aligned' : 'guide'} viewBox="0 0 300 390" aria-hidden="true">
            <g
              fill="none"
              stroke={guideStroke}
              strokeWidth={aligned ? '3.5' : '2.2'}
              strokeDasharray={aligned ? undefined : '9 6'}
            >
              {area ? (
                <rect x="10" y="55" width="280" height="280" rx="24" />
              ) : (
                <ellipse cx="150" cy="195" rx="138" ry="184" />
              )}
            </g>
          </svg>
        )}

        <div className="camTop">
          <button type="button" aria-label="Fechar câmera" disabled={busy} onClick={close}>
            <X size={20} />
          </button>
          <span className="camTitle">{area ? 'Pinta / Área específica' : guideStep || 'Rosto'}</span>
          <div className="camTopActions">
            {!photo && !failure && !area && (
              <button
                type="button"
                aria-label="Captura automática ao alinhar"
                aria-pressed={autoCapture}
                className={autoCapture ? 'autoBtn active' : 'autoBtn'}
                onClick={() => setAutoCapture(!autoCapture)}
              >
                <Sparkles size={16} />
                <span>Auto</span>
              </button>
            )}
            <button
              type="button"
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
              {voice ? <Volume2 size={19} /> : <VolumeX size={19} />}
            </button>
          </div>
        </div>

        {!photo && !failure && !galleryOnly && !importing && (
          <div className="hudChips" aria-hidden="true">
            <span className={lux < 0 ? 'chip' : goodLight ? 'chip ok' : 'chip warn'}>
              <Sun size={14} />
              {lux < 0 ? 'Medindo luz…' : `${lightLabel(lux)} (${lux})`}
            </span>
            {!area && (
              <span className={poseState.ready ? 'chip ok' : 'chip'}>
                <CheckCircle2 size={14} />
                {poseState.message}
              </span>
            )}
          </div>
        )}

        {dragging && (
          <div className="dropOverlay">
            <Upload size={36} />
            <b>Solte a foto para analisar</b>
          </div>
        )}

        {galleryOnly && !importing && !photo && (
          <div className="fallback">
            <Mascot />
            <p role="alert">{error}</p>
            <button type="button" className="primary" onClick={() => galleryRef.current?.click()}>
              <ImagePlus size={19} /> Escolher outra foto
            </button>
            <button type="button" onClick={close}>Voltar</button>
          </div>
        )}

        {failure && !photo && (
          <div className="fallback">
            <Mascot />
            <p role="status">{failure}</p>
            {error && <p role="alert">{error}</p>}
            <button type="button" className="primary" onClick={() => galleryRef.current?.click()}>
              <ImagePlus size={19} /> Escolher da galeria
            </button>
            <button type="button" onClick={() => nativeRef.current?.click()}>
              <Lens size={19} /> Câmera do sistema
            </button>
            <button type="button" onClick={() => setRetry(retry + 1)}>Tentar novamente</button>
            <button type="button" onClick={switchCamera}>
              <SwitchCamera size={18} /> Trocar câmera
            </button>
          </div>
        )}
      </div>

      <aside className="cameraPanel" hidden={importing || ((galleryOnly || !!failure) && !photo)}>
        <div className="panelHeaderDesktop">
          <b>{area ? 'Captura de pinta' : guideStep || 'Leitor facial ao vivo'}</b>
          <small>
            {photo
              ? 'Confira nitidez e luz antes de salvar.'
              : 'Use Espaço/Enter para capturar ou arraste uma foto do computador.'}
          </small>
        </div>

        {error && <p className="camError" role="alert">{error}</p>}

        {photo ? (
          <div className="previewActions">
            <p className="camHint">
              {instruction || (
                <>
                  {lightLabel(lux)} ·{' '}
                  {area ? 'Você poderá registrar sinais e medidas.' : 'Análise facial local com AAINA.'} Foto salva
                  somente neste aparelho.
                </>
              )}
            </p>
            <button type="button" className="primary" disabled={busy} aria-busy={busy} onClick={() => void analyze()}>
              {busy ? (
                <>
                  <LoaderCircle size={19} className="animate-spin" /> Analisando…
                </>
              ) : area ? (
                'Registrar sinais'
              ) : inspect ? (
                'Verificar posição e luz'
              ) : (
                'Analisar esta foto'
              )}
            </button>
            <div className="previewSecondary">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setGalleryOnly(false)
                  setPhoto('')
                  setError('')
                }}
              >
                {galleryOnly ? 'Abrir câmera' : 'Tirar outra'}
              </button>
              <button type="button" disabled={busy} onClick={() => galleryRef.current?.click()}>
                Trocar foto
              </button>
            </div>
          </div>
        ) : (
          <div className="liveActions">
            {reference && (
              <div className="ghostControls">
                <button type="button" onClick={() => setGhost(!ghost)}>
                  {ghost ? 'Ocultar referência' : 'Sobrepor foto anterior'}
                </button>
                {ghost && (
                  <label className="ghostSlider">
                    <span>Opacidade {ghostOpacity}%</span>
                    <input
                      type="range"
                      min={15}
                      max={75}
                      value={ghostOpacity}
                      onChange={e => setGhostOpacity(+e.target.value)}
                    />
                  </label>
                )}
              </div>
            )}

            {!failure && (
              <div className="camLiveStatus" role="status">
                <Sun size={18} color={goodLight ? '#86efac' : '#fcd34d'} />
                <span>
                  {autoCapture && aligned
                    ? `Mantendo posição… ${Math.min(100, Math.round(((stability + 1) / AUTO_FRAMES) * 100))}%`
                    : instruction && aligned
                      ? instruction
                      : guide}
                </span>
              </div>
            )}

            <div className="controls">
              <button type="button" onClick={() => galleryRef.current?.click()}>
                <ImagePlus size={20} />
                <span>Galeria</span>
              </button>
              <button
                type="button"
                className={aligned ? 'shutter aligned' : 'shutter'}
                disabled={!ready}
                aria-label="Capturar"
                onClick={() => capture(videoRef.current!)}
              >
                {autoCapture && stability > 0 && (
                  <span
                    className="autoRing"
                    style={{
                      background: `conic-gradient(#34d399 ${(stability / AUTO_FRAMES) * 360}deg, transparent 0)`,
                    }}
                  />
                )}
              </button>
              <button type="button" onClick={switchCamera}>
                <SwitchCamera size={20} />
                <span>{devices.length > 1 ? `Câm. ${((deviceIndex + 1) % devices.length) + 1}` : rear ? 'Frontal' : 'Traseira'}</span>
              </button>
            </div>
          </div>
        )}
      </aside>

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
