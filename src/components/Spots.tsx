import {useRef, useState} from 'react'
import {ArrowRight, ImagePlus, Plus, ScanLine, TriangleAlert} from 'lucide-react'
import type {Spot, Entry} from '../lib/data'

export const when = (e: Entry) => new Date(e.time).toLocaleDateString('pt-BR')

const clues = [
  'Surgiu recentemente',
  'Metades diferentes',
  'Bordas irregulares',
  'Várias cores',
  'Cresceu ou mudou',
  'Coça ou dói',
  'Sangramento ou ferida',
]

const silhouettePath =
  'M80 9 C56 9 56 31 66 44 L66 51 Q62 55 42 61 Q31 64 28 83 L19 130 L8 178 Q5 196 13 198 Q19 198 24 180 L39 139 L49 102 Q56 131 49 154 Q41 172 48 214 L56 253 Q51 271 63 318 L56 332 Q52 341 74 337 L77 320 L76 253 L80 199 L84 253 L83 320 L86 337 Q108 341 104 332 L97 318 Q109 271 104 253 L112 214 Q119 172 111 154 Q104 131 111 102 L121 139 L136 180 Q141 198 147 198 Q155 196 152 178 L141 130 L132 83 Q129 64 118 61 Q98 55 94 51 L94 44 C104 31 104 9 80 9Z'

