import {useState} from 'react'
import {ArrowRight,Check,Droplets,Sun,Moon,ScanFace,MapPin,ChevronRight,Sparkles,Shield,FlaskConical} from 'lucide-react'
import {Entry,Profile,routine,goals,patterns} from './data'
import {when} from './Spots'
export function Daily({profile:p,history,go,home,start,open}:{profile:Profile;history:Entry[];go:(v:string)=>void;home:boolean;start:()=>void;open:(i:number)=>void}){
 const [pm,change]=useState(new Date().getHours()>=18)
 const face=history.find(e=>!!e.analysis)
 const products=routine(p,face).filter(r=>!pm||r.step!=='Proteção Solar')
 const today=new Date(),day=today.toLocaleDateString('sv-SE')
 const key='db-tasks'
 const [done,mark]=useState<string[]>(()=>{try{const value=JSON.parse(localStorage.getItem(key)||'{}');return value.day===day?value.done:[]}catch{return []}})
 const ids=products.map(r=>(pm?'night':'day')+r.product_name)
 const n=ids.filter(id=>done.includes(id)).length
 const toggle=(id:string)=>{
  const d=done.includes(id)?done.filter(i=>i!==id):done.concat(id)
  mark(d);try{localStorage.setItem(key,JSON.stringify({day,done:d}))}catch{}
 }
 const count=new Set(history.map(e=>e.spot?.id).filter(Boolean)).size
 return <div className="daily">
 {home&&<><div className="hello"><div><div className="eyebrow">{today.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})}</div>
 <h1>Olá, {p.name.split(' ')[0]}<em>.</em></h1></div><button className="avatar" aria-label="Meu perfil" onClick={()=>go('Perfil')}>{p.name[0].toUpperCase()}</button></div>
 <div className="feature"><img src="/skin.png" alt=""/><div><span><ScanFace size={18}/> Análise facial</span><h2>Como está sua<br/>pele hoje?</h2>
 <button onClick={start}>Analisar rosto <ArrowRight size={18}/></button></div></div></>}
 <section className="tasks">
 <div className="between"><div><h2>{home?'Rotina de hoje':goals[p.goal]}</h2><p>{n===products.length?'Rotina concluída':n+' de '+products.length+' etapas concluídas'}</p></div><div className="dial" style={{background:'conic-gradient(#008ac6 '+100*n/products.length+'%,#e4eff7 0)'}}><b>{Math.round(100*n/products.length)}%</b></div></div>
 <div className="segment">{[Sun,Moon].map((Icon,i)=><button key={i} aria-pressed={pm===!!i} onClick={()=>change(!!i)}><Icon size={18}/>{i?'Noite':'Manhã'}</button>)}</div>
 {products.map((r,i)=>{
 const Icon=r.step==='Limpeza'?Droplets:r.step==='Tratamento'?FlaskConical:r.step==='Proteção Solar'?Shield:Sparkles
 const checked=done.includes(ids[i])
 return <div key={r.step} className="product"><button onClick={()=>toggle(ids[i])} aria-pressed={checked}><span className="stepIcon"><Icon size={21}/></span><span><b>{r.step}</b><small>{r.brand} · {r.product_name}</small></span><i>{checked&&<Check size={16}/>}</i></button>
 {!home&&<p>{r.why} {r.step==='Proteção Solar'?'Consulte as instruções de reaplicação no rótulo.':''}</p>}</div>})}
 {home?<button className="more" onClick={()=>go('Rotina')}>Detalhar cuidados<ChevronRight size={17}/></button>:<p>Rotina sugerida pelo perfil{face?' e pelo registro de '+when(face):''}. Confira a tolerância com seu profissional. Não trate pintas com cosméticos.</p>}</section>
 {home&&<div className="shortcuts"><button onClick={()=>go('Pintas')}><MapPin/>Mapa de pintas<small>{count} ponto(s)</small></button><button onClick={()=>go('Evolução')}><Sparkles/>Evolução<small>{history.length} registro(s)</small></button></div>}
 {home&&face&&<button className="row" onClick={()=>open(history.indexOf(face))}><img src={face.image} alt=""/><span>Último registro facial<br/>{when(face)} · {patterns[face.analysis!.result]||'Inconclusivo'}</span><ChevronRight/></button>}
 </div>
}
export function Zones({entry,first}:{entry:Entry;first?:Entry}){
 const a=entry.analysis!
 const [m,set]=useState(0)
 const base=first?.analysis
 return <>
 <section className="zones"><div className="between"><div><strong>Análise local · AAINA</strong><h2>{patterns[a.result]||'Inconclusivo'}</h2></div><img src={entry.image} className="thumb" alt="Registro facial"/></div>
 <p>O modelo escolhe o padrão mais parecido entre acne aparente, pele seca ou oleosa. Não tem uma classe para pele equilibrada e pode errar.</p>
 {a.zones&&<><h2>Detalhes por região</h2>
 <div className="segment">{['Brilho','Textura','Cor'].map((t,i)=><button key={t} aria-pressed={m===i} onClick={()=>set(i)}>{t}</button>)}</div>
 {a.zones.map((v,i)=><div className="metric" key={i}><b>{['Testa','Nariz','Bochecha à esquerda da foto','Bochecha à direita da foto','Queixo'][i]}</b><span>{base?.zones&&first!==entry?base.zones[i][m]+' → ':''}{v[m]}</span><div><i style={{width:v[m]+'%'}}/></div></div>)}
 <p>{['Luminosidade média nas áreas da imagem. A luz ambiente também altera este valor.','Diferenças locais entre pixels. Foco, pelos e maquiagem alteram o contraste.','Participação do vermelho em relação aos demais canais da imagem. Não mede inflamação.'][m]} Escala fotográfica de 0 a 100. Regiões aproximadas, sem valor clínico.</p></>}
 <p>Brilho geral · {entry.brightness}/255</p></section>
 {first&&first!==entry&&<section><h2>Desde a primeira foto</h2><div className="grid grid-cols-2 gap-2">{[first,entry].map(e=><figure key={e.time}><img src={e.image} alt="Comparação facial"/>{when(e)}</figure>)}</div><p>Compare sob a mesma luz. Os valores não medem hidratação nem gravidade.</p></section>}</>
}
