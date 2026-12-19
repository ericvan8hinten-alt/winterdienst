// Demo-Modus: ein nachgebauter Supabase-Client, der alles im Browser speichert.
// Wird nur im Demo-Build (VITE_DEMO=1) benutzt. Keine Anmeldung, keine Verbindung
// zur echten Datenbank. Einsatz-App und Backoffice teilen sich die Daten über
// localStorage und sehen Änderungen des anderen Tabs sofort (BroadcastChannel).

// v2: neue Beispieldaten (Prioritätsobjekte, Geschäftsführung)
const DBKEY = 'wd-demo:db-v2'
const FILEKEY = 'wd-demo:fotos-v1'
const PK = (t) => (t === 'einstellungen' ? 'key' : 'id')
const DOCS = ['einsatz_touren', 'kontrollfahrten', 'vorschlaege', 'faelle', 'schaeden', 'reklamationen', 'schluessel', 'einschaetzungen', 'bereitschaft', 'nachrichten', 'fahrzeug_status', 'einsatz_status', 'objektkontrollen', 'objekt_hinweise']
const MASTER = ['standorte', 'rollen', 'personen', 'kunden', 'fahrzeuge', 'touren', 'objekte', 'kontrollpunkte']

export const DEMO_PERSON = { id: 'demo-admin', name: 'Demo Admin', rolle: 'admin', standort: null, tel: '0151 0000000', tel_login: '491510000000', aktiv: true, notiz: 'Nur im Demo-Modus', auth_user_id: '00000000-0000-0000-0000-000000000000' }

let mem = null // Rückfall, falls localStorage nicht geht
function load() {
  try {
    const s = localStorage.getItem(DBKEY)
    if (s) return JSON.parse(s)
  } catch (e) {}
  return mem
}
function save(db) {
  mem = db
  try {
    localStorage.setItem(DBKEY, JSON.stringify(db))
  } catch (e) {}
}
const nowIso = () => new Date().toISOString()
const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)))

// ---------- Startdaten ----------
let ready = null
export function demoBereit() {
  if (!ready) ready = seedIfEmpty()
  return ready
}
async function seedIfEmpty() {
  if (load()) return
  let j = {}
  try {
    j = await (await fetch('beispieldaten.json')).json()
  } catch (e) {}
  const db = { tables: {}, seq: 0 }
  const at = nowIso()
  ;[...MASTER, ...DOCS, 'einstellungen', 'protokoll', 'nachweise', 'einsaetze'].forEach((t) => (db.tables[t] = []))
  MASTER.forEach((t) => {
    db.tables[t] = (Array.isArray(j[t]) ? j[t] : []).map((r) => {
      const { changedAt, changedBy, ...row } = r
      return { ...row, changed_at: at, changed_by: 'demo' }
    })
  })
  if (!db.tables.rollen.some((r) => r.id === 'admin')) db.tables.rollen.push({ id: 'admin', name: 'Administrator', ebene: 'F', geraet: 'web', rechte: ['stammdaten', 'benutzer', 'ziele', 'bewertung'], changed_at: at })
  db.tables.personen.push({ ...DEMO_PERSON, registriert_at: at, changed_at: at, changed_by: 'demo' })
  if (j.stammdaten) {
    db.tables.einstellungen.push({ key: 'stammdaten', value: j.stammdaten, changed_at: at, changed_by: 'demo' })
    if (j.stammdaten.ziele) db.tables.einstellungen.push({ key: 'ziele', value: j.stammdaten.ziele, changed_at: at, changed_by: 'demo' })
  }
  db.tables.protokoll.push({ id: ++db.seq, at, text: 'Demo gestartet mit Beispieldaten', quelle: 'backoffice', person_id: DEMO_PERSON.id })
  save(db)
}

export function demoZuruecksetzen() {
  try {
    Object.keys(localStorage).filter((k) => k.startsWith('wd-demo:')).forEach((k) => localStorage.removeItem(k))
  } catch (e) {}
  mem = null
  bc && bc.postMessage({ reset: true })
}

// ---------- Live-Änderungen ----------
const channels = new Set()
const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('wd-demo') : null
function deliver(ev) {
  channels.forEach((ch) => ch._emit(ev))
}
function emit(table, eventType, neu, alt) {
  const ev = { table, eventType, new: clone(neu) || {}, old: clone(alt) || {} }
  // wie bei Supabase: auch der eigene Tab bekommt die Änderung
  setTimeout(() => deliver(ev), 0)
  bc && bc.postMessage(ev)
}
if (bc) bc.onmessage = (m) => (m.data && m.data.reset ? location.reload() : deliver(m.data))

