import {useState, useEffect, useRef, useCallback} from 'react'
import {
  Accessibility, ArrowLeft, ArrowRight, Camera as Lens, Droplets, Feather,
  ChartNoAxesCombined, House, Moon, Printer, Sparkles, CalendarCheck, Sun, Trash2,
  CircleDotDashed, FileText, MapPin, ImagePlus,
} from 'lucide-react'
import {loadJournal, syncJournal, clearJournal} from './storage/journal'
import {applyTheme, keys, readAccessible, readProfile, readTheme, writeJson, type ThemeMode} from './storage/prefs'
import {routineKey} from './lib/calendar'
import {type Spot, type Entry, type Profile, skin, goals} from './lib/data'
import {BACK_EVENT, titles, type View} from './navigation'
import {hideSplash, setNativeTheme} from './native'
import {CommunityStatus, Share, useCommunity} from './components/Community'
import {ConfirmDialog, type ConfirmOptions} from './components/ConfirmDialog'
import {Daily, Zones} from './components/Daily'
import {Guided, FaceReport} from './components/FaceMap'
import {Feedback, examples} from './components/Feedback'
import {Mascot} from './components/Smile'
import {SpotMap, Changes, Observations} from './components/Spots'
import {Timeline} from './components/Timeline'
import {Brand, Welcome, steps, blank} from './components/Welcome'
import Camera, {speak} from './components/Camera'

const NAV_TABS: {view: View; label: string; Icon: typeof House}[] = [
  {view: 'home', label: 'Início', Icon: House},
  {view: 'routine', label: 'Rotina', Icon: CalendarCheck},
  {view: 'newPhoto', label: 'Foto', Icon: Lens},
  {view: 'spots', label: 'Pintas', Icon: MapPin},
  {view: 'evolution', label: 'Evolução', Icon: ChartNoAxesCombined},
]

const FOCUS_ICONS = [Droplets, Sun, Feather, CircleDotDashed]

const formatDateTime = (e: Entry) =>
  new Date(e.time).toLocaleString('pt-BR', {dateStyle: 'short', timeStyle: 'short'})

type PendingConfirm = ConfirmOptions & {action: () => void}

