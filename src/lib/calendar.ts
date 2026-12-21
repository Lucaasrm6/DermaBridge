import type {catalog} from './data'

type Product = typeof catalog[number]
export type RoutineDay = {done:string[], plan?:Product[]}
export type Log = Record<string,RoutineDay>
export const routineKey = 'db-routine-days'
export const dateKey = (date:Date) => date.toLocaleDateString('sv-SE')
export const dateOf = (key:string) => new Date(key+'T12:00:00')
export function shift(key:string, days:number) {
 const date=dateOf(key)
 date.setDate(date.getDate()+days)
 return dateKey(date)
}
export function week(key:string) {
 const monday=shift(key,-((dateOf(key).getDay()+6)%7))
 return Array.from({length:7},(_,i)=>shift(monday,i))
}

// The old app retained only one day. Keep the source intact until explicit deletion.
export function readLog(storage:Storage):Log {
 const log=JSON.parse(storage.getItem(routineKey)||'{}')
 const legacy=JSON.parse(storage.getItem('db-tasks')||'null')
 if(legacy?.day && Array.isArray(legacy.done) && !log[legacy.day]) {
  log[legacy.day]={done:legacy.done}
 }
 return log
}
export function writeDay(storage:Storage,key:string,record:RoutineDay):Log {
 const log={...readLog(storage),[key]:record}
 storage.setItem(routineKey,JSON.stringify(log))
 return log
}
export function streakCount(log:Log,todayKey:string):number {
 const hasDone=(key:string)=>(log[key]?.done.length||0)>0
 let cursor=hasDone(todayKey)?todayKey:shift(todayKey,-1)
 let streak=0
 while(hasDone(cursor)){
  streak++
  cursor=shift(cursor,-1)
 }
 return streak
}
export function activeDaysCount(log:Log):number {
 return Object.values(log).filter(entry=>(entry?.done.length||0)>0).length
}
