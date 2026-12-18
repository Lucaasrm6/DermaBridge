'use client'
import {useState,useEffect} from 'react'
import {Accessibility,ArrowLeft,ArrowRight,Camera as Lens,Check,Droplets,Feather,History,House,LockKeyhole,Mail,Printer,ScanLine,ShieldCheck,Sparkles,Sun,Trash2,UserRound,CircleDotDashed,FileText} from 'lucide-react'
import {Entry,Profile,skin,goals,patterns,routine} from './data'
import {Feedback,examples} from './Feedback'
import Camera,{speak} from './Camera'
const blank:Profile={name:'',email:'',goal:-1,skin:-1,sensitive:-1,pace:-1}
const steps=[
 {key:'goal',title:'O que você quer acompanhar?',items:goals},
 {key:'skin',title:'Como sua pele costuma ficar ao longo do dia?',items:skin},
 {key:'sensitive',title:'Sua pele costuma reagir a produtos novos?',items:['Sim, com frequência','Raramente','Ainda não sei']},
 {key:'pace',title:'Quanto tempo você tem para a rotina?',items:['Prefiro o essencial','Quero uma rotina mais completa']}
] as const
const tabs=['Início','Evolução','Minha rotina','Perfil']
const icons=[Droplets,Sun,Feather,CircleDotDashed]
const date=(e:Entry)=>new Date(e.time).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})
function Brand(){
 return <div className="word"><svg viewBox="0 0 64 48" aria-hidden="true">{[0,9,15,17,15,9,0].map((y,i)=><rect key={i} style={{animationDelay:i*75+'ms'}} x={2+i*9} y={5+y} width={6.5} height={i===0||i===6?18:20} rx="3.25" fill={['#055cab','#027bc6','#0099dc','#05b8cc','#0099dc','#027bc6','#055cab'][i]}/>)}</svg><span>DermaBridge</span></div>
}
const storage='derma-photos-2'
export default function Page(){
 const [view,set]=useState('load'),[p,profile]=useState(blank),[step,next]=useState(0),[access,toggle]=useState(false),[list,update]=useState<Entry[]>([]),[index,choose]=useState(0),[msg,warn]=useState(''),[edit,editing]=useState(false)
 function go(v:string){set(v);window.scrollTo(0,0)}
 function persist(k:string,x:unknown){try{localStorage.setItem(k,JSON.stringify(x));warn('')}catch{warn('Sem espaço para salvar. Os dados novos ficam apenas nesta sessão.')}}
 useEffect(()=>{
 try{
 const saved=JSON.parse(localStorage.getItem('db-profile')||'null')
 toggle(localStorage.getItem('db-access')==='true')
 update(JSON.parse(localStorage.getItem(storage)||'[]'))
 if(saved?.name){profile(saved);set('Início');return}
 }catch{warn('Armazenamento indisponível.')}
 set('join')
 },[])
 function revise(records:Entry[]){
  try{localStorage.setItem(storage,JSON.stringify(records));update(records);warn('')}
  catch{warn('Não foi possível atualizar os exemplos. Verifique o espaço livre e tente novamente.')}
 }
 function finish(data:Profile){profile(data);persist('db-profile',data);editing(false);go('Início')}
 const q=steps[step],entry=list[index],first=entry?list.filter(e=>e.time<=entry.time&&e.area===entry.area&&e.goal===entry.goal).at(-1):null
 const bio=entry?.analysis
 function remove(){if(confirm('Apagar perfil, fotos e histórico pessoal deste navegador, inclusive da versão anterior?')){
 try{for(const k of ['db-profile',storage,'dermabridge.v1','db-access'])localStorage.removeItem(k)}catch{warn('Falha ao apagar o armazenamento.');return}
 update([]);profile(blank);editing(false);toggle(false);choose(0);next(0);go('join')
 }}
 const mode=<button className="access" aria-label="Modo acessível, voz e texto ampliado" role="switch" aria-checked={access} onClick={()=>{toggle(!access);persist('db-access',!access);if(!access)speak('Modo acessível ativado.');else window.speechSynthesis?.cancel()}}><Accessibility/><span>Modo acessível</span><i/></button>
 const cta=<button className="primary" onClick={()=>{if(access)speak('Abrindo câmera');go('camera')}}><Lens/>Abrir Câmera e Analisar Agora<ArrowRight className="ml-auto"/></button>
 if(view==='load')return <main className="empty"/>
 if(view==='join'||view==='questions')return <main className={'welcome '+(access?'large ':'')+(view==='join'&&!edit?'animate-in':'')}>
 <div className="introBrand"><Brand/></div>
 <div className="welcomeBox">
 <div className="welcomeForm">
 <Brand/>
 {msg&&<p role="alert">{msg}</p>}
 {view==='join'?<form onSubmit={e=>{e.preventDefault();if(!p.name.trim())return;next(0);go('questions')}}>
 <h1>{edit?'Editar perfil':'Crie sua conta'}</h1>
 <p>Conheça sua pele e acompanhe as mudanças com uma rotina feita para você.</p>
 <label>Como podemos te chamar?<span><UserRound/><input autoComplete="given-name" required pattern=".*\S.*" maxLength={32} placeholder="Seu nome" value={p.name} onChange={e=>profile({...p,name:e.target.value})}/></span></label>
 <label>E-mail <small>(opcional)</small><span><Mail/><input type="email" autoComplete="email" maxLength={120} placeholder="voce@exemplo.com" value={p.email} onChange={e=>profile({...p,email:e.target.value})}/></span></label>
 <button className="primary" type="submit">{edit?'Continuar':'Criar conta'}<ArrowRight/></button>
 <button type="button" className="link" onClick={()=>{if(edit){profile(JSON.parse(localStorage.getItem('db-profile')!));editing(false);go('Perfil')}else{profile({...blank,name:'Visitante'});next(0);go('questions')}}}>{edit?'Cancelar':'Continuar como visitante'}</button>
 <small><LockKeyhole size={15}/>Conta de teste. Dados somente neste aparelho.</small>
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
 {view==='camera'?<Camera goal={p.goal} access={access} close={()=>go('Início')} save={e=>{const records=[e,...list];update(records);persist(storage,records);choose(0);go('Resultado')}}/>:<>
 <header><div className="wrap flex items-center justify-between"><button onClick={()=>go('Início')}><Brand/></button>
 <nav>{tabs.map((v,i)=>{const Icon=[House,History,Sparkles,UserRound][i];return <button key={v} aria-current={view===v?'page':undefined} onClick={()=>{if(v==='Minha rotina')choose(0);go(v)}}><Icon size={18}/>{v}</button>})}</nav>{mode}</div></header>
 {msg&&<p className="warning" role="alert">{msg}</p>}
 {view==='Início'?<div className="wrap home">
 <section className="intro"><div className="eyebrow"><Sparkles size={16}/>Olá, {p.name}</div>
 <h1>Sua pele, <em>em foco.</em></h1><p>Registre sua pele, compare fotos e descubra sua rotina. A análise acontece neste aparelho.</p></section>
 <div className="hero"><img src={list[0]?.image||'/skin.png'} alt={list.length?'Última foto':'Retrato ilustrativo'}/>
 <button className="demo" onClick={()=>go(list.length?'Evolução':'Minha rotina')}><ScanLine/>{list.length?'Acompanhar evolução':'Ver minha rotina'}<ArrowRight/></button></div>
 <section className="choose"><h2>Seu foco de hoje</h2><div className="choices">{goals.map((g,i)=>{const Icon=icons[i];return <button key={g} aria-pressed={i===p.goal} onClick={()=>finish({...p,goal:i})}><span><Icon/></span>{g}<i>{p.goal===i&&<Check size={13}/>}</i></button>})}</div>
 {cta}<small><LockKeyhole size={15}/>A foto fica neste aparelho. Sem diagnóstico médico.</small></section></div>:<article>
 <div className="eyebrow"><ShieldCheck size={17}/>DermaBridge · Local</div><h1>{view}</h1>
 {view==='Perfil'?<><section><h2>{p.name}</h2><p>{p.email||'Perfil local sem e-mail'}</p>{steps.map(s=><p key={s.key}><b>{s.title}</b><br/>{s.items[p[s.key]]}</p>)}</section>
 <section><h2>Aprendizado pessoal</h2><p>{examples(list).length} registros autorizados. A cada alteração, o modelo usa até 48 exemplos distintos mais recentes. As respostas não são enviadas a outras pessoas.</p>
 {examples(list).length>0&&<button className="link" onClick={()=>{if(confirm('Retirar todas as respostas do treino e manter as fotos?'))revise(list.map(e=>({...e,vote:undefined})))}}>Limpar treinamento pessoal</button>}</section>
 <button className="primary" onClick={()=>{editing(true);go('join')}}>Editar perfil</button>
 <button className="link" onClick={remove}><Trash2/>Apagar meus dados</button></>:view==='Evolução'?<>
 {!list.length&&<section><h2>Sua primeira foto</h2><p>Guarde um registro para começar. Na próxima foto, repita a luz, o ângulo e a região.</p></section>}
 {list.map((e,i)=><button className="row" key={e.time} onClick={()=>{choose(i);go('Resultado')}}><img src={e.image} alt=""/><span>{date(e)}<br/>{e.area?'Área específica':goals[e.goal]}</span><ArrowRight/></button>)}
 {cta}</>:view==='Minha rotina'?<>
 <p>{p.name}, esta sugestão considera suas respostas{bio?' e o padrão visual da foto de '+date(entry):''}. Confirme a adequação com um profissional.</p>
 {routine(p,entry).map((item,i)=><section key={item.step}><strong>0{i+1}　{item.step}</strong><h2>{item.brand} · {item.product_name}</h2><p>{item.why}</p></section>)}
 <p>Rotina facial geral. Não aplique produtos para tratar pintas por conta própria.</p>{cta}</>:entry&&<>
 <p>{date(entry)} · {goals[entry.goal]}</p>
 <div className="grid grid-cols-2 gap-3">{(first&&first!==entry?[first,entry]:[entry]).map(e=><figure key={e.time}><img src={e.image} alt="Registro pessoal"/><b>{e===entry?'Foto selecionada':'Dia 1'}</b><p>{date(e)}</p>{e.analysis&&<p>{patterns[e.analysis.result]||'Inconclusivo'}</p>}</figure>)}</div>
 {first===entry&&<p>Primeiro registro deste foco. Use a mesma iluminação e distância na próxima foto.</p>}
 {bio?<section><strong>AAINA · Padrão visual mais próximo</strong><h2>{patterns[bio.result]||'Resultado inconclusivo'}</h2><p>O modelo compara apenas três exemplos de aparência, acne, pele seca ou oleosa. Não existe opção de pele sem alterações. Luz, tom de pele e maquiagem podem alterar o resultado.</p>
 <p>Brilho da foto · {entry.brightness}/255<br/>Contraste médio entre pixels do rosto · {bio.contrast}</p>
 <p>Essas medidas descrevem a imagem. Não medem hidratação nem gravidade.</p></section>:<section><h2>Registro de área específica</h2><p>Compare apenas a mesma região. O aplicativo não identifica doenças nem avalia risco de pintas.</p></section>}
 <section className="amarelo"><h2>Para a consulta</h2><p>Perfil informado · {skin[p.skin]}<br/>Reação a produtos · {steps[2].items[p.sensitive]}</p>
 <b>Não é diagnóstico. Se uma pinta surgir, mudar ou sangrar, procure um dermatologista.</b></section>
 {view==='Resultado'?<>
 <Feedback key={entry.time} entry={entry} history={list} save={vote=>revise(list.map(e=>e===entry?{...e,vote}:e))}/>
 {!entry.area&&<button className="primary" onClick={()=>go('Minha rotina')}><Sparkles/>Ver minha rotina</button>}
 <button className="link" onClick={()=>go('Resumo de evolução')}><FileText/>Resumo de evolução</button>
 <button className="link" onClick={()=>{if(confirm('Excluir esta foto?')){const a=list.filter(e=>e!==entry);revise(a);choose(0);go('Evolução')}}}><Trash2/>Excluir foto</button></>:<button className="primary" onClick={()=>window.print()}><Printer/>Imprimir ou salvar em PDF</button>}
 </>}
 </article>}
 </>}
 </main>
}

