import {
  ArrowLeft, ArrowRight, Check, CircleHelp, CircleDotDashed, Clock3, CloudSun,
  Droplet, Droplets, Feather, Heart, Leaf, LockKeyhole, Moon, ScanFace, ShieldCheck,
  Sparkles, Timer, UserRound, Wind,
} from 'lucide-react'
import type {ReactNode} from 'react'
import {Mascot, Sky, Smile} from './Smile'
import {goals, skin, type Profile} from '../lib/data'
import type {Navigate} from '../navigation'

export const steps = [
  {
    key: 'goal',
    title: 'O que você quer acompanhar?',
    items: goals,
    icons: [Droplets, CircleDotDashed, Feather, CircleDotDashed],
  },
  {
    key: 'skin',
    title: 'Como fica sua pele ao longo do dia?',
    items: skin,
    icons: [Droplet, Wind, CloudSun, Leaf, CircleHelp],
  },
  {
    key: 'sensitive',
    title: 'Sua pele costuma reagir a produtos novos?',
    items: ['Sim, com frequência', 'Raramente', 'Ainda não sei'],
    icons: [Heart, Moon, CircleHelp],
  },
  {
    key: 'pace',
    title: 'Quanto tempo você tem para a rotina?',
    items: ['Prefiro o essencial', 'Quero uma rotina mais completa'],
    icons: [Timer, Clock3],
  },
] as const

export function Brand() {
  return (
    <div className="word">
      <Smile />
      <span>DermaBridge</span>
    </div>
  )
}

type WelcomeProps = {
  p: Profile
  profile: (data: Profile) => void
  step: number
  next: (step: number) => void
  edit: boolean
  joining: boolean
  mode: ReactNode
  access: boolean
  msg: string
  go: Navigate
  finish: (data: Profile) => void
  cancel: () => void
}

export function Welcome({
  p, profile, step, next, edit, joining, mode, access, msg, go, finish, cancel,
}: WelcomeProps) {
  const q = steps[step]
  const selected = p[q.key] >= 0

  function advance(i: number) {
    next(i)
    window.scrollTo(0, 0)
  }

  return (
    <main className={`welcome ${joining ? 'joining' : 'survey'}${access ? ' large' : ''}`}>
      <div className="welcomeHero">
        <div className="welcomeHeroBrand">
          <Brand />
        </div>
        <Sky />
        <div className="welcomePills" aria-hidden="true">
          <span><ShieldCheck size={16} /> 100% local no aparelho</span>
          <span><ScanFace size={16} /> Mapa facial 3D</span>
          <span><Sparkles size={16} /> Rotina e pintas</span>
        </div>
      </div>

      <div className="welcomePanel">
        <div className="welcomeTop">
          <span className="welcomeTopBrand"><Brand /></span>
          <div className="welcomeTopActions">{mode}</div>
        </div>

        <div className="welcomeForm">
          {msg && <p className="alertBanner warn" role="alert">{msg}</p>}
          {joining ? (
            <form
              onSubmit={e => {
                e.preventDefault()
                if (!p.name.trim()) return
                next(0)
                go('questions')
              }}
            >
              <h1>{edit ? 'Editar perfil' : <>Sua pele, <em>seu ritmo.</em></>}</h1>
              <p>
                {edit
                  ? 'Atualize seu nome e suas preferências.'
                  : 'Organize seus cuidados diários e acompanhe sua pele no celular, tablet ou computador.'}
              </p>
              <label className="fieldLabel">
                Como podemos te chamar?
                <span className="inputBox">
                  <UserRound size={20} />
                  <input
                    autoComplete="given-name"
                    enterKeyHint="next"
                    required
                    pattern=".*\S.*"
                    maxLength={32}
                    placeholder="Seu nome"
                    value={p.name}
                    onChange={e => profile({...p, name: e.target.value})}
                  />
                </span>
              </label>
              <button className="primary" type="submit">
                {edit ? 'Revisar preferências' : 'Personalizar rotina'}
                <ArrowRight size={20} />
              </button>
              {edit && (
                <button
                  type="button"
                  className="link"
                  disabled={!p.name.trim()}
                  onClick={() => finish({...p, name: p.name.trim()})}
                >
                  Salvar nome
                </button>
              )}
              <button
                type="button"
                className="link"
                onClick={() => {
                  if (edit) return cancel()
                  profile({...p, name: 'Visitante'})
                  next(0)
                  go('questions')
                }}
              >
                {edit ? 'Cancelar' : 'Continuar como visitante'}
              </button>
              <small className="welcomeFootnote">
                <LockKeyhole size={15} />Perfil local, sem senha. Não oferece diagnóstico.
              </small>
            </form>
          ) : (
            <div className="questions">
              <div className="stepper">
                <button type="button" className="iconBtn" aria-label="Voltar" onClick={() => (step ? advance(step - 1) : go('join'))}>
                  <ArrowLeft size={20} />
                </button>
                <div className="track">
                  {steps.map(({key}, i) => (
                    <i key={key} className={i <= step ? 'filled' : ''} />
                  ))}
                </div>
                <span aria-live="polite">{step + 1} de {steps.length}</span>
              </div>
              <div key={q.key} className="prompt">
                <div className="ask">
                  <Mascot happy={selected} />
                  <h1 aria-live="polite">{q.title}</h1>
                </div>
                <div className="answerList">
                  {q.items.map((item, i) => {
                    const Icon = q.icons[i]
                    return (
                      <button
                        type="button"
                        key={item}
                        aria-pressed={p[q.key] === i}
                        className="answer"
                        onClick={() => profile({...p, [q.key]: i})}
                      >
                        <span className="symbol"><Icon size={21} /></span>
                        <span className="answerText">{item}</span>
                        <i className="checkRing">{p[q.key] === i && <Check size={15} />}</i>
                      </button>
                    )
                  })}
                </div>
                {step === 3 && (
                  <fieldset className="preference">
                    <legend>Abrir a rotina em</legend>
                    <div className="segment">
                      {(['auto', 'am', 'pm'] as const).map((period, i) => (
                        <button
                          type="button"
                          key={period}
                          aria-pressed={(p.period || 'auto') === period}
                          onClick={() => profile({...p, period})}
                        >
                          {['Automático', 'Manhã', 'Noite'][i]}
                        </button>
                      ))}
                    </div>
                    <p>No automático, a rotina da noite aparece a partir das 18h.</p>
                  </fieldset>
                )}
              </div>
              <button
                type="button"
                className="primary"
                disabled={!selected}
                onClick={() =>
                  step < steps.length - 1 ? advance(step + 1) : finish({...p, name: p.name.trim()})
                }
              >
                {step === steps.length - 1 ? (edit ? 'Salvar alterações' : 'Ver minha rotina') : 'Continuar'}
                <ArrowRight size={20} />
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}

export const blank: Profile = {name: '', email: '', goal: -1, skin: -1, sensitive: -1, pace: -1}
