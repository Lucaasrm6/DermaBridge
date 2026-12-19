import {useState,useEffect,useRef} from 'react'
import {X,SwitchCamera,ImagePlus,Sun,Volume2,VolumeX,Camera as Lens,LoaderCircle} from 'lucide-react'
import {Mascot} from './Smile'
import {Entry} from './data'
import {classify} from './model'
import type {FaceDetector} from '@mediapipe/tasks-vision'

let pending:Promise<FaceDetector>|undefined
function detector(){
 return pending??=import('@mediapipe/tasks-vision').then(async m=>m.FaceDetector.createFromOptions(await m.FilesetResolver.forVisionTasks('/wasm'),{baseOptions:{modelAssetPath:'/face.tflite'},minDetectionConfidence:.48})).catch(e=>{pending=undefined;throw e})
}
function check(model:FaceDetector,source:HTMLCanvasElement){
 const faces=model.detect(source).detections
 const b=faces[0]?.boundingBox
 if(!b||faces.length!==1)return 'Enquadre um rosto'
 if(Math.abs((b.originX+b.width/2)/source.width-.5)>.14||Math.abs((b.originY+b.height/2)/source.height-.5)>.16)return 'Centralize o rosto'
 return b.width/source.width<.34?'Aproxime o rosto':'Rosto centralizado'
}
function frame(src:HTMLVideoElement|HTMLImageElement,size=1024){
 const live=src instanceof HTMLVideoElement
 let w=live?src.videoWidth:src.naturalWidth,h=live?src.videoHeight:src.naturalHeight,x=0,y=0
 if(live&&src.clientWidth&&src.clientHeight){
 const ratio=src.clientWidth/src.clientHeight
 if(w/h>ratio){x=(w-h*ratio)/2;w=h*ratio}else{y=(h-w/ratio)/2;h=w/ratio}
 }
 const scale=Math.min(1,size/Math.max(w,h)),canvas=document.createElement('canvas')
 canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
 canvas.getContext('2d')!.drawImage(src,x,y,w,h,0,0,canvas.width,canvas.height)
 return canvas
}
function brightness(canvas:HTMLCanvasElement){
 const {width:w,height:h}=canvas
 const data=canvas.getContext('2d')!.getImageData(w*.2,h*.2,Math.max(1,w*.6),Math.max(1,h*.6)).data
 let n=0
 for(let i=0;i<data.length;i+=4)n+=.299*data[i]+.587*data[i+1]+.114*data[i+2]
 return Math.round(4*n/data.length)
}
const light=(n:number)=>n<68?'Ambiente escuro':n>206?'Muita luz direta':'Iluminação ideal'
export function speak(text:string){
 if(!window.speechSynthesis)return
 const msg=new SpeechSynthesisUtterance(text);msg.lang='pt-BR'
 window.speechSynthesis.cancel();window.speechSynthesis.speak(msg)
}
export default function Camera({sideView,inspect,guideStep,instruction,initial,goal,access,close,save,reference}:{sideView?:boolean;inspect?:(canvas:HTMLCanvasElement)=>Promise<import('./faceScan').Sample>;guideStep?:string;instruction?:string;initial?:File;reference?:string;goal:number;access:boolean;close:()=>void;save:(entry:Entry,sample?:import('./faceScan').Sample)=>void}){
 const video=useRef<HTMLVideoElement>(null),gallery=useRef<HTMLInputElement>(null),native=useRef<HTMLInputElement>(null)
 const [rear,flip]=useState(goal===3),[voice,toggle]=useState(access),[photo,setPhoto]=useState(''),[error,warn]=useState(''),[failure,fail]=useState(''),[ready,start]=useState(false),[retry,repeat]=useState(0)
 const [lux,setLux]=useState(-1),[face,setFace]=useState('Iniciando detector'),[busy,wait]=useState(false)
 const area=goal===3
 const [importing,setImporting]=useState(!!initial)
 const [galleryOnly,keepGallery]=useState(!!initial)
 useEffect(()=>{
  if(initial)void upload(initial).finally(()=>setImporting(false))
 },[initial])
 const [ghost,overlay]=useState(false)
 useEffect(()=>{
 if(photo||importing||galleryOnly)return
 let stopped=false,stream:MediaStream|undefined,timer:number|undefined,model:FaceDetector|undefined
 const el=video.current!
 start(false);fail('');setLux(-1);setFace('Iniciando detector')
 if(!area&&!sideView)detector().then(m=>{model=m}).catch(()=>{if(!stopped)setFace('Guia manual')})
 async function open(){
 if(!isSecureContext)return fail('A câmera ao vivo exige HTTPS ou localhost. Use a câmera do sistema ou a galeria.')
 if(!navigator.mediaDevices?.getUserMedia)return fail('Câmera ao vivo indisponível neste navegador.')
 try{
 stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:rear?'environment':'user'},width:{ideal:1600},height:{ideal:1200}}})
 if(stopped){stream.getTracks().forEach(t=>t.stop());return}
 el.srcObject=stream;await el.play()
 if(stopped)return
 let ticks=0
 timer=window.setInterval(()=>{
 if(el.readyState<2||el.videoWidth<64||el.videoHeight<64){start(false);if(++ticks>18){clearInterval(timer);stream?.getTracks().forEach(t=>t.stop());fail("Sem imagem válida. Tente novamente ou use a galeria.")}return}
 ticks=0;start(true)
 const pic=frame(el,320)
 setLux(brightness(pic))
 if(model)try{setFace(check(model,pic))}catch{model=undefined;setFace('Guia manual')}
 },500)
 }catch(e){stream?.getTracks().forEach(t=>t.stop());if(!stopped)fail((e as Error).name==='NotAllowedError'?'Permissão negada. Libere a câmera nas configurações do site e tente novamente.':'Não foi possível abrir a câmera. Feche outros apps ou use a galeria.')}
 }
 open()
 return ()=>{stopped=true;clearInterval(timer);stream?.getTracks().forEach(t=>t.stop());el.srcObject=null}
 },[rear,photo,retry,importing,galleryOnly])
 const guide=photo?'Foto pronta. Confira antes de continuar.':galleryOnly?(error||'Abrindo imagem'):failure|| (lux<0?'Preparando câmera':lux<68?'Ambiente escuro. Procure uma luz natural.':lux>206?'Muita luz direta. Vire um pouco o rosto.':area?'Iluminação ideal. Centralize a área e clique para capturar.':face==='Rosto centralizado'||face==='Guia manual'?'Iluminação ideal. Mantenha o rosto no centro e clique para capturar.':'Iluminação ideal. '+face)
 useEffect(()=>{if(voice)speak(!photo&&!failure&&instruction&&lux>=68&&lux<=206?instruction:guide);return ()=>window.speechSynthesis?.cancel()},[voice,guide,instruction,photo,failure,lux>=68&&lux<=206])
 function capture(src:HTMLImageElement|HTMLVideoElement){
 if(src instanceof HTMLVideoElement&&(src.readyState<2||src.videoWidth<64||src.videoHeight<64))return warn("Aguarde a câmera ficar pronta.");const pic=frame(src,inspect?1600:1024);setPhoto(pic.toDataURL('image/jpeg',inspect ? .94 : .8));warn('');setLux(brightness(pic))
 }
 async function upload(file?:File){
 if(!file)return
 const url=URL.createObjectURL(file)
 try{const img=new Image();img.src=url;await img.decode();capture(img)}catch{warn('Use uma imagem válida, como JPEG ou PNG.')}finally{URL.revokeObjectURL(url)}
 }
 async function analyze(){
 wait(true);warn('')
 try{

 const img=new Image();img.src=photo;await img.decode()
 const pic=frame(img,inspect?1600:1024)
 const brightnessValue=brightness(pic)
 if(!area&&(brightnessValue<48||brightnessValue>218))throw Error('Ajuste a iluminação e faça outra foto.')
 const entry:Entry={image:photo,goal,time:Date.now(),area,brightness:brightnessValue}
 const sample=await inspect?.(pic)
 if(!area&&!sideView){
 const model=await detector().catch(()=>{throw Error('O detector facial não carregou. Reabra o app e tente novamente.')})
 const faces=model.detect(pic).detections
 const box=faces[0]?.boundingBox
 if(faces.length!==1||!box)throw Error('Use uma foto nítida com um único rosto visível, de frente.')
 entry.analysis=await classify(pic,box)
 }
 save(entry,sample)
 }catch(e){warn((e as Error).message||'Tente novamente.');wait(false)}
 }
 return <div className={photo?"camera preview":"camera"}>
 {importing&&<p role="status">Abrindo imagem…</p>}
 {photo?<img src={photo} alt="Prévia da captura"/>:<video ref={video} autoPlay playsInline muted style={{transform:rear?'':'scaleX(-1)'}}/>}
 {!photo&&reference&&ghost&&ready&&<img style={{opacity:.35,objectFit:"cover",height:"100%"}} src={reference} alt="Referência"/>}
 {!galleryOnly&&!importing&&!photo&&!failure&&<svg className="guide" viewBox="0 0 300 390"><g fill="none" stroke="white" strokeWidth="2" strokeDasharray="9 6">{area?<rect x="10" y="55" width="280" height="280" rx="24"/>:<ellipse cx="150" cy="195" rx="138" ry="184"/>}</g></svg>}
 <div className="top"><button aria-label="Fechar câmera" disabled={busy} onClick={close}><X/></button>{area?'Pinta / Área específica':guideStep||'Rosto'}<button aria-label="Guia por voz" aria-pressed={voice} onClick={()=>{if(!window.speechSynthesis)return warn('Voz indisponível neste navegador.');toggle(!voice)}}>{voice?<Volume2/>:<VolumeX/>}</button></div>
 {galleryOnly&&!importing&&!photo&&<div className="fallback">
  <Mascot/><p role="alert">{error}</p>
  <button className="primary" onClick={()=>gallery.current?.click()}><ImagePlus/>Escolher outra foto</button>
  <button onClick={close}>Voltar</button>
 </div>}
 {failure&&!photo&&<div className="fallback">
  <Mascot/>
  <p role="status">{failure}</p>
  {error&&<p role="alert">{error}</p>}
  <button className="primary" onClick={()=>gallery.current?.click()}><ImagePlus/>Escolher da galeria</button>
  {!('NativePrint' in window)&&<button onClick={()=>native.current?.click()}><Lens/>Câmera do sistema</button>}
  <button onClick={()=>repeat(retry+1)}>Tentar novamente</button>
  <button onClick={()=>flip(!rear)}><SwitchCamera/>Usar câmera {rear?'frontal':'traseira'}</button>
 </div>}
 <div className="bottom" hidden={importing||(galleryOnly||!!failure)&&!photo}>
 {error&&<p role="alert">{error}</p>}
 {photo?<><p>{instruction||<>{light(lux)} · {area?'Você poderá registrar sinais e medidas.':'Análise facial local com AAINA.'} Foto salva somente neste aparelho.</>}</p>
 <button className="primary" disabled={busy} aria-busy={busy} onClick={analyze}>{busy?<><LoaderCircle className="animate-spin"/>Analisando…</>:area?'Registrar sinais':inspect?'Verificar posição e luz':'Analisar esta foto'}</button><button disabled={busy} onClick={()=>{keepGallery(false);setPhoto('');warn('')}}>{galleryOnly?'Abrir câmera':'Tirar outra'}</button><button disabled={busy} onClick={()=>gallery.current?.click()}>Trocar foto</button></>:<>
 {reference&&<button onClick={()=>overlay(!ghost)}>{ghost?"Ocultar referência":"Sobrepor foto anterior"}</button>}{!failure&&<div role="status"><Sun color={lux>=68&&lux<=206?'#86efac':'#fcd34d'}/>{instruction&&lux>=68&&lux<=206?instruction:guide}</div>}
 <div className="controls"><button onClick={()=>gallery.current?.click()}><ImagePlus/>Galeria</button><button className="shutter" disabled={!ready} aria-label="Capturar" onClick={()=>capture(video.current!)}/><button onClick={()=>{start(false);flip(!rear)}}><SwitchCamera/>{rear?'Frontal':'Traseira'}</button></div>
</>}
 </div>
 <input type="file" hidden accept="image/*" ref={gallery} onChange={e=>{upload(e.target.files?.[0]);e.target.value=''}}/>
 <input type="file" hidden accept="image/*" capture="environment" ref={native} onChange={e=>{upload(e.target.files?.[0]);e.target.value=''}}/>
 </div>
}

