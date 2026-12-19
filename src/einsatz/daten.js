// Datenhaltung der Einsatz-App: lädt alles aus Supabase, hält es live aktuell
// und schreibt nur geänderte Felder zurück (patch_doc).
import { sb, KEYPFX } from '../lib/sb.js'

export const MASTER = ['standorte', 'rollen', 'personen', 'kunden', 'fahrzeuge', 'touren', 'objekte', 'kontrollpunkte', 'einstellungen']
export const DOCS = ['einsatz_touren', 'kontrollfahrten', 'vorschlaege', 'faelle', 'schaeden', 'reklamationen', 'schluessel', 'einschaetzungen', 'bereitschaft', 'nachrichten', 'fahrzeug_status', 'einsatz_status', 'objektkontrollen', 'objekt_hinweise']

// D.master[tabelle] = Map(id → Zeile), D.docs[tabelle] = Map(id → data)
export const D = { master: {}, docs: {}, log: [] }
MASTER.forEach((t) => (D.master[t] = new Map()))
DOCS.forEach((t) => (D.docs[t] = new Map()))

async function alle(tabelle, sel = '*') {
  const out = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from(tabelle).select(sel).range(from, from + 999)
    if (error) throw error
    out.push(...data)
    if (data.length < 1000) break
  }
  return out
}

export async function ladeAlles() {
  await Promise.all([
    ...MASTER.map(async (t) => {
      const rows = await alle(t)
      const m = new Map()
      rows.forEach((r) => m.set(t === 'einstellungen' ? r.key : r.id, r))
      D.master[t] = m
    }),
    ...DOCS.map(async (t) => {
      const rows = await alle(t, 'id,data')
      const m = new Map()
      rows.forEach((r) => m.set(r.id, r.data || {}))
      D.docs[t] = m
    }),
    (async () => {
      const { data, error } = await sb.from('protokoll').select('id,at,text').order('at', { ascending: false }).limit(80)
      if (error) throw error
      D.log = data.map((l) => ({ id: l.id, at: Date.parse(l.at), text: l.text }))
    })(),
  ])
}

// ---------- Live-Aktualisierung ----------
let channel = null
export function live(onChange, onStatus) {
  if (channel) sb.removeChannel(channel)
  channel = sb.channel('wd-live')
  ;[...MASTER, ...DOCS, 'protokoll'].forEach((t) => {
    channel.on('postgres_changes', { event: '*', schema: 'public', table: t }, (p) => {
      if (t === 'protokoll') {
        if (p.eventType === 'INSERT' && !D.log.some((l) => l.id === p.new.id)) {
          // eigener, schon angezeigter Eintrag: ersetzen statt doppelt zeigen
          const i = D.log.findIndex((l) => l.id == null && l.text === p.new.text)
          if (i >= 0) D.log.splice(i, 1)
          D.log.unshift({ id: p.new.id, at: Date.parse(p.new.at), text: p.new.text })
          D.log = D.log.slice(0, 120)
        }
      } else if (DOCS.includes(t)) {
        if (p.eventType === 'DELETE') D.docs[t].delete(p.old.id)
        else if (!pendingFor(t, p.new.id)) D.docs[t].set(p.new.id, p.new.data || {})
      } else {
        const key = t === 'einstellungen' ? 'key' : 'id'
        if (p.eventType === 'DELETE') D.master[t].delete(p.old[key])
        else D.master[t].set(p.new[key], p.new)
      }
      onChange(t)
    })
  })
  channel.subscribe((s) => onStatus && onStatus(s))
}

// ---------- Schreiben ----------
// Stabile JSON-Darstellung (Postgres sortiert Schlüssel in jsonb anders)
export function canon(v) {
  if (v === undefined) return 'null'
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  return '{' + Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
}
const clean = (o) => {
  const r = {}
  Object.keys(o || {}).forEach((k) => {
    if (o[k] !== undefined && o[k] !== null) r[k] = o[k]
  })
  return r
}

// Warteschlange: geht nichts verloren, wenn das Netz kurz weg ist
const QKEY = KEYPFX + 'wd-queue-v1'
let Q = []
try {
  Q = JSON.parse(localStorage.getItem(QKEY) || '[]')
} catch (e) {
  Q = []
}
const saveQ = () => {
  try {
    localStorage.setItem(QKEY, JSON.stringify(Q))
  } catch (e) {}
}
const pendingFor = (t, id) => Q.some((q) => q.k === 'patch' && q.coll === t && q.id === id)
export const queueSize = () => Q.length

let flushing = false
let onErr = () => {}
let onQueue = () => {}
export function hooks(h) {
  if (h.onErr) onErr = h.onErr
  if (h.onQueue) onQueue = h.onQueue
}
export async function flush() {
  if (flushing || !Q.length) return
  flushing = true
  try {
    while (Q.length) {
      const q = Q[0]
      let error
      if (q.k === 'patch') {
        const r = await sb.rpc('patch_doc', { coll: q.coll, doc_id: q.id, patch: q.patch, remove: q.remove })
        error = r.error
        if (!error && r.data) D.docs[q.coll].set(q.id, r.data)
      } else if (q.k === 'insert') {
        error = (await sb.from(q.table).insert(q.row)).error
      } else if (q.k === 'upsert') {
        error = (await sb.from(q.table).upsert(q.row)).error
      }
      if (error) {
        const netz = !error.code || /fetch|network|Failed/i.test(error.message || '')
        if (netz) break // später erneut
        // Berechtigung oder Datenfehler: verwerfen und melden
        Q.shift()
        saveQ()
        onErr(error, q)
        continue
      }
      Q.shift()
      saveQ()
    }
  } finally {
    flushing = false
    onQueue(Q.length)
  }
}
window.addEventListener('online', () => flush())
setInterval(() => flush(), 15000)

export function patch(coll, id, p, remove = []) {
  // sofort lokal übernehmen
  const cur = { ...(D.docs[coll].get(id) || {}) }
  Object.assign(cur, p)
  remove.forEach((k) => delete cur[k])
  D.docs[coll].set(id, cur)
  Q.push({ k: 'patch', coll, id, patch: p, remove })
  saveQ()
  onQueue(Q.length)
  flush()
}
export function insert(table, row) {
  Q.push({ k: 'insert', table, row })
  saveQ()
  flush()
}
export function upsert(table, row) {
  Q.push({ k: 'upsert', table, row })
  saveQ()
  flush()
}

// Vergleicht den gewünschten Stand (want: Map id → data) mit dem bekannten
// Stand in D und schickt nur die geänderten Felder.
export function diffSync(coll, want) {
  const have = D.docs[coll]
  want.forEach((data, id) => {
    const w = clean(data)
    const h = have.get(id) || {}
    const p = {}
    const rm = []
    Object.keys(w).forEach((k) => {
      if (canon(w[k]) !== canon(h[k])) p[k] = w[k]
    })
    Object.keys(h).forEach((k) => {
      if (!(k in w)) rm.push(k)
    })
    if (!have.has(id) && !Object.keys(p).length) return
    if (Object.keys(p).length || rm.length) patch(coll, id, p, rm)
  })
}