export default function App() {
  const [view, setView] = useState<View>('load')
  const [profile, setProfile] = useState<Profile>(blank)
  const [step, setStep] = useState(0)
  const [accessible, setAccessible] = useState(false)
  const [theme, setTheme] = useState<ThemeMode>('light')
  const [entries, setEntries] = useState<Entry[]>([])
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [storageWarning, setStorageWarning] = useState('')
  const [journalError, setJournalError] = useState('')
  const [editing, setEditing] = useState(false)
  const [initialFile, setInitialFile] = useState<File>()
  const [photoFocus, setPhotoFocus] = useState<number>()
  const [resultOrigin, setResultOrigin] = useState<View>('evolution')
  const [cameraOrigin, setCameraOrigin] = useState<View>('home')
  const [spotSide, setSpotSide] = useState(0)
  const [spotPoint, setSpotPoint] = useState<number[]>([])
  const [spotName, setSpotName] = useState('')
  const [journalReady, setJournalReady] = useState(false)
  const [activeSpot, setActiveSpot] = useState<Spot>()
  const [pendingEntry, setPendingEntry] = useState<Entry>()
  const [confirmState, setConfirmState] = useState<PendingConfirm | null>(null)

  const originalProfile = useRef(blank)
  const cloud = useCommunity()

  const applyView = useCallback((nextView: View) => {
    if (nextView === 'newPhoto' && view !== 'camera') setPhotoFocus(undefined)
    if (nextView !== 'camera') {
      setInitialFile(undefined)
      setActiveSpot(undefined)
    }
    if (nextView !== 'observations') setPendingEntry(undefined)
    setView(nextView)
    window.scrollTo(0, 0)
  }, [view])

  const go = useCallback(
    (nextView: View) => {
      if (view === 'observations' && nextView !== 'result') {
        setConfirmState({
          title: 'Descartar foto e observações?',
          message: 'A captura atual ainda não foi salva no histórico de pintas.',
          confirmLabel: 'Descartar',
          danger: true,
          action: () => applyView(nextView),
        })
        return
      }
      applyView(nextView)
    },
    [view, applyView],
  )

  const startCamera = useCallback(
    (spot?: Spot, image?: File) => {
      setInitialFile(image)
      setCameraOrigin(view)
      setActiveSpot(spot)
      go('camera')
    },
    [view, go],
  )

  const openEntry = useCallback(
    (index: number) => {
      setResultOrigin(view)
      setSelectedIndex(index)
      go('result')
    },
    [view, go],
  )

  function updateEntries(next: Entry[]) {
    const previous = entries
    setEntries(next)
    if (!journalReady) return
    syncJournal(previous, next)
      .then(() => setJournalError(''))
      .catch(() => setJournalError('Alterações nas fotos apenas nesta sessão. Verifique o espaço livre no aparelho.'))
  }

  function saveEntry(entry: Entry) {
    setSpotPoint([])
    setSpotName('')
    setResultOrigin(entry.spot ? 'spots' : 'evolution')
    updateEntries([entry, ...entries])
    setSelectedIndex(0)
    setPendingEntry(undefined)
    applyView('result')
  }

  function cancelEdit() {
    setProfile(originalProfile.current)
    setEditing(false)
    go('profile')
  }

  const goBack = useCallback(() => {
    if (view === 'questions') {
      if (step) {
        setStep(step - 1)
        window.scrollTo(0, 0)
      } else {
        go('join')
      }
      return
    }
    if (view === 'join' && editing) {
      cancelEdit()
      return
    }
    const target: Partial<Record<View, View>> = {
      camera: cameraOrigin,
      summary: 'result',
      result: resultOrigin,
      observations: 'spots',
    }
    go(target[view] ?? 'home')
  }, [view, step, editing, cameraOrigin, resultOrigin, go]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    function handleBack(event: Event) {
      if (confirmState) {
        event.preventDefault()
        setConfirmState(null)
        return
      }
      if (view === 'home' || view === 'load' || (view === 'join' && !editing)) return
      event.preventDefault()
      if (!document.querySelector('.camera [aria-busy=true]')) goBack()
    }
    window.addEventListener(BACK_EVENT, handleBack)
    return () => window.removeEventListener(BACK_EVENT, handleBack)
  }, [view, editing, confirmState, goBack])

  useEffect(() => {
    void (async () => {
      try {
        const initialTheme = readTheme()
        setTheme(initialTheme)
        applyTheme(initialTheme)
        setNativeTheme(initialTheme === 'dark')

        const saved = readProfile()
        setAccessible(readAccessible())
        try {
          const cached = await loadJournal()
          setEntries(cached)
          setJournalReady(true)
        } catch {
          setJournalError('Histórico indisponível. Para proteger as fotos anteriores, novas alterações ficarão só nesta sessão.')
        }
        if (saved?.name) {
          setProfile(saved)
          setView('home')
          hideSplash()
          return
        }
      } catch {
        setStorageWarning('Armazenamento indisponível.')
      }
      setView('join')
      hideSplash()
    })()
  }, [])

  function persistPref(key: string, value: unknown) {
    setStorageWarning(
      writeJson(key, value) ? '' : 'Sem espaço para salvar. Os dados novos ficam apenas nesta sessão.',
    )
  }

  function toggleTheme() {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    applyTheme(next)
    setNativeTheme(next === 'dark')
    try {
      localStorage.setItem(keys.theme, next)
    } catch {
      // Ignore storage failure for non-critical UI preference.
    }
  }

  function finishProfile(data: Profile) {
    setProfile(data)
    persistPref(keys.profile, data)
    setEditing(false)
    go('home')
  }

  async function eraseAllData() {
    if (localStorage.getItem(keys.shared) && !(await cloud.withdraw())) {
      setStorageWarning('Reconecte para confirmar a retirada antes de apagar seus dados.')
      return
    }
    try {
      await clearJournal()
      for (const k of [routineKey, keys.legacyTasks, keys.profile, keys.legacyV1, keys.accessible]) {
        localStorage.removeItem(k)
      }
    } catch {
      setStorageWarning('Falha ao apagar o armazenamento.')
      return
    }
    setJournalReady(true)
    setJournalError('')
    setSpotSide(0)
    setSpotPoint([])
    setSpotName('')
    setPhotoFocus(undefined)
    setEntries([])
    setProfile(blank)
    setEditing(false)
    setAccessible(false)
    setSelectedIndex(0)
    setStep(0)
    go('join')
  }

  const entry = entries[selectedIndex]
  const firstFace = entry
    ? entries.filter(e => !e.spot && e.time <= entry.time && e.area === entry.area && e.goal === entry.goal).at(-1)
    : undefined

  const accessToggle = (
    <button
      className="access"
      aria-label="Modo acessível, voz e texto ampliado"
      role="switch"
      aria-checked={accessible}
      onClick={() => {
        const next = !accessible
        setAccessible(next)
        persistPref(keys.accessible, next)
        if (next) speak('Modo acessível ativado.')
        else window.speechSynthesis?.cancel()
      }}
    >
      <Accessibility />
      <span>Modo acessível</span>
      <i />
    </button>
  )

  const themeToggle = (
    <button
      className="themeBtn"
      aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
      onClick={toggleTheme}
    >
      {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
    </button>
  )

  if (view === 'load') return <main className="empty" />

  if (view === 'faceMap') {
    return (
      <main className={accessible ? 'large' : ''}>
        <Guided profile={profile} access={accessible} save={saveEntry} close={() => go(cameraOrigin)} />
      </main>
    )
  }

  if (view === 'join' || view === 'questions') {
    return (
      <Welcome
        p={profile}
        profile={setProfile}
        step={step}
        next={setStep}
        edit={editing}
        joining={view === 'join'}
        mode={<div className="flex items-center gap-2">{themeToggle}{accessToggle}</div>}
        access={accessible}
        msg={storageWarning}
        go={go}
        finish={finishProfile}
        cancel={cancelEdit}
      />
    )
  }

  const activeNavTab: View =
    view === 'result' || view === 'summary'
      ? entry?.spot ? 'spots' : 'evolution'
      : view === 'observations' ? 'spots' : view

  const scanButton = (
    <button
      className="compareAction scanCTA"
      onClick={() => {
        setCameraOrigin(view)
        go('faceMap')
      }}
    >
      <Lens />Mapa facial 3D · 3 fotos<ArrowRight />
    </button>
  )

  return (
    <main className={(accessible ? 'large ' : '') + (view === 'home' ? 'home' : '')}>
      {view === 'camera' ? (
        <Camera
          initial={initialFile}
          goal={activeSpot ? 3 : photoFocus ?? (profile.goal === 3 ? 0 : profile.goal)}
          access={accessible}
          reference={activeSpot ? entries.find(e => e.spot?.id === activeSpot.id)?.image : undefined}
          close={() => go(cameraOrigin)}
          save={e => {
            if (activeSpot) {
              setPendingEntry({...e, spot: activeSpot})
              applyView('observations')
            } else {
              saveEntry(e)
            }
          }}
        />
      ) : (
        <>
          <header>
            <div className="wrap flex items-center justify-between">
              <button onClick={() => go('home')}><Brand /></button>
              <nav aria-label="Navegação principal">
                {NAV_TABS.map(({view: tabView, label, Icon}) => (
                  <button
                    key={tabView}
                    className={tabView === 'newPhoto' ? 'central' : ''}
                    aria-current={activeNavTab === tabView ? 'page' : undefined}
                    onClick={() => go(tabView)}
                  >
                    <Icon size={21} />
                    {label}
                  </button>
                ))}
              </nav>
              <div className="flex items-center gap-2">
                {themeToggle}
                {accessToggle}
                <button aria-label="Abrir perfil" className="account" onClick={() => go('profile')}>
                  {profile.name.slice(0, 1).toUpperCase()}
                </button>
              </div>
            </div>
          </header>

          {journalError && <p className="warning" role="alert">{journalError}</p>}
          {storageWarning && <p className="warning" role="alert">{storageWarning}</p>}

          <article className="shell" key={view === 'routine' ? 'home' : view}>
            {view !== 'home' && (
              <div className="titlebar">
                <button aria-label="Voltar" onClick={goBack}><ArrowLeft /></button>
                <h1>{titles[view]}</h1>
              </div>
            )}

            {(view === 'home' || view === 'routine') && (
              <Daily profile={profile} history={entries} go={go} home={view === 'home'} open={openEntry} />
            )}

            {view === 'spots' && (
              <SpotMap
                point={spotPoint}
                pin={setSpotPoint}
                name={spotName}
                setName={setSpotName}
                side={spotSide}
                turn={setSpotSide}
                list={entries}
                select={openEntry}
                start={startCamera}
              />
            )}

            {view === 'observations' && pendingEntry && (
              <Observations entry={pendingEntry} save={saveEntry} cancel={() => go('spots')} />
            )}

            {view === 'newPhoto' && (
              <>
                {scanButton}
                <section className="focusPhoto">
                  <div className="ask">
                    <Mascot />
                    <h2>Qual é o foco da foto de hoje?</h2>
                  </div>
                  <p>Para comparar, use sempre a mesma luz e o mesmo ângulo.</p>
                  <div className="choices">
                    {goals.slice(0, 3).map((g, i) => {
                      const Icon = FOCUS_ICONS[i]
                      const selectedFocus = photoFocus ?? (profile.goal === 3 ? 0 : profile.goal)
                      return (
                        <button key={g} aria-pressed={selectedFocus === i} onClick={() => setPhotoFocus(i)}>
                          <span><Icon size={21} /></span>
                          {g}
                        </button>
                      )
                    })}
                  </div>
                  <button
                    className="primary"
                    onClick={() => {
                      if (accessible) speak('Abrindo câmera')
                      startCamera()
                    }}
                  >
                    <Lens />Abrir câmera<ArrowRight className="ml-auto" />
                  </button>
                  <label className="pick">
                    <ImagePlus />Escolher da galeria
                    <input
                      type="file"
                      accept="image/*"
                      onChange={e => {
                        const image = e.target.files?.[0]
                        if (image) startCamera(undefined, image)
                      }}
                    />
                  </label>
                </section>
                <button className="row" onClick={() => go('spots')}>
                  <MapPin />Fotografar uma pinta<ArrowRight />
                </button>
              </>
            )}

            {view === 'profile' && (
              <>
                <section className="profileCard">
                  {scanButton}
                  <div className="between">
                    <div>
                      <h2>{profile.name}</h2>
                      <p>{profile.email || 'Perfil neste aparelho'}</p>
                    </div>
                    <button
                      className="link"
                      onClick={() => {
                        originalProfile.current = profile
                        setEditing(true)
                        go('join')
                      }}
                    >
                      Editar perfil
                    </button>
                  </div>
                  <dl>
                    {steps.map((s, i) => (
                      <div key={s.key}>
                        <dt>{['Meu foco', 'Tipo de pele', 'Reação a produtos novos', 'Minha rotina'][i]}</dt>
                        <dd>{s.items[profile[s.key]]}</dd>
                      </div>
                    ))}
                    <div>
                      <dt>Abrir rotina em</dt>
                      <dd>{profile.period === 'am' ? 'Manhã' : profile.period === 'pm' ? 'Noite' : 'Automático'}</dd>
                    </div>
                    <div>
                      <dt>Aparência</dt>
                      <dd>
                        <button className="link inlineTheme" onClick={toggleTheme}>
                          {theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
                          {theme === 'dark' ? 'Tema escuro (toque para claro)' : 'Tema claro (toque para escuro)'}
                        </button>
                      </dd>
                    </div>
                  </dl>
                </section>

                <CommunityStatus cloud={cloud} />

                <section>
                  <h2>Aprendizado pessoal</h2>
                  <p>
                    {examples(entries).length} registros autorizados. A cada alteração, o modelo usa até 48 exemplos
                    distintos mais recentes. Apenas o treino coletivo, autorizado à parte, transmite dados.
                  </p>
                  {examples(entries).length > 0 && (
                    <button
                      className="link"
                      onClick={() =>
                        setConfirmState({
                          title: 'Limpar treinamento pessoal?',
                          message: 'Suas respostas de treino serão removidas, mantendo todas as fotos no diário.',
                          confirmLabel: 'Limpar treino',
                          danger: true,
                          action: () => updateEntries(entries.map(e => ({...e, vote: undefined}))),
                        })
                      }
                    >
                      Limpar treinamento pessoal
                    </button>
                  )}
                </section>

                <section>
                  <h2>Sobre e licenças</h2>
                  <p>DermaBridge 0.6.0 · Acompanhamento fotográfico e rotina cosmética. Não substitui avaliação médica.</p>
                  <details>
                    <summary>Componentes de código aberto</summary>
                    <p>Classificador local AAINA (licença MIT, ver public/AAINA-LICENSE.txt).</p>
                    <p>Detecção facial e malha 3D: MediaPipe Tasks Vision (Apache 2.0).</p>
                  </details>
                </section>

                <button
                  className="link danger"
                  onClick={() =>
                    setConfirmState({
                      title: 'Apagar todos os dados?',
                      message:
                        'Perfil, fotos, rotina e histórico pessoal deste aparelho serão apagados permanentemente.',
                      confirmLabel: 'Apagar tudo',
                      danger: true,
                      action: () => void eraseAllData(),
                    })
                  }
                >
                  <Trash2 />Apagar meus dados
                </button>
              </>
            )}

            {view === 'evolution' && (
              <Timeline list={entries} open={openEntry} photo={() => go('newPhoto')} />
            )}

            {(view === 'result' || view === 'summary') && entry && (
              <>
                <p>{formatDateTime(entry)} · {entry.spot?.name || goals[entry.goal]}</p>
                {entry.scan && <FaceReport scan={entry.scan} profile={profile} />}
                {entry.spot ? (
                  <Changes key={entry.time} all={entries} entry={entry} repeat={startCamera} />
                ) : entry.analysis ? (
                  <Zones entry={entry} first={firstFace} />
                ) : (
                  <section>
                    <img src={entry.image} alt="Área registrada" />
                    <p>Foto antiga sem identificação de ponto.</p>
                  </section>
                )}
                <section className="amarelo">
                  <h2>Para a consulta</h2>
                  <p>
                    Perfil informado · {skin[profile.skin]}<br />
                    Reação a produtos · {steps[2].items[profile.sensitive]}
                  </p>
                  <b>Não é diagnóstico. Se uma pinta surgir, mudar ou sangrar, procure um dermatologista.</b>
                </section>
                {view === 'result' ? (
                  <>
                    <Share key={`group${entry.time}`} entry={entry} cloud={cloud} />
                    <Feedback
                      key={entry.time}
                      entry={entry}
                      history={entries}
                      save={vote => updateEntries(entries.map(e => (e === entry ? {...e, vote} : e)))}
                    />
                    {!entry.area && (
                      <button className="primary" onClick={() => go('routine')}>
                        <Sparkles />Ver minha rotina
                      </button>
                    )}
                    <button className="link" onClick={() => go('summary')}>
                      <FileText />Resumo de evolução
                    </button>
                    <button
                      className="link danger"
                      onClick={() =>
                        setConfirmState({
                          title: 'Excluir esta foto?',
                          message:
                            'A foto e sua resposta pessoal serão removidas. Para retirar a contribuição coletiva, acesse Perfil.',
                          confirmLabel: 'Excluir foto',
                          danger: true,
                          action: () => {
                            updateEntries(entries.filter(e => e !== entry))
                            setSelectedIndex(0)
                            go('evolution')
                          },
                        })
                      }
                    >
                      <Trash2 />Excluir foto
                    </button>
                  </>
                ) : (
                  <button className="primary" onClick={() => window.print()}>
                    <Printer />Imprimir ou salvar em PDF
                  </button>
                )}
              </>
            )}
          </article>
        </>
      )}

      <ConfirmDialog
        options={confirmState}
        onConfirm={() => {
          const action = confirmState?.action
          setConfirmState(null)
          action?.()
        }}
        onCancel={() => setConfirmState(null)}
      />
    </main>
  )
}
