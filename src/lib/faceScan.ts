import type {FaceLandmarker,NormalizedLandmark} from '@mediapipe/tasks-vision'

export type Vertex=[number,number,number]
type Region={light:number,detail:number,spots:number}
export type Sample={
 points:Vertex[],yaw:number,light:number,span:number, regions:Region[]
}
export type Scan={
 points:Vertex[],angles:number[],regions:{detail:number|null,spots:number|null}[],
 shadows:(number|null)[]
}
export const areas=['Testa','Nariz','Bochecha à esquerda da foto','Bochecha à direita da foto','Queixo']
let loading:Promise<FaceLandmarker>|undefined
async function load(){
 const m=await import('@mediapipe/tasks-vision')
 return m.FaceLandmarker.createFromOptions(await m.FilesetResolver.forVisionTasks('/wasm'),{
  baseOptions:{modelAssetPath:'/face_landmarker.task',delegate:'CPU'},
  numFaces:2,outputFacialTransformationMatrixes:true,minFaceDetectionConfidence:.65,
  minFacePresenceConfidence:.65
 })
}
export function release(){
 const active=loading
 loading=undefined
 active?.then(model=>model.close(),()=>{})
}
const distance=(a:Vertex,b:Vertex)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export function pose(yaw:number,previous:Sample[]){
 const angle=Math.abs(yaw)
 if(!previous.length&&angle>12)return 'Olhe de frente para a câmera, com o nariz no centro.'
 if(previous.length&&angle<18)return 'Vire um pouco mais o rosto para o lado, mantendo os olhos visíveis.'
 if(angle>38)return 'Volte um pouco para o centro. Precisamos ver as duas bochechas.'
 if(previous.length===2&&yaw*previous[1].yaw>=0)return 'Esse lado já foi registrado. Vire para o outro lado.'
}

export type LivePose={ready:boolean;message:string;yaw?:number}

export async function preloadLandmarker(){
 await (loading??=load()).catch(()=>{loading=undefined})
}

export async function livePoseCheck(canvas:HTMLCanvasElement,previous:Sample[]):Promise<LivePose>{
 const model=await (loading??=load()).catch(()=>{
  loading=undefined
  return undefined
 })
 if(!model)return {ready:true,message:'Guia manual'}
 const result=model.detect(canvas)
 const marks=result.faceLandmarks[0],m=result.facialTransformationMatrixes[0]?.data
 if(result.faceLandmarks.length!==1||!m||marks.length!==478){
  return {ready:false,message:'Enquadre um único rosto'}
 }
 const deg=180/Math.PI
 const yaw=Math.atan2(m[8],m[10])*deg
 const roll=Math.atan2(m[1],m[0])*deg
 const pitch=Math.atan2(-m[9],Math.hypot(m[8],m[10]))*deg
 if(![yaw,roll,pitch].every(Number.isFinite)||Math.abs(roll)>12||Math.abs(pitch)>18){
  return {ready:false,message:'Nivele a cabeça na altura dos olhos',yaw:Math.round(yaw)}
 }
 const guidance=pose(yaw,previous)
 if(guidance){
  const short=guidance.includes('frente')
   ?'Olhe mais de frente'
   :guidance.includes('outro lado')
    ?'Vire para o lado oposto'
    :guidance.includes('Volte')
     ?'Volte um pouco para o centro'
     :`Gire mais (~${Math.abs(Math.round(yaw))}° / 25°)`
  return {ready:false,message:short,yaw:Math.round(yaw)}
 }
 if([10,152,234,454].some(i=>[marks[i].x,marks[i].y].some(v=>v<.015||v>.985))){
  return {ready:false,message:'Afaste um pouco o rosto',yaw:Math.round(yaw)}
 }
 return {ready:true,message:`Posição ideal · ${Math.abs(Math.round(yaw))}°`,yaw:Math.round(yaw)}
}

