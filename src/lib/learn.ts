// Personal classifier. Labels are self-reported appearance, never diagnoses.
export type Example={x:number[],label:number}
export const choices=['Imperfeições visíveis','Ressecamento','Brilho ou oleosidade','Nenhum desses padrões']
export function valid(row:Example){
 return !!row&&Number.isInteger(row.label)&&row.label>=0&&row.label<choices.length&&
 Array.isArray(row.x)&&row.x.length===37&&row.x.every(v=>Number.isFinite(v)&&Math.abs(v)<=5)
}
export function normalize(f:number[],w:Float64Array){
 return f.map((v,i)=>Math.round(100*Math.max(-5,Math.min(5,(v-w[i+1])/w[i+38])))/100)
}
function dist(x:number[],y:number[]){
 return x.reduce((s,v,i)=>s+(v-y[i])**2,0)/37
}
// Regularized multinomial logistic regression over radial basis functions.
// Refit from scratch so a correction can be withdrawn without stale gradients.
export function train(data:Example[]){
 const unique=new Map<string,Example>()
 for(const item of data)if(valid(item))unique.set(item.x.join(','),item)
 const rows=Array.from(unique.values()).slice(-48)
 const basis=(x:number[])=>rows.map(r=>Math.exp(-dist(r.x,x)))
 const design=rows.map(r=>basis(r.x))
 const weights=choices.map(()=>rows.map(()=>0))
 function scores(phi:number[]){
  const logits=weights.map(w=>w.reduce((a,b,i)=>a+b*phi[i],0))
  const exp=logits.map(v=>Math.exp(v-Math.max(...logits)))
  const total=exp.reduce((a,b)=>a+b,0)
  return exp.map(v=>v/total)
 }
 for(let epoch=0;epoch<80;epoch++){
  const delta=weights.map(w=>w.map(v=>.018*v))
  design.forEach((phi,n)=>{
   scores(phi).forEach((s,c)=>{
    const error=(s-Number(rows[n].label===c))/rows.length
    phi.forEach((v,j)=>delta[c][j]+=v*error)
   })
  })
  const rate=1.4/Math.max(1,rows.length/3)
  weights.forEach((w,c)=>w.forEach((v,j)=>w[j]=v-rate*delta[c][j]))
 }
 return {size:rows.length,weights,predict(x:number[]){
  if(!valid({x,label:0})||!rows.length)return -1
  const phi=basis(x),p=scores(phi)
  const ordered=p.slice().sort((a,b)=>b-a)
  if(Math.max(...phi)<.38||ordered[0]-ordered[1]<.12)return -1
  return p.indexOf(ordered[0])
 }}
}