export function SpotMap({
  list,
  select,
  start,
  side,
  turn,
  point,
  pin,
  name,
  setName,
}: {
  point: number[]
  pin: (value: number[]) => void
  name: string
  setName: (value: string) => void
  side: number
  turn: (side: number) => void
  list: Entry[]
  select: (i: number) => void
  start: (s: Spot, image?: File) => void
}) {
  const [dragging, setDragging] = useState(false)
  const spots = list.filter(
    (e, i) => e.spot && e.spot.side === side && list.findIndex(f => f.spot?.id === e.spot?.id) === i,
  )

  function capture(image?: File) {
    if (!point.length || !name.trim()) return
    start(
      {side, x: point[0], y: point[1], name: name.trim(), id: crypto.randomUUID(), alerts: [], note: ''},
      image,
    )
  }

  return (
    <div className="spotsStudio">
      <section className="card silhouetteCard">
        <div className="segment">
          {['Frente', 'Costas'].map((s, i) => (
            <button
              type="button"
              key={s}
              aria-pressed={i === side}
              onClick={() => {
                turn(i)
                pin([])
                setName('')
              }}
            >
              {s} · {new Set(list.filter(e => e.spot?.side === i).map(e => e.spot!.id)).size}
            </button>
          ))}
        </div>

        <p className="silhouetteHint">Toque na silhueta para posicionar uma nova marca ou abra um número salvo.</p>

        <div className="silhouetteWrap">
          <svg
            aria-label="Mapa do corpo"
            className="bodySvg"
            viewBox="0 0 160 345"
            onClick={e => {
              const box = e.currentTarget.getBoundingClientRect()
              pin([((e.clientX - box.left) * 160) / box.width, ((e.clientY - box.top) * 345) / box.height])
            }}
          >
            <line x1="80" y1="6" x2="80" y2="338" stroke="currentColor" strokeOpacity="0.1" strokeDasharray="3 5" />
            <path className="bodyFill" d={silhouettePath} />
            <path
              className="bodyDetails"
              d={
                side
                  ? 'M80 58V153 M53 76Q65 82 68 94 M107 76Q95 82 92 94 M52 172Q65 181 80 174Q95 181 108 172 M62 252h36'
                  : 'M51 67Q67 66 78 74 M109 67Q93 66 82 74 M80 141v4 M69 28h5 M86 28h5 M74 37Q80 41 86 37 M56 172q24 10 48 0'
              }
            />
            {spots.map((e, i) => {
              const hasAlert = e.spot!.alerts.length > 0 || (e.spot!.size || 0) > 6
              return (
                <g
                  key={e.time}
                  className="bodyPin"
                  transform={`translate(${e.spot!.x} ${e.spot!.y})`}
                  onClick={ev => {
                    ev.stopPropagation()
                    select(list.indexOf(e))
                  }}
                >
                  <circle r="13" fill={hasAlert ? '#c87212' : '#0666c5'} stroke="white" strokeWidth="2.5" />
                  <text fill="white" textAnchor="middle" y="4" fontSize="11" fontWeight="700">{i + 1}</text>
                </g>
              )
            })}
            {!!point.length && (
              <circle cx={point[0]} cy={point[1]} r="8.5" className="newPin" fill="#ea580c" stroke="white" strokeWidth="3" />
            )}
          </svg>
        </div>
      </section>

      <div className="spotsSidebar">
        <section className="card spotFormCard">
          <div className="between">
            <h2>Marcar nova pinta</h2>
            {point.length > 0 && (
              <button type="button" className="link compact" onClick={() => pin([])}>
                Limpar ponto
              </button>
            )}
          </div>
          <label className="fieldLabel">
            Nome do ponto
            <input
              maxLength={45}
              placeholder="Ex.: ombro esquerdo"
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </label>
          <button type="button" className="primary" disabled={point.length === 0 || !name.trim()} onClick={() => capture()}>
            <Plus size={19} /> Fotografar ponto
          </button>
          {point.length > 0 && name.trim() && (
            <label
              className={`dropPick${dragging ? ' isDragging' : ''}`}
              onDragOver={e => {
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={e => {
                e.preventDefault()
                setDragging(false)
                const file = e.dataTransfer.files?.[0]
                if (file) capture(file)
              }}
            >
              <ImagePlus size={18} />
              <span>Escolher ou arrastar da galeria</span>
              <input
                type="file"
                accept="image/*"
                onChange={e => {
                  const file = e.target.files?.[0]
                  if (file) capture(file)
                }}
              />
            </label>
          )}
          <details className="fineTune">
            <summary>Ajustar posição com controles</summary>
            {['Horizontal', 'Vertical'].map((t, i) => (
              <label key={t}>
                <span>{t} ({Math.round(point[i] ?? (i ? 130 : 80))})</span>
                <input
                  type="range"
                  min={1}
                  max={i ? 339 : 159}
                  value={point[i] ?? (i ? 130 : 80)}
                  onChange={e => {
                    const next = point.length ? [...point] : [80, 130]
                    next[i] = +e.target.value
                    pin(next)
                  }}
                />
              </label>
            ))}
          </details>
        </section>

        <section className="card">
          <h2>Meus pontos ({side ? 'Costas' : 'Frente'}) · {spots.length}</h2>
          {!spots.length && <p className="mutedNote">Ainda não há fotos salvas deste lado.</p>}
          <div className="spotList">
            {spots.map((e, i) => {
              const s = e.spot!
              const hasAlert = s.alerts.length > 0 || (s.size || 0) > 6
              const count = list.filter(r => r.spot?.id === s.id).length
              return (
                <button type="button" className="spotRow" key={e.time} onClick={() => select(list.indexOf(e))}>
                  <img src={e.image} alt="" />
                  <div className="spotRowInfo">
                    <b>{i + 1}. {s.name}</b>
                    <small>{when(e)} · {count} {count === 1 ? 'foto' : 'fotos'}{s.size ? ` · ${s.size} mm` : ''}</small>
                    {hasAlert && (
                      <span className="badge warn">
                        <TriangleAlert size={12} /> Revisar com médico
                      </span>
                    )}
                  </div>
                  <ArrowRight size={18} />
                </button>
              )
            })}
          </div>
          <p className="mutedNote">Se uma pinta mudar ou sangrar, procure um dermatologista. Não espere pela próxima foto.</p>
        </section>
      </div>
    </div>
  )
}

export function Observations({
  entry,
  save,
  cancel,
}: {
  entry: Entry
  save: (e: Entry) => void
  cancel: () => void
}) {
  const [spot, setSpot] = useState(entry.spot!)
  return (
    <div className="observationsGrid">
      <section className="card">
        <h2>{spot.name}</h2>
        <img className="samplePhoto" src={entry.image} alt="Foto da região" />
      </section>
      <section className="card">
        <h2>Características observadas</h2>
        <p>Marque o que você notou. Pode deixar em branco se não souber.</p>
        <div className="clueList">
          {clues.map(c => (
            <label className="option" key={c}>
              <input
                type="checkbox"
                checked={spot.alerts.includes(c)}
                onChange={e =>
                  setSpot({
                    ...spot,
                    alerts: e.target.checked ? [...spot.alerts, c] : spot.alerts.filter(x => x !== c),
                  })
                }
              />
              <span>{c}</span>
            </label>
          ))}
        </div>
        <label className="fieldLabel">
          Diâmetro medido com régua (mm, opcional)
          <input
            type="number"
            min=".1"
            max="200"
            step=".1"
            inputMode="decimal"
            value={spot.size ?? ''}
            onChange={e => setSpot({...spot, size: e.target.value ? +e.target.value : undefined})}
          />
        </label>
        <label className="fieldLabel">
          Observação pessoal
          <textarea
            rows={3}
            maxLength={250}
            value={spot.note}
            onChange={e => setSpot({...spot, note: e.target.value})}
          />
        </label>
        <button
          type="button"
          className="primary"
          disabled={spot.size !== undefined && (spot.size < 0.1 || spot.size > 200)}
          onClick={() => save({...entry, spot})}
        >
          Salvar acompanhamento
        </button>
        <button type="button" className="link" onClick={cancel}>Descartar foto</button>
      </section>
    </div>
  )
}

export function Changes({
  entry,
  all,
  repeat,
}: {
  entry: Entry
  all: Entry[]
  repeat: (s: Spot) => void
}) {
  const s = entry.spot!
  const history = all.filter(e => e.spot?.id === s.id && e.time <= entry.time)
  const [split, setSplit] = useState(50)
  const [base, setBase] = useState(history.length - 1)
  const draggingRef = useRef(false)
  const first = history[base] || entry
  const delta = first.spot?.size && s.size ? Number((s.size - first.spot.size).toFixed(1)) : null
  const alert = s.alerts.length > 0 || (s.size || 0) > 6 || (delta || 0) > 0

  function updateFromPointer(clientX: number, rect: DOMRect) {
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / Math.max(1, rect.width)) * 100))
    setSplit(Math.round(pct))
  }

  return (
    <>
      <section className="card">
        <div className="between">
          <div>
            <span className="eyebrow">{s.side ? 'Costas' : 'Frente'}</span>
            <h2>{s.name}</h2>
          </div>
          {alert && (
            <span className="badge warn">
              <TriangleAlert size={14} /> Atenção
            </span>
          )}
        </div>

        {history.length > 1 && (
          <label className="fieldLabel">
            Comparar com
            <select value={base} onChange={e => setBase(+e.target.value)}>
              {history.slice(1).map((e, i) => (
                <option key={e.time} value={i + 1}>
                  {new Date(e.time).toLocaleString('pt-BR')}
                </option>
              ))}
            </select>
          </label>
        )}

        <div
          className="compare"
          onPointerDown={e => {
            if (history.length <= 1) return
            draggingRef.current = true
            e.currentTarget.setPointerCapture(e.pointerId)
            updateFromPointer(e.clientX, e.currentTarget.getBoundingClientRect())
          }}
          onPointerMove={e => {
            if (!draggingRef.current) return
            updateFromPointer(e.clientX, e.currentTarget.getBoundingClientRect())
          }}
          onPointerUp={() => {
            draggingRef.current = false
          }}
          onPointerCancel={() => {
            draggingRef.current = false
          }}
        >
          <img src={entry.image} alt="Foto atual" draggable={false} />
          {history.length > 1 && (
            <>
              <img
                style={{clipPath: `inset(0 ${100 - split}% 0 0)`}}
                src={first.image}
                alt="Foto anterior"
                draggable={false}
              />
              <i className="compareDivider" style={{left: `${split}%`}} />
            </>
          )}
        </div>

        {history.length > 1 && (
          <>
            <input
              type="range"
              aria-label="Comparar antes e depois"
              value={split}
              onChange={e => setSplit(+e.target.value)}
            />
            <div className="between">
              <small><b>{when(first)}</b></small>
              <small><b>{when(entry)}</b></small>
            </div>
            <p className="mutedNote">Arraste sobre a foto ou deslize o controle. Distância e luz podem mudar a aparência.</p>
          </>
        )}

        <div className="spotMetaGrid">
          <div>
            <span>Diâmetro informado</span>
            <b>{s.size ? `${s.size} mm` : 'Sem medida'}</b>
          </div>
          {delta !== null && history.length > 1 && (
            <div>
              <span>Variação</span>
              <b>{delta > 0 ? `+${delta}` : delta} mm</b>
            </div>
          )}
        </div>
        <p>{s.alerts.join(' • ') || 'Sem sinais informados'}</p>
        {s.note && <p className="mutedNote">{s.note}</p>}
      </section>

      <section className={alert ? 'card calloutWarn' : 'card'}>
        <h2><TriangleAlert size={19} /> {alert ? 'Procure um dermatologista' : 'Continue observando'}</h2>
        <p>
          {alert ? 'Leve as fotos e as medidas à consulta. Não espere por outra captura. ' : ''}
          O registro não confirma nem exclui risco. Se houver mudança, ferida ou sangramento, procure avaliação médica.
        </p>
      </section>

      {history.length > 1 && (
        <section className="card">
          <details>
            <summary>Histórico do ponto · {history.length} fotos</summary>
            <div className="visitList">
              {history.map(e => (
                <div key={e.time} className="visit">
                  <img src={e.image} alt="" />
                  <div>
                    <b>{when(e)} · {e.spot?.size ? `${e.spot.size} mm` : 'Sem medida'}</b>
                    <p>{e.spot?.alerts.join(' · ')} {e.spot?.note}</p>
                  </div>
                </div>
              ))}
            </div>
          </details>
        </section>
      )}

      <button type="button" className="primary" onClick={() => repeat({...s, size: undefined, alerts: [], note: ''})}>
        <ScanLine size={19} /> Repetir foto deste ponto
      </button>
    </>
  )
}
