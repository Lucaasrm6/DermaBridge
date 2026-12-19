'use client'
import {useState,useEffect} from 'react'
import {Accessibility,ArrowLeft,ArrowRight,Camera as Lens,Check,Droplets,Feather,History,House,LockKeyhole,Mail,Printer,ScanLine,ShieldCheck,Sparkles,Sun,Trash2,UserRound,CircleDotDashed,FileText} from 'lucide-react'
import {journal} from './history'
import {CommunityStatus,Share,useCommunity} from './Community'
import {Daily,Zones} from './Daily'
import {SpotMap,Changes,Observations} from './Spots'
import {MapPin} from 'lucide-react'
import {Spot,Entry,Profile,skin,goals,patterns,routine} from './data'
import {Feedback,examples} from './Feedback'
import Camera,{speak} from './Camera'
const blank:Profile={name:'',email:'',goal:-1,skin:-1,sensitive:-1,pace:-1}
const steps=[
 {key:'goal',title:'O que você quer acompanhar?',items:goals},
 {key:'skin',title:'Como sua pele costuma ficar ao longo do dia?',items:skin},
 {key:'sensitive',title:'Sua pele costuma reagir a produtos novos?',items:['Sim, com frequência','Raramente','Ainda não sei']},
 {key:'pace',title:'Quanto tempo você tem para a rotina?',items:['Prefiro o essencial','Quero uma rotina mais completa']}
] as const
const tabs=['Início','Rotina','Foto','Pintas','Evolução']
const icons=[Droplets,Sun,Feather,CircleDotDashed]
const date=(e:Entry)=>new Date(e.time).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})
function Brand(){
 return <div className="word"><svg viewBox="0 0 64 48" aria-hidden="true">{[0,9,15,17,15,9,0].map((y,i)=><rect key={i} style={{animationDelay:i*75+'ms'}} x={2+i*9} y={5+y} width={6.5} height={i===0||i===6?18:20} rx="3.25" fill={['#055cab','#027bc6','#0099dc','#05b8cc','#0099dc','#027bc6','#055cab'][i]}/>)}</svg><span>DermaBridge</span></div>
}
const storage='derma-photos-2'
export default function Page(){
 const [view,set]=useState('load'),[p,profile]=useState(blank),[step,next]=useState(0),[access,toggle]=useState(false),[list,update]=useState<Entry[]>([]),[index,choose]=useState(0),[msg,warn]=useState(''),[edit,editing]=useState(false)
 const [spot,track]=useState<Spot>(),[pending,draft]=useState<Entry>(),cloud=useCommunity()
 function start(s?:Spot){track(s);go('camera')}
 function open(i:number){choose(i);go('Resultado')}
 function save(e:Entry){revise([e,...list]);choose(0);draft(undefined);go('Resultado')}
 function go(v:string){set(v);window.scrollTo(0,0)}
 function persist(k:string,x:unknown){try{localStorage.setItem(k,JSON.stringify(x));warn('')}catch{warn('Sem espaço para salvar. Os dados novos ficam apenas nesta sessão.')}}
 useEffect(()=>{void (async()=>{
 try{
 const saved=JSON.parse(localStorage.getItem('db-profile')||'null')
 toggle(localStorage.getItem('db-access')==='true')
 const cached=await journal();update(cached||JSON.parse(localStorage.getItem(storage)||'[]'))
 if(saved?.name){profile(saved);set('Início');return}
 }catch{warn('Armazenamento indisponível.')}
 set('join')
 })()},[])
 function revise(records:Entry[]){
  update(records);try{journal(records).then(()=>{localStorage.removeItem(storage);warn('')}).catch(()=>warn('Não foi possível gravar as fotos. Verifique o espaço no aparelho.'))}
  catch{warn('Não foi possível atualizar os exemplos. Verifique o espaço livre e tente novamente.')}
 }
 function finish(data:Profile){profile(data);persist('db-profile',data);editing(false);go('Início')}
 const q=steps[step],entry=list[index],first=entry?list.filter(e=>e.time<=entry.time&&e.area===entry.area&&e.goal===entry.goal).at(-1):null
 const bio=entry?.analysis
 async function remove(){if(confirm('Apagar perfil, fotos e histórico pessoal deste navegador, inclusive da versão anterior?')){
 if(localStorage.getItem('derma-shared')&&!(await cloud.withdraw())){warn('Reconecte para confirmar a retirada antes de apagar seus dados.');return}
 try{await journal([]);for(const k of ['db-tasks','db-profile',storage,'dermabridge.v1','db-access'])localStorage.removeItem(k)}catch{warn('Falha ao apagar o armazenamento.');return}
 update([]);profile(blank);editing(false);toggle(false);choose(0);next(0);go('join')
 }}
 const mode=<button className="access" aria-label="Modo acessível, voz e texto ampliado" role="switch" aria-checked={access} onClick={()=>{toggle(!access);persist('db-access',!access);if(!access)speak('Modo acessível ativado.');else window.speechSynthesis?.cancel()}}><Accessibility/><span>Modo acessível</span><i/></button>
 const cta=<button className="primary" onClick={()=>{if(access)speak('Abrindo câmera');start()}}><Lens/>Abrir Câmera e Analisar Agora<ArrowRight className="ml-auto"/></button>
 if(view==='load')return <main className="empty"/>
 if(view==='join'||view==='questions')return <main className={'welcome '+(access?'large ':'')+(view==='join'&&!edit?'animate-in':'')}>
 <div className="introBrand"><Brand/></div>
 <div className="welcomeBox">
 <div className="welcomeForm">
 <Brand/>
 {msg&&<p role="alert">{msg}</p>}
 {view==='join'?<form onSubmit={e=>{e.preventDefault();if(!p.name.trim())return;next(0);go('questions')}}>
 <h1>{edit?'Editar perfil':'Crie seu perfil'}</h1>
 <p>Conheça sua pele e acompanhe as mudanças com uma rotina feita para você.</p>
 <label>Como podemos te chamar?<span><UserRound/><input autoComplete="given-name" required pattern=".*\S.*" maxLength={32} placeholder="Seu nome" value={p.name} onChange={e=>profile({...p,name:e.target.value})}/></span></label>
 
 <button className="primary" type="submit">{edit?'Continuar':'Criar perfil'}<ArrowRight/></button>
 <button type="button" className="link" onClick={()=>{if(edit){profile(JSON.parse(localStorage.getItem('db-profile')!));editing(false);go('Perfil')}else{profile({...blank,name:'Visitante'});next(0);go('questions')}}}>{edit?'Cancelar':'Continuar como visitante'}</button>
 <small><LockKeyhole size={15}/>Perfil local. Treino coletivo opcional.</small>
 </form>:<div className="questions">
 <div className="flex items-center gap-4"><button aria-label="Voltar" onClick={()=>step?next(step-1):go('join')}><ArrowLeft/></button>Seu perfil · {step+1} de 4</div>
 <progress max={4} value={step+1}/>
 <h1>{q.title}</h1>
 {q.items.map((item,i)=><button key={item} aria-pressed={p[q.key]===i} className="answer" onClick={()=>profile({...p,[q.key]:i})}>{item}{p[q.key]===i&&<Check/>}</button>)}
 <button className="primary" disabled={p[q.key]<0} onClick={()=>step<3?next(step+1):finish({...p,name:p.name.trim()})}>{step===3?'Ver meu painel':'Continuar'}<ArrowRight/></button>
 </div>}
 </div>
 <div className="cover"><img src="/skin.png" alt=""/><div><span><ScanLine/>Análise no aparelho</span><h2>Sua pele,<br/>em foco.</h2></div></div>
 </div><aside>{mode}</aside>
 </main>
 return <main className={access?'large':''}>
 {view==='camera'?<Camera goal={spot?3:p.goal===3?0:p.goal} access={access} reference={spot?list.find(e=>e.spot?.id===spot.id)?.image:undefined} close={()=>go(spot?'Pintas':'Início')} save={e=>{if(spot){draft({...e,spot});go('Observações')}else save(e)}}/>:<>
 <header><div className="wrap flex items-center justify-between"><button onClick={()=>go('Início')}><Brand/></button>
 <nav>{tabs.map((v,i)=>{const Icon=[House,Sparkles,Lens,MapPin,History][i];return <button key={v} className={i===2?'central':''} aria-current={view===v?'page':undefined} onClick={()=>i===2?go('Nova foto'):go(v)}><Icon size={21}/>{v}</button>})}</nav><div className="flex items-center gap-3">{mode}<button aria-label="Abrir perfil" className="account" onClick={()=>go('Perfil')}><UserRound size={21}/></button></div>
 </div></header>
 {msg&&<p className="warning" role="alert">{msg}</p>}
 <article className="shell">
 {view!=='Início'&&<div className="titlebar"><button aria-label="Voltar" onClick={()=>go(view==='Resumo de evolução'?'Resultado':view==='Resultado'?'Evolução':view==='Observações'?'Pintas':'Início')}><ArrowLeft/></button><h1>{view}</h1></div>}
 {view==='Início'||view==='Rotina'?<Daily profile={p} history={list} go={go} home={view==='Início'} start={()=>start()} open={open}/>:view==='Pintas'?<SpotMap list={list} select={open} start={start}/>:view==='Observações'&&pending?<Observations entry={pending} save={save} cancel={()=>{draft(undefined);go('Pintas')}}/>:view==='Nova foto'?<>
 <section><h2>Rosto</h2><p>Escolha seu foco e posicione o rosto na guia.</p><div className="choices">{goals.slice(0,3).map((g,i)=>{const Icon=icons[i];return <button key={g} aria-pressed={p.goal===i} onClick={()=>{profile({...p,goal:i});persist('db-profile',{...p,goal:i})}}><Icon size={19}/>{g}</button>})}</div>{cta}</section>
 <button className="row" onClick={()=>go('Pintas')}><MapPin/>Fotografar uma pinta<ArrowRight/></button></>:view==='Perfil'?<><CommunityStatus cloud={cloud}/><section><h2>{p.name}</h2><p>{p.email||'Perfil local sem e-mail'}</p>{steps.map(s=><p key={s.key}><b>{s.title}</b><br/>{s.items[p[s.key]]}</p>)}</section>
 <section><h2>Aprendizado pessoal</h2><p>{examples(list).length} registros autorizados. A cada alteração, o modelo usa até 48 exemplos distintos mais recentes. Apenas o treino coletivo, autorizado à parte, transmite dados.</p>
 {examples(list).length>0&&<button className="link" onClick={()=>{if(confirm('Retirar todas as respostas do treino e manter as fotos?'))revise(list.map(e=>({...e,vote:undefined})))}}>Limpar treinamento pessoal</button>}</section>
 <button className="primary" onClick={()=>{editing(true);go('join')}}>Editar perfil</button>
 <button className="link" onClick={remove}><Trash2/>Apagar meus dados</button></>:view==='Evolução'?<>
 {!list.length&&<section><h2>Sua primeira foto</h2><p>Guarde um registro para começar. Na próxima foto, repita a luz, o ângulo e a região.</p></section>}
 {list.map((e,i)=><button className="row" key={e.time} onClick={()=>{choose(i);go('Resultado')}}><img src={e.image} alt=""/><span>{date(e)}<br/>{e.spot?.name||(e.area?'Área específica':goals[e.goal])}</span><ArrowRight/></button>)}
 {cta}</>:entry&&<>
 <p>{date(entry)} · {entry.spot?.name||goals[entry.goal]}</p>
 {entry.spot?<Changes key={entry.time} all={list} entry={entry} repeat={start}/>:bio?<Zones entry={entry} first={first||undefined}/>:<section><img src={entry.image} alt="Área registrada"/><p>Foto antiga sem identificação de ponto.</p></section>}
 <section className="amarelo"><h2>Para a consulta</h2><p>Perfil informado · {skin[p.skin]}<br/>Reação a produtos · {steps[2].items[p.sensitive]}</p>
 <b>Não é diagnóstico. Se uma pinta surgir, mudar ou sangrar, procure um dermatologista.</b></section>
 {view==='Resultado'?<>
 <Share key={"group"+entry.time} entry={entry} cloud={cloud}/>
 <Feedback key={entry.time} entry={entry} history={list} save={vote=>revise(list.map(e=>e===entry?{...e,vote}:e))}/>
 {!entry.area&&<button className="primary" onClick={()=>go('Rotina')}><Sparkles/>Ver minha rotina</button>}
 <button className="link" onClick={()=>go('Resumo de evolução')}><FileText/>Resumo de evolução</button>
 <button className="link" onClick={()=>{if(confirm('Excluir foto e resposta pessoal? Para retirar a contribuição coletiva, use Perfil.')){const a=list.filter(e=>e!==entry);revise(a);choose(0);go('Evolução')}}}><Trash2/>Excluir foto</button></>:<button className="primary" onClick={()=>window.print()}><Printer/>Imprimir ou salvar em PDF</button>}
 </>}
 </article>
 </>}
 </main>
}