class Channel {
  constructor() {
    this.subs = []
  }
  on(_type, filter, cb) {
    this.subs.push({ filter, cb })
    return this
  }
  subscribe(cb) {
    channels.add(this)
    setTimeout(() => cb && cb('SUBSCRIBED'), 50)
    return this
  }
  _emit(ev) {
    this.subs.forEach(({ filter, cb }) => {
      if (filter.table !== ev.table) return
      if (filter.event && filter.event !== '*' && filter.event !== ev.eventType) return
      cb(ev)
    })
  }
}

// ---------- Abfragen ----------
const delay = () => new Promise((r) => setTimeout(r, 30))
class Query {
  constructor(table) {
    this.t = table
    this.op = 'select'
    this.filters = []
    this.ret = false
  }
  select() {
    if (this.op !== 'select') this.ret = true
    return this
  }
  eq(k, v) {
    this.filters.push([k, v])
    return this
  }
  order(k, { ascending = true } = {}) {
    this.ord = [k, ascending]
    return this
  }
  limit(n) {
    this.lim = n
    return this
  }
  range(a, b) {
    this.rng = [a, b]
    return this
  }
  single() {
    this.one = 'single'
    return this
  }
  maybeSingle() {
    this.one = 'maybe'
    return this
  }
  insert(rows) {
    this.op = 'insert'
    this.rows = rows
    return this
  }
  upsert(rows) {
    this.op = 'upsert'
    this.rows = rows
    return this
  }
  delete() {
    this.op = 'delete'
    return this
  }
  then(ok, fail) {
    return delay()
      .then(() => demoBereit())
      .then(() => this._run())
      .then(ok, fail)
  }
  _run() {
    const db = load()
    const tab = (db.tables[this.t] = db.tables[this.t] || [])
    const k = PK(this.t)
    const match = (r) => this.filters.every(([f, v]) => String(r[f]) === String(v))
    let out = []
    if (this.op === 'select') {
      out = tab.filter(match)
      if (this.ord) {
        const [f, asc] = this.ord
        out = [...out].sort((a, b) => (a[f] < b[f] ? -1 : a[f] > b[f] ? 1 : 0) * (asc ? 1 : -1))
      }
      if (this.rng) out = out.slice(this.rng[0], this.rng[1] + 1)
      if (this.lim != null) out = out.slice(0, this.lim)
    } else if (this.op === 'insert' || this.op === 'upsert') {
      const rows = Array.isArray(this.rows) ? this.rows : [this.rows]
      for (const r0 of rows) {
        const r = clone(r0)
        if (this.t === 'protokoll' || this.t === 'nachweise') {
          r.id = ++db.seq
          r.at = r.at || nowIso()
        }
        const i = r[k] == null ? -1 : tab.findIndex((x) => x[k] === r[k])
        if (i >= 0 && this.op === 'insert') return { data: null, error: { code: '23505', message: 'duplicate key' } }
        const err = this._unique(tab, r)
        if (err) return { data: null, error: err }
        if (i >= 0) {
          const alt = tab[i]
          tab[i] = { ...alt, ...r }
          out.push(tab[i])
          emit(this.t, 'UPDATE', tab[i], alt)
        } else {
          const neu = { changed_at: nowIso(), ...r }
          if (this.t === 'personen' && neu.tel) neu.tel_login = String(neu.tel).replace(/\D/g, '').replace(/^0/, '49')
          tab.push(neu)
          out.push(neu)
          emit(this.t, 'INSERT', neu, null)
        }
      }
      save(db)
    } else if (this.op === 'delete') {
      const weg = tab.filter(match)
      db.tables[this.t] = tab.filter((r) => !match(r))
      save(db)
      weg.forEach((r) => emit(this.t, 'DELETE', null, { [k]: r[k] }))
      out = weg
    }
    if (this.op !== 'select' && !this.ret && !this.one) return { data: null, error: null }
    out = clone(out)
    if (this.one) {
      if (this.one === 'single' && out.length !== 1) return { data: null, error: { message: 'Kein Eintrag gefunden' } }
      return { data: out[0] ?? null, error: null }
    }
    return { data: out, error: null }
  }
  _unique(tab, r) {
    const k = PK(this.t)
    const same = (f) => r[f] != null && r[f] !== '' && tab.some((x) => x[k] !== r[k] && String(x[f]).toLowerCase() === String(r[f]).toLowerCase())
    if (this.t === 'personen' && r.tel && same('tel')) return { code: '23505', message: 'tel_login' }
    if (this.t === 'fahrzeuge' && same('kz')) return { code: '23505', message: 'kz' }
    if (this.t === 'touren' && same('code')) return { code: '23505', message: 'code' }
    return null
  }
}

