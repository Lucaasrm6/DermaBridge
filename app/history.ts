import type {Entry} from './data'
let database:Promise<IDBDatabase>|undefined
function open(){
 return database??=new Promise<IDBDatabase>((resolve,reject)=>{
 const req=indexedDB.open('derma-journal',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('records')
 req.onsuccess=()=>resolve(req.result)
 req.onerror=()=>reject(req.error)
 })
}
export async function journal(data?:Entry[]){
 const db=await open()
 return new Promise<Entry[]|undefined>((resolve,reject)=>{
  const tx=db.transaction('records',data?'readwrite':'readonly')
  const store=tx.objectStore('records')
  const req=data?store.put(data,'history'):store.get('history')
  tx.oncomplete=()=>resolve(data||req.result)
  tx.onabort=()=>reject(tx.error)
 })
}
