import {care} from './FaceMap'
import {dateKey,dateOf,shift,week,readLog,writeDay,Log} from './calendar'
import {useState,useEffect} from 'react'
import {Camera,Check,Sun,Moon,ChevronLeft,ChevronRight} from 'lucide-react'
import {Entry,Profile,routine,goals,patterns} from './data'
import {when} from './Spots'
import {Mascot} from './Smile'
export function Daily({profile:p,history,go,home,open}:{profile:Profile;history:Entry[];go:(v:string)=>void;home:boolean;open:(i:number)=>void}){
 const [pm,change]=useState(p.period==='pm'||(p.period!=='am'&&new Date().getHours()>=18))
 const face=history.find(e=>!!e.analysis)
 const [day,setDay]=useState(()=>dateKey(new Date()))
 const [past,select]=useState('')
 const [failed,report]=useState(false)
 const [log,update]=useState<Log>({})
 useEffect(()=>{
  function refresh(){
   const now=new Date(),key=dateKey(now)
   if(key!==day){setDay(key);select('');change(p.period==='pm'||(p.period!=='am'&&now.getHours()>=18))}
   try{update(readLog(localStorage));report(false)}catch{report(true)}
  }
  refresh()
  const timer=setInterval(()=>{if(day!==dateKey(new Date()))refresh()},30000)
  window.addEventListener('focus',refresh)
  window.addEventListener('storage',refresh)
  return ()=>{clearInterval(timer);window.removeEventListener('focus',refresh);window.removeEventListener('storage',refresh)}
 },[day,p.period])
 useEffect(()=>{if(home)select('')},[home])
 const selected=home?day:past||day
 const today=selected===day
 const record=log[selected]
 const plan=record?.plan||routine(p,face)
 const products=plan.filter(r=>!pm||r.step!=='Proteção Solar')
 const prefix=pm?'night':'day'
 const ids=products.map(r=>prefix+r.product_name)
 const done=record?.done||[]
 const n=ids.filter(id=>done.includes(id)).length
 const complete=n===products.length
 function toggle(id:string){
  if(!today || day!==dateKey(new Date()))return
  try{
   const previous=readLog(localStorage)[day]?.done||[]
   const next=previous.includes(id)?previous.filter(x=>x!==id):[...previous,id]
   update(writeDay(localStorage,day,{done:next,plan}))
   report(false)
  }catch{report(true)}
 }
 const days=week(selected)
 const greeting=p.name==='Visitante'?'Olá!':'Olá, '+p.name.split(' ')[0]+'!'
 const date=dateOf(selected)
 return <div className="daily">
 {home?<div className={'morning'+(pm?' evening':'')}>
  <Landscape night={pm}/>
  <div className="hello">
   <time dateTime={day}>{date.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})}</time>
   <h1>{greeting}</h1>
   <button onClick={()=>go(p.goal===3?'Pintas':'Nova foto')}><Camera size={17}/>{p.goal===3?'Ver pintas':'Nova foto'}</button>
  </div>
  <Mascot happy={complete} sleepy={pm&&!complete}/>
 </div>:<div className="between month">
  <button aria-label="Semana anterior" onClick={()=>select(shift(selected,-7))}><ChevronLeft/></button>
  <b aria-live="polite">{date.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</b>
  <button disabled={days.includes(day)} aria-label="Próxima semana" onClick={()=>select([day,shift(selected,7)].sort()[0])}><ChevronRight/></button>
 </div>}
 <div className="week" aria-label="Calendário semanal">
 {days.map((key,i)=>{
  const count=log[key]?.done.length||0
  return <button key={key} disabled={key>day} aria-current={key===day?'date':undefined}
   aria-pressed={selected===key} aria-label={dateOf(key).toLocaleDateString('pt-BR')+', '+count+' etapas registradas'}
   onClick={()=>{select(key);if(home)go('Rotina')}}>
   <span>{['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'][i]}</span>
   <b>{Number(key.slice(-2))}</b><i className={count?'marked':''}/>
  </button>
 })}
 </div>
 {failed&&<p role="alert">Não foi possível acessar ou salvar a rotina neste aparelho. Verifique o armazenamento.</p>}
 {!today&&<div className="between"><b>{date.toLocaleDateString('pt-BR')}</b><button className="link" onClick={()=>select('')}>Voltar a hoje</button></div>}
 {!today&&!record?.plan?<section><h2>{done.length?'Etapas registradas':'Sem registros neste dia'}</h2>
 {done.map(id=><p key={id}>{id.startsWith('night')?'Noite':'Manhã'} · {id.replace(/^(day|night)/,'')}</p>)}
 {!done.length&&<p>As etapas que você marcar hoje ficam salvas no calendário.</p>}</section>:
 <section className="tasks">
 <div className="between">
  <div>
   <h2>{today?'Rotina de hoje':'Rotina registrada'}</h2>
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
 return <div key={ids[i]} className="product"><button disabled={!today} onClick={()=>toggle(ids[i])} aria-pressed={checked}><Bottle step={r.step}/><span><b>{r.step}</b><small>{r.brand}{!home&&' · '+r.product_name}</small></span><i>{checked&&<Check size={16}/>}</i></button>
 {!home&&today&&<p>{r.why} {r.step==='Proteção Solar'?'Consulte as instruções de reaplicação no rótulo.':''}</p>}</div>})}
 {home?<button className="more" onClick={()=>go('Rotina')}>Ver rotina e histórico<ChevronRight size={17}/></button>:today&&<p>Rotina sugerida para o dia. Confira a tolerância com seu profissional. Não trate pintas com cosméticos.</p>}</section>}
 {!home&&today&&face?.scan&&<section><h2>Cuidados do mapa facial</h2>{care(face.scan,p).map(t=><p key={t}>{t}</p>)}</section>}
 {home&&face&&<button className="row" onClick={()=>open(history.indexOf(face))}><img src={face.image} alt=""/><span>Último registro facial<br/>{when(face)} · {patterns[face.analysis!.result]||'Inconclusivo'}</span><ChevronRight/></button>}
 </div>
}
function Landscape({night}:{night:boolean}){
 return <svg className="landscape" viewBox="0 0 400 170" preserveAspectRatio="none" aria-hidden="true">
  {night?<path fill="#fff" d="M237 20a19 19 0 1 0 26 26 22 22 0 0 1-26-26"/>:<circle cx="243" cy="48" r="23" fill="#ffda88"/>}
  <path fill="#fff" opacity=".83" d="M165 74q1-12 16-12a19 19 0 0 1 36-6q16-5 21 8 10 0 14 10zM331 38q0-9 13-9a18 18 0 0 1 34-2q14-3 19 11z"/>
  <path fill="#a2d6f3" d="M0 135Q86 161 180 114T400 88V170H0Z"/>
  <path fill="#71b6e9" d="M0 144Q147 177 290 117T400 100V170H0Z"/>
  <path fill="#fff" d="M0 139C135 193 235 109 400 146V170H0Z"/>
 </svg>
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
