import type {Entry} from '../lib/data'

// Photo journal stored in IndexedDB.
//
// v1 (DermaBridge 0.3 to 0.5) kept the whole history as a single array of entries
// with base64 images under records/history. Every change rewrote every photo.
// v2 stores one record per entry, keyed by its timestamp, with the image as a Blob.
// Only the entries that actually changed are written.
//
// In memory, entry.image is always a string usable as <img src>: a blob: URL for
// stored photos or a data: URL for photos captured in the current session.

const DB_NAME = 'derma-journal'
const DB_VERSION = 2
const LEGACY_STORE = 'records'
const LEGACY_KEY = 'history'
const STORE = 'entries'
export const LEGACY_LOCAL_KEY = 'derma-photos-2'

type StoredEntry = Omit<Entry, 'image'> & {image: Blob}

let database: Promise<IDBDatabase> | undefined
const blobs = new Map<string, Blob>()
let queue: Promise<unknown> = Promise.resolve()

function open() {
  return database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(LEGACY_STORE)) db.createObjectStore(LEGACY_STORE)
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, {keyPath: 'time'})
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => {
      database = undefined
      reject(request.error)
    }
  })
}

function done(tx: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onabort = tx.onerror = () => reject(tx.error)
  })
}

function result<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export function dataUrlToBlob(url: string) {
  const comma = url.indexOf(',')
  const header = url.slice(5, comma)
  const type = header.split(';')[0] || 'application/octet-stream'
  const body = url.slice(comma + 1)
  if (!header.endsWith(';base64')) return new Blob([decodeURIComponent(body)], {type})
  const binary = atob(body)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], {type})
}

function toBlob(image: string) {
  const known = blobs.get(image)
  if (known) return known
  if (image.startsWith('data:')) return dataUrlToBlob(image)
  throw new Error('Imagem sem conteúdo armazenável.')
}

function toStored(entry: Entry): StoredEntry {
  return {...entry, image: toBlob(entry.image)}
}

function toEntry(stored: StoredEntry): Entry {
  const url = URL.createObjectURL(stored.image)
  blobs.set(url, stored.image)
  return {...stored, image: url}
}

function isEntryList(value: unknown): value is Entry[] {
  return Array.isArray(value) && value.every(e => e && typeof e.time === 'number' && typeof e.image === 'string')
}

// Moves v1 data (IndexedDB array or the even older localStorage copy) into v2.
// The legacy copy is removed only in the same transaction that writes the new records.
async function migrate(db: IDBDatabase) {
  const tx = db.transaction([LEGACY_STORE, STORE], 'readonly')
  const [legacy, count] = await Promise.all([
    result(tx.objectStore(LEGACY_STORE).get(LEGACY_KEY)),
    result(tx.objectStore(STORE).count()),
  ])
  let source: unknown = legacy
  let fromLocal = false
  if (source === undefined) {
    const local = localStorage.getItem(LEGACY_LOCAL_KEY)
    if (local) {
      source = JSON.parse(local)
      fromLocal = true
    }
  }
  if (source === undefined) return
  if (!isEntryList(source)) throw new Error('Histórico anterior em formato desconhecido.')
  const write = db.transaction([LEGACY_STORE, STORE], 'readwrite')
  if (count === 0) for (const entry of source) write.objectStore(STORE).put(toStored(entry))
  if (!fromLocal) write.objectStore(LEGACY_STORE).delete(LEGACY_KEY)
  await done(write)
  if (fromLocal) localStorage.removeItem(LEGACY_LOCAL_KEY)
}

export async function loadJournal(): Promise<Entry[]> {
  const db = await open()
  await migrate(db)
  const tx = db.transaction(STORE, 'readonly')
  const rows = await result(tx.objectStore(STORE).getAll() as IDBRequest<StoredEntry[]>)
  return rows.sort((a, b) => b.time - a.time).map(toEntry)
}

// Writes only the difference between two in-memory lists. Calls are serialized so
// that quick consecutive edits are applied in order.
export function syncJournal(previous: Entry[], next: Entry[]) {
  const run = async () => {
    const db = await open()
    const before = new Map(previous.map(e => [e.time, e]))
    const after = new Set(next.map(e => e.time))
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    for (const entry of next) if (before.get(entry.time) !== entry) store.put(toStored(entry))
    for (const entry of previous) if (!after.has(entry.time)) store.delete(entry.time)
    await done(tx)
    for (const entry of previous) {
      if (!after.has(entry.time) && blobs.has(entry.image)) {
        URL.revokeObjectURL(entry.image)
        blobs.delete(entry.image)
      }
    }
  }
  const job = queue.then(run, run)
  queue = job.catch(() => {})
  return job
}

export async function blobUrlToDataUrl(imageUrl: string): Promise<string> {
  if (imageUrl.startsWith('data:')) return imageUrl
  let blob = blobs.get(imageUrl)
  if (!blob) {
    const response = await fetch(imageUrl)
    if (!response.ok) throw new Error('Não foi possível ler a imagem para backup.')
    blob = await response.blob()
  }
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Falha ao converter imagem para backup.'))
    }
    reader.onerror = () => reject(reader.error ?? new Error('Falha ao ler imagem.'))
    reader.readAsDataURL(blob)
  })
}

export async function replaceJournal(entries: Entry[]): Promise<Entry[]> {
  const db = await open()
  const storedList = entries.map(toStored)
  const tx = db.transaction([LEGACY_STORE, STORE], 'readwrite')
  const store = tx.objectStore(STORE)
  store.clear()
  for (const stored of storedList) store.put(stored)
  tx.objectStore(LEGACY_STORE).clear()
  await done(tx)
  localStorage.removeItem(LEGACY_LOCAL_KEY)
  for (const url of blobs.keys()) URL.revokeObjectURL(url)
  blobs.clear()
  const readTx = db.transaction(STORE, 'readonly')
  const rows = await result(readTx.objectStore(STORE).getAll() as IDBRequest<StoredEntry[]>)
  return rows.sort((a, b) => b.time - a.time).map(toEntry)
}

export async function clearJournal() {
  const db = await open()
  const tx = db.transaction([LEGACY_STORE, STORE], 'readwrite')
  tx.objectStore(STORE).clear()
  tx.objectStore(LEGACY_STORE).clear()
  await done(tx)
  localStorage.removeItem(LEGACY_LOCAL_KEY)
  for (const url of blobs.keys()) URL.revokeObjectURL(url)
  blobs.clear()
}
