import {useEffect,useRef,useState} from 'react'
import {Camera as Lens,ImagePlus,ScanFace,Check} from 'lucide-react'
import Camera from './Camera'
import {areas,combine,inspectFace,release,Sample,Scan} from './faceScan'
import {Entry,Profile} from './data'

const titles=['De frente','Vire para um lado','Agora, o outro lado']
const tips=['Olhe para a câmera na altura dos olhos. Inclua a testa e o queixo.','Vire o rosto cerca de 25° para qualquer lado, sem inclinar a cabeça.','Vire cerca de 25° para o lado oposto. Mantenha a luz e a distância.']
export function Guided({profile,access,save,close}:{profile:Profile,access:boolean,save:(e:Entry)=>void,close:()=>void}){
 const [photos,set]=useState<Sample[]>([])
 const [front,keep]=useState<Entry>()
 const [camera,show]=useState(false)
 const [file,pick]=useState<File>()
 const [consent,allow]=useState(false)
 const i=photos.length
 useEffect(()=>()=>release(),[])
 useEffect(()=>{
  function back(e:Event){
   e.preventDefault()
   e.stopImmediatePropagation()
   if(document.querySelector('.camera [aria-busy=true]'))return
   if(camera)show(false)
   else if(!i||confirm('Sair e descartar as capturas?'))close()
  }
  window.addEventListener('derma-back',back,true)
  return ()=>window.removeEventListener('derma-back',back,true)
 },[camera,i,close])
 if(camera)return <Camera sideView={i>0} goal={profile.goal===3?0:profile.goal} initial={file} access={access}
  close={()=>show(false)} guideStep={titles[i]} instruction={tips[i]}
  inspect={canvas=>inspectFace(canvas,photos)}
  save={(entry,sample)=>{
   if(!sample)return
   if(!i)keep(entry)
   if(i===2&&front){save({...front,scan:combine([...photos,sample])});return}
   set([...photos,sample]);pick(undefined);show(false);window.scrollTo(0,0)
  }}/>
 return <article className="shell guideStart">
  <div className="between"><b>Mapa facial 3D</b><button className="link" onClick={()=>{if(!i||confirm('Descartar as capturas?'))close()}}>Sair</button></div>
  <div className="steps3">{titles.map((s,j)=><div key={s} aria-current={i===j?'step':undefined}>
   {i>j?<Check/>:<ScanFace style={{transform:'perspective(60px) rotateY('+[0,32,-32][j]+'deg)'}}/>}{j+1}</div>)}</div>
  <p>Foto {i+1} de 3</p>
  <h1 aria-live="polite">{titles[i]}</h1><p>{tips[i]}</p>
  {i===0?<><p>Use luz natural uniforme, rosto relaxado e sem filtros. Retire óculos e afaste os cabelos. Use apenas fotos suas, da mesma sessão.</p>
  <label className="option"><input type="checkbox" checked={consent} onChange={e=>allow(e.target.checked)}/>Aceito criar uma malha do meu rosto e guardar a foto frontal, a malha e os resultados neste aparelho, sem senha.</label>
  <p>As laterais são descartadas. A malha não vai para o treino coletivo. Apague o registro em Evolução. Análise cosmética experimental, sem diagnóstico.</p></>:
  <p>Use a mesma câmera e a mesma orientação. Mantenha os dois olhos abertos e visíveis.</p>}
  <button className="primary" disabled={!consent} onClick={()=>{pick(undefined);show(true)}}><Lens/>Abrir câmera</button>
  <label className="pick" aria-disabled={!consent}><ImagePlus/>Escolher da galeria<input type="file" disabled={!consent} accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f){pick(f);show(true)}}}/></label>
  {i>0&&<button className="link" onClick={()=>{set(photos.slice(0,-1));if(i===1)keep(undefined)}}>Refazer foto anterior</button>}
 </article>
}

