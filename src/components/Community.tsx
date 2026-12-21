import {createClient} from '@supabase/supabase-js'
import {useState, useEffect} from 'react'
import {Cloud, CloudOff, ShieldCheck} from 'lucide-react'
import {supabaseKey, supabaseUrl} from '../lib/config'
import type {Entry} from '../lib/data'
import {choices} from '../lib/learn'
import {keys} from '../storage/prefs'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let connection: ReturnType<typeof createClient<any, 'public'>> | undefined

function db() {
  return (connection ??= createClient(supabaseUrl, supabaseKey, {
    auth: {storageKey: 'derma-session-v1', detectSessionInUrl: false, autoRefreshToken: true},
    global: {fetch: (url, opts) => fetch(url, {...opts, signal: AbortSignal.timeout(16000)})},
  }))
}

type Center = {label: number; center: number[]}

export function useCommunity() {
  const [centers, setCenters] = useState<Center[]>([])
  const [status, setStatus] = useState('Conectando')
  const [mine, setMine] = useState<number>()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function refresh() {
    try {
      const api = db()
      const {data, error} = await api.from('db_centroids').select('label,center')
      if (error) throw error
      setCenters((data || []) as Center[])
      setStatus('Conectado')
      const session = await api.auth.getSession()
      if (session.error) throw session.error
      if (session.data.session) {
        const own = await api.from('db_contributions').select('label').maybeSingle()
        if (own.error) throw own.error
        setMine(own.data?.label)
      } else if (localStorage.getItem(keys.shared)) {
        setMessage('Sessão perdida. Não foi possível verificar a contribuição neste aparelho.')
      }
    } catch {
      setStatus('Offline')
      setCenters([])
    }
  }

  useEffect(() => {
    void refresh()
    const onOnline = () => void refresh()
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [])

  async function withdraw() {
    setBusy(true)
    try {
      const api = db()
      const session = (await api.auth.getSession()).data.session
      if (!session) throw new Error()
      const {error} = await api.from('db_contributions').delete().eq('owner_id', session.user.id)
      if (error) throw error
      const verify = await api.from('db_contributions').select('label')
      if (verify.error || verify.data?.length) throw new Error()
      setMine(undefined)
      localStorage.removeItem(keys.shared)
      await refresh()
      setMessage('Contribuição retirada. O modelo coletivo foi recalculado.')
      return true
    } catch {
      setMessage('Não foi possível confirmar a retirada. Reconecte e tente novamente.')
      return false
    } finally {
      setBusy(false)
    }
  }

  async function send(label: number, features: number[]) {
    setBusy(true)
    setMessage('')
    try {
      const api = db()
      const current = await api.auth.getSession()
      if (current.error) throw current.error
      if (!current.data.session) {
        if (localStorage.getItem(keys.shared)) throw new Error()
        const auth = await api.auth.signInAnonymously()
        if (auth.error || !auth.data.session) throw new Error()
      }
      localStorage.setItem(keys.shared, '1')
      const {error} = await api
        .from('db_contributions')
        .insert({features, label, terms: 'beta-1', adult_opt_in: true})
      if (error) throw error
      setMine(label)
      await refresh()
      setMessage('Contribuição registrada no Supabase.')
    } catch {
      await refresh()
      setMessage('Não foi possível confirmar o envio. Veja seu perfil e tente novamente mais tarde.')
    } finally {
      setBusy(false)
    }
  }

  return {status, centers, mine, busy, message, send, withdraw, refresh}
}

type Server = ReturnType<typeof useCommunity>

export function CommunityStatus({cloud}: {cloud: Server}) {
  const hasShared = cloud.mine !== undefined || (typeof window !== 'undefined' && !!localStorage.getItem(keys.shared))
  return (
    <section className="network">
      <h2>{cloud.status === 'Offline' ? <CloudOff /> : <Cloud />} Treino coletivo</h2>
      <p><strong>Supabase · {cloud.status}</strong></p>
      <p>
        O treino coletivo reúne uma contribuição por instalação. Há {cloud.centers.length} de 4 grupos com pelo
        menos 10 participantes. Comparações só aparecem com dois ou mais grupos.
      </p>
      {cloud.mine !== undefined && <p>Percepção enviada · {choices[cloud.mine]}</p>}
      {cloud.message && <p role="status">{cloud.message}</p>}
      {hasShared ? (
        <button disabled={cloud.busy} className="link" onClick={() => void cloud.withdraw()}>
          Retirar contribuição do servidor
        </button>
      ) : (
        <p>Participe pelo resultado de uma análise facial.</p>
      )}
      <button className="link" onClick={() => void cloud.refresh()}>Atualizar conexão</button>
    </section>
  )
}

export function Share({entry, cloud}: {entry: Entry; cloud: Server}) {
  const [adult, setAdult] = useState(false)
  const [consent, setConsent] = useState(false)
  const [label, setLabel] = useState(-1)
  const vector = entry.analysis?.vector
  if (!vector || entry.area) return null

  const x = [1, 3, 5, 30, 31, 32].map(i => Math.max(0, Math.min(10, Math.round(vector[i] + 5))))
  const ranked = cloud.centers
    .map(r => ({label: r.label, d: r.center.reduce((s, b, i) => s + (b - x[i]) ** 2, 0)}))
    .sort((a, b) => a.d - b.d)

  return (
    <section className="network">
      <h2><ShieldCheck /> Treino coletivo</h2>
      {ranked.length >= 2 && (
        <p>
          Semelhança experimental com as respostas do grupo ·{' '}
          {ranked[0].d > 24 || ranked[1].d - ranked[0].d < 3 ? 'Inconclusiva' : choices[ranked[0].label]}.
          Não indica doença.
        </p>
      )}
      {cloud.mine === undefined ? (
        <>
          <p>
            Participação opcional para melhorar as comparações de skincare entre usuários. Não treinamos detecção
            de câncer com suas respostas.
          </p>
          <details>
            <summary>Termos de participação · beta 1</summary>
            <p>
              Ao enviar, o projeto DermaBridge recebe seis números arredondados de variação de cor e textura, sua
              percepção, data, aceite e identificador aleatório do Supabase. Não enviamos foto, nome, e-mail ou dados
              das pintas. O provedor pode registrar o IP.
            </p>
            <p>
              Os dados podem ser sensíveis. Ficam em São Paulo até a retirada. A média de cada grupo com pelo menos 10
              contas é disponibilizada aos usuários. O agrupamento reduz a exposição, sem garantir anonimato. As médias
              são recalculadas quando você retira o exemplo.
            </p>
            <p>
              Retire em Perfil antes de desinstalar ou limpar o navegador. A sessão deste aparelho é necessária. Apagar
              só a foto ou o treino pessoal não retira sua contribuição. Uso livre sem participar. Não envie dados de
              terceiros.
            </p>
          </details>
          <label>
            Minha percepção
            <select
              value={label}
              onChange={e => {
                setLabel(+e.target.value)
                setConsent(false)
              }}
            >
              <option value={-1}>Escolha uma opção</option>
              {choices.map((s, i) => <option value={i} key={s}>{s}</option>)}
            </select>
          </label>
          <label>
            <input type="checkbox" checked={adult} onChange={e => setAdult(e.target.checked)} />
            Tenho 18 anos ou mais e a foto é minha.
          </label>
          <label>
            <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />
            Li os termos beta 1 e autorizo enviar os seis indicadores e a resposta ao Supabase para treino coletivo.
          </label>
          <button
            className="primary"
            disabled={!consent || !adult || label < 0 || cloud.busy}
            onClick={() => void cloud.send(label, x)}
          >
            {cloud.busy ? 'Enviando…' : 'Contribuir com esta análise'}
          </button>
        </>
      ) : (
        <p>Você já participa. Para trocar de exemplo, retire o anterior no Perfil.</p>
      )}
      <p role="status">{cloud.message}</p>
    </section>
  )
}