// ---------- Funktionen der Datenbank ----------
async function rpc(name, args = {}) {
  await delay()
  await demoBereit()
  const db = load()
  if (name === 'anmeldung_abschliessen') {
    return { data: clone(db.tables.personen.find((p) => p.id === DEMO_PERSON.id) || DEMO_PERSON), error: null }
  }
  if (name === 'sprache_setzen') {
    const p = db.tables.personen.find((x) => x.id === DEMO_PERSON.id)
    if (p) { p.sprache = args.s; save(db) } else DEMO_PERSON.sprache = args.s
    return { data: null, error: null }
  }
  if (name === 'patch_doc') {
    const tab = (db.tables[args.coll] = db.tables[args.coll] || [])
    const i = tab.findIndex((x) => x.id === args.doc_id)
    const alt = i >= 0 ? tab[i] : null
    const data = { ...((alt && alt.data) || {}), ...(args.patch || {}) }
    ;(args.remove || []).forEach((f) => delete data[f])
    const neu = { id: args.doc_id, data, updated_at: nowIso() }
    if (i >= 0) tab[i] = neu
    else tab.push(neu)
    save(db)
    emit(args.coll, i >= 0 ? 'UPDATE' : 'INSERT', neu, alt)
    return { data: clone(data), error: null }
  }
  if (name === 'einsatz_abschliessen') {
    const d = new Date()
    const p2 = (n) => String(n).padStart(2, '0')
    const eid = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}_${p2(d.getHours())}${p2(d.getMinutes())}`
    const snap = {}
    const leeren = ['einsatz_touren', 'kontrollfahrten', 'vorschlaege', 'faelle', 'reklamationen', 'einschaetzungen', 'bereitschaft', 'einsatz_status', 'nachrichten', 'objektkontrollen']
    leeren.forEach((t) => (snap[t] = Object.fromEntries((db.tables[t] || []).map((r) => [r.id, r.data]))))
    db.tables.einsaetze.push({ id: eid, name: args.einsatz_name, ende_at: nowIso(), snapshot: snap, abgeschlossen_von: DEMO_PERSON.id })
    const weg = leeren.map((t) => [t, db.tables[t] || []])
    leeren.forEach((t) => (db.tables[t] = []))
    const log = { id: ++db.seq, at: nowIso(), text: 'Einsatz abgeschlossen: ' + (args.einsatz_name || eid), quelle: 'app', person_id: DEMO_PERSON.id }
    db.tables.protokoll.push(log)
    save(db)
    weg.forEach(([t, rows]) => rows.forEach((r) => emit(t, 'DELETE', null, { id: r.id })))
    emit('protokoll', 'INSERT', log, null)
    return { data: eid, error: null }
  }
  return { data: null, error: { message: 'Im Demo-Modus nicht verfügbar: ' + name } }
}

// ---------- Fotos ----------
const files = new Map()
function fileGet(path) {
  if (files.has(path)) return files.get(path)
  try {
    return JSON.parse(localStorage.getItem(FILEKEY) || '{}')[path] || null
  } catch (e) {
    return null
  }
}
const storage = {
  from() {
    return {
      async upload(path, blob) {
        const url = await new Promise((ok, fail) => {
          const r = new FileReader()
          r.onload = () => ok(r.result)
          r.onerror = fail
          r.readAsDataURL(blob)
        })
        files.set(path, url)
        try {
          const all = JSON.parse(localStorage.getItem(FILEKEY) || '{}')
          all[path] = url
          localStorage.setItem(FILEKEY, JSON.stringify(all))
        } catch (e) {} // Speicher voll: Foto bleibt bis zum Neuladen sichtbar
        return { data: { path }, error: null }
      },
      async createSignedUrls(paths) {
        return { data: paths.map((p) => ({ path: p, signedUrl: fileGet(p) })).filter((x) => x.signedUrl), error: null }
      },
    }
  },
}

export function demoClient() {
  return {
    from: (t) => new Query(t),
    rpc,
    channel: () => new Channel(),
    removeChannel: (ch) => channels.delete(ch),
    storage,
    auth: {
      getSession: async () => ({ data: { session: { demo: true } } }),
      signOut: async () => ({ error: null }),
    },
  }
}
