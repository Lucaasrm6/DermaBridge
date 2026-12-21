import {useRef, useState} from 'react'
import {ArrowRight, Columns2, GalleryVerticalEnd} from 'lucide-react'
import {type Entry, goals} from '../lib/data'
import {dateOf, dateKey, shift} from '../lib/calendar'
import {Mascot} from './Smile'

export const stamp = (e: Entry) =>
  new Date(e.time).toLocaleString('pt-BR', {dateStyle: 'short', timeStyle: 'short'})

const caption = (e: Entry) => e.spot?.name || (e.area ? 'Área específica' : goals[e.goal])
const groupKey = (e: Entry) => e.spot?.id ?? (e.area ? '' : 'face')
const typeBadge = (e: Entry) => (e.scan ? '3D' : e.spot ? 'Pinta' : 'Rosto')

export function Timeline({
  list,
  open,
  photo,
}: {
  list: Entry[]
  open: (i: number) => void
  photo: () => void
}) {
  const [kind, setKind] = useState(0)
  const [period, setPeriod] = useState(0)
  const [selecting, setSelecting] = useState(false)
  const [pair, setPair] = useState<Entry[]>([])

  const cutoff = period ? dateOf(shift(dateKey(new Date()), 1 - period)) : null
  cutoff?.setHours(0, 0, 0, 0)
  const rows = list.filter(
    e => (!kind || (kind === 1 ? !e.area : e.area)) && (!cutoff || e.time >= cutoff.getTime()),
  )
  const counts = new Map<string, number>()
  for (const e of rows) {
    const id = groupKey(e)
    if (id) counts.set(id, (counts.get(id) || 0) + 1)
  }
  const comparable = (e: Entry) => (counts.get(groupKey(e)) || 0) > 1

  if (!list.length) {
    return (
      <section className="card firstPhoto">
        <Mascot />
        <h2>Seu diário em fotos</h2>
        <p>Registre a primeira foto para acompanhar sua pele ao longo do tempo.</p>
        <button type="button" className="primary" onClick={photo}>
          Nova foto <ArrowRight size={19} />
        </button>
      </section>
    )
  }

  return (
    <div className="timelineView">
      <div className="timelineToolbar">
        <div className="segment">
          {['Tudo', 'Rosto', 'Pintas'].map((k, i) => (
            <button
              type="button"
              key={k}
              aria-pressed={i === kind}
              onClick={() => {
                setKind(i)
                setPair([])
                setSelecting(false)
              }}
            >
              {k}
            </button>
          ))}
        </div>

        <div className="timelineControls">
          <span className="timelineCount">
            {rows.length === 1 ? '1 foto' : `${rows.length} fotos`}
          </span>
          <select
            aria-label="Período"
            value={period}
            onChange={e => {
              setPeriod(+e.target.value)
              setPair([])
              setSelecting(false)
            }}
          >
            <option value="0">Todo o período</option>
            <option value="7">Últimos 7 dias</option>
            <option value="30">Últimos 30 dias</option>
            <option value="90">Últimos 90 dias</option>
          </select>
          {rows.some(comparable) && (
            <button
              type="button"
              className="compareToggle"
              aria-pressed={selecting}
              onClick={() => {
                setSelecting(!selecting)
                setPair([])
              }}
            >
              <Columns2 size={17} />
              <span>{selecting ? 'Cancelar' : 'Comparar'}</span>
            </button>
          )}
        </div>
      </div>

      {pair.length === 2 ? (
        <Comparison
          photos={pair}
          close={() => {
            setPair([])
            setSelecting(false)
          }}
        />
      ) : (
        <>
          {selecting && !pair.length && (
            <p className="alertBanner info" role="status">Escolha duas fotos do rosto ou do mesmo ponto.</p>
          )}
          {pair.length === 1 && (
            <p className="alertBanner info" role="status">
              Selecione outra foto {pair[0].spot ? 'do mesmo ponto' : 'do rosto'}. Toque na marcada para trocar a primeira.
            </p>
          )}
          {!rows.length && (
            <section className="card emptyFilter">
              <GalleryVerticalEnd size={32} />
              <h2>Nenhuma foto nesse filtro</h2>
              <button
                type="button"
                className="link"
                onClick={() => {
                  setKind(0)
                  setPeriod(0)
                }}
              >
                Mostrar todas
              </button>
            </section>
          )}
          <div className="photosGrid">
            {rows.map(e => (
              <button
                type="button"
                className="photoCard"
                key={e.time}
                onClick={() => (selecting ? setPair(pair.includes(e) ? [] : [...pair, e]) : open(list.indexOf(e)))}
                disabled={selecting && (pair.length ? groupKey(pair[0]) !== groupKey(e) : !comparable(e))}
                aria-pressed={selecting ? pair.includes(e) : undefined}
              >
                <div className="photoThumbWrap">
                  <img loading="lazy" alt="" src={e.image} />
                  <span className="photoTypeBadge">{typeBadge(e)}</span>
                </div>
                <div className="photoMeta">
                  <b>{caption(e)}</b>
                  <small>{stamp(e)}</small>
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function Comparison({photos, close}: {photos: Entry[]; close: () => void}) {
  const [split, setSplit] = useState(50)
  const [overlay, setOverlay] = useState(false)
  const draggingRef = useRef(false)
  const ordered = [...photos].sort((a, b) => a.time - b.time)

  function updateFromPointer(clientX: number, rect: DOMRect) {
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / Math.max(1, rect.width)) * 100))
    setSplit(Math.round(pct))
  }

  return (
    <section className="card comparison">
      <div className="between">
        <h2>Comparação</h2>
        <button type="button" className="link compact" onClick={close}>Fechar</button>
      </div>
      <div className="segment">
        {['Lado a lado', 'Sobrepor'].map((s, i) => (
          <button type="button" key={s} aria-pressed={overlay === !!i} onClick={() => setOverlay(!!i)}>
            {s}
          </button>
        ))}
      </div>
      {overlay ? (
        <>
          <div
            className="compare"
            onPointerDown={e => {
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
            <img src={ordered[1].image} alt={stamp(ordered[1])} draggable={false} />
            <img
              style={{clipPath: `inset(0 ${100 - split}% 0 0)`}}
              src={ordered[0].image}
              alt={stamp(ordered[0])}
              draggable={false}
            />
            <i className="compareDivider" style={{left: `${split}%`}} />
          </div>
          <input
            type="range"
            aria-label="Deslizar entre fotos"
            value={split}
            onChange={e => setSplit(+e.target.value)}
          />
        </>
      ) : (
        <div className="comparePair">
          {ordered.map(e => (
            <figure key={e.time}>
              <img src={e.image} alt={caption(e)} />
              <figcaption>{stamp(e)}</figcaption>
            </figure>
          ))}
        </div>
      )}
      {overlay && (
        <div className="between">
          <small><b>{stamp(ordered[0])}</b></small>
          <small><b>{stamp(ordered[1])}</b></small>
        </div>
      )}
      <p className="mutedNote">A luz e o ângulo alteram a aparência. A comparação não é um diagnóstico.</p>
    </section>
  )
}
