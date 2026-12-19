import {useState} from 'react'
import {ArrowRight,Columns2,GalleryVerticalEnd} from 'lucide-react'
import {Entry,goals} from './data'
import {dateOf,dateKey,shift} from './calendar'
import {Mascot} from './Smile'

export const stamp=(e:Entry)=>new Date(e.time).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})
const caption=(e:Entry)=>e.spot?.name||(e.area?'Área específica':goals[e.goal])
const group=(e:Entry)=>e.spot?.id??(e.area?'':'face')

export function Timeline({list,open,photo}:{list:Entry[],open:(i:number)=>void,photo:()=>void}){
 const [kind,filter]=useState(0)
 const [period,limit]=useState(0)
 const [selecting,select]=useState(false)
 const [pair,compare]=useState<Entry[]>([])
 const cutoff=period?dateOf(shift(dateKey(new Date()),1-period)):null
 cutoff?.setHours(0,0,0,0)
 const rows=list.filter(e=>(!kind||(kind===1?!e.area:e.area))&&(!cutoff||e.time>=cutoff.getTime()))
 const counts=new Map<string,number>()
 for(const e of rows){
  const id=group(e)
  if(id)counts.set(id,(counts.get(id)||0)+1)
 }
 const comparable=(e:Entry)=>(counts.get(group(e))||0)>1
 if(!list.length)return <section className="firstPhoto"><Mascot/><h2>Seu diário em fotos</h2>
  <p>Registre a primeira foto para acompanhar sua pele ao longo do tempo.</p>
  <button className="primary" onClick={photo}>Nova foto<ArrowRight/></button></section>
 return <>
 <div className="segment">{['Tudo','Rosto','Pintas'].map((k,i)=><button key={k} aria-pressed={i===kind} onClick={()=>{filter(i);compare([]);select(false)}}>{k}</button>)}</div>
 <div className="between filters"><b>{rows.length===1?'1 foto':rows.length+' fotos'}</b>
 <select aria-label="Período" value={period} onChange={e=>{limit(+e.target.value);compare([]);select(false)}}>
  <option value="0">Todo o período</option><option value="7">Últimos 7 dias</option><option value="30">Últimos 30 dias</option><option value="90">Últimos 90 dias</option>
 </select></div>
 {pair.length===2?<Comparison photos={pair} close={()=>{compare([]);select(false)}}/>:<>
 {rows.some(comparable)&&
 <button className="compareAction" aria-pressed={selecting} onClick={()=>{select(!selecting);compare([])}}><Columns2/>{selecting?'Cancelar seleção':'Comparar fotos'}</button>}
 {selecting&&!pair.length&&<p role="status">Escolha duas fotos do rosto ou do mesmo ponto.</p>}
 {pair.length===1&&<p role="status">Selecione outra foto {pair[0].spot?'do mesmo ponto':'do rosto'}. Toque na marcada para trocar a primeira.</p>}
 {!rows.length&&<section><GalleryVerticalEnd/><h2>Nenhuma foto nesse filtro</h2><button className="link" onClick={()=>{filter(0);limit(0)}}>Mostrar todas</button></section>}
 <div className="photos">{rows.map(e=><button key={e.time} onClick={()=>selecting?compare(pair.includes(e)?[]:[...pair,e]):open(list.indexOf(e))}
 disabled={selecting&&(pair.length?group(pair[0])!==group(e):!comparable(e))} aria-pressed={selecting?pair.includes(e):undefined}>
 <img loading="lazy" alt="" src={e.image}/><b>{caption(e)}</b><small>{stamp(e)}</small></button>)}</div>
 </>}
 </>
}

function Comparison({photos,close}:{photos:Entry[],close:()=>void}){
 const [split,slide]=useState(50)
 const [overlay,set]=useState(false)
 const ordered=[...photos].sort((a,b)=>a.time-b.time)
 return <div className="comparison">
  <div className="between"><h2>Comparação</h2><button className="link" onClick={close}>Fechar</button></div>
  <div className="segment">{['Lado a lado','Sobrepor'].map((s,i)=><button key={s} aria-pressed={overlay===!!i} onClick={()=>set(!!i)}>{s}</button>)}</div>
  {overlay?<><div className="compare">
   <img src={ordered[1].image} alt={stamp(ordered[1])}/>
   <img style={{clipPath:'inset(0 '+(100-split)+'% 0 0)'}} src={ordered[0].image} alt={stamp(ordered[0])}/><i style={{left:split+'%'}}/>
  </div><input type="range" aria-label="Deslizar entre fotos" value={split} onChange={e=>slide(+e.target.value)}/></>:
  <div className="pair">{ordered.map(e=><img key={e.time} src={e.image} alt={caption(e)}/>)}</div>}
  <div className="between">{ordered.map(e=><small key={e.time}>{stamp(e)}</small>)}</div>
  <p>A luz e o ângulo alteram a aparência. A comparação não é um diagnóstico.</p>
 </div>
}
