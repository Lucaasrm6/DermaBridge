import {useState, useEffect, useRef, useCallback} from 'react'
import {
  Accessibility, ArrowRight, Camera as Lens, CircleDotDashed, Download,
  Droplets, Feather, FileText, ImagePlus, MapPin, Moon, Printer, ScanFace,
  Sparkles, Sun, Trash2, Upload,
} from 'lucide-react'
import {loadJournal, syncJournal, clearJournal, replaceJournal} from './storage/journal'
import {downloadBackup, exportBackup, parseBackup} from './storage/backup'
import {applyTheme, keys, readAccessible, readProfile, readTheme, writeJson, type ThemeMode} from './storage/prefs'
import {routineKey} from './lib/calendar'
import {type Spot, type Entry, type Profile, skin, goals} from './lib/data'
import {BACK_EVENT, type View} from './navigation'
import {hideSplash, setNativeTheme} from './native'
import {AppShell} from './components/AppShell'
import {CommunityStatus, Share, useCommunity} from './components/Community'
import {ConfirmDialog, type ConfirmOptions} from './components/ConfirmDialog'
import {Daily, Zones} from './components/Daily'
import {Guided, FaceReport} from './components/FaceMap'
import {Feedback, examples} from './components/Feedback'
import {Mascot} from './components/Smile'
import {SpotMap, Changes, Observations} from './components/Spots'
import {Timeline} from './components/Timeline'
import {Toast, type ToastTone} from './components/Toast'
import {Welcome, steps, blank} from './components/Welcome'
import Camera, {speak} from './components/Camera'

const FOCUS_ICONS = [Droplets, Sun, Feather, CircleDotDashed]

const formatDateTime = (e: Entry) =>
  new Date(e.time).toLocaleString('pt-BR', {dateStyle: 'short', timeStyle: 'short'})

