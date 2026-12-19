import {useState} from 'react'
import {Camera,Check,Sun,Moon,MapPin,ChevronRight,Images} from 'lucide-react'
import {Entry,Profile,routine,goals,patterns} from './data'
import {when} from './Spots'
import {Mascot} from './Smile'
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
 const complete=n===products.length
 const greeting=p.name==='Visitante'?'Olá!':'Olá, '+p.name.split(' ')[0]+'!'
 return <div className="daily">
 {home&&<>
  <div className="hello">
   <h1>{greeting}</h1>
   <time dateTime={day}>{today.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})}</time>
  </div>
  <div className="feature">
   <div>
    <h2>Como está sua<br/>pele hoje?</h2>
    <button onClick={start}><Camera size={18}/>Analisar rosto</button>
   </div>
   <Mascot happy={complete}/>
  </div>
 </>}
 <section className="tasks">
 <div className="between">
  <div>
   <h2>{home?'Rotina de hoje':goals[p.goal]}</h2>
   <p role="status">{complete?'Você completou a rotina!':n+' de '+products.length+' etapas concluídas'}</p>
  </div>
  {complete?<div className="celebrate">{home?<Check size={26}/>:<Mascot happy/>}</div>:
   <div className="dial">
    <svg viewBox="0 0 44 44" aria-hidden="true">
     <circle cx="22" cy="22" r="19"/>
     <circle cx="22" cy="22" r="19" pathLength="100" strokeDasharray="100" strokeDashoffset={100-100*n/products.length}/>
    </svg>
    <b>{Math.round(100*n/products.length)}%</b>
   </div>}
 </div>
 <div className="segment">{[Sun,Moon].map((Icon,i)=><button key={i} aria-pressed={pm===!!i} onClick={()=>change(!!i)}><Icon size={18}/>{i?'Noite':'Manhã'}</button>)}</div>
 {products.map((r,i)=>{
 const checked=done.includes(ids[i])
 return <div key={ids[i]} className="product"><button onClick={()=>toggle(ids[i])} aria-pressed={checked}><Bottle step={r.step}/><span><b>{r.step}</b><small>{r.brand} · {r.product_name}</small></span><i>{checked&&<Check size={16}/>}</i></button>
 {!home&&<p>{r.why} {r.step==='Proteção Solar'?'Consulte as instruções de reaplicação no rótulo.':''}</p>}</div>})}
 {home?<button className="more" onClick={()=>go('Rotina')}>Ver detalhes da rotina<ChevronRight size={17}/></button>:<p>Rotina sugerida pelo perfil{face?' e pelo registro de '+when(face):''}. Confira a tolerância com seu profissional. Não trate pintas com cosméticos.</p>}</section>
 {home&&history.length>0&&<div className="shortcuts"><button onClick={()=>go('Pintas')}><MapPin/>Mapa de pintas<small>{count===1?'1 ponto':count+' pontos'}</small></button><button onClick={()=>go('Evolução')}><Images/>Evolução<small>{history.length===1?'1 registro':history.length+' registros'}</small></button></div>}
 {home&&face&&<button className="row" onClick={()=>open(history.indexOf(face))}><img src={face.image} alt=""/><span>Último registro facial<br/>{when(face)} · {patterns[face.analysis!.result]||'Inconclusivo'}</span><ChevronRight/></button>}
 </div>
}
function Bottle({step}:{step:string}){
 const lotion=step==='Hidratação',sun=step==='Proteção Solar',pump=step==='Limpeza'
 const color=lotion?'#119787':sun?'#ee851b':pump?'#1b8ad9':'#8657d3'
 return <svg viewBox="0 0 48 48" className="bottle" aria-hidden="true">
  <rect width="48" height="48" rx="16" fill={color} opacity=".11"/>
  <g transform="rotate(10 24 24)" fill={color}>
   {lotion?<><rect x="10" y="19" width="28" height="19" rx="6"/><rect x="10" y="14" width="28" height="7" rx="3" fill="#104f66"/><path stroke="white" d="M10 21h28"/></>:
    sun?<><path d="M12 9H36L33 34H15Z"/><rect x="15" y="35" width="18" height="5" rx="2"/><path stroke="white" d="M12 12h24"/></>:
    <>{pump?<path d="M19 16v-5h3V8h-6l-2 2-2-2 3-3h14v3h-3v3h3v5Z"/>:<rect x="19" y="5" width="10" height="13" rx="5"/>}
    <rect x="13" y="16" width="22" height="24" rx="5"/>
    <rect x="17" y="13" width="14" height="4" rx="1" fill="#173f77"/></>}
   <path d={lotion?'M14 25v7':sun?'M16 15l1 13':'M17 21v13'} stroke="white" strokeOpacity=".5" strokeWidth="2" strokeLinecap="round"/>
   <g transform={sun?'translate(24 22)':'translate(25 28)'} fill="white">
    {sun?<><circle r="3.5"/><path d="M0-5v-2m0 12v2m-5-7h-2M5 0h2M4 4l1 1m-9-9-1-1m9 1 1-1m-9 9-1 1" stroke="white" strokeWidth="1.5" strokeLinecap="round"/></>:<path d="M0-6Q-8 4 0 5Q8 4 0-6"/>}
   </g>
  </g>
 </svg>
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
