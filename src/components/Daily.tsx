import {useState, useEffect} from 'react'
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  MapPin,
  Moon,
  ScanFace,
  Sparkles,
  Sun,
} from 'lucide-react'
import {care} from './FaceMap'
import {
  activeDaysCount,
  dateKey,
  dateOf,
  readLog,
  shift,
  streakCount,
  week,
  writeDay,
  type Log,
} from '../lib/calendar'
import {type Entry, type Profile, goals, patterns, routine} from '../lib/data'
import type {Navigate} from '../navigation'
import {when} from './Spots'
import {Mascot} from './Smile'

export function Daily({
  profile: p,
  history,
  go,
  home,
  open,
  onRoutineDone,
  onScan3d,
}: {
  profile: Profile
  history: Entry[]
  go: Navigate
  home: boolean
  open: (i: number) => void
  onRoutineDone?: (message: string) => void
  onScan3d?: () => void
}) {
  const [pm, setPm] = useState(p.period === 'pm' || (p.period !== 'am' && new Date().getHours() >= 18))
  const face = history.find(e => !!e.analysis)
  const [day, setDay] = useState(() => dateKey(new Date()))
  const [past, setPast] = useState('')
  const [failed, setFailed] = useState(false)
  const [log, setLog] = useState<Log>({})

  useEffect(() => {
    function refresh() {
      const now = new Date()
      const key = dateKey(now)
      if (key !== day) {
        setDay(key)
        setPast('')
        setPm(p.period === 'pm' || (p.period !== 'am' && now.getHours() >= 18))
      }
      try {
        setLog(readLog(localStorage))
        setFailed(false)
      } catch {
        setFailed(true)
      }
    }
    refresh()
    const timer = setInterval(() => {
      if (day !== dateKey(new Date())) refresh()
    }, 30000)
    window.addEventListener('focus', refresh)
    window.addEventListener('storage', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [day, p.period])

  useEffect(() => {
    if (home) setPast('')
  }, [home])

  const selected = home ? day : past || day
  const isToday = selected === day
  const record = log[selected]
  const plan = record?.plan || routine(p, face)
  const products = plan.filter(r => !pm || r.step !== 'Proteção Solar')
  const prefix = pm ? 'night' : 'day'
  const ids = products.map(r => prefix + r.product_name)
  const done = record?.done || []
  const completedCount = ids.filter(id => done.includes(id)).length
  const complete = products.length > 0 && completedCount === products.length
  const streak = streakCount(log, day)
  const totalDays = activeDaysCount(log)
  const spotCount = new Set(history.map(e => e.spot?.id).filter(Boolean)).size

  function toggle(id: string) {
    if (!isToday || day !== dateKey(new Date())) return
    try {
      const previous = readLog(localStorage)[day]?.done || []
      const adding = !previous.includes(id)
      const next = adding ? [...previous, id] : previous.filter(x => x !== id)
      setLog(writeDay(localStorage, day, {done: next, plan}))
      setFailed(false)
      const nowCount = ids.filter(item => next.includes(item)).length
      if (adding && nowCount === products.length) {
        onRoutineDone?.(pm ? 'Rotina da noite concluída!' : 'Rotina da manhã concluída!')
      }
    } catch {
      setFailed(true)
    }
  }

  const days = week(selected)
  const greeting = p.name === 'Visitante' ? 'Olá!' : `Olá, ${p.name.split(' ')[0]}!`
  const date = dateOf(selected)

  const calendarCard = (
    <section className="card calendarCard">
      <div className="calendarHeader">
        <div>
          <span className="eyebrow">Consistência</span>
          <b aria-live="polite" className="calendarMonth">
            {date.toLocaleDateString('pt-BR', {month: 'long', year: 'numeric'})}
          </b>
        </div>
        <div className="calendarArrows">
          <button type="button" className="iconBtn subtle" aria-label="Semana anterior" onClick={() => setPast(shift(selected, -7))}>
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            className="iconBtn subtle"
            disabled={days.includes(day)}
            aria-label="Próxima semana"
            onClick={() => setPast([day, shift(selected, 7)].sort()[0])}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div className="week" aria-label="Calendário semanal">
        {days.map((key, i) => {
          const count = log[key]?.done.length || 0
          return (
            <button
              type="button"
              key={key}
              disabled={key > day}
              aria-current={key === day ? 'date' : undefined}
              aria-pressed={selected === key}
              aria-label={`${dateOf(key).toLocaleDateString('pt-BR')}, ${count} etapas registradas`}
              onClick={() => {
                setPast(key)
                if (home) go('routine')
              }}
            >
              <span>{['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'][i]}</span>
              <b>{Number(key.slice(-2))}</b>
              <i className={count ? 'marked' : ''} />
            </button>
          )
        })}
      </div>

      <div className="statsStrip">
        <div className="statPill">
          <Flame size={16} />
          <span>
            <b>{streak}</b> {streak === 1 ? 'dia seguido' : 'dias seguidos'}
          </span>
        </div>
        <div className="statPill muted">
          <Sparkles size={15} />
          <span>
            <b>{totalDays}</b> {totalDays === 1 ? 'dia registrado' : 'dias registrados'}
          </span>
        </div>
      </div>
    </section>
  )

  const tasksCard =
    !isToday && !record?.plan ? (
      <section className="card">
        <h2>{done.length ? 'Etapas registradas' : 'Sem registros neste dia'}</h2>
        {done.map(id => (
          <p key={id} className="legacyStep">
            {id.startsWith('night') ? 'Noite' : 'Manhã'} · {id.replace(/^(day|night)/, '')}
          </p>
        ))}
        {!done.length && <p>As etapas que você marcar hoje ficam salvas no calendário.</p>}
      </section>
    ) : (
      <section className="card tasksCard">
        <div className="between">
          <div>
            <h2>{isToday ? 'Rotina de hoje' : 'Rotina registrada'}</h2>
            <p role="status">
              {complete
                ? 'Você completou todas as etapas!'
                : `${completedCount} de ${products.length} etapas concluídas`}
            </p>
          </div>
          {complete ? (
            <div className="celebrate">{home ? <Check size={24} /> : <Mascot happy />}</div>
          ) : (
            <div className="dial">
              <svg viewBox="0 0 44 44" aria-hidden="true">
                <circle cx="22" cy="22" r="19" />
                <circle
                  cx="22"
                  cy="22"
                  r="19"
                  pathLength="100"
                  strokeDasharray="100"
                  strokeDashoffset={100 - (100 * completedCount) / Math.max(1, products.length)}
                />
              </svg>
              <b>{Math.round((100 * completedCount) / Math.max(1, products.length))}%</b>
            </div>
          )}
        </div>

        <div className="segment">
          {[Sun, Moon].map((Icon, i) => (
            <button type="button" key={i} aria-pressed={pm === !!i} onClick={() => setPm(!!i)}>
              <Icon size={17} />
              {i ? 'Noite' : 'Manhã'}
            </button>
          ))}
        </div>

        <div className="productList">
          {products.map((r, i) => {
            const checked = done.includes(ids[i])
            return (
              <div key={ids[i]} className="product">
                <button type="button" disabled={!isToday} onClick={() => toggle(ids[i])} aria-pressed={checked}>
                  <Bottle step={r.step} />
                  <span className="productMeta">
                    <b>{r.step}</b>
                    <small>{r.brand}{!home && ` · ${r.product_name}`}</small>
                  </span>
                  <i className="checkRing">{checked && <Check size={15} />}</i>
                </button>
                {!home && isToday && (
                  <p className="productWhy">
                    {r.why} {r.step === 'Proteção Solar' ? 'Consulte as instruções de reaplicação no rótulo.' : ''}
                  </p>
                )}
              </div>
            )
          })}
        </div>

        {home ? (
          <button type="button" className="moreLink" onClick={() => go('routine')}>
            Ver rotina completa e histórico <ChevronRight size={17} />
          </button>
        ) : (
          isToday && (
            <p className="mutedNote">
              Rotina sugerida para o foco <b>{goals[p.goal]}</b>. Confira a tolerância com seu profissional. Não trate
              pintas com cosméticos.
            </p>
          )
        )}
      </section>
    )

  if (!home) {
    return (
      <div className="routineGrid">
        <div className="routineSide">
          {calendarCard}
          {!isToday && (
            <div className="card inlineNotice">
              <b>Visualizando {date.toLocaleDateString('pt-BR')}</b>
              <button type="button" className="link" onClick={() => setPast('')}>
                Voltar a hoje
              </button>
            </div>
          )}
          {failed && (
            <p className="alertBanner warn" role="alert">
              Não foi possível acessar ou salvar a rotina neste aparelho. Verifique o armazenamento.
            </p>
          )}
          {isToday && face?.scan && (
            <section className="card">
              <span className="eyebrow">Mapa facial 3D</span>
              <h2>Cuidados recomendados</h2>
              <div className="careBullets">
                {care(face.scan, p).map(t => <p key={t}>{t}</p>)}
              </div>
            </section>
          )}
        </div>
        <div className="routineMain">{tasksCard}</div>
      </div>
    )
  }

  return (
    <div className="homeGrid">
      <div className="homePrimary">
        <section className={`heroBanner${pm ? ' evening' : ''}`}>
          <Landscape night={pm} />
          <div className="heroCopy">
            <time dateTime={day}>
              {date.toLocaleDateString('pt-BR', {weekday: 'long', day: 'numeric', month: 'long'})}
            </time>
            <h1>{greeting}</h1>
            <div className="heroStreak">
              <Flame size={15} />
              {streak > 0
                ? `${streak} ${streak === 1 ? 'dia seguido' : 'dias seguidos'} na rotina`
                : 'Comece sua sequência hoje'}
            </div>
            <div className="heroActions">
              <button type="button" className="heroBtnPrimary" onClick={() => go(p.goal === 3 ? 'spots' : 'newPhoto')}>
                <Camera size={17} />
                {p.goal === 3 ? 'Ver pintas' : 'Nova foto'}
              </button>
              {onScan3d && (
                <button type="button" className="heroBtnGhost" onClick={onScan3d}>
                  <ScanFace size={17} />
                  Mapa 3D
                </button>
              )}
            </div>
          </div>
          <Mascot happy={complete} sleepy={pm && !complete} />
        </section>

        {failed && (
          <p className="alertBanner warn" role="alert">
            Não foi possível acessar ou salvar a rotina neste aparelho. Verifique o armazenamento.
          </p>
        )}

        {tasksCard}
      </div>

      <aside className="homeAside">
        {calendarCard}

        {face ? (
          <button type="button" className="card latestScanCard" onClick={() => open(history.indexOf(face))}>
            <img src={face.image} alt="Último registro facial" />
            <div className="latestScanInfo">
              <span className="eyebrow">Última análise facial</span>
              <b>{patterns[face.analysis!.result] || 'Inconclusivo'}</b>
              <small>
                {when(face)} · Luz {face.brightness}/255
              </small>
            </div>
            <ChevronRight size={19} className="latestScanArrow" />
          </button>
        ) : (
          <button type="button" className="card emptyScanCard" onClick={() => go('newPhoto')}>
            <span className="emptyScanIcon"><ScanFace size={24} /></span>
            <div>
              <b>Primeira análise facial</b>
              <small>Use o leitor por vídeo com guia de luz para começar.</small>
            </div>
            <ChevronRight size={18} />
          </button>
        )}

        <div className="summaryTiles">
          <button type="button" className="card tileCard" onClick={() => go('spots')}>
            <span className="tileIcon teal"><MapPin size={20} /></span>
            <b>Mapa de pintas</b>
            <small>{spotCount} {spotCount === 1 ? 'ponto' : 'pontos'}</small>
          </button>
          <button type="button" className="card tileCard" onClick={() => go('evolution')}>
            <span className="tileIcon blue"><Sparkles size={20} /></span>
            <b>Evolução</b>
            <small>{history.length} {history.length === 1 ? 'registro' : 'registros'}</small>
          </button>
        </div>
      </aside>
    </div>
  )
}

function Landscape({night}: {night: boolean}) {
  return (
    <svg className="landscape" viewBox="0 0 480 200" preserveAspectRatio="none" aria-hidden="true">
      {night ? (
        <path fill="#fff" opacity=".92" d="M292 24a20 20 0 1 0 28 28 23 23 0 0 1-28-28" />
      ) : (
        <circle cx="306" cy="52" r="24" fill="#ffe08d" />
      )}
      <path
        fill="#fff"
        opacity=".78"
        d="M210 80q2-12 18-12a20 20 0 0 1 38-6q18-5 24 8 10 0 14 10zM384 42q0-9 14-9a18 18 0 0 1 36-2q14-3 20 11z"
      />
      <path fill="#a2d6f3" opacity=".55" d="M0 152Q110 180 230 124T480 96V200H0Z" />
      <path fill="#6bb3e8" opacity=".45" d="M0 164Q180 198 340 132T480 118V200H0Z" />
    </svg>
  )
}

function Bottle({step}: {step: string}) {
  const lotion = step === 'Hidratação'
  const sun = step === 'Proteção Solar'
  const pump = step === 'Limpeza'
  const color = lotion ? '#119787' : sun ? '#ee851b' : pump ? '#1b8ad9' : '#8657d3'
  return (
    <svg viewBox="0 0 48 48" className="bottle" aria-hidden="true">
      <rect width="48" height="48" rx="14" fill={color} opacity=".14" />
      <g transform="rotate(8 24 24)" fill={color}>
        {lotion ? (
          <>
            <rect x="10" y="19" width="28" height="19" rx="6" />
            <rect x="10" y="14" width="28" height="7" rx="3" fill="#104f66" />
            <path stroke="white" d="M10 21h28" />
          </>
        ) : sun ? (
          <>
            <path d="M12 9H36L33 34H15Z" />
            <rect x="15" y="35" width="18" height="5" rx="2" />
            <path stroke="white" d="M12 12h24" />
          </>
        ) : (
          <>
            {pump ? (
              <path d="M19 16v-5h3V8h-6l-2 2-2-2 3-3h14v3h-3v3h3v5Z" />
            ) : (
              <rect x="19" y="5" width="10" height="13" rx="5" />
            )}
            <rect x="13" y="16" width="22" height="24" rx="5" />
            <rect x="17" y="13" width="14" height="4" rx="1" fill="#173f77" />
          </>
        )}
        <path
          d={lotion ? 'M14 25v7' : sun ? 'M16 15l1 13' : 'M17 21v13'}
          stroke="white"
          strokeOpacity=".5"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <g transform={sun ? 'translate(24 22)' : 'translate(25 28)'} fill="white">
          {sun ? (
            <>
              <circle r="3.5" />
              <path
                d="M0-5v-2m0 12v2m-5-7h-2M5 0h2M4 4l1 1m-9-9-1-1m9 1 1-1m-9 9-1 1"
                stroke="white"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </>
          ) : (
            <path d="M0-6Q-8 4 0 5Q8 4 0-6" />
          )}
        </g>
      </g>
    </svg>
  )
}

export function Zones({entry, first, layout = 'stack'}: {entry: Entry; first?: Entry; layout?: 'stack' | 'visual' | 'metrics'}) {
  const a = entry.analysis!
  const [metric, setMetric] = useState(0)
  const base = first?.analysis
  const regionNames = ['Testa', 'Nariz', 'Bochecha à esquerda', 'Bochecha à direita', 'Queixo']
  const metricNotes = [
    'Luminosidade média nas áreas da imagem. A luz ambiente também altera este valor.',
    'Diferenças locais entre pixels. Foco, pelos e maquiagem alteram o contraste.',
    'Participação do vermelho em relação aos demais canais da imagem. Não mede inflamação.',
  ]

  const visualCard = (
    <section className="card zonesHero">
      <div className="zonesHead">
        <div>
          <span className="badge info">Análise local · AAINA</span>
          <h2>{patterns[a.result] || 'Inconclusivo'}</h2>
          <p>
            O modelo escolhe o padrão mais parecido entre acne aparente, pele seca ou oleosa. Não tem classe para pele
            equilibrada e pode errar.
          </p>
        </div>
        <img src={entry.image} className="zonesThumb" alt="Registro facial" />
      </div>
      <div className="zonesQuickStats">
        <div><span>Brilho geral</span><b>{entry.brightness}/255</b></div>
        <div><span>Contraste</span><b>{a.contrast}</b></div>
        <div><span>Tom R−B</span><b>{a.tone}</b></div>
      </div>
    </section>
  )

  const compareCard = first && first !== entry && (
    <section className="card">
      <h2>Desde a primeira foto</h2>
      <div className="comparePair">
        {[first, entry].map(e => (
          <figure key={e.time}>
            <img src={e.image} alt="Comparação facial" />
            <figcaption>{when(e)}</figcaption>
          </figure>
        ))}
      </div>
      <p>Compare sob a mesma luz. Os valores não medem hidratação nem gravidade.</p>
    </section>
  )

  const metricsCard = a.zones && (
    <section className="card zonesMetrics">
      <h2>Detalhes por região</h2>
      <div className="segment">
        {['Brilho', 'Textura', 'Cor'].map((t, i) => (
          <button type="button" key={t} aria-pressed={metric === i} onClick={() => setMetric(i)}>
            {t}
          </button>
        ))}
      </div>
      <div className="metricList">
        {a.zones.map((v, i) => {
          const prev = base?.zones && first !== entry ? base.zones[i][metric] : null
          const delta = prev !== null ? v[metric] - prev : null
          return (
            <div className="metric" key={i}>
              <div className="metricHead">
                <b>{regionNames[i]}</b>
                <div className="metricValues">
                  {delta !== null && (
                    <span className={`deltaBadge ${delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat'}`}>
                      {delta > 0 ? `+${delta}` : delta}
                    </span>
                  )}
                  <span className="metricNum">{v[metric]}</span>
                </div>
              </div>
              <div className="metricBar">
                <i style={{width: `${v[metric]}%`}} />
              </div>
            </div>
          )
        })}
      </div>
      <p className="mutedNote">
        {metricNotes[metric]} Escala fotográfica de 0 a 100. Regiões aproximadas, sem valor clínico.
      </p>
    </section>
  )

  if (layout === 'visual') return <>{visualCard}{compareCard}</>
  if (layout === 'metrics') return <>{metricsCard}</>
  return <>{visualCard}{metricsCard}{compareCard}</>
}
