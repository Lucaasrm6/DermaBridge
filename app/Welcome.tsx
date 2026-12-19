import {ArrowLeft, ArrowRight, Check, CircleHelp, CircleDotDashed, Clock3, CloudSun, Droplet, Droplets, Feather, Heart, Leaf, LockKeyhole, Moon, Sun, Timer, UserRound, Wind} from 'lucide-react'
import type {ReactNode} from 'react'
import {Mascot, Sky, Smile} from './Smile'
import {goals, skin, Profile} from './data'

export const steps=[
 {key:'goal',title:'O que você quer acompanhar?',items:goals,icons:[Droplets,Sun,Feather,CircleDotDashed]},
 {key:'skin',title:'Como fica sua pele ao longo do dia?',items:skin,icons:[Droplet,Wind,CloudSun,Leaf,CircleHelp]},
 {key:'sensitive',title:'Sua pele costuma reagir a produtos novos?',items:['Sim, com frequência','Raramente','Ainda não sei'],icons:[Heart,Moon,CircleHelp]},
 {key:'pace',title:'Quanto tempo você tem para a rotina?',items:['Prefiro o essencial','Quero uma rotina mais completa'],icons:[Timer,Clock3]}
] as const

export function Brand(){
 return <div className="word"><Smile/><span>DermaBridge</span></div>
}

type WelcomeProps={
 p:Profile
 profile:(data:Profile)=>void
 step:number
 next:(step:number)=>void
 edit:boolean
 joining:boolean
 mode:ReactNode
 access:boolean
 msg:string
 go:(view:string)=>void
 finish:(data:Profile)=>void
 cancel:()=>void
}
export function Welcome({p,profile,step,next,edit,joining,mode,access,msg,go,finish,cancel}:WelcomeProps){
 const q=steps[step]
 const selected=p[q.key]>=0
 function advance(i:number){
  next(i)
  window.scrollTo(0,0)
 }
 return <main className={'welcome '+(joining?'joining':'survey')+(access?' large':'')}>
  <div className="welcomeTop"><Brand/>{mode}</div>
  <Sky/>
  <div className="welcomeForm">
   {msg&&<p role="alert">{msg}</p>}
   {joining?<form onSubmit={e=>{
    e.preventDefault()
    if(!p.name.trim())return
    next(0)
    go('questions')
   }}>
    <h1>{edit?'Editar perfil':<>Sua pele, <em>seu ritmo.</em></>}</h1>
    <p>{edit?'Atualize seu nome e suas preferências.':'Crie sua rotina de cuidados e acompanhe as mudanças da sua pele com fotos.'}</p>
    <label>Como podemos te chamar?
     <span><UserRound size={21}/><input autoComplete="given-name" enterKeyHint="next" required pattern=".*\S.*" maxLength={32} placeholder="Seu nome" value={p.name} onChange={e=>profile({...p,name:e.target.value})}/></span>
    </label>
    <button className="primary" type="submit">{edit?'Continuar':'Criar perfil'}<ArrowRight/></button>
    <button type="button" className="link" onClick={()=>{
     if(edit)return cancel()
     profile({...p,name:'Visitante'})
     next(0)
     go('questions')
    }}>{edit?'Cancelar':'Continuar como visitante'}</button>
    <small><LockKeyhole size={15}/>Seu perfil fica neste aparelho.</small>
   </form>:<div className="questions">
    <div className="stepper">
     <button aria-label="Voltar" onClick={()=>step?advance(step-1):go('join')}><ArrowLeft/></button>
     <div className="track">{steps.map(({key},i)=><i key={key} className={i<=step?'filled':''}/>)}</div>
     <span aria-live="polite">{step+1} de {steps.length}</span>
    </div>
    <div key={q.key} className="prompt">
     <div className="ask"><Mascot happy={selected}/><h1 aria-live="polite">{q.title}</h1></div>
     {q.items.map((item,i)=>{
      const Icon=q.icons[i]
      return <button key={item} aria-pressed={p[q.key]===i} className="answer" onClick={()=>profile({...p,[q.key]:i})}>
       <span className="symbol"><Icon size={21}/></span>{item}<i>{p[q.key]===i&&<Check size={16}/>}</i>
      </button>
     })}
    </div>
    <button className="primary" disabled={!selected} onClick={()=>step<steps.length-1?advance(step+1):finish({...p,name:p.name.trim()})}>{step===steps.length-1?'Ver minha rotina':'Continuar'}<ArrowRight/></button>
   </div>}
  </div>
 </main>
}

export const blank:Profile={name:'',email:'',goal:-1,skin:-1,sensitive:-1,pace:-1}
