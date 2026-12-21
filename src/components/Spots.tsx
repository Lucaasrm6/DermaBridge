import {useState} from 'react'
import {ArrowRight, Plus, ScanLine, TriangleAlert} from 'lucide-react'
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
    <>
      <div className="segment">
        {['Frente', 'Costas'].map((s, i) => (
          <button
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
      <section className="mapPanel">
        <div>
          <h2>Marque uma pinta</h2>
          <p>Toque na silhueta para marcar. Selecione um número para rever as fotos.</p>
          {point.length > 0 && (
            <div className="between pinStatus">
              <span role="status">Ponto marcado</span>
              <button className="link" onClick={() => pin([])}>Desfazer</button>
            </div>
          )}
          <label>
            Nome do ponto
            <input
              maxLength={45}
              placeholder="Ex. ombro esquerdo"
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </label>
          <button className="primary" disabled={point.length === 0 || !name.trim()} onClick={() => capture()}>
            <Plus />Fotografar
          </button>
          {point.length > 0 && name.trim() && (
            <label className="pick">
              Escolher da galeria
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
          <details>
            <summary>Posicionar com controles</summary>
            {['Horizontal', 'Vertical'].map((t, i) => (
              <label key={t}>
                {t}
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
        </div>
        <svg
          aria-label="Mapa do corpo"
          viewBox="0 0 160 345"
          onClick={e => {
            const box = e.currentTarget.getBoundingClientRect()
            pin([((e.clientX - box.left) * 160) / box.width, ((e.clientY - box.top) * 345) / box.height])
          }}
        >
          <path fill="#c1e1f7" stroke="#8abddd" d={silhouettePath} />
          <path
            fill="none"
            stroke="#9bc7df"
            d={
              side
                ? 'M80 58V153 M53 76Q65 82 68 94 M107 76Q95 82 92 94 M52 172Q65 181 80 174Q95 181 108 172'
                : 'M51 67Q67 66 78 74 M109 67Q93 66 82 74 M80 141v4 M69 28h5 M86 28h5 M74 37Q80 41 86 37'
            }
          />
          {spots.map((e, i) => (
            <g
              key={e.time}
              transform={`translate(${e.spot!.x} ${e.spot!.y})`}
              onClick={ev => {
                ev.stopPropagation()
                select(list.indexOf(e))
              }}
            >
              <circle r="14" fill="#075ebd" stroke="white" strokeWidth="2" />
              <text fill="white" textAnchor="middle" y="4" fontSize="12">{i + 1}</text>
            </g>
          ))}
          {!!point.length && (
            <circle cx={point[0]} cy={point[1]} r="8" className="newPin" fill="#e55b27" stroke="white" strokeWidth="3" />
          )}
        </svg>
      </section>
      <h2>Meus pontos · {spots.length}</h2>
      {!spots.length && <p>Ainda não há fotos deste lado.</p>}
      {spots.map((e, i) => (
        <button className="row" key={e.time} onClick={() => select(list.indexOf(e))}>
          <img src={e.image} alt="" />
          <span>
            {i + 1}. {e.spot!.name}<br />
            {when(e)} · {list.filter(r => r.spot?.id === e.spot?.id).length} foto(s)
          </span>
          <ArrowRight />
        </button>
      ))}
      <p>Se uma pinta mudar ou sangrar, procure um dermatologista. Não espere pela próxima foto.</p>
    </>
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
    <>
      <section>
        <h2>{spot.name}</h2>
        <img className="sample" src={entry.image} alt="Foto da região" />
        <p>Marque o que você observou. Pode deixar em branco se não souber.</p>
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
            {c}
          </label>
        ))}
        <label>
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
        <label>
          Observação pessoal
          <textarea
            rows={2}
            maxLength={250}
            value={spot.note}
            onChange={e => setSpot({...spot, note: e.target.value})}
          />
        </label>
      </section>
      <button
        className="primary"
        disabled={spot.size !== undefined && (spot.size < 0.1 || spot.size > 200)}
        onClick={() => save({...entry, spot})}
      >
        Salvar acompanhamento
      </button>
      <button className="link" onClick={cancel}>Descartar foto</button>
    </>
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
  const first = history[base] || entry
  const delta = first.spot?.size && s.size ? Number((s.size - first.spot.size).toFixed(1)) : null
  const alert = s.alerts.length > 0 || (s.size || 0) > 6 || (delta || 0) > 0

  return (
    <>
      <section>
        <h2>{s.name} · {s.side ? 'Costas' : 'Frente'}</h2>
        {history.length > 1 && (
          <label>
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
        <div className="compare">
          <img src={entry.image} alt="Foto atual" />
          {history.length > 1 && (
            <>
              <img
                style={{clipPath: `inset(0 ${100 - split}% 0 0)`}}
                src={first.image}
                alt="Foto anterior"
              />
              <i style={{left: `${split}%`}} />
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
            <div className="flex justify-between">
              <b>{when(first)}</b>
              <b>{when(entry)}</b>
            </div>
            <p>Distância e luz podem mudar a aparência. A foto não determina o tamanho.</p>
          </>
        )}
        <p>
          Diâmetro informado · {s.size ? `${s.size} mm` : 'sem medida'}
          {delta !== null && history.length > 1 ? ` · variação ${delta > 0 ? '+' : ''}${delta} mm` : ''}
        </p>
        <p>{s.alerts.join(' • ') || 'Sem sinais informados'}</p>
        <p>{s.note}</p>
      </section>
      <section className={alert ? 'amarelo' : ''}>
        <h2><TriangleAlert />{alert ? 'Procure um dermatologista' : 'Continue observando'}</h2>
        <p>
          {alert ? 'Leve as fotos e as medidas à consulta. Não espere por outra captura. ' : ''}
          O registro não confirma nem exclui risco. Se houver mudança, ferida ou sangramento, procure avaliação médica.
        </p>
      </section>
      {history.length > 1 && (
        <details>
          <summary>Histórico do ponto · {history.length} fotos</summary>
          {history.map(e => (
            <div key={e.time} className="visit">
              <img src={e.image} alt="" />
              <div>
                <b>{when(e)} · {e.spot?.size ? `${e.spot.size} mm` : 'Sem medida'}</b>
                <p>{e.spot?.alerts.join(' · ')} {e.spot?.note}</p>
              </div>
            </div>
          ))}
        </details>
      )}
      <button className="primary" onClick={() => repeat({...s, size: undefined, alerts: [], note: ''})}>
        <ScanLine />Repetir foto deste ponto
      </button>
    </>
  )
}
