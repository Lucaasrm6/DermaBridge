import type {ReactNode} from 'react'
import {
  Accessibility,
  ArrowLeft,
  CalendarCheck,
  Camera as Lens,
  ChartNoAxesCombined,
  House,
  MapPin,
  Moon,
  Sun,
} from 'lucide-react'
import {titles, type Navigate, type View} from '../navigation'
import type {ThemeMode} from '../storage/prefs'
import {Brand} from './Welcome'

const NAV_TABS: {view: View; label: string; Icon: typeof House}[] = [
  {view: 'home', label: 'Início', Icon: House},
  {view: 'routine', label: 'Rotina', Icon: CalendarCheck},
  {view: 'newPhoto', label: 'Foto', Icon: Lens},
  {view: 'spots', label: 'Pintas', Icon: MapPin},
  {view: 'evolution', label: 'Evolução', Icon: ChartNoAxesCombined},
]

const VIEW_SUBTITLES: Partial<Record<View, string>> = {
  routine: 'Acompanhe manhã, noite e seu histórico semanal.',
  newPhoto: 'Escolha o foco da captura ou inicie o mapa facial 3D.',
  spots: 'Mapeie frente e costas e compare registros com segurança.',
  evolution: 'Filtre sua galeria e compare fotos lado a lado ou sobrepostas.',
  profile: 'Preferências, backup local, aprendizado e privacidade.',
  result: 'Análise visual local e opções de acompanhamento.',
  summary: 'Visualização pronta para impressão ou exportação em PDF.',
  observations: 'Registre características percebidas e diâmetro opcional.',
}

export function AppShell({
  view,
  activeTab,
  profileName,
  theme,
  accessible,
  journalError,
  storageWarning,
  go,
  goBack,
  onToggleTheme,
  onToggleAccess,
  children,
}: {
  view: View
  activeTab: View
  profileName: string
  theme: ThemeMode
  accessible: boolean
  journalError: string
  storageWarning: string
  go: Navigate
  goBack: () => void
  onToggleTheme: () => void
  onToggleAccess: () => void
  children: ReactNode
}) {
  const initial = (profileName.slice(0, 1) || 'U').toUpperCase()
  const displayName = profileName || 'Visitante'

  return (
    <div className={`appLayout${accessible ? ' large' : ''}${view === 'home' ? ' isHome' : ''}`}>
      {/* Tablet Rail (768–1099px) & Desktop Sidebar (>=1100px) */}
      <aside className="appSidebar" aria-label="Menu lateral">
        <button type="button" className="sidebarBrand" onClick={() => go('home')} aria-label="DermaBridge Início">
          <Brand />
        </button>

        <button type="button" className="sidebarCta" onClick={() => go('newPhoto')}>
          <Lens size={20} />
          <span className="sidebarLabel">Nova foto</span>
        </button>

        <nav className="sidebarNav" aria-label="Navegação principal">
          {NAV_TABS.map(({view: tabView, label, Icon}) => (
            <button
              key={tabView}
              type="button"
              className="sidebarNavItem"
              aria-current={activeTab === tabView ? 'page' : undefined}
              title={label}
              onClick={() => go(tabView)}
            >
              <Icon size={21} />
              <span className="sidebarLabel">{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebarFooter">
          <button
            type="button"
            className="sidebarUtil"
            aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
            title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
            onClick={onToggleTheme}
          >
            {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
            <span className="sidebarLabel">{theme === 'dark' ? 'Tema claro' : 'Tema escuro'}</span>
          </button>

          <button
            type="button"
            className="sidebarUtil access"
            role="switch"
            aria-checked={accessible}
            aria-label="Modo acessível, voz e texto ampliado"
            title="Modo acessível"
            onClick={onToggleAccess}
          >
            <Accessibility size={19} />
            <span className="sidebarLabel">Acessível</span>
            <i className="switchTrack" aria-hidden="true" />
          </button>

          <button
            type="button"
            className="sidebarProfile"
            aria-current={view === 'profile' ? 'page' : undefined}
            aria-label="Abrir perfil"
            onClick={() => go('profile')}
          >
            <span className="avatarCircle">{initial}</span>
            <span className="sidebarProfileMeta sidebarLabel">
              <b>{displayName}</b>
              <small>Meu perfil</small>
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header (<768px) */}
      <header className="mobileHeader">
        <div className="mobileHeaderInner">
          <button type="button" onClick={() => go('home')} aria-label="DermaBridge Início">
            <Brand />
          </button>
          <div className="mobileHeaderActions">
            <button
              type="button"
              className="iconBtn"
              aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
              onClick={onToggleTheme}
            >
              {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <button
              type="button"
              className="iconBtn accessIcon"
              role="switch"
              aria-checked={accessible}
              aria-label="Modo acessível, voz e texto ampliado"
              onClick={onToggleAccess}
            >
              <Accessibility size={19} />
            </button>
            <button
              type="button"
              className="avatarCircle"
              aria-label="Abrir perfil"
              onClick={() => go('profile')}
            >
              {initial}
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="appWorkspace">
        <article className="workspaceInner" key={view}>
          {view !== 'home' && (
            <div className="titlebar">
              <button type="button" className="backBtn" aria-label="Voltar" onClick={goBack}>
                <ArrowLeft size={20} />
              </button>
              <div className="titlebarText">
                <h1>{titles[view]}</h1>
                {VIEW_SUBTITLES[view] && <p className="titlebarSub">{VIEW_SUBTITLES[view]}</p>}
              </div>
            </div>
          )}

          {journalError && (
            <p className="alertBanner warn" role="alert">
              {journalError}
            </p>
          )}
          {storageWarning && (
            <p className="alertBanner warn" role="alert">
              {storageWarning}
            </p>
          )}

          {children}
        </article>
      </div>

      {/* Mobile Bottom Dock (<768px) */}
      <nav className="mobileDock" aria-label="Navegação móvel">
        {NAV_TABS.map(({view: tabView, label, Icon}) => (
          <button
            key={tabView}
            type="button"
            className={tabView === 'newPhoto' ? 'dockCentral' : 'dockItem'}
            aria-current={activeTab === tabView ? 'page' : undefined}
            onClick={() => go(tabView)}
          >
            <Icon size={21} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