function Mesh({scan}:{scan:Scan}){
 const canvas=useRef<HTMLCanvasElement>(null)
 const [angle,turn]=useState(0)
 useEffect(()=>{
  let active=true
  import('@mediapipe/tasks-vision').then(({FaceLandmarker})=>{
   if(!active)return
   const ctx=canvas.current!.getContext('2d')!
   const a=angle*Math.PI/180
   const pts=scan.points.map(([x,y,z])=>[x*Math.cos(a)+z*Math.sin(a),y,z*Math.cos(a)-x*Math.sin(a)])
   const ys=pts.map(p=>p[1]),lo=Math.min(...ys),hi=Math.max(...ys),scale=510/(hi-lo)
   const edges=FaceLandmarker.FACE_LANDMARKS_TESSELATION
   const triangles=[]
   for(let i=0;i+2<edges.length;i+=3){
    const vs=[pts[edges[i].start],pts[edges[i].end],pts[edges[i+1].end]]
    triangles.push({vs,z:vs.reduce((s,v)=>s+v[2],0)/3})
   }
   ctx.clearRect(0,0,640,560)
   ctx.lineWidth=1.15
   ctx.strokeStyle='#3786bc'
   for(const {vs,z} of triangles.sort((a,b)=>b.z-a.z)){
    ctx.beginPath()
    for(const [x,y] of vs)ctx.lineTo(320+x*scale,25+(y-lo)*scale)
    ctx.closePath()
    ctx.fillStyle='hsl(202 80% '+Math.min(96,Math.max(63,90-z*47))+'%)'
    ctx.fill();ctx.stroke()
   }
  })
  return ()=>{active=false}
 },[scan,angle])
 return <div className="mesh">
  <canvas width="640" height="560" ref={canvas} aria-label="Malha facial aproximada com 468 vértices"/>
  <input type="range" aria-label="Girar rosto em graus" min="-55" max="55" value={angle} onChange={e=>turn(+e.target.value)}/>
  <button className="link" onClick={()=>turn(0)}>Centralizar · {angle}°</button>
 </div>
}
export function care(scan:Scan,p:Profile){
 const gentle=p.sensitive===0||p.skin===1||p.goal===2
 const notes=[
  gentle?'Manhã · Use limpeza suave, hidratante sem fragrância e protetor solar.':
  'Manhã · Use limpeza suave, hidratante leve e protetor solar.',
  p.skin===0||p.skin===2?'Noite · Remova o protetor sem esfregar e prefira hidratante não comedogênico.':
  'Noite · Remova o protetor com um limpador suave e hidrate após a lavagem.'
 ]
 if(p.goal===1)notes.push('Para o seu foco em manchas, priorize a proteção diária e siga a indicação de reaplicação do rótulo.')
 if(gentle)notes.push('Introduza apenas um produto por vez e suspenda se houver irritação.')
 if(scan.regions.some(r=>r.spots!==null&&r.spots>0))notes.push('Há pontos de contraste na foto. Evite espremer a pele ou intensificar a esfoliação por causa deles.')
 if(scan.shadows.some(v=>v!==null&&v>0))notes.push('A região abaixo dos olhos apareceu mais escura. Evite esfregar a área e use ali apenas produtos indicados para o contorno dos olhos.')
 return notes
}
export function FaceReport({scan,profile}:{scan:Scan,profile:Profile}){
 return <section className="faceReport">
  <strong>Mapa facial · Experimental</strong><h2>Seu rosto em 3D</h2>
  <Mesh scan={scan}/>
  <p>Malha aproximada de três fotos ({scan.angles.map(v=>v+'°').join(', ')}). Profundidade relativa, sem medidas físicas.</p>
  <h2>Textura e aparência dos poros</h2>
  <table><thead><tr><th>Região</th><th>Textura</th><th>Pontos</th></tr></thead>
  <tbody>{areas.map((name,i)=><tr key={name}><th>{name}</th><td>{scan.regions[i].detail?.toLocaleString('pt-BR')??'—'}</td><td>{scan.regions[i].spots?.toLocaleString('pt-BR')??'—'}</td></tr>)}</tbody></table>
  <p>Textura é a variação local de luz (0–255). Pontos escuros por mil pixels podem ser poros, pelos ou ruído. Não medem o tamanho nem a quantidade de poros. Traços indicam detalhe insuficiente ou fotos divergentes.</p>
  <h2>Sombras abaixo dos olhos</h2>
  {scan.shadows.map((v,i)=><p key={i}>{i?'Direita':'Esquerda'} da foto · {v===null?'Inconclusivo':v===0?'Mesma luminosidade':Math.abs(v).toLocaleString('pt-BR')+'% '+(v>0?'mais escura':'mais clara')}</p>)}
  <p>Comparação com a bochecha do mesmo lado. Luz, maquiagem e anatomia afetam o contraste. A imagem não identifica a causa de olheiras.</p>
  <h2>Cuidados para seu perfil</h2><p>Orientação cosmética baseada no perfil e nas fotos. Não é diagnóstico ou prescrição.</p>{care(scan,profile).map(t=><p key={t}>{t}</p>)}
 </section>
}