// Sample at a common eye-to-eye scale. Count small isolated dark extrema only.
// This is a photographic descriptor, not a count of anatomical pores.
function patch(pixels:Uint8ClampedArray,w:number,h:number,x:number,y:number,rx:number,ry:number):Region{
 const gray=(i:number)=>.299*pixels[i*4]+.587*pixels[i*4+1]+.114*pixels[i*4+2]
 let light=0,detail=0,spots=0,n=0
 for(let j=-ry;j<=ry;j++)for(let i=-rx;i<=rx;i++){
  if((i/rx)**2+(j/ry)**2>1)continue
  const u=Math.round(x)+i,v=Math.round(y)+j
  if(u<3||v<3||u>=w-3||v>=h-3)continue
  const k=v*w+u,g=gray(k)
  const around=[gray(k-3),gray(k+3),gray(k-w*3),gray(k+w*3)]
  light+=g
  detail+=Math.abs(g-(gray(k-1)+gray(k+1)+gray(k-w)+gray(k+w))/4)
  if(around.every(val=>val-g>8)&&[1,-1,w,-w].every(d=>gray(k+d)>g))spots++
  n++
 }
 if(n<rx*ry*2.8)throw Error('Uma região ficou fora da imagem. Afaste um pouco a câmera.')
 return {light:light/n,detail:detail/n,spots:spots*1000/n}
}
function readRegions(canvas:HTMLCanvasElement,marks:NormalizedLandmark[],span:number){
 const scale=240/span
 const normal=document.createElement('canvas')
 normal.width=Math.round(canvas.width*scale)
 normal.height=Math.round(canvas.height*scale)
 const ctx=normal.getContext('2d')!
 ctx.drawImage(canvas,0,0,normal.width,normal.height)
 const {data,width,height}=ctx.getImageData(0,0,normal.width,normal.height)
 return [[10,9,.48,32,18],[6,4,.62,12,14],[50,205,.55,21,16],[280,425,.55,21,16],
  [17,152,.51,20,10],[145,101,.35,18,6],[374,330,.35,18,6]].map(([a,b,t,rx,ry])=>{
  const coord=(key:'x'|'y')=>marks[a][key]*(1-t)+marks[b][key]*t
  return patch(data,width,height,coord('x')*width,coord('y')*height,rx,ry)
 })
}
export async function inspectFace(canvas:HTMLCanvasElement,previous:Sample[]):Promise<Sample>{
 const model=await (loading??=load()).catch(()=>{
  loading=undefined
  throw Error('O mapa facial não carregou. Reinicie a análise ou use a foto simples.')
 })
 const result=model.detect(canvas)
 const marks=result.faceLandmarks[0],m=result.facialTransformationMatrixes[0]?.data
 if(result.faceLandmarks.length!==1||!m||marks.length!==478)
  throw Error('Enquadre apenas um rosto, com olhos, testa e queixo visíveis.')
 const deg=180/Math.PI
 const yaw=Math.atan2(m[8],m[10])*deg
 const roll=Math.atan2(m[1],m[0])*deg
 const pitch=Math.atan2(-m[9],Math.hypot(m[8],m[10]))*deg
 if(![yaw,roll,pitch].every(Number.isFinite)||Math.abs(roll)>12||Math.abs(pitch)>18)
  throw Error('Mantenha a cabeça nivelada e a câmera na altura dos olhos.')
 const guidance=pose(yaw,previous)
 if(guidance)throw Error(guidance)
 if([10,152,234,454].some(i=>[marks[i].x,marks[i].y].some(v=>v<.015||v>.985)))
  throw Error('Inclua o contorno completo da face. Afaste um pouco a câmera.')
 const {width:w,height:h}=canvas
 const raw=marks.map(({x,y,z}):Vertex=>[x*w,y*h,z*w])
 const span=distance(raw[33],raw[263])
 if(span<220)throw Error('Pouco detalhe. Aproxime o rosto ou use uma foto de maior resolução.')
 if(distance(raw[159],raw[145])<.028*span||distance(raw[386],raw[374])<.028*span)
  throw Error('Mantenha os dois olhos abertos e visíveis para comparar as áreas abaixo deles.')
 if(previous.length&&Math.abs(span/previous[0].span-1)>.3)
  throw Error('Mantenha a distância e a resolução da primeira foto.')
 const regions=readRegions(canvas,marks,span)
 const light=regions.slice(0,5).reduce((sum,r)=>sum+r.light,0)/5
 if(regions.some(r=>r.light<32||r.light>238)||Math.abs(regions[2].light-regions[3].light)>55)
  throw Error('Luz desigual ou extrema. Fique de frente para uma janela, sem sol direto.')
 if(previous.length&&Math.abs(previous[0].light-light)>28)
  throw Error('A iluminação mudou. Repita na mesma luz da primeira foto.')
 if(regions.slice(0,5).every(r=>r.detail<.42))
  throw Error('Pouco detalhe visível. Limpe a lente, desative filtros e mantenha o aparelho firme.')
 // Invert MediaPipe head rotation after changing from image to camera axes.
 const points=raw.slice(0,468).map(p=>{
  const [x,y,z]=p.map((v,i)=>(v-raw[168][i])/span)
  return [m[0]*x-m[1]*y-m[2]*z,-m[4]*x+m[5]*y+m[6]*z,-m[8]*x+m[9]*y+m[10]*z] as Vertex
 })
 return {points,yaw,light,span,regions}
}
export function combine(samples:Sample[]):Scan{
 if(samples.length!==3)throw Error('São necessárias três fotos.')
 const front=samples[0]
 const points=front.points.map((_,i)=>[0,1,2].map(k=>
  (2*front.points[i][k]+samples[1].points[i][k]+samples[2].points[i][k])/4
 ) as Vertex)
 // Reject large disagreements rather than average away lighting or blur.
 const stable=(values:number[],maxSpread:number)=>{
  if(Math.max(...values)-Math.min(...values)>maxSpread)return null
  return Math.round([...values].sort((a,b)=>a-b)[1]*10)/10
 }
 const regions=areas.map((_,i)=>{
  const patches=samples.map(s=>s.regions[i])
  const detail=stable(patches.map(r=>r.detail),2.5)
  const spots=detail===null||samples.some(s=>s.span<320)||patches.some(r=>r.detail<.8)
   ?null:stable(patches.map(r=>r.spots),4)
  return {detail,spots}
 })
 const shadows=[0,1].map(i=>stable(samples.map(({regions:r})=>
  100*(1-r[5+i].light/r[2+i].light)),12))
 return {points,angles:samples.map(s=>Math.round(s.yaw)),regions,shadows}
}
