import {dateKey, readLog, type Log} from '../lib/calendar'
import type {Entry, Profile} from '../lib/data'
import {blobUrlToDataUrl} from './journal'
import {readAccessible} from './prefs'

export type BackupPayload = {
  version: 1
  exportedAt: number
  profile: Profile | null
  routineLog: Log
  accessible: boolean
  entries: Entry[]
}

export async function exportBackup(profile: Profile, entries: Entry[]): Promise<Blob> {
  const serializedEntries: Entry[] = []
  for (const entry of entries) {
    serializedEntries.push({
      ...entry,
      image: await blobUrlToDataUrl(entry.image),
    })
  }
  const payload: BackupPayload = {
    version: 1,
    exportedAt: Date.now(),
    profile: profile.name ? profile : null,
    routineLog: readLog(localStorage),
    accessible: readAccessible(),
    entries: serializedEntries,
  }
  return new Blob([JSON.stringify(payload, null, 2)], {type: 'application/json'})
}

export async function downloadBackup(blob: Blob): Promise<void> {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `dermabridge-backup-${dateKey(new Date())}.json`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

function isValidProfile(value: unknown): value is Profile {
  if (!value || typeof value !== 'object') return false
  const p = value as Record<string, unknown>
  return (
    typeof p.name === 'string' &&
    typeof p.goal === 'number' &&
    typeof p.skin === 'number' &&
    typeof p.sensitive === 'number' &&
    typeof p.pace === 'number'
  )
}

function isValidEntry(value: unknown): value is Entry {
  if (!value || typeof value !== 'object') return false
  const e = value as Record<string, unknown>
  return (
    typeof e.time === 'number' &&
    Number.isFinite(e.time) &&
    typeof e.image === 'string' &&
    e.image.startsWith('data:image/') &&
    typeof e.goal === 'number' &&
    typeof e.area === 'boolean' &&
    typeof e.brightness === 'number'
  )
}

function isValidLog(value: unknown): value is Log {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return Object.values(value as Record<string, unknown>).every(day => {
    if (!day || typeof day !== 'object') return false
    return Array.isArray((day as Record<string, unknown>).done)
  })
}

export async function parseBackup(file: File): Promise<BackupPayload> {
  let raw: unknown
  try {
    raw = JSON.parse(await file.text())
  } catch {
    throw new Error('O arquivo selecionado não é um JSON válido.')
  }
  if (!raw || typeof raw !== 'object') {
    throw new Error('Formato de backup inválido.')
  }
  const obj = raw as Record<string, unknown>
  if (obj.version !== 1) {
    throw new Error('Versão de backup não suportada.')
  }
  if (!Array.isArray(obj.entries) || !obj.entries.every(isValidEntry)) {
    throw new Error('Lista de fotos do backup está corrompida ou inválida.')
  }
  if (obj.profile !== null && obj.profile !== undefined && !isValidProfile(obj.profile)) {
    throw new Error('Perfil do backup está em formato inválido.')
  }
  if (obj.routineLog !== undefined && !isValidLog(obj.routineLog)) {
    throw new Error('Histórico de rotinas do backup está em formato inválido.')
  }
  return {
    version: 1,
    exportedAt: typeof obj.exportedAt === 'number' ? obj.exportedAt : Date.now(),
    profile: (obj.profile as Profile | null) ?? null,
    routineLog: (obj.routineLog as Log) ?? {},
    accessible: Boolean(obj.accessible),
    entries: obj.entries as Entry[],
  }
}