type PendingConfirm = ConfirmOptions & {action: () => void}
type ToastState = {message: string; tone: ToastTone} | null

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
  const [toast, setToast] = useState<ToastState>(null)
  const [backupBusy, setBackupBusy] = useState(false)
  const [dropActive, setDropActive] = useState(false)

  const originalProfile = useRef(blank)
  const cloud = useCommunity()

  const notify = useCallback((message: string, tone: ToastTone = 'ok') => {
    setToast({message, tone})
  }, [])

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

  const openScan3d = useCallback(() => {
    setCameraOrigin(view)
    go('faceMap')
  }, [view, go])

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
    notify(entry.scan ? 'Mapa facial 3D salvo!' : entry.spot ? 'Registro de pinta salvo!' : 'Análise facial salva!')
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
      // Non-critical UI preference.
    }
  }

  function toggleAccess() {
    const next = !accessible
    setAccessible(next)
    persistPref(keys.accessible, next)
    if (next) speak('Modo acessível ativado.')
    else window.speechSynthesis?.cancel()
  }

  function finishProfile(data: Profile) {
    setProfile(data)
    persistPref(keys.profile, data)
    setEditing(false)
    go('home')
    notify('Perfil salvo com sucesso!')
  }

  async function handleExportBackup() {
    setBackupBusy(true)
    try {
      const blob = await exportBackup(profile, entries)
      await downloadBackup(blob)
      notify('Backup local exportado!')
    } catch (e) {
      notify((e as Error).message || 'Não foi possível exportar o backup.', 'warn')
    } finally {
      setBackupBusy(false)
    }
  }

  async function handleImportBackup(file?: File) {
    if (!file) return
    setBackupBusy(true)
    try {
      const payload = await parseBackup(file)
      const restored = await replaceJournal(payload.entries)
      setEntries(restored)
      setJournalReady(true)
      setJournalError('')
      writeJson(routineKey, payload.routineLog)
      if (payload.profile) {
        setProfile(payload.profile)
        persistPref(keys.profile, payload.profile)
      }
      setAccessible(payload.accessible)
      persistPref(keys.accessible, payload.accessible)
      setSelectedIndex(0)
      notify(`Backup restaurado (${restored.length} ${restored.length === 1 ? 'foto' : 'fotos'}).`)
    } catch (e) {
      notify((e as Error).message || 'Backup inválido.', 'warn')
    } finally {
      setBackupBusy(false)
    }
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
    notify('Todos os dados locais foram apagados.', 'info')
  }

  const entry = entries[selectedIndex]
  const firstFace = entry
    ? entries.filter(e => !e.spot && e.time <= entry.time && e.area === entry.area && e.goal === entry.goal).at(-1)
    : undefined

  const welcomeControls = (
    <>
      <button
        type="button"
        className="iconBtn"
        aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
        onClick={toggleTheme}
      >
        {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
      </button>
      <button
        type="button"
        className="iconBtn accessIcon"
        role="switch"
        aria-checked={accessible}
        aria-label="Modo acessível, voz e texto ampliado"
        onClick={toggleAccess}
      >
        <Accessibility size={19} />
      </button>
    </>
  )

  if (view === 'load') return <main className="empty" />

  if (view === 'faceMap') {
    return (
      <main className={accessible ? 'large' : ''}>
        <Guided profile={profile} access={accessible} save={saveEntry} close={() => go(cameraOrigin)} />
        {toast && <Toast message={toast.message} tone={toast.tone} onDone={() => setToast(null)} />}
      </main>
    )
  }

  if (view === 'join' || view === 'questions') {
    return (
      <>
        <Welcome
          p={profile}
          profile={setProfile}
          step={step}
          next={setStep}
          edit={editing}
          joining={view === 'join'}
          mode={welcomeControls}
          access={accessible}
          msg={storageWarning}
          go={go}
          finish={finishProfile}
          cancel={cancelEdit}
        />
        {toast && <Toast message={toast.message} tone={toast.tone} onDone={() => setToast(null)} />}
      </>
    )
  }

  if (view === 'camera') {
    return (
      <main className={accessible ? 'large' : ''}>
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
      </main>
    )
  }

  const activeTab: View =
    view === 'result' || view === 'summary'
      ? entry?.spot ? 'spots' : 'evolution'
      : view === 'observations' ? 'spots' : view

  const selectedFocus = photoFocus ?? (profile.goal === 3 ? 0 : profile.goal)

  return (
    <main>
      <AppShell
        view={view}
        activeTab={activeTab}
        profileName={profile.name}
        theme={theme}
        accessible={accessible}
        journalError={journalError}
        storageWarning={storageWarning}
        go={go}
        goBack={goBack}
        onToggleTheme={toggleTheme}
        onToggleAccess={toggleAccess}
      >
        {(view === 'home' || view === 'routine') && (
          <Daily
            profile={profile}
            history={entries}
            go={go}
            home={view === 'home'}
            open={openEntry}
            onScan3d={openScan3d}
            onRoutineDone={msg => notify(msg)}
          />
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
          <div className="focusStudio">
            <section className="card focusPhotoCard">
              <div className="ask">
                <Mascot />
                <div>
                  <span className="eyebrow">Análise facial local</span>
                  <h2>Qual é o foco da foto de hoje?</h2>
                </div>
              </div>
              <p>Para comparar ao longo do tempo, use sempre a mesma luz natural e o mesmo ângulo.</p>
              <div className="choices">
                {goals.slice(0, 3).map((g, i) => {
                  const Icon = FOCUS_ICONS[i]
                  return (
                    <button
                      type="button"
                      key={g}
                      aria-pressed={selectedFocus === i}
                      onClick={() => setPhotoFocus(i)}
                    >
                      <span className="choiceIcon"><Icon size={20} /></span>
                      <span>{g}</span>
                    </button>
                  )
                })}
              </div>
              <button
                type="button"
                className="primary"
                onClick={() => {
                  if (accessible) speak('Abrindo câmera')
                  startCamera()
                }}
              >
                <Lens size={20} /> Abrir câmera ao vivo <ArrowRight size={19} />
              </button>
              <label
                className={`dropPick${dropActive ? ' isDragging' : ''}`}
                onDragOver={e => {
                  e.preventDefault()
                  setDropActive(true)
                }}
                onDragLeave={() => setDropActive(false)}
                onDrop={e => {
                  e.preventDefault()
                  setDropActive(false)
                  const image = e.dataTransfer.files?.[0]
                  if (image) startCamera(undefined, image)
                }}
              >
                <ImagePlus size={19} />
                <span>Escolher ou arrastar imagem do aparelho</span>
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

            <div className="focusSide">
              <button type="button" className="card featureActionCard blue" onClick={openScan3d}>
                <span className="featureActionIcon"><ScanFace size={26} /></span>
                <div>
                  <span className="badge info">Experimental</span>
                  <h3>Mapa facial 3D · 3 fotos</h3>
                  <p>Captura guiada frontal e laterais com malha interativa de 468 vértices e textura por região.</p>
                </div>
                <ArrowRight size={20} />
              </button>

              <button type="button" className="card featureActionCard teal" onClick={() => go('spots')}>
                <span className="featureActionIcon"><MapPin size={26} /></span>
                <div>
                  <span className="badge ok">Corporal</span>
                  <h3>Fotografar uma pinta</h3>
                  <p>Marque frente ou costas, sobreponha a foto anterior e anote diâmetro manual.</p>
                </div>
                <ArrowRight size={20} />
              </button>
            </div>
          </div>
        )}

        {view === 'profile' && (
          <div className="profileGrid">
            <div className="profileCol">
              <section className="card profileCard">
                <div className="between">
                  <div>
                    <span className="eyebrow">Perfil local</span>
                    <h2>{profile.name}</h2>
                    <p>{profile.email || 'Dados salvos apenas neste aparelho'}</p>
                  </div>
                  <button
                    type="button"
                    className="link compact"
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
                      <button type="button" className="link compact inlineTheme" onClick={toggleTheme}>
                        {theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
                        {theme === 'dark' ? 'Tema escuro (mudar para claro)' : 'Tema claro (mudar para escuro)'}
                      </button>
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="card backupCard">
                <span className="eyebrow">Portabilidade offline</span>
                <h2>Backup local</h2>
                <p>
                  Exporte perfil, calendário de rotina e fotos em um arquivo <code>.json</code> para transferir entre
                  PC, tablet e celular sem enviar nada para a nuvem.
                </p>
                <div className="backupActions">
                  <button type="button" className="primary" disabled={backupBusy} onClick={() => void handleExportBackup()}>
                    <Download size={18} /> Exportar backup
                  </button>
                  <label className="dropPick">
                    <Upload size={18} />
                    <span>Importar backup (.json)</span>
                    <input
                      type="file"
                      accept="application/json,.json"
                      disabled={backupBusy}
                      onChange={e => {
                        const file = e.target.files?.[0]
                        e.target.value = ''
                        if (file) {
                          setConfirmState({
                            title: 'Restaurar backup local?',
                            message:
                              'As fotos e o calendário atuais neste aparelho serão substituídos pelos dados do arquivo selecionado.',
                            confirmLabel: 'Importar backup',
                            action: () => void handleImportBackup(file),
                          })
                        }
                      }}
                    />
                  </label>
                </div>
              </section>
            </div>

            <div className="profileCol">
              <CommunityStatus cloud={cloud} />

              <section className="card">
                <h2>Aprendizado pessoal</h2>
                <p>
                  {examples(entries).length} registros autorizados. A cada alteração, o modelo usa até 48 exemplos
                  distintos mais recentes. Apenas o treino coletivo, autorizado à parte, transmite dados.
                </p>
                {examples(entries).length > 0 && (
                  <button
                    type="button"
                    className="link"
                    onClick={() =>
                      setConfirmState({
                        title: 'Limpar treinamento pessoal?',
                        message: 'Suas respostas de treino serão removidas, mantendo todas as fotos no diário.',
                        confirmLabel: 'Limpar treino',
                        danger: true,
                        action: () => {
                          updateEntries(entries.map(e => ({...e, vote: undefined})))
                          notify('Treinamento pessoal limpo.', 'info')
                        },
                      })
                    }
                  >
                    Limpar treinamento pessoal
                  </button>
                )}
              </section>

              <section className="card">
                <h2>Sobre e licenças</h2>
                <p>
                  DermaBridge 0.7.0 · Acompanhamento fotográfico e rotina cosmética para celular, tablet e computador.
                  Não substitui avaliação médica.
                </p>
                <details>
                  <summary>Componentes de código aberto</summary>
                  <p>Classificador local AAINA (licença MIT, ver public/AAINA-LICENSE.txt).</p>
                  <p>Detecção facial e malha 3D: MediaPipe Tasks Vision (Apache 2.0).</p>
                </details>
              </section>

              <button
                type="button"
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
                <Trash2 size={18} /> Apagar meus dados
              </button>
            </div>
          </div>
        )}

        {view === 'evolution' && (
          <Timeline list={entries} open={openEntry} photo={() => go('newPhoto')} />
        )}

        {(view === 'result' || view === 'summary') && entry && (
          <div className="resultWrapper">
            <p className="resultStamp">
              {formatDateTime(entry)} · <b>{entry.spot?.name || goals[entry.goal]}</b>
            </p>
            <div className="resultGrid">
              <div className="resultPrimary">
                {entry.scan && <FaceReport scan={entry.scan} profile={profile} layout="mesh" />}
                {entry.spot ? (
                  <Changes key={entry.time} all={entries} entry={entry} repeat={startCamera} />
                ) : entry.analysis ? (
                  <Zones entry={entry} first={firstFace} layout="visual" />
                ) : (
                  <section className="card">
                    <img className="samplePhoto" src={entry.image} alt="Área registrada" />
                    <p>Foto antiga sem identificação de ponto.</p>
                  </section>
                )}
              </div>

              <div className="resultAside">
                {entry.scan && <FaceReport scan={entry.scan} profile={profile} layout="details" />}
                {!entry.spot && entry.analysis && (
                  <Zones entry={entry} first={firstFace} layout="metrics" />
                )}

                <section className="card calloutWarn">
                  <h2>Para a consulta</h2>
                  <p>
                    Perfil informado · {skin[profile.skin]}<br />
                    Reação a produtos · {steps[2].items[profile.sensitive]}
                  </p>
                  <b>Não é diagnóstico. Se uma pinta surgir, mudar ou sangrar, procure um dermatologista.</b>
                </section>

                {view === 'result' ? (
                  <>
                    <div className="resultActions">
                      {!entry.area && (
                        <button type="button" className="primary" onClick={() => go('routine')}>
                          <Sparkles size={19} /> Ver minha rotina
                        </button>
                      )}
                      <button type="button" className="secondaryBtn" onClick={() => go('summary')}>
                        <FileText size={18} /> Resumo de evolução
                      </button>
                      <button
                        type="button"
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
                              notify('Foto excluída do histórico.', 'info')
                            },
                          })
                        }
                      >
                        <Trash2 size={17} /> Excluir foto
                      </button>
                    </div>

                    <Feedback
                      key={entry.time}
                      entry={entry}
                      history={entries}
                      save={vote => {
                        updateEntries(entries.map(e => (e === entry ? {...e, vote} : e)))
                        notify(vote === undefined ? 'Resposta retirada do treino.' : 'Exemplo salvo no modelo local.')
                      }}
                    />

                    <Share key={`group${entry.time}`} entry={entry} cloud={cloud} />
                  </>
                ) : (
                  <button type="button" className="primary" onClick={() => window.print()}>
                    <Printer size={19} /> Imprimir ou salvar em PDF
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </AppShell>

      <ConfirmDialog
        options={confirmState}
        onConfirm={() => {
          const action = confirmState?.action
          setConfirmState(null)
          action?.()
        }}
        onCancel={() => setConfirmState(null)}
      />

      {toast && <Toast message={toast.message} tone={toast.tone} onDone={() => setToast(null)} />}
    </main>
  )
}
