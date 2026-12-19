export const goals=['Acne & Oleosidade','Manchas & Melasma','Pele Sensível / Ressecada','Monitoramento Preventivo de Pintas']
export const catalog=[
 {step:'Limpeza',brand:'CeraVe',product_name:'Gel de Limpeza',why:'Limpeza para pele normal a oleosa.'},
 {step:'Limpeza',brand:'CeraVe',product_name:'Loção de Limpeza Hidratante',why:'Limpeza suave para pele seca.'},
 {step:'Tratamento',brand:'Vichy',product_name:'Minéral 89 Booster',why:'Complementa a hidratação da pele.'},
 {step:'Hidratação',brand:'CeraVe',product_name:'Loção Hidratante',why:'Ajuda a manter a barreira da pele.'},
 {step:'Proteção Solar',brand:'La Roche-Posay',product_name:'Anthelios Airlicium+ Cores FPS 80',why:'Opção com cor para proteção diária em pele oleosa.'},
 {step:'Proteção Solar',brand:'La Roche-Posay',product_name:'Anthelios UVMune 400 Fluido Invisível FPS 60',why:'Proteção solar para o dia a dia.'}
]

export type Spot={id:string;name:string;side:number;x:number;y:number;size?:number;alerts:string[];note:string}
export type Entry={scan?:import('./faceScan').Scan;spot?:Spot;time:number;goal:number;image:string;area:boolean;brightness:number;vote?:number;analysis?:{zones?:number[][];vector?:number[];result:number;contrast:number;tone:number}}
export type Profile={name:string;email:string;goal:number;skin:number;sensitive:number;pace:number;period?:'auto'|'am'|'pm'}
export const patterns=['Acne aparente','Pele seca','Pele oleosa']
export const skin=['Oleosa','Seca','Mista','Equilibrada','Não sei']
export function routine(p:Profile,e?:Entry){
 const oil=p.skin===0||p.skin===2||(p.skin===4&&e?.analysis?.result===2)
 const gentle=p.sensitive===0||p.skin===1||e?.analysis?.result===1
 return [catalog[oil&&!gentle?0:1],...(p.pace===1&&!gentle?[catalog[2]]:[]),catalog[3],catalog[oil&&!gentle?4:5]]
}