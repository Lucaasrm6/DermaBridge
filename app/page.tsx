'use client'
import {Guided,FaceReport} from './FaceMap'
import {Timeline} from './Timeline'
import {routineKey} from './calendar'
import {useState,useEffect,useRef} from 'react'
import {Accessibility,ArrowLeft,ArrowRight,Camera as Lens,Droplets,Feather,ChartNoAxesCombined,House,Printer,Sparkles,CalendarCheck,Sun,Trash2,CircleDotDashed,FileText} from 'lucide-react'
import {journal} from './history'
import {CommunityStatus,Share,useCommunity} from './Community'
import {Daily,Zones} from './Daily'
import {SpotMap,Changes,Observations} from './Spots'
import {MapPin,ImagePlus} from 'lucide-react'
import {Spot,Entry,Profile,skin,goals} from './data'
import {Feedback,examples} from './Feedback'
import Camera,{speak} from './Camera'
import {Brand,Welcome,steps,blank} from './Welcome'
import {Mascot} from './Smile'
const tabs=['Início','Rotina','Foto','Pintas','Evolução']
const icons=[Droplets,Sun,Feather,CircleDotDashed]
const date=(e:Entry)=>new Date(e.time).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})
const storage='derma-photos-2'
export default function Page(){
 const [view,set]=useState('load'),[p,profile]=useState(blank),[step,next]=useState(0),[access,toggle]=useState(false),[list,update]=useState<Entry[]>([]),[index,choose]=useState(0),[msg,warn]=useState(''),[edit,editing]=useState(false)
 const [file,pick]=useState<File>()
 const [focus,setFocus]=useState<number>()
 const [origin,from]=useState('Evolução')
 const [side,turn]=useState(0)
 const [location,locate]=useState<number[]>([])
 const [label,rename]=useState('')
 const [readable,allowWrite]=useState(false)
 const [journalError,notify]=useState('')
 const original=useRef(blank)
 const [cameraOrigin,remember]=useState('Início')
 const [spot,track]=useState<Spot>(),[pending,draft]=useState<Entry>(),cloud=useCommunity()
 function start(s?:Spot,image?:File){
  pick(image);remember(view);track(s);go('camera')
 }
 function open(i:number){from(view);choose(i);go('Resultado')}
 function save(e:Entry){locate([]);rename('');from(e.spot?"Pintas":"Evolução");revise([e,...list]);choose(0);draft(undefined);go('Resultado')}
 function go(v:string){
  if(view==='Observações'&&v!=='Resultado'&&!confirm('Descartar foto e observações?'))return
  if(v==='Nova foto'&&view!=='camera')setFocus(undefined)
  if(v!=='camera')pick(undefined)
  if(v!=='camera')track(undefined)
  if(v!=='Observações')draft(undefined)
  set(v);window.scrollTo(0,0)
 }
 function cancelEdit(){profile(original.current);editing(false);go('Perfil')}
 function back(){
  if(view==='questions'){if(step){next(step-1);window.scrollTo(0,0)}else go('join');return}
  if(view==='join'&&edit){cancelEdit();return}
  go(view==='camera'?cameraOrigin:view==='Resumo de evolução'?'Resultado':view==='Resultado'?origin:view==='Observações'?'Pintas':'Início')
 }
 useEffect(()=>{
  function handle(event:Event){
   if(view==='Início'||view==='load'||(view==='join'&&!edit))return
   event.preventDefault()
   if(!document.querySelector('.camera [aria-busy=true]'))back()
  }
  window.addEventListener('derma-back',handle)
  return ()=>window.removeEventListener('derma-back',handle)
 })

 function persist(k:string,x:unknown){try{localStorage.setItem(k,JSON.stringify(x));warn('')}catch{warn('Sem espaço para salvar. Os dados novos ficam apenas nesta sessão.')}}
 useEffect(()=>{void (async()=>{
 try{
 const saved=JSON.parse(localStorage.getItem('db-profile')||'null')
 toggle(localStorage.getItem('db-access')==='true')
 try{
  const cached=await journal()??JSON.parse(localStorage.getItem(storage)||'[]')
  if(!Array.isArray(cached))throw Error()
  update(cached)
  allowWrite(true)
 }catch{notify('Histórico indisponível. Para proteger as fotos anteriores, novas alterações ficarão só nesta sessão.')}
 if(saved?.name){profile(saved);set('Início');return}
 }catch{warn('Armazenamento indisponível.')}
 set('join')
 })()},[])
 function revise(records:Entry[]){
  update(records)
  if(!readable)return
  journal(records).then(()=>{
   localStorage.removeItem(storage)
   notify('')
  }).catch(()=>notify('Alterações nas fotos apenas nesta sessão. Verifique o espaço livre no aparelho.'))
 }
 function finish(data:Profile){profile(data);persist('db-profile',data);editing(false);go('Início')}
 const entry=list[index],first=entry?list.filter(e=>!e.spot&&e.time<=entry.time&&e.area===entry.area&&e.goal===entry.goal).at(-1):null
 const bio=entry?.analysis
 async function remove(){if(confirm('Apagar perfil, fotos e histórico pessoal deste navegador, inclusive da versão anterior?')){
 if(localStorage.getItem('derma-shared')&&!(await cloud.withdraw())){warn('Reconecte para confirmar a retirada antes de apagar seus dados.');return}
 try{await journal([]);for(const k of [routineKey,'db-tasks','db-profile',storage,'dermabridge.v1','db-access'])localStorage.removeItem(k)}catch{warn('Falha ao apagar o armazenamento.');return}
 allowWrite(true);notify('');turn(0);locate([]);rename('');setFocus(undefined);update([]);profile(blank);editing(false);toggle(false);choose(0);next(0);go('join')
 }}
 const mode=<button className="access" aria-label="Modo acessível, voz e texto ampliado" role="switch" aria-checked={access} onClick={()=>{toggle(!access);persist('db-access',!access);if(!access)speak('Modo acessível ativado.');else window.speechSynthesis?.cancel()}}><Accessibility/><span>Modo acessível</span><i/></button>
 const cta=<button className="primary" onClick={()=>{if(access)speak('Abrindo câmera');start()}}><Lens/>Abrir câmera<ArrowRight className="ml-auto"/></button>
 const scanButton=<button className="compareAction scanCTA" onClick={()=>{remember(view);go('Mapa facial')}}><Lens/>Mapa facial 3D · 3 fotos<ArrowRight/></button>
 if(view==='Mapa facial')return <main className={access?'large':''}><Guided profile={p} access={access} save={save} close={()=>go(cameraOrigin)}/></main>
 if(view==='load')return <main className="empty"/>
 if(view==='join'||view==='questions')return <Welcome {...{p,profile,step,next,edit,mode,access,msg,go,finish}} joining={view==='join'} cancel={cancelEdit}/>
 return <main className={(access?'large ':'')+(view==='Início'?'home':'')}>
 {view==='camera'?<Camera initial={file} goal={spot?3:focus??(p.goal===3?0:p.goal)} access={access} reference={spot?list.find(e=>e.spot?.id===spot.id)?.image:undefined} close={()=>go(cameraOrigin)} save={e=>{if(spot){draft({...e,spot});go('Observações')}else save(e)}}/>:<>
 <header><div className="wrap flex items-center justify-between"><button onClick={()=>go('Início')}><Brand/></button>
 <nav aria-label="Navegação principal">{tabs.map((v,i)=>{const Icon=[House,CalendarCheck,Lens,MapPin,ChartNoAxesCombined][i];return <button key={v} className={i===2?'central':''} aria-current={(view==='Resultado'||view==='Resumo de evolução'?entry?.spot?'Pintas':'Evolução':view==='Observações'?'Pintas':view)===(i===2?'Nova foto':v)?'page':undefined} onClick={()=>i===2?go('Nova foto'):go(v)}><Icon size={21}/>{v}</button>})}</nav><div className="flex items-center gap-3">{mode}<button aria-label="Abrir perfil" className="account" onClick={()=>go('Perfil')}>{p.name.slice(0,1).toUpperCase()}</button></div>
 </div></header>
 {journalError&&<p className="warning" role="alert">{journalError}</p>}
 {msg&&<p className="warning" role="alert">{msg}</p>}
 <article className="shell" key={view==="Rotina"?"Início":view}>
 {view!=='Início'&&<div className="titlebar"><button aria-label="Voltar" onClick={back}><ArrowLeft/></button><h1>{view}</h1></div>}
 {view==='Início'||view==='Rotina'?<Daily profile={p} history={list} go={go} home={view==='Início'} open={open}/>:view==='Pintas'?<SpotMap point={location} pin={locate} name={label} setName={rename} side={side} turn={turn} list={list} select={open} start={start}/>:view==='Observações'&&pending?<Observations entry={pending} save={save} cancel={()=>go('Pintas')}/>:view==='Nova foto'?<>
 {scanButton}<section className="focusPhoto"><div className="ask"><Mascot/><h2>Qual é o foco da foto de hoje?</h2></div><p>Para comparar, use sempre a mesma luz e o mesmo ângulo.</p><div className="choices">{goals.slice(0,3).map((g,i)=>{const Icon=icons[i];return <button key={g} aria-pressed={(focus??(p.goal===3?0:p.goal))===i} onClick={()=>setFocus(i)}><span><Icon size={21}/></span>{g}</button>})}</div>{cta}<label className="pick"><ImagePlus/>Escolher da galeria<input type="file" accept="image/*" onChange={e=>{const image=e.target.files?.[0];if(image)start(undefined,image)}}/></label></section>
 <button className="row" onClick={()=>go('Pintas')}><MapPin/>Fotografar uma pinta<ArrowRight/></button></>:view==='Perfil'?<><section className="profileCard">{scanButton}
  <div className="between"><div><h2>{p.name}</h2><p>{p.email||'Perfil neste aparelho'}</p></div>
  <button className="link" onClick={()=>{original.current=p;editing(true);go('join')}}>Editar perfil</button></div>
  <dl>{steps.map((s,i)=><div key={s.key}><dt>{['Meu foco','Tipo de pele','Reação a produtos novos','Minha rotina'][i]}</dt><dd>{s.items[p[s.key]]}</dd></div>)}<div><dt>Abrir rotina em</dt><dd>{p.period==='am'?'Manhã':p.period==='pm'?'Noite':'Automático'}</dd></div></dl>
 </section>
 <CommunityStatus cloud={cloud}/>
 <section><h2>Aprendizado pessoal</h2><p>{examples(list).length} registros autorizados. A cada alteração, o modelo usa até 48 exemplos distintos mais recentes. Apenas o treino coletivo, autorizado à parte, transmite dados.</p>
 {examples(list).length>0&&<button className="link" onClick={()=>{if(confirm('Retirar todas as respostas do treino e manter as fotos?'))revise(list.map(e=>({...e,vote:undefined})))}}>Limpar treinamento pessoal</button>}</section>
 <button className="link danger" onClick={remove}><Trash2/>Apagar meus dados</button></>:view==='Evolução'?<Timeline list={list} open={open} photo={()=>go('Nova foto')}/>:entry&&<>
 <p>{date(entry)} · {entry.spot?.name||goals[entry.goal]}</p>
 {entry.scan&&<FaceReport scan={entry.scan} profile={p}/>}
 {entry.spot?<Changes key={entry.time} all={list} entry={entry} repeat={start}/>:bio?<Zones entry={entry} first={first||undefined}/>:<section><img src={entry.image} alt="Área registrada"/><p>Foto antiga sem identificação de ponto.</p></section>}
 <section className="amarelo"><h2>Para a consulta</h2><p>Perfil informado · {skin[p.skin]}<br/>Reação a produtos · {steps[2].items[p.sensitive]}</p>
 <b>Não é diagnóstico. Se uma pinta surgir, mudar ou sangrar, procure um dermatologista.</b></section>
 {view==='Resultado'?<>
 <Share key={"group"+entry.time} entry={entry} cloud={cloud}/>
 <Feedback key={entry.time} entry={entry} history={list} save={vote=>revise(list.map(e=>e===entry?{...e,vote}:e))}/>
 {!entry.area&&<button className="primary" onClick={()=>go('Rotina')}><Sparkles/>Ver minha rotina</button>}
 <button className="link" onClick={()=>go('Resumo de evolução')}><FileText/>Resumo de evolução</button>
 <button className="link danger" onClick={()=>{if(confirm('Excluir foto e resposta pessoal? Para retirar a contribuição coletiva, use Perfil.')){const a=list.filter(e=>e!==entry);revise(a);choose(0);go('Evolução')}}}><Trash2/>Excluir foto</button></>:<button className="primary" onClick={()=>window.print()}><Printer/>Imprimir ou salvar em PDF</button>}
 </>}
 </article>
 </>}
 </main>
}


