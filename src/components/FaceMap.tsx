import {useEffect, useRef, useState} from 'react'
import {Camera as Lens, Check, ImagePlus, RotateCcw, ScanFace} from 'lucide-react'
import Camera from './Camera'
import {ConfirmDialog} from './ConfirmDialog'
import {
  areas,
  combine,
  inspectFace,
  livePoseCheck,
  preloadLandmarker,
  release,
  type Sample,
  type Scan,
} from '../lib/faceScan'
import type {Entry, Profile} from '../lib/data'
import {BACK_EVENT} from '../navigation'

const titles = ['De frente', 'Vire para um lado', 'Agora, o outro lado']
const tips = [
  'Olhe para a câmera na altura dos olhos. Inclua a testa e o queixo.',
  'Vire o rosto cerca de 25° para qualquer lado, sem inclinar a cabeça.',
  'Vire cerca de 25° para o lado oposto. Mantenha a luz e a distância.',
]

export function Guided({
  profile,
  access,
  save,
  close,
}: {
  profile: Profile
  access: boolean
  save: (e: Entry) => void
  close: () => void
}) {
  const [photos, setPhotos] = useState<Sample[]>([])
  const [front, setFront] = useState<Entry>()
  const [showCamera, setShowCamera] = useState(false)
  const [file, setFile] = useState<File>()
  const [consent, setConsent] = useState(false)
  const [confirmExit, setConfirmExit] = useState(false)
  const [dragging, setDragging] = useState(false)
  const stepIndex = photos.length

  useEffect(() => {
    void preloadLandmarker()
    return () => release()
  }, [])

  useEffect(() => {
    function handleBack(e: Event) {
      e.preventDefault()
      e.stopImmediatePropagation()
      if (document.querySelector('.camera [aria-busy=true]')) return
      if (confirmExit) {
        setConfirmExit(false)
        return
      }
      if (showCamera) setShowCamera(false)
      else if (!stepIndex) close()
      else setConfirmExit(true)
    }
    window.addEventListener(BACK_EVENT, handleBack, true)
    return () => window.removeEventListener(BACK_EVENT, handleBack, true)
  }, [showCamera, stepIndex, confirmExit, close])

  if (showCamera) {
    return (
      <Camera
        sideView={stepIndex > 0}
        goal={profile.goal === 3 ? 0 : profile.goal}
        initial={file}
        access={access}
        close={() => setShowCamera(false)}
        guideStep={titles[stepIndex]}
        instruction={tips[stepIndex]}
        liveCheck={canvas => livePoseCheck(canvas, photos)}
        inspect={canvas => inspectFace(canvas, photos)}
        save={(entry, sample) => {
          if (!sample) return
          if (!stepIndex) setFront(entry)
          if (stepIndex === 2 && front) {
            save({...front, scan: combine([...photos, sample])})
            return
          }
          setPhotos([...photos, sample])
          setFile(undefined)
          setShowCamera(false)
          window.scrollTo(0, 0)
        }}
      />
    )
  }

  return (
    <div className="guideViewport">
      <article className="card guideStart">
        <div className="between">
          <span className="badge info">Mapa facial 3D</span>
          <button
            type="button"
            className="link"
            onClick={() => {
              if (!stepIndex) close()
              else setConfirmExit(true)
            }}
          >
            Sair
          </button>
        </div>

        <div className="steps3">
          {titles.map((s, j) => (
            <div key={s} aria-current={stepIndex === j ? 'step' : undefined}>
              {stepIndex > j ? (
                <Check size={28} />
              ) : (
                <ScanFace size={32} style={{transform: `perspective(60px) rotateY(${[0, 32, -32][j]}deg)`}} />
              )}
              <b>{j + 1}</b>
              <small>{['Frente', 'Lado A', 'Lado B'][j]}</small>
            </div>
          ))}
        </div>

        <span className="eyebrow">Foto {stepIndex + 1} de 3</span>
        <h1 aria-live="polite">{titles[stepIndex]}</h1>
        <p>{tips[stepIndex]}</p>

        {stepIndex === 0 ? (
          <div className="guideConsentBox">
            <p>
              Use luz natural uniforme, rosto relaxado e sem filtros. Retire óculos e afaste os cabelos. Use apenas
              fotos suas, da mesma sessão.
            </p>
            <label className="option">
              <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />
              <span>
                Aceito criar uma malha do meu rosto e guardar a foto frontal, a malha e os resultados neste aparelho,
                sem senha.
              </span>
            </label>
            <small className="mutedNote">
              As laterais são descartadas. A malha não vai para o treino coletivo. Apague o registro em Evolução.
              Análise cosmética experimental, sem diagnóstico.
            </small>
          </div>
        ) : (
          <p className="mutedNote">Use a mesma câmera e a mesma orientação. Mantenha os dois olhos abertos e visíveis.</p>
        )}

        <div className="guideActions">
          <button
            type="button"
            className="primary"
            disabled={!consent}
            onClick={() => {
              setFile(undefined)
              setShowCamera(true)
            }}
          >
            <Lens size={20} /> Abrir câmera
          </button>

          <label
            className={`dropPick${dragging ? ' isDragging' : ''}`}
            aria-disabled={!consent}
            onDragOver={e => {
              if (!consent) return
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={e => {
              e.preventDefault()
              setDragging(false)
              if (!consent) return
              const picked = e.dataTransfer.files?.[0]
              if (picked) {
                setFile(picked)
                setShowCamera(true)
              }
            }}
          >
            <ImagePlus size={19} />
            <span>Escolher ou arrastar imagem</span>
            <input
              type="file"
              disabled={!consent}
              accept="image/*"
              onChange={e => {
                const picked = e.target.files?.[0]
                if (picked) {
                  setFile(picked)
                  setShowCamera(true)
                }
              }}
            />
          </label>
        </div>

        {stepIndex > 0 && (
          <button
            type="button"
            className="link"
            onClick={() => {
              setPhotos(photos.slice(0, -1))
              if (stepIndex === 1) setFront(undefined)
            }}
          >
            <RotateCcw size={16} /> Refazer foto anterior
          </button>
        )}

        <ConfirmDialog
          options={
            confirmExit
              ? {
                  title: 'Descartar capturas?',
                  message: 'As fotos já capturadas nesta sessão do mapa facial serão perdidas.',
                  confirmLabel: 'Descartar e sair',
                  danger: true,
                }
              : null
          }
          onConfirm={() => {
            setConfirmExit(false)
            close()
          }}
          onCancel={() => setConfirmExit(false)}
        />
      </article>
    </div>
  )
}

function Mesh({scan}: {scan: Scan}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dragStartRef = useRef<{x: number; angle: number} | null>(null)
  const [angle, setAngle] = useState(0)

  useEffect(() => {
    let active = true
    void import('@mediapipe/tasks-vision').then(({FaceLandmarker}) => {
      if (!active || !canvasRef.current) return
      const ctx = canvasRef.current.getContext('2d')!
      const rad = (angle * Math.PI) / 180
      const pts = scan.points.map(([x, y, z]) => [
        x * Math.cos(rad) + z * Math.sin(rad),
        y,
        z * Math.cos(rad) - x * Math.sin(rad),
      ])
      const ys = pts.map(p => p[1])
      const lo = Math.min(...ys)
      const hi = Math.max(...ys)
      const scale = 510 / (hi - lo)
      const edges = FaceLandmarker.FACE_LANDMARKS_TESSELATION
      const triangles: {vs: number[][]; z: number}[] = []
      for (let i = 0; i + 2 < edges.length; i += 3) {
        const vs = [pts[edges[i].start], pts[edges[i].end], pts[edges[i + 1].end]]
        triangles.push({vs, z: vs.reduce((s, v) => s + v[2], 0) / 3})
      }
      ctx.clearRect(0, 0, 640, 560)
      ctx.lineWidth = 1.15
      ctx.strokeStyle = '#3786bc'
      for (const {vs, z} of triangles.sort((a, b) => b.z - a.z)) {
        ctx.beginPath()
        for (const [x, y] of vs) ctx.lineTo(320 + x * scale, 25 + (y - lo) * scale)
        ctx.closePath()
        ctx.fillStyle = `hsl(202 80% ${Math.min(96, Math.max(63, 90 - z * 47))}%)`
        ctx.fill()
        ctx.stroke()
      }
    })
    return () => {
      active = false
    }
  }, [scan, angle])

  return (
    <div className="mesh">
      <canvas
        width="640"
        height="560"
        ref={canvasRef}
        aria-label="Malha facial aproximada com 468 vértices. Arraste para girar."
        onPointerDown={e => {
          dragStartRef.current = {x: e.clientX, angle}
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={e => {
          if (!dragStartRef.current) return
          const delta = Math.round((e.clientX - dragStartRef.current.x) * 0.45)
          setAngle(Math.max(-55, Math.min(55, dragStartRef.current.angle + delta)))
        }}
        onPointerUp={() => {
          dragStartRef.current = null
        }}
        onPointerCancel={() => {
          dragStartRef.current = null
        }}
      />
      <p className="meshHint">Arraste a malha ou use os controles abaixo · {angle}°</p>
      <input
        type="range"
        aria-label="Girar rosto em graus"
        min="-55"
        max="55"
        value={angle}
        onChange={e => setAngle(+e.target.value)}
      />
      <div className="anglePresets">
        {[-35, 0, 35].map(preset => (
          <button
            type="button"
            key={preset}
            aria-pressed={angle === preset}
            onClick={() => setAngle(preset)}
          >
            {preset === 0 ? 'Frente (0°)' : `${preset > 0 ? '+' : ''}${preset}°`}
          </button>
        ))}
      </div>
    </div>
  )
}

export function care(scan: Scan, p: Profile) {
  const gentle = p.sensitive === 0 || p.skin === 1 || p.goal === 2
  const notes = [
    gentle
      ? 'Manhã · Use limpeza suave, hidratante sem fragrância e protetor solar.'
      : 'Manhã · Use limpeza suave, hidratante leve e protetor solar.',
    p.skin === 0 || p.skin === 2
      ? 'Noite · Remova o protetor sem esfregar e prefira hidratante não comedogênico.'
      : 'Noite · Remova o protetor com um limpador suave e hidrate após a lavagem.',
  ]
  if (p.goal === 1) {
    notes.push('Para o seu foco em manchas, priorize a proteção diária e siga a indicação de reaplicação do rótulo.')
  }
  if (gentle) notes.push('Introduza apenas um produto por vez e suspenda se houver irritação.')
  if (scan.regions.some(r => r.spots !== null && r.spots > 0)) {
    notes.push('Há pontos de contraste na foto. Evite espremer a pele ou intensificar a esfoliação por causa deles.')
  }
  if (scan.shadows.some(v => v !== null && v > 0)) {
    notes.push(
      'A região abaixo dos olhos apareceu mais escura. Evite esfregar a área e use ali apenas produtos indicados para o contorno dos olhos.',
    )
  }
  return notes
}

export function FaceReport({
  scan,
  profile,
  layout = 'stack',
}: {
  scan: Scan
  profile: Profile
  layout?: 'stack' | 'mesh' | 'details'
}) {
  const meshCard = (
    <section className="card faceReport">
      <span className="badge info">Mapa facial · Experimental</span>
      <h2>Seu rosto em 3D</h2>
      <Mesh scan={scan} />
      <p className="mutedNote">
        Malha aproximada de três fotos ({scan.angles.map(v => `${v}°`).join(', ')}). Profundidade relativa, sem
        medidas físicas.
      </p>
    </section>
  )

  const detailsCard = (
    <section className="card faceReport">
      <h2>Textura e aparência dos poros</h2>
      <div className="scanRegionGrid">
        {areas.map((name, i) => {
          const region = scan.regions[i]
          const detailPct = region.detail !== null ? Math.min(100, Math.round(region.detail * 10)) : 0
          return (
            <div className="scanRegionCard" key={name}>
              <div className="scanRegionHead">
                <b>{name}</b>
                <span className={region.spots === null ? 'badge muted' : 'badge info'}>
                  {region.spots === null ? 'Inconclusivo' : `${region.spots.toLocaleString('pt-BR')} pts/kpx`}
                </span>
              </div>
              <div className="scanRegionMetric">
                <small>Textura</small>
                <b>{region.detail?.toLocaleString('pt-BR') ?? '—'}</b>
              </div>
              <div className="metricBar">
                <i style={{width: `${detailPct}%`}} />
              </div>
            </div>
          )
        })}
      </div>
      <p className="mutedNote">
        Textura é a variação local de luz (0–255). Pontos escuros por mil pixels podem ser poros, pelos ou ruído. Não
        medem tamanho nem quantidade real de poros.
      </p>

      <h3>Sombras abaixo dos olhos</h3>
      <div className="shadowGrid">
        {scan.shadows.map((v, i) => (
          <div className="shadowCard" key={i}>
            <small>{i ? 'Lado direito' : 'Lado esquerdo'} da foto</small>
            <b>
              {v === null
                ? 'Inconclusivo'
                : v === 0
                  ? 'Mesma luminosidade'
                  : `${Math.abs(v).toLocaleString('pt-BR')}% ${v > 0 ? 'mais escura' : 'mais clara'}`}
            </b>
          </div>
        ))}
      </div>
      <p className="mutedNote">
        Comparação com a bochecha do mesmo lado. Luz, maquiagem e anatomia afetam o contraste.
      </p>

      <h3>Cuidados para seu perfil</h3>
      <div className="careBullets">
        {care(scan, profile).map(t => <p key={t}>{t}</p>)}
      </div>
    </section>
  )

  if (layout === 'mesh') return meshCard
  if (layout === 'details') return detailsCard
  return <>{meshCard}{detailsCard}</>
}
