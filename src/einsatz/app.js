// Winterdienst Einsatz-App (Beta)
// Ablauf und Oberfläche aus dem Prototyp vom 10.12.2026, jetzt mit gemeinsamer
// Datenbank (Supabase), Anmeldung per Telefon und Fotos im Dateispeicher.
import { anmelden, abmelden, fsrc, bilderLaden, hochladen, fotoVerkleinern, gps, sb, KEYPFX, DEMO } from '../lib/sb.js'
import { schneemann, schneemannRolle, hinweiseStumm } from './schneemann.js'
import { D, ladeAlles, live, diffSync, insert, upsert, hooks, flush, queueSize } from './daten.js'
import { SPRACHEN, sprache, spracheInfo, spracheSetzen, bildschirmUebersetzen, beiSprachwechsel, sprachLeiste } from '../lib/i18n.js'

const MIN = 6e4
const $ = (s) => document.querySelector(s)
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
const now = () => Date.now()

// ---------- Feste Texte ----------
const ROLE = { gl: 'Einsatzleiter', el: 'Gebietsleitung', kf: 'Kontrollfahrer', fa: 'Fahrer', ez: 'Einsatzzentrale', ws: 'Werkstatt', ceo: 'Geschäftsführung', admin: 'Administrator' }
const RC = { gebietsleitung: 'el', einsatzleiter: 'gl', kontrollfahrer: 'kf', fahrer: 'fa', zentrale: 'ez', werkstatt: 'ws', geschaeftsfuehrung: 'ceo' }
// Prioritätskontrolle: so viele Minuten nach dem Start der ersten Tour soll der Kontrollfahrer losfahren
const PRIO_NACH = 60
const ANS = { hindernis: ['Umfahren, Rest der Tour erledigen', 'Warten, Klärung läuft', 'Objekt auslassen, Kunde wird informiert'], zugang: ['Hausmeister kommt in 10 Minuten', 'Schlüssel wird angefordert, Objekt auslassen', 'Ruf mich an'], hilfe: ['Komme sofort', 'Kollege ist unterwegs', 'Ruf mich an'] }
const FTYP = { hindernis: 'Hindernis', zugang: 'Kein Zugang', hilfe: 'Soforthilfe' }
const STUFE = { vorwarnung: 'Vorwarnung', bereitschaft: 'Bereitschaft', einsatz: 'Verbindlicher Einsatzruf' }
const TAET = { fegen: 'Nur fegen', streuen: 'Nur streuen', beides: 'Fegen und streuen' }
const NACH = { beides: 'Tanken und beladen', tanken: 'Nur tanken', beladen: 'Nur beladen', nichts: 'Nichts' }
const DR = { sofort: 'Sofort, Tour steht', heute: 'Heute nach dem Einsatz', warten: 'Kann warten' }
const CFG0 = { streumittel: ['Salz', 'Splitt', 'Granulat', 'Keins'], belag: ['Trocken', 'Nass', 'Reifglätte', 'Glatteis', 'Schnee'], hindernis: ['Schlüssel erforderlich', 'Tor oder Tür verschlossen', 'Fahrzeug parkt', 'Baustelle', 'Sonstiges'], schadensteile: ['Fahrzeug', 'Streuer', 'Schild', 'Sonstiges'], ziele: { reakt: 30, tol: 10 }, frist: { werktag: '07:00', sonntag: '09:00' } }

// ---------- Aus der Datenbank abgeleitet ----------
let CFG = CFG0, GEB = {}, STO = {}, P = {}, ELOF = {}, KFOF = {}, WSOF = {}, KOBJ = {}, KK = {}, BELAG = CFG0.belag, HGR = CFG0.hindernis
let ME = null // angemeldete Person
let S = null // Arbeitsstand für die Oberfläche
const UIKEY = KEYPFX + 'wd-ui-v1'
let U = { confirm: 'slide', elTab: 'lage', lastNw: null, role: null, sel: {} }
try { U = { ...U, ...JSON.parse(localStorage.getItem(UIKEY) || '{}') } } catch (e) {}
const saveU = () => { try { localStorage.setItem(UIKEY, JSON.stringify(U)) } catch (e) {} }

const NONE = '_none'
const firstOf = (r, g) => Object.keys(P).find((k) => P[k].r === r && (g === undefined || P[k].g === g) && k !== NONE)
const ELID = () => (S && S.role === 'el' && P[S.elp] && P[S.elp].r === 'el' ? S.elp : firstOf('el')) || NONE
const EZID = () => (S && S.role === 'ez' && P[S.ezp] && P[S.ezp].r === 'ez' ? S.ezp : firstOf('ez')) || NONE
const PEL = () => P[ELID()]
const MOBID = () => Object.keys(P).find((k) => P[k].r === 'ws' && P[k].mob)

function fristDefault() { return new Date().getDay() === 0 ? (CFG.frist && CFG.frist.sonntag) || '09:00' : (CFG.frist && CFG.frist.werktag) || '07:00' }

function build() {
  const M = D.master
  // Eigene Kopie: Änderungen in S dürfen den bekannten Datenbankstand nicht mitändern,
  // sonst sieht der Abgleich keine Änderung.
  const DD = Object.fromEntries(Object.entries(D.docs).map(([k, m]) => [k, new Map([...m].map(([id, v]) => [id, structuredClone(v)]))]))
  const cfgv = (k) => M.einstellungen.get(k)?.value
  CFG = { ...CFG0, ...(cfgv('stammdaten') || {}) }
  BELAG = CFG.belag || CFG0.belag
  HGR = CFG.hindernis || CFG0.hindernis
  GEB = {}; STO = {}
  ;[...M.standorte.values()].sort((a, b) => String(a.name).localeCompare(b.name, 'de')).forEach((s) => {
    GEB[s.id] = { n: s.name, r: s.region || '' }
    STO[s.id] = { n: s.name, g: s.id, hub: s.hub || 'Standort ' + s.name, lat: s.lat, lon: s.lon }
  })
  P = { [NONE]: { n: 'nicht besetzt', r: '', g: null, tel: '' } }
  ;[...M.personen.values()].filter((p) => p.aktiv).forEach((p) => {
    const r = RC[p.rolle] || p.rolle
    P[p.id] = { n: p.name, r, g: p.standort || null, tel: p.tel || '', mob: r === 'ws' && !p.standort }
  })
  ELOF = {}; KFOF = {}; WSOF = {}; KOBJ = {}; KK = {}
  const kunden = M.kunden
  Object.keys(GEB).forEach((g) => {
    ELOF[g] = firstOf('gl', g) || NONE
    KFOF[g] = firstOf('kf', g) || NONE
    WSOF[g] = firstOf('ws', g) || MOBID() || NONE
    const kps = [...M.kontrollpunkte.values()].filter((k) => k.standort === g).sort((a, b) => (a.pos ?? 99) - (b.pos ?? 99))
    KOBJ[g] = kps.map((k) => k.name)
    kps.forEach((k) => { if (k.kunde && kunden.get(k.kunde)) KK[k.name] = kunden.get(k.kunde).name })
  })
  const fz = [...M.fahrzeuge.values()].sort((a, b) => String(a.kz).localeCompare(b.kz, 'de')).map((f) => {
    const d = DD.fahrzeug_status.get(f.id) || {}
    const def = f.status === 'gesperrt' ? 'gesperrt' : 'frei'
    return { id: f.id, kz: f.kz || '', typ: f.typ || '', an: f.anbau || '', st: f.standort, status: d.status || def, akte: d.akte || [], _def: def }
  })
  const objByTour = new Map()
  ;[...M.objekte.values()].forEach((o) => { if (!o.tour) return; if (!objByTour.has(o.tour)) objByTour.set(o.tour, []); objByTour.get(o.tour).push(o) })
  const tours = [...M.touren.values()].filter((t) => t.aktiv !== false).sort((a, b) => String(a.code).localeCompare(b.code, 'de', { numeric: true })).map((t) => {
    const d = DD.einsatz_touren.get(t.id) || {}
    const st = d.objs || {}
    const objs = (objByTour.get(t.id) || []).sort((a, b) => (a.pos ?? 999) - (b.pos ?? 999)).map((o) => {
      const s = st[o.id] || {}
      return { id: o.id, adr: o.adresse || '', plz: o.plz || '', kunde: kunden.get(o.kunde)?.name || '', fl: o.flaeche || '', hin: o.hinweis || '', frist: o.frist || fristDefault(), foto: o.foto !== false, sign: !!o.unterschrift, prio: !!o.prio, taet: o.taet || 'beides', key: o.schluessel || '', st: s.st || 'offen', nw: s.nw || null }
    })
    return { id: t.code || t.id, dbId: t.id, st: t.standort, g: t.standort, art: t.art || 'Maschine', fa: d.fa || t.fahrer || NONE, fz: d.fz || t.fahrzeug || null, _fa: t.fahrer || NONE, _fz: t.fahrzeug || null, soll: t.soll || 12, objs, emp: d.emp || null, ruf: d.ruf || null, phase: d.phase || 'ruhe', ankAt: d.ankAt || null, startAt: d.startAt || null, endAt: d.endAt || null, kein: !!d.kein, nachOk: d.nachOk || null, vors: d.vors || null, nl: d.nl || [], nlOffen: d.nlOffen || null }
  })
  const arr = (c) => [...DD[c].entries()].map(([id, d]) => ({ ...d, id })).sort((a, b) => (a.at || 0) - (b.at || 0))
  const perG = (c) => Object.fromEntries(Object.keys(GEB).map((g) => { const d = DD[c].get(g); return [g, d && Object.keys(d).length ? d : null] }))
  const old = S || {}
  S = {
    role: old.role, gl: old.gl, kfp: old.kfp, fa: old.fa, wsp: old.wsp, elp: old.elp, ezp: old.ezp, ceop: old.ceop,
    tours, fz,
    kf: arr('kontrollfahrten').map((k) => ({ checks: {}, fotos: {}, seen: {}, ...k })),
    okon: arr('objektkontrollen'), hin: arr('objekt_hinweise'),
    vors: arr('vorschlaege'), faelle: arr('faelle'), schaeden: arr('schaeden'), rek: arr('reklamationen'), keys: arr('schluessel'), msgs: arr('nachrichten'),
    ein: perG('einschaetzungen'), bereit: perG('bereitschaft'),
    ziele: cfgv('ziele') || CFG.ziele || { reakt: 30, tol: 10 },
    log: D.log,
  }
}

// Schreibt alle Änderungen aus S zurück (nur geänderte Felder)
function persist() {
  if (!S) return
  const tw = new Map()
  S.tours.forEach((t) => {
    const objs = {}
    t.objs.forEach((o) => { if (o.st !== 'offen' || o.nw) objs[o.id] = { st: o.st, nw: o.nw || null } })
    tw.set(t.dbId, { emp: t.emp, ruf: t.ruf, phase: t.phase === 'ruhe' ? null : t.phase, ankAt: t.ankAt, startAt: t.startAt, endAt: t.endAt, kein: t.kein || null, nachOk: t.nachOk, vors: t.vors, fa: t.fa !== t._fa ? t.fa : null, fz: t.fz !== t._fz ? t.fz : null, objs: Object.keys(objs).length ? objs : null, nl: t.nl.length ? t.nl : null, nlOffen: t.nlOffen })
  })
  diffSync('einsatz_touren', tw)
  const arrSync = (c, a, strip = []) => { const m = new Map(); a.forEach((x) => { const { id, ...d } = x; strip.forEach((k) => delete d[k]); m.set(id, d) }); diffSync(c, m) }
  arrSync('kontrollfahrten', S.kf, ['edit'])
  arrSync('vorschlaege', S.vors)
  arrSync('faelle', S.faelle)
  arrSync('schaeden', S.schaeden)
  arrSync('reklamationen', S.rek)
  arrSync('schluessel', S.keys)
  arrSync('nachrichten', S.msgs)
  arrSync('objektkontrollen', S.okon)
  arrSync('objekt_hinweise', S.hin)
  const gSync = (c, o) => { const m = new Map(); Object.keys(GEB).forEach((g) => m.set(g, o[g] || {})); diffSync(c, m) }
  gSync('einschaetzungen', S.ein)
  gSync('bereitschaft', S.bereit)
  const fm = new Map()
  S.fz.forEach((f) => { if (D.docs.fahrzeug_status.has(f.id) || f.status !== f._def || f.akte.length) fm.set(f.id, { status: f.status, akte: f.akte.length ? f.akte : null }) })
  diffSync('fahrzeug_status', fm)
}

const log = (t) => {
  D.log.unshift({ at: now(), text: t })
  insert('protokoll', { text: t, person_id: ME.id, quelle: 'app' })
}
const T = (id) => S.tours.find((t) => t.id === id)
const FZ = (id) => S.fz.find((f) => f.id === id)
const nm = (id) => (P[id] ? P[id].n : '–')
const meId = () => (S.role === 'gl' ? S.gl : S.role === 'kf' ? S.kfp : S.role === 'fa' ? S.fa : S.role === 'ws' ? S.wsp : S.role === 'el' ? S.elp : S.role === 'ez' ? S.ezp : S.role === 'ceo' ? S.ceop || ME.id : ME.id)
const myGeb = () => P[meId()] && P[meId()].g
const gn = (g) => (GEB[g] ? GEB[g].n : '–')
const fmtT = (v) => (v == null ? '–' : Number(v).toFixed(1).replace('.', ',').replace('-', '−'))

// ---------- Wetter (Deutscher Wetterdienst über Bright Sky) ----------
let WXD = {}
async function wetterLaden() {
  const ab = new Date(), bis = new Date(Date.now() + 7 * 3600e3)
  await Promise.all(Object.keys(STO).map(async (g) => {
    const s = STO[g]
    if (s.lat == null || s.lon == null) return
    const q = `lat=${s.lat}&lon=${s.lon}&tz=Europe/Berlin`
    try {
      const [c, w, a] = await Promise.all([
        fetch(`https://api.brightsky.dev/current_weather?${q}`).then((r) => r.json()),
        fetch(`https://api.brightsky.dev/weather?${q}&date=${encodeURIComponent(ab.toISOString())}&last_date=${encodeURIComponent(bis.toISOString())}`).then((r) => r.json()),
        fetch(`https://api.brightsky.dev/alerts?${q}`).then((r) => r.json()),
      ])
      WXD[g] = { temp: c.weather?.temperature, cond: c.weather?.condition, prec: c.weather?.precipitation_60, hours: (w.weather || []).slice(1, 7), alerts: a.alerts || [], at: now() }
    } catch (e) { /* Wetter ist Zusatz, App läuft ohne */ }
  }))
  softRender()
}
const COND = { dry: 'trocken', fog: 'Nebel', rain: 'Regen', sleet: 'Schneeregen', snow: 'Schnee', hail: 'Hagel', thunderstorm: 'Gewitter' }
const SEV = { extreme: 4, severe: 3, moderate: 2, minor: 1 }
function alertsOf(gs) {
  const al = []
  gs.forEach((x) => (WXD[x]?.alerts || []).forEach((a) => { if (!al.some((b) => b.headline_de === a.headline_de)) al.push(a) }))
  return al.sort((a, b) => (SEV[b.severity] || 0) - (SEV[a.severity] || 0))
}
// Hinweis: lässt das <div class="hero"> offen, der Aufrufer schließt es.
function warnCard(g) {
  const gs = g ? [g] : Object.keys(GEB)
  const al = alertsOf(gs), w = al[0]
  const temps = gs.filter((x) => WXD[x] && WXD[x].temp != null).map((x) => [gn(x), fmtT(WXD[x].temp)])
  const has = Object.keys(WXD).length
  return `<div class="hero"><div class="k">${w ? 'Amtliche Warnung des DWD' + (w.onset ? ' · ab ' + hm(Date.parse(w.onset)) : '') + (w.expires ? ' bis ' + hm(Date.parse(w.expires)) : '') : 'Wetter · Deutscher Wetterdienst'}</div><h2>${esc(w ? w.headline_de : has ? 'Keine amtliche Warnung' : 'Wetterdaten werden geladen')}</h2>${w && w.description_de ? `<p>${esc(w.description_de)}</p>` : ''}${al.length > 1 ? `<p>+ ${al.length - 1} weitere Warnung${al.length > 2 ? 'en' : ''}</p>` : ''}${temps.length ? `<div class="temps">${temps.map(([s, v]) => `<span class="temp">${esc(s)} <b>${v} °C</b></span>`).join('')}</div>` : ''}<button class="btn" data-act="wetter" data-arg="${g || 'alle'}">Vorhersage und Radar ›</button>`
}
function wxInfo(g) {
  const gs = g ? [g] : Object.keys(GEB)
  return gs.map((x) => {
    const w = WXD[x], e = S.ein[x], k = S.kf.filter((y) => y.sts[0] === x).pop()
    if (!w) return `<div class="card"><h3>${esc(gn(x))}</h3><span class="muted">${STO[x].lat == null ? 'Für diesen Standort fehlen die Koordinaten (Backoffice → Standorte).' : 'Keine Wetterdaten erreichbar.'}</span></div>`
    const frost = w.temp != null && w.temp <= 1
    const nied = w.hours.some((h) => (h.precipitation_probability || 0) >= 40 || (h.precipitation || 0) > 0.1)
    const risk = frost && nied ? ['rot', 'Glätterisiko hoch'] : frost || nied ? ['gelb', 'Glätterisiko mittel'] : ['gruen', 'Glätterisiko gering']
    const rows = w.hours.map((h) => `<tr><td>${hm(Date.parse(h.timestamp)).slice(0, 2)} Uhr</td><td class="r">${fmtT(h.temperature)} °C</td><td><div class="pb"><i style="width:${h.precipitation_probability ?? 0}%"></i></div></td><td class="r">${h.precipitation_probability ?? '–'} %</td><td>${esc(COND[h.condition] || h.condition || '–')}</td></tr>`).join('')
    const al = alertsOf([x])
    return `<div class="card"><div class="sh"><h3>${esc(gn(x))}</h3>${pill(risk)}</div><span><b>Jetzt ${fmtT(w.temp)} °C, ${esc(COND[w.cond] || w.cond || '–')}</b></span>${al.map((a) => `<span class="pill c-${SEV[a.severity] >= 3 ? 'rot' : 'gelb'}" style="white-space:normal">${esc(a.event_de || a.headline_de)}</span>`).join('')}<span class="muted">Einschätzung: ${e ? esc(e.stufe) : 'noch keine'} · Kontrollfahrt: ${k ? (k.status === 'befund' ? 'Befund ' + esc(k.befund.belag) : 'läuft') : 'keine'}</span><div class="scroll"><table class="fc"><thead><tr><th>Zeit</th><th class="r">Temp.</th><th colspan="2">Niederschlag</th><th>Art</th></tr></thead><tbody>${rows}</tbody></table></div></div>`
  }).join('')
}

// ---------- Tour-Status ----------
function tStat(t) {
  const d = t.objs.filter((o) => o.st === 'erledigt').length, x = t.objs.filter((o) => o.st === 'ausnahme').length
  if (t.kein && t.phase !== 'fertig') return ['rot', 'Kein Fahrzeug']
  if (t.phase === 'fertig') return ['gruen', 'Fertig · ' + d + ' von ' + t.objs.length + (x ? ' · ' + x + ' Ausn.' : '')]
  if (t.phase === 'aktiv') return ['gruen', 'Aktiv · ' + d + ' von ' + t.objs.length]
  if (t.phase === 'angekommen') return ['blau', 'Angekommen']
  if (t.phase === 'zugesagt') return ['blau', 'Zugesagt']
  const vo = t.vors && S.vors.find((v) => v.id === t.vors); if (vo && vo.status === 'offen') return ['gelb', 'Anfrage bei Gebietsleitung']; if (vo && vo.status === 'ja') return ['blau', 'Zugestimmt · ausrufen']
  if (t.ruf) {
    const r = t.ruf
    if (r.antwort === 'nein') return ['rot', 'Nicht verfügbar']
    if (r.stufe === 'einsatz') { if (!r.antwort && now() - r.at > 5 * MIN) return ['rot', 'Keine Antwort']; return ['lila', 'Gerufen · Antwort offen'] }
    if (r.stufe === 'bereitschaft') return ['blau', r.antwort ? 'Bereitschaft bestätigt' : 'Bereitschaft']
    return ['grau', r.antwort ? 'Vorwarnung gelesen' : 'Vorwarnung']
  }
  if (t.emp) return ['gelb', 'Empfohlen']
  return ['grau', 'Ruhe']
}
const pill = ([c, t]) => `<span class="pill c-${c}">${esc(t)}</span>`
const canRuf = (t) => S.role === 'gl' && t.g === myGeb()
function doRuf(ids, cfg, meta) { ids.forEach((id) => { const t = T(id); t.ruf = { stufe: 'einsatz', by: meId(), at: now(), ...cfg, antwort: null, antAt: null, ...meta }; t.phase = 'ruhe'; t.vors = null }) }
const pendV = (t) => t.vors && S.vors.some((v) => v.id === t.vors && v.status === 'offen')
const rufBlocked = (t) => pendV(t) || (t.ruf && t.ruf.stufe === 'einsatz' && t.ruf.antwort !== 'nein')
const noAnswer = (t) => t.ruf && t.ruf.stufe === 'einsatz' && !t.ruf.antwort && now() - t.ruf.at > 5 * MIN

// ---------- Bausteine ----------
function slider(act, arg, label, light) {
  if (U.confirm === 'tap') return `<button class="btn o big" data-act="${act}" data-arg="${esc(arg)}">${esc(label)}</button>`
  return `<div class="slide${light ? ' lt' : ''}" data-slide="${act}" data-arg="${esc(arg)}" role="button" tabindex="0" aria-label="${esc(label)} (nach rechts schieben oder Eingabetaste)"><span>${esc(label)}</span><b class="knob" aria-hidden="true">›</b></div>`
}
function plate(t, extra) {
  const d = t.objs.filter((o) => o.st !== 'offen').length; const pr = t.phase === 'aktiv' || t.phase === 'fertig' ? `<div class="prog"><i style="width:${t.objs.length ? Math.round(d / t.objs.length * 100) : 0}%"></i></div>` : ''
  return `<button class="plate" data-act="tour" data-arg="${esc(t.id)}"><span class="code">${esc(t.id)}</span><div><div class="pt">${esc(nm(t.fa))}</div><div class="pm">${esc(STO[t.st] ? STO[t.st].n : '')} · ${esc(t.art)} · ${t.objs.length} Objekte${extra ? ' · ' + esc(extra) : ''}</div>${pr}</div>${pill(tStat(t))}</button>`
}
function tilesHtml(a) { return `<div class="tiles">${a.map(([n, l, act, on]) => `<button class="tile${on ? ' on' : ''}" ${act ? `data-act="${act}"` : ''}><b>${n}</b><span>${esc(l)}</span></button>`).join('')}</div>` }
const chip = (g, v, l, on) => `<button type="button" class="chip${on ? ' on' : ''}" data-chip="${g}" data-val="${esc(v)}" aria-pressed="${!!on}">${esc(l)}</button>`
const chip0 = (act, v, l) => `<button type="button" class="chip" data-act="${act}" data-arg="${esc(v)}" aria-pressed="false">${esc(l)}</button>`
const chipsVal = (root, g) => { const c = root.querySelector(`[data-chip="${g}"].on`); return c ? c.dataset.val : null }
const hm = (ts) => new Date(ts).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
const ago = (ts) => { const m = Math.round((now() - ts) / MIN); return m < 1 ? 'gerade eben' : m < 60 ? 'vor ' + m + ' Min' : 'vor ' + Math.floor(m / 60) + ' Std ' + (m % 60) + ' Min' }
const first = (id) => nm(id).split(' ')[0]
function msg(to, from, title, text) { S.msgs.push({ id: uid('m'), to, from, title, text, at: now(), seen: false }) }

// Entfernung und Werkstatt-Vorschlag
let lastGps = null
const parsePos = (s) => { const m = String(s || '').match(/(-?\d+\.\d+),\s*(-?\d+\.\d+)/); return m ? [+m[1], +m[2]] : null }
function distKm(a, b) { const R = 6371, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r; const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)) }
function estTeam(team) {
  const pos = parsePos(lastGps); if (!pos || !P[team] || P[team].mob) return { km: null, eta: null }
  const s = STO[P[team].g]; if (!s || s.lat == null) return { km: null, eta: null }
  const km = +distKm(pos, [s.lat, s.lon]).toFixed(1); return { km, eta: Math.round(km * 2.4 + 16) }
}
const etaTxt = (d) => (d && d.km != null ? ` · ${String(d.km).replace('.', ',')} km · ca. ${d.eta} Min` : '')
function routeSch(t, dr) {
  const f = FZ(t.fz), home = WSOF[f ? f.st : t.st], mob = MOBID()
  if (dr === 'sofort' && mob) return { team: mob, ...estTeam(mob), reason: 'schnellste Hilfe vor Ort (mobiles Team)' }
  const team = home && home !== NONE ? home : mob || NONE
  return { team, ...estTeam(team), reason: dr === 'sofort' ? 'Werkstatt am Heimatstandort' : dr === 'heute' ? 'nach dem Einsatz am Heimatstandort' : 'Termin in der Werkstatt am Heimatstandort' }
}

// ---------- Ansichten ----------
function rufZeit(r) { return !r ? '' : r.stufe === 'einsatz' ? (r.zeit === 'sofort' ? 'Sofort' : 'Start ' + r.zeit + ' Uhr') : 'Bereithalten ' + r.zeit + (r.bis ? ' bis ' + r.bis : '') + ' Uhr' }
function cfgTxt(c) { return `${TAET[c.taet]} · ${c.zeit === 'sofort' ? 'sofort' : 'Start ' + c.zeit + ' Uhr'} · ${c.start === 'hub' ? 'am Standort' : 'am ersten Objekt'} · nach dem Einsatz: ${NACH[c.nach]}${c.note ? ' · Hinweis: ' + c.note : ''}` }
function belTxt(t, r) { return r && r.taet === 'fegen' ? 'Nein, nur fegen' : t.art === 'Hand' ? 'Ja, Handstreuer füllen' : 'Ja, Streuer füllen' }
// Tätigkeit am Objekt: der Einsatzruf legt sie fest, die vertragliche Leistung des Objekts kann sie einschränken
const objTaet = (o, r) => { const rt = (r && r.taet) || 'beides'; return rt === 'beides' ? o.taet || 'beides' : rt }
const hinOffen = (oid) => S.hin.filter((h) => h.obj === oid && h.status === 'offen')
// Auftrag des Fahrers, so wie Einsatzleiter oder Gebietsleitung ihn beim Ruf festgelegt haben
function auftrag(t, r) {
  const hub = STO[t.st] ? STO[t.st].hub : '', abw = t.objs.filter((o) => objTaet(o, r) !== r.taet).length, pr = t.objs.filter((o) => o.prio).length, hs = t.objs.filter((o) => hinOffen(o.id).length).length
  return [
    ['Wann', rufZeit(r)],
    ['Wo starten', r.start === 'hub' ? 'Am Standort · ' + hub : 'Direkt am ersten Objekt · ' + (t.objs[0] ? t.objs[0].adr : '–')],
    ['Tätigkeit', TAET[r.taet] + (abw ? ` · bei ${abw} Objekt${abw > 1 ? 'en' : ''} laut Vertrag weniger, steht am Objekt` : '')],
    ['Vorher beladen', belTxt(t, r)],
    ['Nach dem Einsatz', NACH[r.nach] || 'Nichts'],
    ...(r.note ? [['Hinweis der Leitung', r.note]] : []),
    ['Objekte', `${t.objs.length} Objekte${pr ? ` · ${pr} davon prüft der Kontrollfahrer` : ''}`],
    ...(hs ? [['Achtung', `${hs} Objekt${hs > 1 ? 'e' : ''} mit Reklamation vom letzten Einsatz`]] : []),
  ]
}
const auftragHtml = (t, r) => `<ul class="auftrag">${auftrag(t, r).map(([k, v]) => `<li><b>${esc(k)}</b><span>${esc(v)}</span></li>`).join('')}</ul>`
const kfPts = (k) => k.sts.flatMap((s) => KOBJ[s] || [])
const kfDone = (k) => kfPts(k).filter((o) => k.checks[o] && k.fotos && k.fotos[o]).length
const telBtn = (id, cls) => (P[id] && P[id].tel ? `<a class="btn${cls ? ' ' + cls : ''}" style="display:grid;place-items:center;text-decoration:none" href="tel:${esc(P[id].tel.replace(/[^\d+]/g, ''))}">${esc(first(id))} anrufen · ${esc(P[id].tel)}</a>` : '')
function plateList(ts) {
  const need = (t) => noAnswer(t) || (t.kein && t.phase !== 'fertig') || (t.ruf && t.ruf.antwort === 'nein' && t.phase === 'ruhe')
  const busy = (t) => !need(t) && ((t.ruf && t.ruf.stufe === 'einsatz') || t.phase !== 'ruhe' || t.vors)
  const a = ts.filter(need), b = ts.filter(busy), c = ts.filter((t) => !need(t) && !busy(t))
  return (a.length ? `<div class="sh"><h3>Braucht dich</h3><span>${a.length}</span></div><div class="list">${a.map((t) => plate(t)).join('')}</div>` : '')
    + (b.length ? `<div class="sh"><h3>Im Einsatz und angefragt</h3><span>${b.length}</span></div><div class="list">${b.map((t) => plate(t)).join('')}</div>` : '')
    + (c.length ? `<details class="more"${a.length + b.length ? '' : ' open'}><summary>${a.length + b.length ? 'Weitere Touren' : 'Alle Touren'} (${c.length}) ▾</summary><div class="list">${c.map((t) => plate(t)).join('')}</div></details>` : '')
    + (!ts.length ? '<div class="empty">Für diesen Standort sind noch keine Touren angelegt.</div>' : '')
}
function viewGL() {
  const g = myGeb()
  if (!g) return '<div class="empty">Dir ist kein Standort zugeordnet. Bitte im Backoffice unter Benutzer einen Standort eintragen.</div>'
  const ts = S.tours.filter((t) => t.g === g), kfs = S.kf.filter((k) => k.sts[0] === g)
  const last = kfs[kfs.length - 1], emp = ts.filter((t) => t.emp && !t.ruf && !t.vors), act = ts.filter((t) => t.phase === 'aktiv'), ein = S.ein[g]
  const vo = S.vors.filter((v) => v.st === g), vJa = vo.filter((v) => v.status === 'ja'), vOff = vo.filter((v) => v.status === 'offen'), vNein = vo.filter((v) => v.status === 'nein' && now() - v.antwort.at < 30 * MIN)
  let next = ''
  if (vJa.length) { const v = vJa[0]; next = `<h2>Einsatz ausrufen</h2><div class="card"><b>${esc(nm(v.antwort.by))} ${v.src === 'gl' ? 'empfiehlt den Einsatz' : 'hat zugestimmt'} · ${hm(v.antwort.at)}</b><span>${esc(v.tours.join(', '))}</span><span>${esc(cfgTxt(v.cfg))}</span></div>${slider('ausrufen', v.id, 'Jetzt ausrufen')}<button class="btn" data-act="anpassen" data-arg="${v.id}">Vorher anpassen</button>` }
  else if (vOff.length) { const v = vOff[0], w = Math.floor((now() - v.at) / MIN); next = w >= 10 ? `<h2>Gebietsleitung antwortet nicht</h2><p><b>Keine Antwort von ${esc(PEL().n)} seit ${w} Minuten.</b> Du kannst den Einsatz eigenmächtig ausrufen. Das wird so dokumentiert.</p>${slider('eigen', v.id, 'Eigenmächtig ausrufen')}${telBtn(ELID())}` : `<h2>Warte auf Gebietsleitung</h2><p><b>Anfrage liegt bei ${esc(PEL().n)}</b> seit ${w} Min: ${esc(v.tours.join(', '))}. Kommt keine Antwort, kannst du nach 10 Minuten eigenmächtig ausrufen.</p>${telBtn(ELID())}` }
  else if (vNein.length) { const v = vNein[0]; next = `<h2>Gebietsleitung sagt nein</h2><p><b>${esc(first(v.antwort.by))}:</b> ${esc(v.antwort.grund)}.</p><div class="btns"><button class="btn o" data-act="ruf" data-arg="">Touren wählen</button><button class="btn" data-act="kfReq">Kontrollfahrt</button></div>` }
  else if (!last) next = `<h2>Lage prüfen</h2><p>Noch keine Kontrollfahrt in diesem Einsatz.</p><div class="btns"><button class="btn o" data-act="kfReq">Kontrollfahrt anfragen</button><button class="btn" data-act="ruf" data-arg="">Touren wählen</button></div>`
  else if (last.status !== 'befund') next = `<h2>Kontrollfahrt läuft</h2><p>Kontrollfahrt ${last.status === 'angefragt' ? 'angefragt, wartet auf ' + esc(nm(last.kf)) : 'läuft: ' + esc(nm(last.kf)) + ', ' + kfDone(last) + ' von ' + kfPts(last).length + ' Punkten'}.</p><button class="btn" data-act="ruf" data-arg="">Trotzdem Touren wählen</button>`
  else if (emp.length) next = `<h2>Befund liegt vor</h2><p><b>${emp.length} von ${ts.length} Touren empfohlen.</b> Du kannst auch weitere oder alle wählen.</p><button class="btn o big" data-act="ruf" data-arg="${esc(emp.map((t) => t.id).join(','))}">Einsatz vorbereiten</button>`
  else next = `<h2>Alles im Blick</h2><p>Keine offenen Empfehlungen. Du kannst jederzeit Touren wählen.</p><div class="btns"><button class="btn o" data-act="ruf" data-arg="">Touren wählen</button><button class="btn" data-act="kfReq">Kontrollfahrt</button></div>`
  const bn = S.bereit[g] ? new Set([...(S.bereit[g].Maschine || []), ...(S.bereit[g].Hand || []), ...(S.bereit[g].Schild || [])]).size : 0
  return `<div class="hero"><div class="k">Als Nächstes · ${esc(gn(g))}</div>${next}</div>` + warnCard(g) + `<div class="sec"><p class="k" style="margin-bottom:-4px">Deine Einschätzung an die Gebietsleitung</p><div class="chips">${['Ruhig', 'Beobachten', 'Einsatz empfohlen'].map((s) => chip('ein', s, s, ein && ein.stufe === s)).join('')}</div></div></div>`
    + (() => { const ev = evalE(liveE(), [g]); return tilesHtml([[last ? (last.status === 'befund' ? '✓' : kfDone(last) + '/' + kfPts(last).length) : '–', 'Kontrolle'], [act.length, 'Touren aktiv'], [ev.note == null ? '–' : fmtN(ev.note), 'Auswertung', 'glStat']]) })()
    + kfSection(kfs)
    + `<section class="sec"><div class="sh"><h2>Touren ${esc(gn(g))}</h2><span>${ts.length} Touren</span></div>${plateList(ts)}</section>`
    + `<section class="sec"><div class="sh"><h2>Reklamationen</h2><span>${bn ? 'Bereitschaft: ' + bn + ' Fahrer' : 'keine Bereitschaft eingeteilt'}</span></div>${rekList(S.rek.filter((r) => T(r.tour) && T(r.tour).g === g), false)}<div class="btns"><button class="btn" data-act="rek">Reklamation erfassen</button><button class="btn" data-act="bereit">Bereitschaft einteilen</button></div></section><section class="sec"><button class="btn" data-act="ruf" data-arg="">Touren rufen</button></section>` + logSec()
}
function kfSection(kfs) { if (!kfs.length) return ''; return `<section class="sec"><div class="sh"><h2>Kontrollfahrten</h2></div><div class="list">${kfs.slice().reverse().map((k) => `<button class="lage" data-act="kfView" data-arg="${k.id}"><div><div class="pt">${esc(nm(k.kf))} · ${esc(k.sts.map((s) => gn(s)).join(', '))}</div><div class="pm">Start ${esc(k.zeit)} · angefragt von ${esc(nm(k.by))}${k.befund ? ' · Befund ' + hm(k.befund.at) + ': ' + esc(k.befund.belag) : ''}</div></div>${pill(k.status === 'befund' ? ['gelb', k.befund.emp.length + ' empfohlen'] : k.status === 'bestaetigt' ? ['blau', 'Unterwegs · ' + kfDone(k) + '/' + kfPts(k).length] : ['grau', 'Angefragt'])}</button>`).join('')}</div></section>` }
function logSec() { return `<section class="sec"><div class="sh"><h2>Verlauf</h2><span>neueste zuerst</span></div><div class="hist">${S.log.slice(0, 8).map((l) => `<div>${esc(l.text)}<small>${hm(l.at)}</small></div>`).join('') || '<div class="muted">Noch nichts passiert.</div>'}</div>${S.log.length > 8 ? '<button class="btn sm" data-act="verlauf">Ganzer Verlauf</button>' : ''}</section>` }
function stCard(g) {
  const gt = S.tours.filter((t) => t.g === g), k = S.kf.filter((x) => x.sts[0] === g).pop(), e = S.ein[g], off = S.vors.some((v) => v.st === g && v.status === 'offen')
  return `<button class="stc" data-act="stView" data-arg="${g}"><div class="sh"><h3>${esc(gn(g))}</h3>${off ? pill(['rot', 'Entscheidung nötig']) : e ? pill([e.stufe === 'Einsatz empfohlen' ? 'rot' : e.stufe === 'Beobachten' ? 'gelb' : 'gruen', e.stufe]) : pill(['grau', 'Keine Einschätzung'])}</div><span class="pm">Einsatzleiter ${esc(nm(ELOF[g]))} · Kontrolle: ${k ? (k.status === 'befund' ? 'Befund ' + esc(k.befund.belag) : kfDone(k) + ' von ' + kfPts(k).length) : 'keine'}</span><div class="cnt"><span><b>${gt.length}</b>Touren</span><span><b>${gt.filter((t) => t.emp).length}</b>empfohlen</span><span><b>${gt.filter((t) => t.ruf && t.ruf.stufe === 'einsatz').length}</b>gerufen</span><span><b>${gt.filter((t) => ['zugesagt', 'angekommen', 'aktiv'].includes(t.phase)).length}</b>aktiv</span></div></button>`
}
function viewEL() {
  const ts = S.tours, act = ts.filter((t) => t.phase === 'aktiv' || t.phase === 'angekommen' || t.phase === 'zugesagt'), tab = U.elTab
  const head = tilesHtml([[act.length, 'Aktive Touren', 'elTab:aktiv', tab === 'aktiv'], [(() => { const n = evalE(liveE(), Object.keys(GEB)).note; return n == null ? '–' : fmtN(n) })(), 'Bewertung', 'elTab:stat', tab === 'stat'], [S.rek.filter((r) => r.status !== 'erledigt').length, 'Offene Reklamationen', 'elTab:rek', tab === 'rek']])
  let body = ''
  if (tab === 'lage') {
    body = warnCard(null) + `<p>Du entscheidest, ob und welcher Einsatz gefahren wird. Ausgerufen wird vom Einsatzleiter am Standort.</p><button class="btn" data-act="kfReq">Kontrollfahrt anfragen</button></div>`
      + `<section class="sec"><div class="sh"><h2>Standorte</h2><span>antippen für Touren und Empfehlung</span></div><div class="list">${Object.keys(GEB).map(stCard).join('') || '<div class="empty">Noch keine Standorte angelegt.</div>'}</div></section>`
      + `<section class="sec"><div class="sh"><h2>Reklamationen</h2><span>${S.rek.length} in diesem Einsatz</span></div>${rekList(S.rek, true)}<div class="btns"><button class="btn" data-act="rek">Reklamation erfassen</button><button class="btn" data-act="bereit">Bereitschaft einteilen</button></div></section>` + logSec()
      + `<section class="sec"><button class="btn" data-act="abschluss">Einsatz abschließen</button><p class="muted">Sichert alle Abläufe dieses Einsatzes und setzt die Touren für den nächsten Einsatz zurück. Nachweise, Fotos, Schäden und das Protokoll bleiben erhalten.</p></section>`
  } else if (tab === 'aktiv') {
    body = `<section class="sec"><div class="sh"><h2>Aktive Touren</h2><span>wo jemand handeln muss, steht oben</span></div><div class="list">${act.length ? act.slice().sort((a, b) => (b.kein - a.kein)).map((t) => plate(t)).join('') : '<div class="empty">Gerade ist keine Tour unterwegs.</div>'}</div></section>`
  } else if (tab === 'stat') { body = `<section class="sec"><div class="sh"><h2>Einsatzbewertung</h2><span>automatisch nach Schulnoten</span></div>${evalView(Object.keys(GEB))}</section>` }
  else body = `<section class="sec"><div class="sh"><h2>Reklamationen</h2><span>alle Standorte</span></div>${rekList(S.rek, true)}</section>`
  return head + (tab !== 'lage' ? `<button class="btn" data-act="elTab:lage">← Zurück zur Lage</button>` : '') + body
}

function viewKFpunkte() {
  const id = S.kfp, mine = S.kf.filter((k) => k.kf === id), open = mine.filter((k) => k.status !== 'befund').pop()
  if (!open) return `<div class="hero"><div class="k">Kontrollfahrer · Standort ${esc(gn(P[id] && P[id].g))}</div><h2>Keine offene Kontrollfahrt</h2><p>Sobald der Einsatzleiter oder die Gebietsleitung eine Kontrollfahrt anfragt, erscheint sie hier mit deinen ${(KOBJ[P[id] && P[id].g] || []).length} Kontrollpunkten.</p></div>` + warnCard(P[id] && P[id].g) + `</div>` + kfSection(mine)
  const pts = open.sts.flatMap((s) => (KOBJ[s] || []).map((o) => [s, o]))
  if (open.status === 'angefragt') return `<div class="hero"><div class="k">Neue Anfrage · ${ago(open.at)}</div><h2>Kontrollfahrt ${esc(open.sts.map((s) => gn(s)).join(' und '))}</h2><p>${esc(nm(open.by))} bittet um eine Kontrollfahrt. Start ${esc(open.zeit)} Uhr, ${pts.length} Kontrollpunkte auf deiner festen Route. An jedem Punkt: Foto und Belag.</p>${slider('kfOk', open.id, 'Kontrollfahrt bestätigen')}</div>`
  if (!pts.length) return `<div class="hero"><h2>Keine Kontrollpunkte angelegt</h2><p>Für diesen Standort fehlen die Kontrollpunkte. Bitte im Backoffice anlegen lassen.</p></div>`
  const F = open.fotos || {}, dn = (o) => open.checks[o] && F[o], doneN = pts.filter(([s, o]) => dn(o)).length; const ci = open.edit != null ? open.edit : pts.findIndex(([s, o]) => !dn(o))
  const cur = ci >= 0 ? pts[ci] : null, co = cur && cur[1]
  return `<div class="hero"><div class="k">Kontrollfahrt läuft · ${doneN} von ${pts.length} Punkten</div>${cur ? `<h2>${esc(co)}</h2><p>Punkt ${ci + 1} von ${pts.length} · ${esc(gn(cur[0]))}${KK[co] ? ` · Kunde: ${esc(KK[co])} (Nachweis gebucht)` : ''}</p>
 <span class="lbl">1 · Foto als Nachweis</span>${F[co] ? `<img class="thumb" ${fsrc(F[co].foto, 'Kontrollfoto ' + co)}><p style="font-size:14px">Foto ${hm(F[co].at)} · GPS ${esc(F[co].gps)}</p>` : ''}<label class="btn${F[co] ? '' : ' o'}" style="display:grid;place-items:center">${F[co] ? 'Neues Foto' : 'Foto aufnehmen'}<input type="file" accept="image/*" capture="environment" data-kffoto="${esc(open.id + '|' + co)}" hidden></label><p class="upl" id="kfUpl"></p>
 <span class="lbl">2 · Belag</span><div class="belag">${BELAG.map((b) => `<button class="btn${open.checks[co] === b ? ' o' : ''}" data-act="kfCheck" data-arg="${esc(open.id + '|' + co + '|' + b)}">${esc(b)}</button>`).join('')}</div>` : `<h2>Alle Punkte erfasst</h2><p>Jetzt den Befund senden und die Touren markieren, die raus sollten.</p><button class="btn o big" data-act="kfBefund" data-arg="${open.id}">Befund senden</button>`}</div>
 <section class="sec"><div class="sh"><h2>Feste Route</h2><span>antippen zum Ändern</span></div><div class="card" style="gap:0;padding:4px 16px">${pts.map(([s, o], i) => `<button class="kfrow" data-act="kfEdit" data-arg="${open.id}|${i}"><span class="num ${dn(o) ? 'd' : ''}">${i + 1}</span><span><b>${esc(o)}</b><br><span class="muted">${KK[o] ? 'Kunde ' + esc(KK[o]) : esc(gn(s))}</span></span><span class="muted">${i === ci ? 'jetzt' : esc((open.checks[o] || 'offen') + (F[o] ? ' · Foto' : ''))}</span></button>`).join('')}</div>
 ${cur && doneN === pts.length ? `<button class="btn o big" data-act="kfBefund" data-arg="${open.id}">Befund senden</button>` : ''}</section>`
}

// ---------- Prioritätskontrolle und Nacharbeit (Kontrollfahrer) ----------
const OKST = { ok: ['gruen', 'In Ordnung'], offen: ['rot', 'Nacharbeit läuft'], bearbeitet: ['gelb', 'Nacharbeit prüfen'], freigegeben: ['gruen', 'Nacharbeit freigegeben'], reklamation: ['lila', 'Reklamation'] }
const kfSts = (id) => { const g = P[id] && P[id].g; return g ? [g] : Object.keys(GEB) }
const lastR = (k) => (k.runden && k.runden.length ? k.runden[k.runden.length - 1] : {})
const okObj = (k) => { const t = T(k.tour); return (t && t.objs.find((x) => x.id === k.obj)) || { adr: '–', kunde: '', fl: '' } }
// Tourenübergreifende Kontrollroute aus den Prioritätsobjekten der Touren, die draußen sind oder waren
function prioRoute(id) {
  const sts = kfSts(id), tours = S.tours.filter((t) => sts.includes(t.g) && t.startAt && (t.phase === 'aktiv' || t.phase === 'fertig'))
  const geprueft = (o) => S.okon.some((k) => k.obj === o.id)
  const items = tours.flatMap((t) => t.objs.filter((o) => o.prio).map((o) => ({ t, o })))
  const offen = items.filter(({ o }) => o.st === 'erledigt' && !geprueft(o)).sort((a, b) => ((a.o.nw && a.o.nw.at) || 0) - ((b.o.nw && b.o.nw.at) || 0))
  const spaeter = items.filter(({ t, o }) => o.st === 'offen' && t.phase === 'aktiv'), fertig = items.filter(({ o }) => geprueft(o))
  const aktiv = tours.filter((t) => t.phase === 'aktiv'), t0 = aktiv.length ? Math.min(...aktiv.map((t) => t.startAt)) : null
  return { sts, tours, offen, spaeter, fertig, t0, due: t0 ? t0 + PRIO_NACH * MIN : null }
}
function prioHtml(id, pr, lead) {
  if (!pr.tours.length) return ''
  const mine = S.okon.filter((k) => k.kf === id), nx = pr.offen[0], late = pr.due && now() >= pr.due, first = pr.tours.filter((t) => t.phase === 'aktiv').sort((a, b) => a.startAt - b.startAt)[0]
  let head
  if (!pr.due) head = `<h2>Alle Touren sind zurück</h2><p>Prioritätsobjekte beendeter Touren kannst du noch prüfen. Ein Mangel wird dann als Reklamation erfasst.</p>`
  else if (!late) head = `<h2>Kontrollroute ab ${hm(pr.due)} Uhr</h2><p>Eine Stunde nach dem Start der ersten Tour (${esc(first.id)} um ${hm(pr.t0)} Uhr). Bis dahin sammelt die App die Prioritätsobjekte, die die Touren schon erledigt haben. Du kannst auch schon vorher losfahren.</p>`
  else if (!mine.length) head = `<h2>Bitte jetzt losfahren</h2><p>Die Touren sind seit ${esc(ago(pr.t0).replace('vor ', ''))} draußen. Fahr die Prioritätsobjekte ab, die schon erledigt sind.</p>`
  else head = `<h2>Kontrollroute läuft</h2><p>${mine.length} geprüft · ${pr.offen.length} erledigt und noch zu prüfen · ${pr.spaeter.length} noch nicht angefahren.</p>`
  const nxt = nx ? `<div class="card"><div class="sh"><h3>Nächstes: ${esc(nx.o.adr)}</h3>${pill(nx.t.phase === 'aktiv' ? ['gruen', 'Tour aktiv'] : ['grau', 'Tour beendet'])}</div><span>Tour ${esc(nx.t.id)} · ${esc(nm(nx.t.fa))} · erledigt ${hm(nx.o.nw.at)} Uhr</span><span>${esc(nx.o.kunde)}${nx.o.fl ? ' · ' + esc(nx.o.fl) : ''}</span><a class="btn" style="display:grid;place-items:center;text-decoration:none" href="${navUrl(nx.o)}" target="_blank" rel="noopener">Navigation starten</a><button class="btn o big" data-act="okCheck" data-arg="${esc(nx.t.id + '|' + nx.o.id)}">Objekt prüfen</button></div>` : `<p><b>${pr.spaeter.length ? 'Gerade ist kein erledigtes Prioritätsobjekt offen.' : 'Alle Prioritätsobjekte geprüft.'}</b>${pr.spaeter.length ? ' Sobald eine Tour eins erledigt, erscheint es hier.' : ''}</p>`
  const row = ({ t, o }, i, right) => `<button class="kfrow" data-act="okCheck" data-arg="${esc(t.id + '|' + o.id)}"><span class="num${right ? ' d' : ''}">${i + 1}</span><span><b>${esc(o.adr)}</b><br><span class="muted">Tour ${esc(t.id)} · ${esc(nm(t.fa))}${t.phase === 'fertig' ? ' · Tour beendet' : ''}</span></span><span class="muted">${right || (o.st === 'erledigt' ? 'erledigt ' + hm(o.nw.at) : 'noch nicht angefahren')}</span></button>`
  const okOf = (o) => S.okon.filter((k) => k.obj === o.id).pop()
  const list = pr.offen.map((x, i) => row(x, i)).join('') + pr.spaeter.map((x, i) => row(x, pr.offen.length + i)).join('') + pr.fertig.map((x, i) => row(x, pr.offen.length + pr.spaeter.length + i, OKST[okOf(x.o).status][1])).join('')
  return `<div class="${lead ? 'hero' : 'card'}"><div class="k">Prioritätskontrolle · ${esc(pr.sts.map(gn).join(', '))} · ${pr.tours.filter((t) => t.phase === 'aktiv').length} Touren draußen</div>${head}${nxt}<button class="btn" data-act="okPick">Anderes Objekt einer Tour prüfen</button></div>
  <section class="sec"><div class="sh"><h2>Kontrollroute</h2><span>tourenübergreifend · ${pr.offen.length + pr.spaeter.length + pr.fertig.length} Prioritätsobjekte</span></div><div class="card" style="gap:0;padding:4px 16px">${list || '<span class="muted">Die Touren haben keine Prioritätsobjekte. Im Backoffice am Objekt „Prioritätsobjekt“ anhaken.</span>'}</div></section>`
}
// Nacharbeiten, die der Kontrollfahrer angestoßen hat
function naReview(id) {
  const ks = S.okon.filter((k) => k.kf === id && (k.status === 'bearbeitet' || k.status === 'offen')); if (!ks.length) return ''
  return `<section class="sec"><div class="sh"><h2>Nacharbeiten</h2><span>${ks.filter((k) => k.status === 'bearbeitet').length} zur Freigabe</span></div><div class="list">${ks.map((k) => {
    const o = okObj(k), r = lastR(k), t = T(k.tour)
    return `<div class="card"><div class="sh"><h3>${esc(o.adr)}</h3>${pill(OKST[k.status])}</div><span class="muted">Tour ${esc(k.tour)} · ${esc(nm(t && t.fa))}${k.runden.length > 1 ? ' · ' + k.runden.length + '. Runde' : ''} · eingefordert ${hm(r.at)} Uhr</span><span>${esc(r.text)}</span>${k.status === 'bearbeitet' ? `<div class="pair"><figure>${r.foto ? `<img ${fsrc(r.foto, 'Foto vom Mangel')}>` : ''}<figcaption>Mangel · ${hm(r.at)}</figcaption></figure><figure><img ${fsrc(r.antwort.foto, 'Foto nach der Nacharbeit')}><figcaption>Nach der Nacharbeit · ${hm(r.antwort.at)}</figcaption></figure></div>${r.antwort.note ? `<span>${esc(nm(r.antwort.by))}: ${esc(r.antwort.note)}</span>` : ''}<div class="btns"><button class="btn o" data-act="naFrei" data-arg="${k.id}">Freigeben, erledigt</button><button class="btn" data-act="naMehr" data-arg="${k.id}">Weitere Nacharbeit</button></div>` : `<span class="muted">${esc(first(t && t.fa))} muss als Nächstes zurück. Du bekommst dann ein Foto.</span>`}</div>`
  }).join('')}</div></section>`
}
function viewKF() {
  const id = S.kfp, open = S.kf.filter((k) => k.kf === id && k.status !== 'befund').pop(), pr = prioRoute(id)
  if (!open && pr.tours.length) return naReview(id) + prioHtml(id, pr, true) + kfSection(S.kf.filter((k) => k.kf === id))
  return naReview(id) + viewKFpunkte() + prioHtml(id, pr, false)
}
function naNeu(t, o, text, foto) {
  const kf = meId(); S.okon.push({ id: uid('na'), tour: t.id, obj: o.id, kf, at: now(), status: 'offen', runden: [{ at: now(), by: kf, text, foto, antwort: null }] })
  msg(t.fa, 'Kontrollfahrer · ' + nm(kf), 'Nacharbeit: ' + o.adr, text + ' · Fahr jetzt als Nächstes zurück zu diesem Objekt.')
  log(`${nm(kf)} fordert Nacharbeit von ${t.id} an ${o.adr}: ${text}`); toast('Nacharbeit an ' + nm(t.fa) + ' · kommt als nächstes Objekt')
}
// Tour nicht mehr aktiv: Reklamation im System und Hinweis für den nächsten Einsatz an diesem Objekt
function rekAusKontrolle(t, o, text, foto, k) {
  const kf = meId(), r = rekNeu(t, o.id, text, { foto, quelle: 'kontrolle' })
  S.hin.push({ id: uid('h'), obj: o.id, adr: o.adr, tour: t.id, text, foto, by: kf, at: now(), status: 'offen' })
  if (k) { k.status = 'reklamation'; k.rek = r.id } else S.okon.push({ id: uid('ok'), tour: t.id, obj: o.id, kf, at: now(), status: 'reklamation', rek: r.id, runden: [{ at: now(), by: kf, text, foto, antwort: null }] })
  toast('Reklamation angelegt · ' + nm(t.fa) + ' sieht sie beim nächsten Einsatz an diesem Objekt')
}
function naHero(t, k) {
  const o = okObj(k), r = lastR(k)
  return `<div class="hero"><div class="k">Nacharbeit${k.runden.length > 1 ? ' · ' + k.runden.length + '. Runde' : ''} · Kontrollfahrer ${esc(nm(k.kf))} · ${hm(r.at)}</div><h2>Zurück zu ${esc(o.adr)}</h2><p>Dieses Objekt ist jetzt dein nächstes und lässt sich nicht nach hinten schieben.</p><div class="alarm"><b class="t">Das muss nachgearbeitet werden</b><span>${esc(r.text)}</span>${r.foto ? `<img class="thumb" ${fsrc(r.foto, 'Foto vom Mangel')}>` : ''}</div><a class="btn" style="display:grid;place-items:center;text-decoration:none" href="${navUrl(o)}" target="_blank" rel="noopener">Navigation starten</a>${slider('naDone', k.id, 'Nacharbeit erledigt, Foto senden')}</div>`
}
const hinHtml = (hs) => `<div class="alarm"><b class="t">Reklamation vom letzten Einsatz</b>${hs.map((h) => `<span>${new Date(h.at).toLocaleDateString('de-DE')} · ${esc(nm(h.by))}: ${esc(h.text)}</span>${h.foto ? `<img class="thumb" ${fsrc(h.foto, 'Foto vom Mangel')}>` : ''}`).join('')}<span>Bitte diesmal genau auf diese Fläche achten.</span></div>`
function okonTour(t) {
  const ks = S.okon.filter((k) => k.tour === t.id); if (!ks.length) return ''
  return `<div><span class="lbl">Kontrolle der Prioritätsobjekte</span><div class="list">${ks.map((k) => `<div class="card"><div class="sh"><b>${esc(okObj(k).adr)}</b>${pill(OKST[k.status])}</div><span class="muted">${esc(nm(k.kf))} · ${hm(k.at)}${lastR(k).text ? ' · ' + esc(lastR(k).text) : ''}</span></div>`).join('')}</div></div>`
}

// ---------- Geschäftsführung: nur Information ----------
const unterwegs = (t) => ['zugesagt', 'angekommen', 'aktiv'].includes(t.phase)
function ceoSt(g, E) {
  const gt = S.tours.filter((t) => t.g === g), r = evalE(E, [g]), e = S.ein[g], k = S.kf.filter((x) => x.sts[0] === g).pop(), rk = S.rek.filter((x) => T(x.tour) && T(x.tour).g === g && x.status !== 'erledigt').length
  return `<button class="stc" data-act="ceoView" data-arg="${g}"><div class="sh"><h3>${esc(gn(g))}</h3>${r.note == null ? pill(['grau', 'Note offen']) : pill([nCol(r.note), 'Note ' + fmtN(r.note)])}</div><span class="pm">Einschätzung: ${e ? esc(e.stufe) : 'keine'} · Kontrolle: ${k ? (k.status === 'befund' ? 'Befund ' + esc(k.befund.belag) : 'läuft') : 'keine'} · ${rk} Reklamation${rk === 1 ? '' : 'en'} offen</span><div class="cnt"><span><b>${gt.length}</b>Touren</span><span><b>${gt.filter((t) => t.ruf && t.ruf.stufe === 'einsatz').length}</b>gerufen</span><span><b>${gt.filter(unterwegs).length}</b>unterwegs</span><span><b>${gt.filter((t) => t.phase === 'fertig').length}</b>fertig</span></div></button>`
}
function viewCEO() {
  const gs = Object.keys(GEB), ts = S.tours, ger = ts.filter((t) => t.ruf && t.ruf.stufe === 'einsatz'), akt = ts.filter(unterwegs), fer = ts.filter((t) => t.phase === 'fertig'), E = liveE(), all = evalE(E, gs)
  const objs = ger.reduce((a, t) => a + t.objs.length, 0), done = ger.reduce((a, t) => a + t.objs.filter((o) => o.st === 'erledigt').length, 0)
  return `<div class="hero"><div class="k">Geschäftsführung · Gesamtlage aller Standorte</div><h2>${ger.length ? `${akt.length} von ${ger.length} gerufenen Touren unterwegs` : 'Gerade läuft kein Einsatz'}</h2><p>${ger.length ? `${done} von ${objs} Objekten erledigt · ${fer.length} Touren fertig · Gesamtnote ${all.note == null ? 'noch offen' : fmtN(all.note) + ' (' + NOTE[Math.round(all.note)] + ')'}` : 'Sobald ein Einsatz ausgerufen ist, siehst du hier Fortschritt und Bewertung je Standort.'}</p><p>Diese Ansicht ist nur zur Information. Entschieden und gesteuert wird von Gebietsleitung und Einsatzleitern.</p></div>`
    + tilesHtml([[ger.length, 'Touren gerufen'], [akt.length, 'unterwegs'], [S.rek.filter((r) => r.status !== 'erledigt').length, 'Reklamationen offen'], [S.okon.filter((k) => k.status === 'offen' || k.status === 'bearbeitet').length, 'Nacharbeiten offen']])
    + warnCard(null) + '</div>'
    + `<section class="sec"><div class="sh"><h2>Standorte</h2><span>antippen für Details</span></div><div class="list">${gs.map((g) => ceoSt(g, E)).join('') || '<div class="empty">Noch keine Standorte angelegt.</div>'}</div></section>`
    + `<section class="sec"><div class="sh"><h2>Bewertung des Einsatzes</h2><span>alle Standorte</span></div>${evalView(gs)}</section>`
    + logSec()
}

function myTours() { return S.tours.filter((t) => t.fa === S.fa) }
function viewFA() {
  const ts = myTours(), t = ts.find((x) => x.ruf && x.phase !== 'fertig') || ts.find((x) => x.phase === 'fertig') || ts[0]
  let h = ''
  if (!t) return waitCards() + `<div class="empty">Dir ist gerade keine Tour zugeordnet.</div>` + msgSec()
  const r = t.ruf, fz = FZ(t.fz)
  const meta = r ? `${esc(nm(r.by))}${r.abg ? ', abgestimmt mit ' + esc(nm(r.abg.by)) : r.eigen ? ', ohne Rückmeldung der Gebietsleitung' : ''}` : ''
  const kvs = `<div class="row2"><div class="kv"><b>Wann</b><span>${esc(rufZeit(r))}</span></div><div class="kv"><b>Tätigkeit</b><span>${esc(TAET[r && r.taet] || '')}</span></div><div class="kv"><b>Vorher beladen</b><span>${esc(belTxt(t, r))}</span></div><div class="kv"><b>Nach dem Einsatz</b><span>${esc(NACH[r && r.nach] || 'Nichts')}</span></div></div>${r && r.note ? `<p><b>Hinweis der Leitung:</b> ${esc(r.note)}</p>` : ''}`
  const hub = STO[t.st] ? STO[t.st].hub : ''
  if (!r) h = `<div class="hero"><div class="k">Deine Tour ${esc(t.id)}</div><h2>Kein Einsatz</h2><p>${esc(gn(t.st))} · ${esc(t.art)} · ${t.objs.length} Objekte. Wenn du gerufen wirst, erscheint der Ruf hier.</p></div>`
  else if (r.stufe !== 'einsatz' && t.phase === 'ruhe') h = `<div class="hero"><div class="k">${esc(STUFE[r.stufe])} · ${esc(nm(r.by))} · ${hm(r.at)}</div><h2>${r.stufe === 'vorwarnung' ? 'Einsatz möglich' : 'Halte dich bereit'}</h2><p><b>${esc(rufZeit(r))}</b> · Tour ${esc(t.id)}, ${esc(TAET[r.taet])}. ${r.stufe === 'vorwarnung' ? 'Noch keine Pflicht zu reagieren.' : 'Bitte erreichbar und startklar sein.'}</p>${r.antwort ? `<p><b>${r.stufe === 'vorwarnung' ? 'Gelesen' : 'Bereitschaft bestätigt'}</b> um ${hm(r.antAt)}.</p>` : `<button class="btn o big" data-act="rufAck" data-arg="${esc(t.id)}">${r.stufe === 'vorwarnung' ? 'Gelesen' : 'Bin bereit'}</button>`}</div>`
  else if (r.stufe === 'einsatz' && !r.antwort) h = `<div class="hero" style="padding:14px"><div class="swipe" data-swipe="${esc(t.id)}"><span class="stamp" id="stamp"></span><div class="k">Verbindlicher Einsatzruf · ${hm(r.at)}</div><p style="color:var(--mute);font-size:14px">${meta}</p><h2>Tour ${esc(t.id)} · ${esc(TAET[r.taet])}</h2><p><b>${r.zeit === 'sofort' ? 'Sofort losfahren' : 'Start ' + esc(r.zeit) + ' Uhr'}</b> ${r.start === 'hub' ? 'am ' + esc(hub) : 'direkt am ersten Objekt: ' + esc(t.objs[0] ? t.objs[0].adr : '')}. ${t.objs.length} Objekte.</p><span class="lbl">Dein Auftrag</span>${auftragHtml(t, r)}<div class="hint"><span>← Nicht verfügbar</span><span>Zusagen →</span></div></div><div class="btns"><button class="btn" data-act="rufNein" data-arg="${esc(t.id)}">Nicht verfügbar</button><button class="btn o" data-act="rufJa" data-arg="${esc(t.id)}">Zusagen</button></div></div>`
  else if (r.antwort === 'nein') h = `<div class="hero"><div class="k">Tour ${esc(t.id)}</div><h2>Als nicht verfügbar gemeldet</h2><p>Die Leitung sieht das und ruft jemand anderen.</p><button class="btn" data-act="rufUndo" data-arg="${esc(t.id)}">Doch verfügbar</button></div>`
  else if (t.phase === 'zugesagt') h = `<div class="hero"><div class="k">Zugesagt · Tour ${esc(t.id)}</div><h2>${r.start === 'hub' ? 'Fahr zum Standort' : 'Fahr zum ersten Objekt'}</h2>${kvs}<p>${esc(r.start === 'hub' ? hub : t.objs[0] ? t.objs[0].adr : '')}</p>${slider('angekommen', t.id, 'Ich bin angekommen')}</div>`
  else if (t.phase === 'angekommen') { const m = fz ? D.master.fahrzeuge.get(fz.id) : null; h = `<div class="hero"><div class="k">Angekommen · Tour ${esc(t.id)}</div><h2>${r.start === 'hub' ? 'Vorbereitung am Standort' : 'Bereit am ersten Objekt'}</h2>${r.start === 'hub' ? `<div class="row2"><div class="kv"><b>Schließfach</b><span>${esc((m && m.fach) || '–')}</span></div><div class="kv"><b>Code</b><span>${esc((m && m.code) || '–')}</span></div><div class="kv"><b>Fahrzeug</b><span>${esc(fz ? fz.kz : '–')}</span></div><div class="kv"><b>Beladen</b><span>${esc(belTxt(t, r))}</span></div></div>${t.kein ? '<p><b>Dein Fahrzeug ist gesperrt.</b> Warte auf ein Ersatzfahrzeug vom Einsatzleiter.</p>' : ''}` : `<p>Vorher beladen: ${esc(belTxt(t, r))}</p>`}${t.kein ? '' : slider('start', t.id, 'Tour starten')}</div>` }
  else if (t.phase === 'aktiv') {
    const o = t.objs.find((x) => x.st === 'offen'), i = t.objs.indexOf(o), d = t.objs.filter((x) => x.st !== 'offen').length, na = S.okon.find((k) => k.tour === t.id && k.status === 'offen'), hs = o ? hinOffen(o.id) : []
    if (t.nlOffen) h = `<div class="hero"><div class="k">Tour ${esc(t.id)} · Nachladen</div><h2>Zurück zum Nachladen</h2><p>${esc(STO[t.st] ? STO[t.st].hub : gn(t.st))} · gemeldet ${hm(t.nlOffen.at)}. ${t.nlOffen.bereit ? '<b>Streuplatz ist besetzt</b> (' + esc(nm(t.nlOffen.bereit.by)) + ').' : 'Der Einsatzleiter ist informiert.'}</p>${slider('nachgeladen', t.id, 'Nachgeladen, weiter')}</div>`
    else if (na) h = naHero(t, na)
    else if (!o) h = `<div class="hero"><div class="k">Tour ${esc(t.id)} · alle Objekte angefahren</div><h2>Tour abschließen</h2><p>${t.objs.filter((x) => x.st === 'erledigt').length} von ${t.objs.length} bearbeitet · ${t.objs.filter((x) => x.st === 'ausnahme').length} Ausnahme(n). Danach: ${esc(NACH[r.nach])}.</p><button class="btn o big" data-act="ende" data-arg="${esc(t.id)}">Tour beenden</button></div>`
    else h = `<div class="hero"><div class="k">Nächstes Objekt · ${i + 1} von ${t.objs.length} · Frist ${esc(o.frist)} Uhr</div><h2>${esc(o.adr)}</h2><p>${esc(o.kunde)} · ${esc(o.fl)} · ${esc(TAET[objTaet(o, r)])}${o.prio ? ' · Prioritätsobjekt, wird kontrolliert' : ''}</p>${o.hin ? `<p><b>Hinweis:</b> ${esc(o.hin)}</p>` : ''}${hs.length ? hinHtml(hs) : ''}<a class="btn" style="display:grid;place-items:center;text-decoration:none" href="${navUrl(o)}" target="_blank" rel="noopener">Navigation starten</a>${hs.length ? `<button class="btn o big" data-act="hinOk" data-arg="${esc(o.id)}">Gelesen, ich achte diesmal darauf</button>` : slider('nachweis', t.id + '|' + o.id, 'Erledigt, Nachweis erfassen')}<button class="btn" data-act="ausnahme" data-arg="${esc(t.id + '|' + o.id)}">Hindernis melden</button><button class="btn" data-act="nachladen" data-arg="${esc(t.id)}">Streugut leer · zum Nachladen</button></div>
  <section class="sec"><div class="sh"><h2>Tour ${esc(t.id)}</h2><span>${d} von ${t.objs.length} angefahren</span></div><div class="card">${t.objs.map((x, j) => `<div class="obj"><span class="num ${x.st === 'erledigt' ? 'd' : x.st === 'ausnahme' ? 'x' : ''}">${j + 1}</span><div><b>${esc(x.adr)}</b><div class="muted">${esc(x.kunde)}</div></div><span class="muted">${x.st === 'erledigt' ? 'erledigt ' + hm(x.nw.at) : x.st === 'ausnahme' ? 'Hindernis' : x === o ? 'jetzt' : esc(x.frist)}</span></div>`).join('')}<button class="btn sm" data-act="ende" data-arg="${esc(t.id)}">Tour vorzeitig beenden</button></div></section>`
  } else if (t.phase === 'fertig') { const x = t.objs.filter((o) => o.st === 'ausnahme').length; h = `<div class="hero"><div class="k">Tour ${esc(t.id)} beendet · ${hm(t.endAt)}</div><h2>${t.objs.filter((o) => o.st === 'erledigt').length} von ${t.objs.length} bearbeitet${x ? ' · ' + x + (x > 1 ? ' Hindernisse' : ' Hindernis') : ''}</h2><p>Reklamationen bis eine Stunde nach Einsatzende kommen direkt zu dir.</p></div>` }
  const rk = S.rek.filter((x) => x.fa === S.fa || ts.some((y) => y.id === x.tour)), naW = S.okon.filter((k) => k.status === 'bearbeitet' && ts.some((y) => y.id === k.tour))
  return waitCards() + h + naW.map((k) => `<div class="wait"><b>Nacharbeit ${esc(okObj(k).adr)} gemeldet</b><span>${esc(nm(k.kf))} prüft dein Foto und gibt frei oder fordert weitere Nacharbeit.</span></div>`).join('') + msgSec()
    + (rk.length ? `<section class="sec"><div class="sh"><h2>Reklamationen</h2><span>dieser Einsatz</span></div>${rekList(rk, false)}</section>` : '')
    + `<section class="sec"><div class="sh"><h2>Fahrzeug</h2><span>${esc(fz ? fz.kz + ' · ' + fz.typ : 'kein Fahrzeug')}</span></div>${fz ? `<button class="btn" data-act="schaden" data-arg="${esc(t.id)}">Schaden melden</button>` : ''}</section>`
}
function msgSec() { const msgs = S.msgs.filter((m) => m.to === meId()).slice(-3).reverse(); return msgs.length ? `<section class="sec"><div class="sh"><h2>Nachrichten</h2></div><div class="list">${msgs.map((m) => `<div class="card"><b>${esc(m.from)}</b><span>${esc(m.text)}</span><span class="muted">${hm(m.at)}</span></div>`).join('')}</div></section>` : '' }
const addrQ = (o) => encodeURIComponent([o.adr, o.plz].filter(Boolean).join(', '))
const navUrl = (o) => `https://www.google.com/maps/dir/?api=1&destination=${addrQ(o)}&travelmode=driving`
function rekList(rs, lead) {
  if (!rs.length) return '<div class="empty">Keine Reklamationen.</div>'
  return `<div class="list">${rs.slice().reverse().map((r) => {
    const t = T(r.tour); if (!t) return ''; const o = t.objs.find((x) => x.id === r.obj) || { adr: '–' }, c = r.status === 'erledigt' ? 'gruen' : r.status === 'entscheidung' ? 'rot' : r.status === 'beim Fahrer' ? 'lila' : 'blau'
    const mineOpen = S.role === 'fa' && r.fa === S.fa && r.status === 'zugewiesen'
    return `<div class="card"><div class="sh"><h3>${esc(o.adr)}</h3>${pill([c, r.status === 'erledigt' ? 'Erledigt' : r.status === 'entscheidung' ? 'Entscheidung nötig' : r.status === 'beim Fahrer' ? 'Beim Fahrer' : 'Zugewiesen'])}</div><span>${esc(r.text)}</span>${r.foto ? `<img class="thumb" ${fsrc(r.foto, 'Foto zur Reklamation')}>` : ''}<span class="muted">${r.quelle === 'kontrolle' ? 'Kontrollfahrer ' + esc(nm(r.by)) + ' · ' : ''}Tour ${esc(t.id)} · ${hm(r.at)} · ${r.status === 'erledigt' ? 'erledigt von ' + esc(nm(r.doneBy)) : r.fa ? esc(nm(r.fa)) + (r.fa === r.orig ? ' (ursprünglicher Fahrer)' : ' (Bereitschaft)') : 'niemand zugewiesen'}</span>${mineOpen ? slider('rekDone', r.id, 'Nacharbeit erledigt', true) : ''}${lead && r.status === 'entscheidung' ? `<button class="btn o sm" data-act="rekAssign" data-arg="${r.id}">Fahrer bestimmen</button>` : ''}</div>`
  }).join('')}</div>`
}

function viewEZ() {
  const f = S.faelle.filter((x) => x.status === 'offen'), g = S.faelle.filter((x) => x.status !== 'offen'), ks = S.keys || []
  return `<div class="hero"><div class="k">Einsatzzentrale</div><h2>${f.length ? f.length + (f.length > 1 ? ' Fälle' : ' Fall') + ' zur Klärung' : 'Alles geklärt'}</h2><p>Hindernisse, fehlende Schlüssel und Soforthilfe der Fahrer landen hier, nicht bei der Einsatzleitung.</p></div>`
    + `<section class="sec"><div class="sh"><h2>Offen</h2></div>${f.length ? f.map(faCard).join('') : '<div class="empty">Kein offener Fall.</div>'}</section>`
    + `<section class="sec"><div class="sh"><h2>Schlüsselverwaltung</h2><span>offene Anforderungen beim Kunden</span></div>${ks.length ? ks.slice().reverse().map((k) => `<div class="card"><div class="sh"><h3>${esc(k.adr)}</h3>${pill(k.status === 'vorhanden' ? ['gruen', 'Schlüssel liegt vor'] : ['gelb', 'Beim Kunden angefordert'])}</div>${k.foto ? `<img class="thumb" ${fsrc(k.foto, 'Foto der Tür oder des Tors')}>` : ''}<span>${esc(k.kunde)} · Tour ${esc(k.tour)} · gemeldet von ${esc(nm(k.by))} um ${hm(k.at)}</span>${k.status !== 'vorhanden' ? `<button class="btn" data-act="keyOk" data-arg="${k.id}">Schlüssel liegt vor</button>` : ''}</div>`).join('') : '<div class="empty">Keine offenen Schlüssel-Anforderungen.</div>'}</section>`
    + (g.length ? `<section class="sec"><div class="sh"><h2>Geklärt</h2></div>${g.slice().reverse().map(faCard).join('')}</section>` : '')
}
function faCard(c) { const t = T(c.tour), o = t && t.objs.find((x) => x.id === c.obj); return `<div class="card"><div class="sh"><h3>${esc(FTYP[c.typ])}</h3>${pill(c.status === 'offen' ? ['rot', ago(c.at)] : ['gruen', 'Geklärt'])}</div>${c.foto ? `<img class="thumb" ${fsrc(c.foto, 'Foto zur Meldung')}>` : ''}<span><b>${esc(o ? o.adr : '')}</b> · Tour ${esc(c.tour)} · ${esc(nm(c.by))}${c.gps ? ' · GPS ' + esc(c.gps) : ''}</span>${c.note ? `<span>${esc(c.note)}</span>` : ''}${c.status === 'offen' ? `<div class="sugg">${ANS[c.typ].map((a) => `<button class="btn" data-act="faAns" data-arg="${esc(c.id + '|' + a)}">${esc(a)}</button>`).join('')}</div>${telBtn(c.by, 'sm')}` : `<span class="muted">Antwort: ${esc(c.antwort)}</span>`}</div>` }

function wsMine(d) { const me = P[S.wsp]; const f = FZ(d.fz); return d.team === S.wsp || (me && !me.mob && f && f.st === me.g) }
function viewWS() {
  const me = P[S.wsp] || P[NONE], ds = S.schaeden.filter(wsMine), neu = ds.filter((d) => d.status !== 'erledigt'), fl = me.mob ? S.fz : S.fz.filter((f) => f.st === me.g), gs = fl.filter((f) => f.status === 'gesperrt')
  return `<div class="hero"><div class="k">${me.mob ? 'Mobiles Werkstattteam · alle Standorte' : 'Werkstatt am Standort ' + esc(gn(me.g))}</div><h2>${neu.length ? neu.length + ' offene Schadensmeldung' + (neu.length > 1 ? 'en' : '') : 'Keine offenen Schäden'}</h2><p>${gs.length ? gs.length + ' Fahrzeug' + (gs.length > 1 ? 'e' : '') + ' gesperrt: ' + gs.map((f) => esc(f.kz)).join(', ') + '.' : me.mob ? 'Hierher kommen dringende Schäden, wenn das mobile Team am schnellsten vor Ort ist.' : 'Alle Fahrzeuge dieses Standorts fahrbereit.'}</p></div>`
    + `<section class="sec"><div class="sh"><h2>Schadensmeldungen</h2><span>${me.mob ? 'zugewiesen' : 'Fahrzeuge ab ' + esc(gn(me.g))}</span></div>${ds.length ? ds.slice().reverse().map((d) => { const f = FZ(d.fz); if (!f) return ''; return `<button class="lage" data-act="fzView" data-arg="${f.id}"><div><div class="pt">${esc(f.kz)} · ${esc(d.teil)}</div><div class="pm">${esc(d.text)} · ${esc(nm(d.by))} · ${ago(d.at)} · ${esc(DR[d.dring] || '')}${me.mob ? ' · ' + esc(gn(f.st)) : ''}${d.nachtrag && d.nachtrag.length ? ' · ' + d.nachtrag.length + ' Nachtrag' + (d.nachtrag.length > 1 ? 'e' : '') : ''}</div></div>${pill(d.status === 'erledigt' ? ['gruen', 'Freigegeben'] : d.team !== S.wsp ? ['blau', 'Bei ' + nm(d.team).replace('Werkstatt ', '')] : !d.fahrbereit ? ['rot', 'Nicht fahrbereit'] : d.status === 'neu' ? ['lila', 'Neu'] : ['gelb', d.status === 'angenommen' ? 'Angenommen' : 'In Reparatur'])}</button>` }).join('') : '<div class="empty">Keine Meldungen.</div>'}</section>`
    + `<section class="sec"><div class="sh"><h2>Fuhrpark</h2><span>${fl.length} Fahrzeuge${me.mob ? ' · alle Standorte' : ''}</span></div><div class="list">${fl.map((f) => { const t = S.tours.find((x) => x.fz === f.id); return `<button class="plate" data-act="fzView" data-arg="${f.id}"><span class="code">${esc(f.kz.replace(/^[A-ZÄÖÜ]{1,3}-[A-Z]{1,2} /, ''))}</span><div><div class="pt">${esc(f.typ || f.kz)}</div><div class="pm">${esc(f.an)}${me.mob ? ' · ' + esc(gn(f.st)) : ''}${t ? ' · Tour ' + esc(t.id) : ' · frei'}</div></div>${pill(f.status === 'gesperrt' ? ['rot', 'Gesperrt'] : ['gruen', 'Fahrbereit'])}</button>` }).join('')}</div></section>`
}

// ---------- Warten auf Antwort (Fahrer) ----------
const mmss = (ms) => { const a = Math.max(0, Math.round(ms / 1000)); return Math.floor(a / 60) + ':' + String(a % 60).padStart(2, '0') }
function waitCards() {
  const ds = S.schaeden.filter((d) => d.by === S.fa && d.status !== 'erledigt' && now() - d.at < 6 * 3600e3), cs = S.faelle.filter((c) => c.by === S.fa && c.status === 'offen'); if (!ds.length && !cs.length) return ''
  const elOf = ELOF[P[S.fa] && P[S.fa].g] || NONE
  const card = (title, sent, since, sla, st, body, tels) => { const over = st === 'open' && now() - since > sla * MIN; return `<div class="wait${over ? ' over' : ''}"><div class="sh"><b>${esc(title)}</b><span class="tm" data-since="${since}">${mmss(now() - since)}</span></div><span>${sent}</span>${st === 'open' ? `<div class="sla"><i data-sla="${since}|${sla}" style="width:${Math.min(100, (now() - since) / (sla * MIN) * 100)}%"></i></div><span class="muted">${over ? `Keine Antwort nach ${sla} Min. Bitte anrufen.` : `Antwort erwartet innerhalb von ${sla} Min.`}</span>` : ''}${body}<div class="btns">${tels.map((id) => telBtn(id, 'sm')).join('')}</div></div>` }
  return `<section class="sec"><div class="sh"><h2>Deine Meldungen</h2><span>läuft, bis jemand antwortet</span></div>`
    + ds.map((d) => {
      const f = FZ(d.fz) || { kz: '–' }, team = P[d.team] || P[NONE]; let st = 'open', body = ''
      if (d.status === 'wartet') { st = 'busy'; body = `<p><b>${esc(team.n)} ist gerade in einer Reparatur</b> und meldet sich in <b data-until="${d.busyUntil}">${mmss(d.busyUntil - now())}</b>.</p>` }
      else if (d.status === 'angenommen' || d.status === 'in Reparatur') { st = 'ok'; const arr = d.antAt + (d.eta || 0) * MIN; body = `<p><b>${esc(team.n)}: ${esc(d.antwort || 'angenommen')}</b>${/sofort|Unterwegs/.test(d.antwort || '') && d.eta ? ` · Ankunft in etwa <b data-until="${arr}">${mmss(arr - now())}</b>` : ''}</p>` }
      const todo = !d.fahrbereit ? 'Bleib beim Fahrzeug und sichere die Stelle ab.' : 'Du kannst weiterfahren. Die Antwort kommt hierher.'
      return card(`Schaden ${f.kz} · ${d.teil}`, `Gesendet an ${esc(team.n)} und ${esc(nm(elOf))} · ${esc(DR[d.dring] || '')}`, d.at, (!d.fahrbereit || d.dring === 'sofort') ? 5 : 15, st, body + `<p class="muted">${todo}</p>`, [d.team, elOf])
    }).join('')
    + cs.map((c) => { const t = T(c.tour), o = t && t.objs.find((x) => x.id === c.obj), sla = c.typ === 'hilfe' ? 2 : 5; return card(c.typ === 'hilfe' ? 'Soforthilfe · ' + (c.note || '') : (c.note || FTYP[c.typ]).split(':')[0] + ' · ' + (o ? o.adr : ''), 'Gesendet an die Einsatzzentrale' + (c.typ === 'hilfe' ? ' und ' + esc(nm(elOf)) : ''), c.at, sla, 'open', `<p class="muted">${c.typ === 'hilfe' ? 'Bleib in Sicherheit. Bei Verletzten zuerst 112 wählen.' : 'Fahr weiter zum nächsten Objekt. Die Antwort kommt hierher.'}</p>`, [EZID(), elOf]) }).join('') + `</section>`
}
function tick() { document.querySelectorAll('[data-since]').forEach((e) => (e.textContent = mmss(now() - (+e.dataset.since)))); document.querySelectorAll('[data-until]').forEach((e) => { const r = +e.dataset.until - now(); e.textContent = r > 0 ? mmss(r) : 'jetzt' }); document.querySelectorAll('[data-sla]').forEach((e) => { const [a, b] = e.dataset.sla.split('|'); e.style.width = Math.min(100, (now() - a) / (b * MIN) * 100) + '%' }) }
setInterval(tick, 1000)

// ---------- Einsatzbewertung ----------
const NOTE = ['', 'sehr gut', 'gut', 'befriedigend', 'ausreichend', 'mangelhaft', 'ungenügend']
const nCol = (n) => (n < 2.5 ? 'gruen' : n < 3.5 ? 'blau' : n < 4.5 ? 'gelb' : 'rot')
const lowG = (v, t) => { for (let i = 0; i < 5; i++) if (v <= t[i]) return i + 1; return 6 }
const highG = (v, t) => { for (let i = 0; i < 5; i++) if (v >= t[i]) return i + 1; return 6 }
const fmtN = (n) => n.toFixed(1).replace('.', ',')
function liveE() {
  const w = now() - 24 * 3600e3
  return {
    name: 'Laufender Einsatz',
    tours: S.tours.map((t) => { const r = t.ruf, ger = !!(r && r.stufe === 'einsatz'); const done = t.objs.filter((o) => o.st === 'erledigt'); const inFrist = done.filter((o) => { if (!o.nw || !o.frist || !/^\d\d:\d\d$/.test(o.frist)) return true; const d = new Date(o.nw.at), [hh, mm] = o.frist.split(':').map(Number); return d.getHours() * 60 + d.getMinutes() <= hh * 60 + mm || d.getHours() >= 12 }).length; return { id: t.id, st: t.st, fa: t.fa, ger, zu: ger && r.antwort === 'ja', aus: ger && r.antwort === 'nein', rufAt: ger ? r.at : null, ankAt: t.ankAt || null, startAt: t.startAt, endAt: t.endAt, soll: t.objs.length * t.soll, objs: t.objs.length, done: done.length, inFrist, nachOk: t.nachOk || null } }),
    reks: S.rek.map((r) => { const t = T(r.tour); if (!t) return null; const o = t.objs.find((x) => x.id === r.obj); return { st: t.st, obj: o ? o.adr : '', tour: t.id, inTour: !!(t.ruf && t.ruf.stufe === 'einsatz') } }).filter(Boolean),
    dmg: S.schaeden.filter((d) => d.at > w && FZ(d.fz)).map((d) => ({ st: FZ(d.fz).st, typ: 'Schaden', txt: FZ(d.fz).kz + ' · ' + d.teil, tour: d.tour })).concat(S.faelle.filter((c) => c.typ === 'hilfe' && /Unfall/.test(c.note) && T(c.tour)).map((c) => ({ st: T(c.tour).st, typ: 'Unfall', txt: 'Unfall gemeldet', tour: c.tour }))),
    stoer: S.faelle.filter((c) => c.typ !== 'hilfe' && T(c.tour)).map((c) => ({ st: T(c.tour).st, txt: c.note || FTYP[c.typ], tour: c.tour })),
    kf: Object.keys(GEB).map((st) => { const k = S.kf.filter((x) => x.sts[0] === st && x.status === 'befund').pop(); return { st, glatt: k ? (KOBJ[st] || []).filter((o) => /Glatteis|Schnee/.test(k.checks[o] || '')).length : null, von: (KOBJ[st] || []).length } }),
  }
}
function evalE(E, sts) {
  const Z = S.ziele, inS = (o) => sts.includes(o.st), ts = E.tours.filter(inS), ger = ts.filter((t) => t.ger), fin = ger.filter((t) => t.endAt && t.startAt), arr = ger.filter((t) => t.ankAt).map((t) => (t.ankAt - t.rufAt) / MIN).sort((a, b) => a - b)
  const med = arr.length ? arr[Math.floor(arr.length / 2)] : null, over = fin.filter((t) => (t.endAt - t.startAt) / MIN > t.soll * (1 + Z.tol / 100)), pin = fin.length ? (fin.length - over.length) / fin.length * 100 : null
  const done = ger.reduce((a, t) => a + t.done, 0), infr = ger.reduce((a, t) => a + t.inFrist, 0), pfr = done ? infr / done * 100 : null
  const rk = E.reks.filter(inS), rkOut = rk.filter((r) => !r.inTour), rkRate = done ? (rk.length + rkOut.length) / done * 100 : null
  const dm = E.dmg.filter(inS), un = dm.filter((d) => d.typ === 'Unfall'), stoer = E.stoer.filter(inS), sRate = ger.length ? (dm.length + un.length + stoer.length * 0.5) / ger.length * 10 : null
  const K = [
    { k: 'reakt', l: 'Ruf bis Ankunft am Standort', v: med == null ? null : Math.round(med) + ' Min (Median)', z: 'Ziel ≤ ' + Z.reakt + ' Min', n: med == null ? null : lowG(med, [Z.reakt * 0.7, Z.reakt, Z.reakt * 1.2, Z.reakt * 1.5, Z.reakt * 2]), w: 20 },
    { k: 'durch', l: 'Touren in der Soll-Zeit', v: pin == null ? null : `${fin.length - over.length} von ${fin.length} (${Math.round(pin)} %)`, z: 'Soll-Zeit + ' + Z.tol + ' %', n: pin == null ? null : highG(pin, [95, 90, 80, 70, 50]), w: 20 },
    { k: 'frist', l: 'Objekte vor Frist erledigt', v: pfr == null ? null : `${infr} von ${done} (${Math.round(pfr)} %)`, z: 'Ziel ≥ 98 %', n: pfr == null ? null : highG(pfr, [98, 95, 90, 80, 65]), w: 25 },
    { k: 'rek', l: 'Reklamationen', v: rkRate == null ? null : `${rk.length}, davon ${rkOut.length} ohne gefahrene Tour`, z: 'je 100 Objekte, ohne Tour doppelt', n: rkRate == null ? null : lowG(rkRate, [0.5, 1, 2, 3, 5]), w: 20 },
    { k: 'stoer', l: 'Schäden, Unfälle, Störungen', v: sRate == null ? null : `${dm.length - un.length} Schäden · ${un.length} Unfälle · ${stoer.length} Störungen`, z: 'je 10 Touren, Unfall doppelt', n: sRate == null ? null : lowG(sRate, [0.5, 1, 2, 3, 4]), w: 15 }]
  const has = K.filter((x) => x.n != null), note = has.length ? has.reduce((a, x) => a + x.n * x.w, 0) / has.reduce((a, x) => a + x.w, 0) : null
  const worst = has.slice().sort((a, b) => b.n - a.n).filter((x) => x.n >= 3).slice(0, 2)
  return { K, note, worst, ts, ger, fin, over, rk, rkOut, dm, stoer, aus: ger.filter((t) => t.aus), nichtGetankt: ger.filter((t) => t.nachOk && t.nachOk.ok === false), kf: E.kf.filter(inS) }
}
function evalView(sts) {
  const E = liveE(), R = evalE(E, sts), multi = sts.length > 1
  const pillN = (n) => (n == null ? pill(['grau', 'noch offen']) : pill([nCol(n), 'Note ' + n]))
  return `<div class="hero"><div class="k">${esc(E.name)} · ${multi ? 'alle Standorte' : esc(gn(sts[0]))}</div>${R.note == null ? '<h2>Noch keine Bewertung</h2><p>Sobald Touren gerufen und gefahren sind, rechnet die App die Note aus.</p>' : `<div class="grade"><b>${fmtN(R.note)}</b><span>${NOTE[Math.round(R.note)]}</span></div><p>${R.worst.length ? 'Abzug vor allem bei: ' + R.worst.map((x) => esc(x.l) + ' (Note ' + x.n + ')').join(', ') + '.' : 'Alle Kennzahlen im Ziel.'}</p>`}</div>
 <div class="list">${R.K.map((x) => `<div class="kpi"><div><b>${esc(x.l)}</b><span>${x.v == null ? 'noch keine Daten' : esc(x.v)}</span><span class="muted">${esc(x.z)} · Gewicht ${x.w} %</span></div>${pillN(x.n)}</div>`).join('')}</div>
 <div class="card"><b>Einordnung</b><span>${R.ger.length} von ${R.ts.length} Touren gerufen · ${R.aus.length} Ausfälle · ${(() => { const ts = S.tours.filter((t) => sts.includes(t.st)), n = ts.reduce((a, t) => a + t.nl.length + (t.nlOffen ? 1 : 0), 0), m = ts.filter((t) => t.nl.length || t.nlOffen).length; return n ? `${n} Nachladung${n > 1 ? 'en' : ''} (${m} Tour${m > 1 ? 'en' : ''})` : 'keine Nachladung' })()} · Kontrollfahrt: ${R.kf.map((k) => esc(gn(k.st)) + ' ' + (k.glatt == null ? '–' : k.glatt + ' von ' + k.von + ' Punkten glatt')).join(' · ')}</span></div>
 ${multi ? `<div class="scroll"><table class="fc"><thead><tr><th>Standort</th><th class="r">Note</th><th class="r">Ankunft</th><th class="r">Soll-Zeit</th><th class="r">Rekl.</th></tr></thead><tbody>${Object.keys(GEB).map((g) => { const r = evalE(E, [g]); return `<tr><td>${esc(gn(g))}</td><td class="r"><b>${r.note == null ? '–' : fmtN(r.note)}</b></td><td class="r">${r.K[0].v ? r.K[0].v.split(' ')[0] + ' Min' : '–'}</td><td class="r">${r.fin.length ? Math.round((r.fin.length - r.over.length) / r.fin.length * 100) + ' %' : '–'}</td><td class="r">${r.rk.length}${r.rkOut.length ? ' (' + r.rkOut.length + ' außerhalb)' : ''}</td></tr>` }).join('')}</tbody></table></div>` : ''}
 <div><span class="lbl">Für die Nacharbeit</span>
 <details class="more"><summary>Touren über Soll-Zeit (${R.over.length}) ▾</summary>${R.over.length ? R.over.map((t) => `<div class="obj" style="grid-template-columns:minmax(0,1fr) auto"><span><b>${esc(t.id)}</b> · ${esc(nm(t.fa))}</span><span class="muted">${Math.round((t.endAt - t.startAt) / MIN)} statt ${t.soll} Min</span></div>`).join('') : '<p class="muted">Keine.</p>'}</details>
 <details class="more"><summary>Reklamationen außerhalb gefahrener Touren (${R.rkOut.length}) ▾</summary>${R.rkOut.length ? R.rkOut.map((r) => `<div class="obj" style="grid-template-columns:minmax(0,1fr) auto"><span><b>${esc(r.obj)}</b> · ${esc(gn(r.st))}</span><span class="muted">Tour ${esc(r.tour)} nicht gerufen</span></div>`).join('') + '<p class="muted">Hinweis: Hier war Glätte, obwohl kein Einsatz lief. Einsatzentscheidung prüfen.</p>' : '<p class="muted">Keine.</p>'}</details>
 <details class="more"><summary>Schäden, Unfälle, Störungen (${R.dm.length + R.stoer.length}) ▾</summary>${R.dm.concat(R.stoer.map((x) => ({ ...x, typ: 'Störung' }))).map((d) => `<div class="obj" style="grid-template-columns:minmax(0,1fr) auto"><span><b>${esc(d.typ)}</b> · ${esc(d.txt)}</span><span class="muted">Tour ${esc(d.tour || '–')}</span></div>`).join('') || '<p class="muted">Keine.</p>'}</details>
 <details class="more"><summary>Ausfälle und Nachbereitung (${R.aus.length + R.nichtGetankt.length}) ▾</summary>${R.aus.map((t) => `<div class="obj" style="grid-template-columns:minmax(0,1fr) auto"><span><b>${esc(t.id)}</b> · ${esc(nm(t.fa))}</span><span class="muted">nicht verfügbar</span></div>`).join('')}${R.nichtGetankt.map((t) => `<div class="obj" style="grid-template-columns:minmax(0,1fr) auto"><span><b>${esc(t.id)}</b> · nicht getankt oder beladen</span><span class="muted">${esc(t.nachOk.grund || '')}</span></div>`).join('') || '<p class="muted">Keine.</p>'}</details></div>
 <details class="more"><summary>So wird die Note berechnet ▾</summary><p class="muted">Jede Kennzahl bekommt eine Schulnote von 1 bis 6, die Gesamtnote ist der gewichtete Durchschnitt. Ruf bis Ankunft: Note 1 bis 70 % des Ziels, 2 bis zum Ziel, 3 bis 120 %, 4 bis 150 %, 5 bis 200 %. Soll-Zeit: 1 ab 95 %, 2 ab 90 %, 3 ab 80 %, 4 ab 70 %, 5 ab 50 %. Fristen: 1 ab 98 %, 2 ab 95 %, 3 ab 90 %, 4 ab 80 %, 5 ab 65 %. Reklamationen je 100 Objekte (außerhalb gefahrener Touren doppelt): 1 bis 0,5, 2 bis 1, 3 bis 2, 4 bis 3, 5 bis 5. Schäden je 10 Touren (Unfall doppelt, Störung halb): 1 bis 0,5, 2 bis 1, 3 bis 2, 4 bis 3, 5 bis 4. Kennzahlen ohne Daten zählen nicht mit.</p>${S.role === 'el' ? '<button class="btn sm" data-act="ziele">Zielwerte ändern</button>' : ''}</details>`
}

// ---------- Render ----------
let dirty = false
const sheetOpen = () => $('#sheet').classList.contains('on') || $('#pop').classList.contains('on')
function softRender() { if (!S) return; if (DRAG || sheetOpen()) { dirty = true; return } render() }
function render() {
  if (!S) return
  persist()
  dirty = false
  const id = meId(), p = P[id] || { n: ME.name, r: S.role }
  $('#whoName').textContent = p.n
  $('#whoRole').textContent = (ROLE[S.role] || S.role) + (p.g ? ' · Standort ' + gn(p.g) + (GEB[p.g] && GEB[p.g].r ? ' (' + GEB[p.g].r + ')' : '') : p.mob ? ' · unterwegs, alle Standorte' : '') + (ME.rolle === 'admin' && id !== ME.id ? ' · Ansicht als Admin' : '')
  $('#roleShort').textContent = ROLE[S.role] || 'Menü'
  schneemannRolle()
  $('#clock').textContent = hm(now())
  let v
  if (S.role === 'gl') v = viewGL(); else if (S.role === 'el') v = viewEL(); else if (S.role === 'kf') v = viewKF(); else if (S.role === 'fa') v = viewFA(); else if (S.role === 'ez') v = viewEZ(); else if (S.role === 'ws') v = viewWS(); else if (S.role === 'ceo') v = viewCEO()
  else v = `<div class="empty">Deine Rolle „${esc(ME.rolle)}“ arbeitet im Backoffice.</div><a class="btn o big" style="display:grid;place-items:center;text-decoration:none" href="backoffice.html">Backoffice öffnen</a>`
  $('#main').innerHTML = reactBanner() + v
  bilderLaden($('#main'))
  const dk = $('#dock'); const at = S.role === 'fa' && myTours().find((t) => t.phase === 'aktiv')
  if (at) { dk.hidden = false; dk.innerHTML = `<div class="in"><button class="btn" data-act="karte" data-arg="${esc(at.id)}">Route und Navi</button><button class="btn r" data-act="hilfe" data-arg="${esc(at.id)}">Soforthilfe</button></div>` } else { dk.hidden = true; dk.innerHTML = '' }
  showPop()
}
// Was die Rolle jetzt tun muss: [Farbe, Text, Aktion, Sprachschritt für Schneemann]
function reactItems() {
  const b = []
  if (S.role === 'gl') {
    const g = myGeb(), sc = (t) => t && t.g === g
    S.vors.filter((v) => v.st === g && v.status === 'ja').forEach((v) => b.push(['rot', `${nm(v.antwort.by)} ${v.src === 'gl' ? 'empfiehlt' : 'stimmt zu'}: ${v.tours.join(', ')} · jetzt ausrufen`, 'top:', 'ausrufen:' + v.id]))
    S.vors.filter((v) => v.st === g && v.status === 'offen' && now() - v.at >= 10 * MIN).forEach((v) => b.push(['rot', `Keine Antwort der Gebietsleitung seit ${Math.floor((now() - v.at) / MIN)} Min · eigenmächtig ausrufen möglich`, 'top:', 'eigen:' + v.id]))
    S.tours.filter((t) => sc(t) && noAnswer(t)).forEach((t) => b.push(['rot', `Keine Antwort von ${nm(t.fa)} auf ${t.id} · bitte anrufen`, 'tour:' + t.id, 'keineAntwort:' + t.id + '|' + t.fa]))
    S.tours.filter((t) => sc(t) && t.kein && t.phase !== 'fertig').forEach((t) => b.push(['rot', `${t.id}: Fahrzeug gesperrt · Ersatz zuweisen`, 'tour:' + t.id, 'ersatz:' + t.id]))
    S.tours.filter((t) => sc(t) && t.ruf && t.ruf.antwort === 'nein' && t.phase === 'ruhe').forEach((t) => b.push(['rot', `${nm(t.fa)} nicht verfügbar für ${t.id} · neu besetzen`, 'tour:' + t.id, 'neu:' + t.id]))
    S.faelle.filter((c) => c.status === 'offen' && c.typ === 'hilfe' && sc(T(c.tour))).forEach((c) => b.push(['rot', `Soforthilfe von ${nm(c.by)} · Tour ${c.tour}${c.note ? ' · ' + c.note : ''}`, 'tour:' + c.tour, 'anrufen:' + c.by]))
    S.schaeden.filter((d) => FZ(d.fz) && FZ(d.fz).st === g && d.status === 'neu').forEach((d) => { const sla = (!d.fahrbereit || d.dring === 'sofort') ? 5 : 15, o = now() - d.at > sla * MIN; b.push([o ? 'rot' : 'info', o ? `${nm(d.team)} antwortet nicht seit ${Math.floor((now() - d.at) / MIN)} Min · ${FZ(d.fz).kz}, Tour ${d.tour}` : `Schaden gemeldet: ${FZ(d.fz).kz} · ${d.teil}${d.fahrbereit ? '' : ' · nicht fahrbereit'} · ${nm(d.team)} informiert`, 'tour:' + d.tour, o ? 'anrufen:' + d.team : '']) })
    S.faelle.filter((c) => c.status === 'offen' && c.typ !== 'hilfe' && sc(T(c.tour)) && now() - c.at > 5 * MIN).forEach((c) => b.push(['rot', `Zentrale antwortet nicht seit ${Math.floor((now() - c.at) / MIN)} Min · ${(c.note || FTYP[c.typ]).split(':')[0]}, Tour ${c.tour}`, 'tour:' + c.tour, 'anrufen:' + EZID()]))
    S.tours.filter((t) => sc(t) && t.nachOk && t.nachOk.ok === false && now() - t.endAt < 120 * MIN).forEach((t) => b.push(['info', `${t.id}: nicht getankt oder beladen · ${t.nachOk.grund}`, 'tour:' + t.id]))
    S.kf.filter((k) => k.status === 'befund' && !(k.seen && k.seen.gl) && k.sts[0] === g).forEach((k) => b.push(['info', `Neuer Befund von ${nm(k.kf)}: ${k.befund.emp.length} Touren empfohlen`, 'kfView:' + k.id, 'glBefund:' + k.id]))
  }
  if (S.role === 'el') {
    S.vors.filter((v) => v.status === 'offen').forEach((v) => b.push(['rot', `Entscheidung nötig: ${gn(v.st)} fragt Einsatz an (${v.tours.join(', ')})`, 'frei:' + v.id, 'frei:' + v.id]))
    S.rek.filter((r) => r.status === 'entscheidung').forEach((r) => b.push(['rot', 'Reklamation ohne passenden Fahrer · entscheiden', 'rekAssign:' + r.id, 'rekFa:' + r.id]))
    S.vors.filter((v) => v.status === 'eigen' && now() - v.eigenAt < 60 * MIN).forEach((v) => b.push(['info', `${gn(v.st)}: eigenmächtig ausgerufen von ${first(v.by)}`, 'stView:' + v.st]))
    S.kf.filter((k) => k.status === 'befund' && !(k.seen && k.seen.el)).forEach((k) => b.push(['info', `Befund ${gn(k.sts[0])}: ${k.befund.emp.length} Touren empfohlen`, 'kfView:' + k.id, 'elBefund:' + k.id]))
    S.faelle.filter((c) => c.status === 'offen' && c.typ === 'hilfe').forEach((c) => b.push(['info', `Soforthilfe ${nm(c.by)} · Tour ${c.tour}${c.note ? ' · ' + c.note : ''}`, 'tour:' + c.tour, 'anrufen:' + c.by]))
  }
  // Fahrer kommt zum Nachladen zurück: jemand muss am Streuplatz sein
  if (S.role === 'gl') S.tours.filter((t) => t.g === myGeb() && t.nlOffen && !t.nlOffen.bereit).forEach((t) => b.push(['rot', `${t.id}: Streugut leer, ${nm(t.fa)} kommt zum Nachladen · Streuplatz besetzen`, 'nlBereit:' + t.id, 'nlBereit:' + t.id]))
  if (S.role === 'el') S.tours.filter((t) => t.nlOffen && !t.nlOffen.bereit).forEach((t) => b.push(['info', `${gn(t.g)}: ${t.id} kommt zum Nachladen zurück`, 'tour:' + t.id]))
  // Erneute Reklamation nach Hinweis: Gespräch über die Arbeitsweise
  if (S.role === 'gl' || S.role === 'el') S.rek.filter((r) => r.gespraech && r.gespraech.status === 'offen' && T(r.tour) && (S.role === 'el' || T(r.tour).g === myGeb())).forEach((r) => b.push(['rot', `Gespräch nötig: ${nm(r.gespraech.fa)} · erneute Reklamation ${(T(r.tour).objs.find((o) => o.id === r.obj) || {}).adr || ''}`, 'gespraech:' + r.id, 'gespraech:' + r.id]))
  if (S.role === 'gl') S.okon.filter((k) => k.status === 'offen' && T(k.tour) && T(k.tour).g === myGeb()).forEach((k) => b.push(['info', `Nacharbeit läuft: ${k.tour} zurück zu ${okObj(k).adr}`, 'tour:' + k.tour]))
  if (S.role === 'kf') {
    S.okon.filter((k) => k.kf === S.kfp && k.status === 'bearbeitet').forEach((k) => b.push(['rot', `Nacharbeit erledigt: ${okObj(k).adr} (${k.tour}) · prüfen und freigeben`, 'top:']))
    const pr = prioRoute(S.kfp); if (pr.due && now() >= pr.due && pr.offen.length && !S.okon.some((k) => k.kf === S.kfp)) b.push(['rot', `Touren seit ${ago(pr.t0).replace('vor ', '')} draußen · Kontrollroute jetzt abfahren`, 'top:'])
  }
  if (S.role === 'ws') S.schaeden.filter((d) => d.team === S.wsp && d.status === 'neu' && FZ(d.fz)).forEach((d) => b.push(['rot', 'Neue Schadensmeldung ' + FZ(d.fz).kz, 'fzView:' + d.fz]))
  return b
}
function reactBanner() {
  let b = reactItems()
  if (!b.length) return ''
  let more = ''; if (b.length > 2) { more = `<button class="btn sm" data-act="allB">${UI.allB ? 'Weniger anzeigen' : '+ ' + (b.length - 2) + ' weitere anzeigen'}</button>`; if (!UI.allB) b = b.slice(0, 2) }
  return b.map(([c, t, a]) => { const [act, arg] = a.split(':'); return `<button class="react${c === 'info' ? ' info' : ''}" data-act="${act}" data-arg="${esc(arg)}"><span class="dot"></span><span>${c === 'info' ? '' : 'Jetzt reagieren: '}${esc(t)}</span></button>` }).join('') + more
}
const UI = { allB: false, rufCfg: null }

// ---------- Sheets und Pop-ups ----------
function sheet(title, body, foot) { $('#toast').classList.remove('on'); $('#sheet').innerHTML = `<div class="shd"><h2 id="shTitle">${esc(title)}</h2><button class="x" data-act="close" aria-label="Schließen">✕</button></div><div class="sbd">${body}</div>${foot ? `<div class="sft">${foot}</div>` : ''}`; $('#sheet').classList.add('on'); $('#veil').classList.add('on'); bilderLaden($('#sheet')); setTimeout(() => { const f = $('#sheet .sbd input,#sheet .sbd button,#sheet .x'); if (f) f.focus() }, 50) }
function closeSheet() { $('#sheet').classList.remove('on'); $('#veil').classList.remove('on'); if (dirty) render() }
let popShown = null
function pendingPop() {
  if (S.role === 'fa') { const r = S.rek.find((x) => x.status === 'beim Fahrer' && x.fa === S.fa && !x.antwort); if (r) return { k: 'rek', id: r.id }; const m = S.msgs.find((x) => x.to === S.fa && !x.seen); if (m) return { k: 'msg', id: m.id } }
  if (S.role === 'ws') { S.schaeden.forEach((x) => { if (x.status === 'wartet' && now() > x.busyUntil) x.status = 'neu' }); const d = S.schaeden.find((x) => x.team === S.wsp && x.status === 'neu' && FZ(x.fz)); if (d) return { k: 'sch', id: d.id } }
  return null
}
function showPop() {
  const p = pendingPop(); if (!p) { $('#pop').classList.remove('on'); $('#popveil').classList.remove('on'); popShown = null; return }
  const key = p.k + p.id; if (popShown === key) return; popShown = key; let h = ''
  if (p.k === 'rek') { const r = S.rek.find((x) => x.id === p.id), t = T(r.tour), o = t ? t.objs.find((x) => x.id === r.obj) : null; h = `<div class="k">Reklamation · ${hm(r.at)}</div><h2>${esc(o ? o.adr : '')}</h2><p>${esc(r.text)}</p><p class="muted">Du hast das Objekt auf Tour ${esc(r.tour)} bearbeitet. Kannst du zurückfahren?</p><div class="sugg"><button class="btn o" data-act="rekAns" data-arg="${r.id}|ja">Ja, ich fahre zurück</button><button class="btn" data-act="rekAns" data-arg="${r.id}|nein">Nein, geht gerade nicht</button></div>` }
  if (p.k === 'msg') { const m = S.msgs.find((x) => x.id === p.id); h = `<div class="k">${esc(m.from)} · ${hm(m.at)}</div><h2>${esc(m.title)}</h2><p>${esc(m.text)}</p><button class="btn o big" data-act="msgOk" data-arg="${m.id}">Verstanden</button>` }
  if (p.k === 'sch') {
    const d = S.schaeden.find((x) => x.id === p.id), f = FZ(d.fz), mob = P[S.wsp] && P[S.wsp].mob, home = WSOF[f.st], mobT = MOBID()
    const opts = mob ? [['Unterwegs, ca. ' + (d.eta || 30) + ' Minuten'], ['Ruf mich an']].concat(home && home !== NONE && home !== S.wsp ? [['An ' + nm(home) + ' weitergeben', 'fwd:' + home]] : []) : [['Komme sofort'], ['Gerade in Reparatur, melde mich in 15 Min', 'busy'], ['Nach dem Einsatz'], ['Ruf mich an']].concat(mobT && mobT !== S.wsp ? [['An mobiles Team weitergeben', 'fwd:' + mobT]] : [])
    h = `<div class="k">Schaden · ${esc(DR[d.dring] || '')} · ${ago(d.at)}</div><h2>${esc(f.kz)} · ${esc(d.teil)}</h2>${d.foto ? `<img class="thumb" ${fsrc(d.foto, 'Foto vom Schaden')}>` : ''}<p>${esc(d.text)}</p><p><b>${d.fahrbereit ? 'Noch fahrbereit' : 'Nicht fahrbereit · Fahrzeug ist gesperrt'}</b> · ${esc(nm(d.by))}, Tour ${esc(d.tour || '–')}, Heimatstandort ${esc(gn(f.st))}${d.gps ? ' · GPS ' + esc(d.gps) : ''}</p><p class="muted">Zu dir, weil: ${esc(d.reason || '')}${etaTxt(d)}</p><div class="sugg">${opts.map(([l, v], i) => `<button class="btn${i === 0 ? ' o' : ''}" data-act="schAns" data-arg="${esc(d.id + '|' + (v || l))}">${esc(l)}</button>`).join('')}</div>${telBtn(d.by, 'sm')}`
  }
  $('#pop').innerHTML = h; $('#pop').classList.add('on'); $('#popveil').classList.add('on'); bilderLaden($('#pop')); setTimeout(() => { const b = $('#pop .btn'); if (b) b.focus() }, 50)
}
function toast(t, lab, act, arg, bad) { const e = $('#toast'); if (act === 'pick') lab = null; e.innerHTML = `<span>${esc(t)}</span>` + (lab ? `<button class="tact" data-act="${act}" data-arg="${esc(arg)}">${esc(lab)}</button>` : ''); e.classList.toggle('bad', !!bad); e.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => e.classList.remove('on'), lab ? 6500 : bad ? 6000 : 2600) }

// ---------- Fotos und Unterschrift ----------
let curFoto = null, fotoBusy = false, sigDone = false, einPrev = null, nwGps = null
const fotoInput = () => { curFoto = null; fotoBusy = false; return `<label class="btn" style="display:grid;place-items:center">Foto aufnehmen<input type="file" accept="image/*" capture="environment" id="fotoIn" hidden></label><img id="fotoPrev" class="thumb" alt="Vorschau" hidden><p class="upl" id="fotoSt"></p>` }
function bindFoto() {
  $('#fotoIn').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return
    const st = $('#fotoSt'), pv = $('#fotoPrev'); curFoto = null; fotoBusy = true
    pv.src = URL.createObjectURL(f); pv.hidden = false; st.className = 'upl'; st.textContent = 'Foto wird hochgeladen …'
    try { const blob = await fotoVerkleinern(f); curFoto = await hochladen(blob, 'foto'); if ($('#fotoSt') === st) { st.textContent = 'Foto gespeichert ✓'; const er = $('#err'); if (er) er.textContent = '' } }
    catch (x) { if ($('#fotoSt') === st) { st.className = 'upl bad'; st.textContent = 'Foto konnte nicht hochgeladen werden. Netz prüfen und Foto erneut aufnehmen.' } }
    finally { fotoBusy = false }
  }
}
function fotoCheck() { if (fotoBusy) { $('#err').textContent = 'Das Foto wird noch hochgeladen, einen Moment.'; return false } return true }
function bindSig() { sigDone = false; const c = $('#sig'), x = c.getContext('2d'); x.lineWidth = 3; x.lineCap = 'round'; x.strokeStyle = '#111827'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); let dn = false; const pos = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height] }
  c.onpointerdown = (e) => { dn = true; c.setPointerCapture(e.pointerId); x.beginPath(); x.moveTo(...pos(e)) }; c.onpointermove = (e) => { if (!dn) return; x.lineTo(...pos(e)); x.stroke(); sigDone = true }; c.onpointerup = () => (dn = false) }
document.addEventListener('change', async (e) => {
  const el = e.target; if (!el.dataset || !el.dataset.kffoto) return
  const i = el.dataset.kffoto.indexOf('|'), id = el.dataset.kffoto.slice(0, i), o = el.dataset.kffoto.slice(i + 1), f = el.files[0]; if (!f) return
  const st = $('#kfUpl'); if (st) { st.className = 'upl'; st.textContent = 'Foto wird hochgeladen …' }
  try {
    const [path, pos] = await Promise.all([fotoVerkleinern(f).then((b) => hochladen(b, 'kontrolle')), gps()])
    lastGps = pos
    const k = S.kf.find((x) => x.id === id); if (!k) return
    k.fotos = k.fotos || {}; k.fotos[o] = { foto: path, at: now(), gps: pos }; if (k.checks[o]) k.edit = null; render()
  } catch (x) { const s2 = $('#kfUpl'); if (s2) { s2.className = 'upl bad'; s2.textContent = 'Foto konnte nicht hochgeladen werden. Netz prüfen und erneut versuchen.' } }
})

// ---------- Sprache ----------
// Die Sprache wird an der Person gespeichert (gilt dann auf jedem Gerät) und auf dem Gerät gemerkt.
function spracheSpeichern(id) {
  if (ME) ME.sprache = id
  sb.rpc('sprache_setzen', { s: id }).then(({ error }) => { if (error) console.warn('Sprache nicht gespeichert:', error.message) }, () => {})
}
function spracheKnopf() { const e = $('#langShort'); if (e) e.textContent = spracheInfo().kurz }
bildschirmUebersetzen()
spracheKnopf()
beiSprachwechsel(spracheKnopf)

// ---------- Aktionen ----------
const A = {
  close: () => closeSheet(),
  menu() {
    const roles = ME.rolle === 'admin' ? [['el', 'Gebietsleitung', Object.keys(P).filter((k) => P[k].r === 'el').map((k) => [k, nm(k)])], ['gl', 'Einsatzleiter am Standort', Object.keys(GEB).map((g) => [ELOF[g], nm(ELOF[g]) + ' · ' + gn(g)]).filter(([k]) => k !== NONE)], ['kf', 'Kontrollfahrer', Object.keys(GEB).map((g) => [KFOF[g], nm(KFOF[g]) + ' · ' + gn(g)]).filter(([k]) => k !== NONE)], ['fa', 'Fahrer', S.tours.filter((t) => t.fa !== NONE).map((t) => [t.fa, nm(t.fa) + ' · ' + t.id + ' · ' + gn(t.g)])], ['ez', 'Einsatzzentrale', Object.keys(P).filter((k) => P[k].r === 'ez').map((k) => [k, nm(k)])], ['ws', 'Werkstatt', Object.keys(P).filter((k) => P[k].r === 'ws').map((k) => [k, nm(k)])], ['ceo', 'Geschäftsführung (nur Information)', (() => { const c = Object.keys(P).filter((k) => P[k].r === 'ceo').map((k) => [k, nm(k)]); return c.length ? c : [[ME.id, 'Gesamtlage ansehen']] })()]] : []
    sheet('Menü', `<div class="card"><b>${esc(ME.name)}</b><span class="muted">${esc(ROLE[RC[ME.rolle]] || ME.rolle)}${ME.standort ? ' · ' + esc(gn(ME.standort)) : ''} · angemeldet mit ${esc(ME.tel || '')}</span></div>`
      + (roles.length ? `<div><span class="lbl">Ansicht als (nur für Administratoren, zum Testen)</span>${roles.map(([r, l, ps]) => ps.length ? `<div style="margin-bottom:12px"><span class="lbl">${l}</span><div class="list">${ps.map(([id, t]) => `<button class="rcard${meId() === id && S.role === r ? ' on' : ''}" data-act="pick" data-arg="${r}|${id}"><b>${esc(t)}</b><span>›</span></button>`).join('')}</div></div>` : '').join('')}</div>` : '')
      + `<div><span class="lbl">Sprache</span><div class="chips" translate="no">${SPRACHEN.map((l) => `<button type="button" class="chip${l.id === sprache() ? ' on' : ''}" data-act="spracheWahl" data-arg="${l.id}" lang="${l.id}">${esc(l.name)}</button>`).join('')}</div></div>`
      + `<div><span class="lbl">Bestätigen durch</span><div class="chips">${chip('conf', 'slide', 'Schieben', U.confirm === 'slide')}${chip('conf', 'tap', 'Tippen', U.confirm === 'tap')}</div></div>`
      + (['admin', 'tourenplanung', 'gebietsleitung'].includes(ME.rolle) ? `<a class="btn" style="display:grid;place-items:center;text-decoration:none" href="backoffice.html">Backoffice öffnen</a>` : '')
      + `<button class="btn" data-act="logout">Abmelden</button><p class="muted">Beta-Version · Fragen und Fehler bitte direkt an die Verwaltung.</p>`)
  },
  logout() { abmelden() },
  sprache() {
    sheet('Sprache', `<div class="list langlist">${SPRACHEN.map((l) => `<button class="rcard${l.id === sprache() ? ' on' : ''}" data-act="spracheWahl" data-arg="${l.id}" translate="no" lang="${l.id}" dir="${l.rtl ? 'rtl' : 'ltr'}"><b>${esc(l.name)}</b><span>${l.id === sprache() ? '✓' : ''}</span></button>`).join('')}</div><p class="muted">Gilt für dich auf jedem Gerät. Die Sprache gilt auch für Schneemann.</p>`)
  },
  spracheWahl(id) { closeSheet(); if (id === sprache()) return; spracheSetzen(id); spracheSpeichern(id); render(); toast('Sprache gewählt') },
  pick(a) { if (ME.rolle !== 'admin') return; const [r, id] = a.split('|'); S.role = r; if (r === 'gl') S.gl = id; if (r === 'kf') S.kfp = id; if (r === 'fa') S.fa = id; if (r === 'ws') S.wsp = id; if (r === 'el') { S.elp = id; U.elTab = 'lage' } if (r === 'ez') S.ezp = id; if (r === 'ceo') S.ceop = id; U.role = r; U.sel = { gl: S.gl, kfp: S.kfp, fa: S.fa, wsp: S.wsp, elp: S.elp, ezp: S.ezp, ceop: S.ceop }; saveU(); closeSheet(); popShown = null; render(); window.scrollTo(0, 0) },
  elTab(a) { U.elTab = a; saveU(); render() },
  verlauf() { sheet('Verlauf', `<div class="hist">${S.log.map((l) => `<div>${esc(l.text)}<small>${new Date(l.at).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })} ${hm(l.at)}</small></div>`).join('')}</div><p class="muted">Der vollständige Verlauf steht im Backoffice unter Protokoll.</p>`) },
  abschluss() { sheet('Einsatz abschließen', `<p>Alle Rufe, Kontrollfahrten, Anfragen, Reklamationen und Meldungen dieses Einsatzes werden gesichert und für den nächsten Einsatz zurückgesetzt.</p><p class="muted">Nachweise mit Fotos, Schäden, Fahrzeugstatus und das Protokoll bleiben erhalten.</p><div><label class="lbl" for="abName">Bezeichnung</label><input type="text" id="abName" value="Einsatz ${new Date().toLocaleDateString('de-DE')}"></div><p class="err" id="err"></p>`, slider('abschlussOk', '', 'Einsatz abschließen', true)) },
  async abschlussOk() { const n = $('#abName').value.trim(); const { error } = await sb.rpc('einsatz_abschliessen', { einsatz_name: n }); if (error) { $('#err').textContent = error.message; render2slide(); return } closeSheet(); await neuLaden(); toast('Einsatz abgeschlossen und gesichert') },
  // Kontrollfahrt
  kfReq() {
    const mine = S.role === 'gl' ? [myGeb()] : Object.keys(GEB)
    sheet('Kontrollfahrt anfragen', `${S.role === 'el' ? `<div><span class="lbl">Umfang</span><div class="chips">${chip('scope', 'einzeln', 'Einzeln', false)}${chip('scope', 'standort', 'Je Standort', false)}${chip('scope', 'uebergreifend', 'Alle Standorte', true)}</div></div>` : ''}<div><span class="lbl">${S.role === 'el' ? 'Standorte' : 'Standort'}</span><div class="chips">${mine.map((s) => `<button type="button" class="chip on" data-chip="sts" data-multi="1" data-val="${s}" aria-pressed="true">${esc(gn(s))}</button>`).join('')}</div></div><div><label class="lbl" for="kfZeit">Start der Kontrollfahrt</label><input type="time" id="kfZeit" value="${hm(now())}"></div><p class="muted">Jeder Standort hat seinen Kontrollfahrer mit festen Kontrollpunkten. Den Befund sehen Einsatzleiter und Gebietsleitung.</p>`, `<button class="btn o big" data-act="kfSend">Anfrage senden</button>`)
  },
  kfSend() {
    const sh = $('#sheet'), scope = chipsVal(sh, 'scope') || 'einzeln'; let sts = [...sh.querySelectorAll('[data-chip="sts"].on')].map((c) => c.dataset.val)
    if (!sts.length) sts = S.role === 'gl' ? [myGeb()] : Object.keys(GEB); if (scope === 'einzeln') sts = [sts[0]]; const zeit = $('#kfZeit').value || hm(now())
    const reqs = sts.map((s) => ({ id: uid('k'), by: meId(), scope, sts: [s], kf: KFOF[s], zeit, at: now(), status: 'angefragt', checks: {}, fotos: {}, befund: null, seen: { gl: false, el: false } })); S.kf.push(...reqs)
    log(`${nm(meId())} fragt Kontrollfahrt an: ${sts.map((s) => gn(s)).join(', ')}, Start ${zeit}`); closeSheet(); render(); toast('Angefragt bei ' + reqs.map((q) => nm(q.kf)).join(', '))
  },
  kfOk(id) { const k = S.kf.find((x) => x.id === id); k.status = 'bestaetigt'; log(`${nm(k.kf)} bestätigt Kontrollfahrt`); render() },
  kfCheck(a) { const [id, o, b] = a.split('|'); const k = S.kf.find((x) => x.id === id); k.checks[o] = b; if (k.fotos && k.fotos[o]) k.edit = null; else toast('Noch das Foto für diesen Punkt'); render() },
  kfBefund(id) {
    const k = S.kf.find((x) => x.id === id); const pts = kfPts(k); if (pts.some((o) => !k.checks[o] || !(k.fotos && k.fotos[o]))) { toast('Bitte zu jedem Kontrollpunkt Foto und Belag erfassen'); return }
    const worst = BELAG[Math.max(...pts.map((o) => BELAG.indexOf(k.checks[o])))]; const ts = S.tours.filter((t) => k.sts.includes(t.st))
    sheet('Befund senden', `<div><span class="lbl">Gesamtbefund</span><div class="chips">${BELAG.map((b) => chip('bel', b, b, b === worst)).join('')}</div></div><div><span class="lbl">Diese Touren sollten raus</span><div class="list">${ts.map((t) => `<label class="check"><input type="checkbox" value="${esc(t.id)}" ${worst !== 'Trocken' && worst !== 'Nass' ? 'checked' : ''}> ${esc(t.id)} · ${esc(gn(t.st))} · ${esc(t.art)}</label>`).join('')}</div></div><div><label class="lbl" for="bNote">Notiz</label><textarea id="bNote" placeholder="z. B. Brücken glatt, Gehwege noch trocken"></textarea></div><p class="muted">Eine Empfehlung ruft noch keinen Fahrer. Das entscheiden Einsatzleiter und Gebietsleitung.</p>`, `<button class="btn o big" data-act="kfBefundSend" data-arg="${id}">Befund senden</button>`)
  },
  kfBefundSend(id) {
    const k = S.kf.find((x) => x.id === id), sh = $('#sheet'); const emp = [...sh.querySelectorAll('.check input:checked')].map((i) => i.value)
    k.befund = { belag: chipsVal(sh, 'bel') || 'Glatteis', note: $('#bNote').value.trim(), emp, at: now() }; k.status = 'befund'; k.seen = { gl: false, el: false }; emp.forEach((t) => { if (!T(t).ruf) T(t).emp = k.id })
    log(`Befund ${nm(k.kf)}: ${k.befund.belag}, ${emp.length} Touren empfohlen (${emp.join(', ') || 'keine'})`); closeSheet(); render(); toast('Befund an Einsatzleiter und Gebietsleitung')
  },
  kfView(id) {
    const k = S.kf.find((x) => x.id === id); if (!k) return; if (k.status === 'befund' && (S.role === 'gl' || S.role === 'el')) k.seen = { ...k.seen, [S.role]: true }; const pts = kfPts(k), F = k.fotos || {}, st = k.sts[0]
    sheet('Kontrollfahrt ' + gn(st), `<div class="card"><b>${esc(nm(k.kf))} · Start ${esc(k.zeit)} Uhr</b><span class="muted">Angefragt von ${esc(nm(k.by))} um ${hm(k.at)} · ${kfDone(k)} von ${pts.length} Punkten mit Foto</span></div>${k.befund ? `<div class="card"><h3>Befund: ${esc(k.befund.belag)}</h3>${k.befund.note ? `<span>${esc(k.befund.note)}</span>` : ''}<span>Empfohlen: ${esc(k.befund.emp.join(', ') || 'keine Tour')}</span></div>` : ''}<div>${pts.map((o) => `<div class="kprow">${F[o] ? `<img ${fsrc(F[o].foto, 'Kontrollfoto ' + o)}>` : '<span class="ph"></span>'}<div><b>${esc(o)}</b><div class="muted">${esc(k.checks[o] || 'offen')}${F[o] ? ' · ' + hm(F[o].at) + ' · GPS ' + esc(F[o].gps) : ''}${KK[o] ? ' · Kunde ' + esc(KK[o]) : ''}</div></div></div>`).join('')}</div>`,
      k.befund ? `<div class="btns"><button class="btn" data-act="kfDoc" data-arg="${k.id}">Kontrollnachweis</button>${S.role === 'gl' && k.befund.emp.length ? `<button class="btn o" data-act="ruf" data-arg="${esc(k.befund.emp.filter((t) => T(t) && canRuf(T(t)) && !rufBlocked(T(t))).join(','))}">Einsatz vorbereiten</button>` : ''}${S.role === 'el' ? `<button class="btn o" data-act="empf" data-arg="${st}">Einsatz empfehlen</button>` : ''}</div>` : ''); persist()
  },
  kfDoc(id) {
    const k = S.kf.find((x) => x.id === id), pts = kfPts(k), F = k.fotos || {}, st = k.sts[0], sent = k.sent || {}; const ats = pts.map((o) => F[o] && F[o].at).filter(Boolean)
    const row = (o) => `<div class="kprow">${F[o] ? `<img ${fsrc(F[o].foto, 'Kontrollfoto ' + o)}>` : '<span class="ph"></span>'}<div><b>${esc(o)}</b><div class="muted">${esc(k.checks[o] || '–')}${F[o] ? ' · ' + hm(F[o].at) + ' Uhr · GPS ' + esc(F[o].gps) : ''}</div></div></div>`
    const kunden = [...new Set(pts.filter((o) => KK[o]).map((o) => KK[o]))]
    sheet('Kontrollnachweis', `<div class="card"><h3>Kontrollfahrt ${esc(gn(st))}</h3><span>${new Date(k.at).toLocaleDateString('de-DE')} · ${ats.length ? hm(Math.min(...ats)) + ' bis ' + hm(Math.max(...ats)) + ' Uhr' : ''} · ${esc(nm(k.kf))}</span><span>Befund: ${esc(k.befund ? k.befund.belag : '–')} · Foto, Uhrzeit und GPS je Punkt</span></div><div><span class="lbl">Für Kunden mit gebuchter Kontrolle</span>${kunden.length ? kunden.map((c) => `<div class="card" style="margin-bottom:10px"><b>${esc(c)}</b>${pts.filter((o) => KK[o] === c).map(row).join('')}${sent[c] ? `<span class="muted">Als versendet markiert um ${hm(sent[c])}</span>` : `<button class="btn o" data-act="kfSendK" data-arg="${esc(k.id + '|' + c)}">Als an Kunde versendet markieren</button>`}</div>`).join('') : '<div class="empty">Kein Kunde mit gebuchter Kontrolle an dieser Route.</div>'}</div><details class="more"><summary>Alle ${pts.length} Punkte (intern) ▾</summary>${pts.map(row).join('')}</details>`, `<button class="btn" data-act="kfCopy" data-arg="${k.id}">Als Text kopieren</button>`)
  },
  kfSendK(a) { const i = a.indexOf('|'), k = S.kf.find((x) => x.id === a.slice(0, i)), c = a.slice(i + 1); k.sent = { ...(k.sent || {}), [c]: now() }; log(`Kontrollnachweis ${gn(k.sts[0])} an ${c} als versendet markiert`); persist(); A.kfDoc(k.id); toast('Vermerkt. Der automatische Versand an Kunden folgt später.') },
  kfCopy(id) { const k = S.kf.find((x) => x.id === id), F = k.fotos || {}; const txt = `Kontrollnachweis ${gn(k.sts[0])}, ${new Date(k.at).toLocaleDateString('de-DE')}, ${nm(k.kf)}\n` + kfPts(k).map((o) => `${o}: ${k.checks[o] || '-'}${F[o] ? ', ' + hm(F[o].at) + ' Uhr, GPS ' + F[o].gps : ''}`).join('\n'); try { navigator.clipboard.writeText(txt).then(() => toast('Nachweis als Text kopiert'), () => toast('Kopieren nicht möglich')) } catch (e) { toast('Kopieren nicht möglich') } },
  ein(v) { const g = myGeb(); einPrev = [g, S.ein[g]]; S.ein[g] = { stufe: v, note: (S.ein[g] && S.ein[g].note) || '', at: now(), by: meId() }; log(`${nm(meId())}: Einschätzung ${gn(g)} „${v}“`); render(); toast('Einschätzung „' + v + '“ gesendet', 'Rückgängig', 'einUndo', '') },
  einUndo() { if (!einPrev) return; S.ein[einPrev[0]] = einPrev[1]; einPrev = null; log('Einschätzung zurückgenommen'); render() },
  nwUndo(a) { const [tid, oid] = a.split('|'), t = T(tid), o = t.objs.find((x) => x.id === oid); if (t.phase !== 'aktiv') return; o.st = 'offen'; o.nw = null; insert('nachweise', { tour_id: t.dbId, objekt_id: oid, status: 'rueckgaengig', person_id: meId() }); render(); toast('Objekt wieder offen') },
  allB() { UI.allB = !UI.allB; render() },
  frei(id) {
    const v = S.vors.find((x) => x.id === id); if (!v || v.status !== 'offen') return; const k = S.kf.filter((x) => x.sts[0] === v.st).pop(), e = S.ein[v.st], F = k && k.fotos ? Object.entries(k.fotos) : []
    sheet('Entscheidung · ' + gn(v.st), `<div class="card"><b>Anfrage von ${esc(nm(v.by))} · ${hm(v.at)}</b><span>${esc(cfgTxt(v.cfg))}</span><span class="muted">Du entscheidest. Ausgerufen wird danach vom Einsatzleiter.</span></div><div class="card"><b>Rückinfo</b><span>Kontrollfahrt: ${k && k.befund ? esc(nm(k.kf) + ', Befund ' + k.befund.belag + (k.befund.note ? '. ' + k.befund.note : '')) : 'keine'}</span>${F.length ? `<div class="thumbs">${F.slice(0, 5).map(([o, f]) => `<img ${fsrc(f.foto, o)}>`).join('')}</div><button class="btn sm" data-act="kfView" data-arg="${k.id}">Alle ${F.length} Kontrollfotos</button>` : ''}<span>Einschätzung Einsatzleiter: ${e ? esc(e.stufe) : 'keine'}</span><button class="btn sm" data-act="wetter" data-arg="${v.st}">Wetter und Vorhersage</button></div><div><span class="lbl">Diese Touren</span><div class="list">${v.tours.map((tid) => { const t = T(tid); return t ? `<label class="check"><input type="checkbox" value="${esc(tid)}" checked> <span><b>${esc(tid)}</b> · ${esc(nm(t.fa))} · ${esc(t.art)} · ${t.objs.length} Objekte</span></label>` : '' }).join('')}</div></div><div><span class="lbl">Bei Nein: Grund</span><div class="chips">${['Lage weiter beobachten', 'Erst Kontrollfahrt abwarten', 'Nur Bereitschaft schicken'].map((x) => chip('grund', x, x, false)).join('')}</div></div><p class="err" id="err"></p>`, slider('freiOk', id, 'Ja, Einsatz', true) + `<button class="btn" data-act="freiNein" data-arg="${id}">Nein</button>`)
  },
  freiOk(id) {
    const v = S.vors.find((x) => x.id === id), sh = $('#sheet'), ids = [...sh.querySelectorAll('.check input:checked')].map((i) => i.value); if (!ids.length) { $('#err').textContent = 'Mindestens eine Tour wählen oder „Nein“.'; render2slide(); return }
    v.tours.filter((x) => !ids.includes(x)).forEach((x) => { if (T(x)) T(x).vors = null }); v.tours = ids; v.status = 'ja'; v.antwort = { by: meId(), at: now() }
    log(`${nm(meId())} stimmt Einsatz ${gn(v.st)} zu: ${ids.join(', ')}`); closeSheet(); render(); toast('Zustimmung an ' + nm(v.by))
  },
  freiNein(id) {
    const v = S.vors.find((x) => x.id === id), g = chipsVal($('#sheet'), 'grund'); if (!g) { $('#err').textContent = 'Bitte einen Grund wählen.'; return }
    v.status = 'nein'; v.antwort = { by: meId(), at: now(), grund: g }; v.tours.forEach((tid) => { if (T(tid)) T(tid).vors = null })
    log(`${nm(meId())} sagt nein zum Einsatz ${gn(v.st)}: ${g}`); closeSheet(); render(); toast('Antwort an ' + nm(v.by))
  },
  ausrufen(id) { const v = S.vors.find((x) => x.id === id); if (!v) return; const ids = v.tours.filter((x) => T(x) && !(T(x).ruf && T(x).ruf.stufe === 'einsatz' && T(x).ruf.antwort !== 'nein')); doRuf(ids, v.cfg, { abg: { by: v.antwort.by, at: v.antwort.at } }); v.status = 'ausgerufen'; log(`${nm(meId())} ruft aus: ${ids.join(', ')} (abgestimmt mit ${nm(v.antwort.by)})`); render(); toast('Ausgerufen: ' + ids.length + ' Touren') },
  eigen(id) { const v = S.vors.find((x) => x.id === id); if (!v) return; const w = Math.floor((now() - v.at) / MIN); const ids = v.tours.filter((x) => T(x)); doRuf(ids, v.cfg, { eigen: true }); v.status = 'eigen'; v.eigenAt = now(); log(`${nm(meId())} ruft eigenmächtig aus: ${ids.join(', ')} (keine Antwort der Gebietsleitung nach ${w} Min)`); render(); toast('Eigenmächtig ausgerufen, dokumentiert') },
  anpassen(id) { const v = S.vors.find((x) => x.id === id); UI.rufCfg = v.cfg; A.ruf(v.tours.join(',')) },
  top() { window.scrollTo({ top: 0, behavior: 'smooth' }) },
  stView(g) {
    const gt = S.tours.filter((t) => t.g === g), k = S.kf.filter((x) => x.sts[0] === g).pop(), e = S.ein[g], v = S.vors.filter((x) => x.st === g).pop(), b = S.bereit[g]
    sheet(gn(g), `<div class="card"><b>Einsatzleiter ${esc(nm(ELOF[g]))}</b><span>Einschätzung: ${e ? esc(e.stufe) + ' · ' + hm(e.at) : 'noch keine'}</span><span>Kontrollfahrt: ${k ? (k.status === 'befund' ? 'Befund ' + esc(k.befund.belag) + ' · ' + k.befund.emp.length + ' Touren empfohlen' : kfDone(k) + ' von ' + kfPts(k).length + ' Punkten') : 'keine'}</span>${v ? `<span>Letzte Abstimmung: ${esc({ offen: 'Anfrage offen', ja: 'zugestimmt, noch nicht ausgerufen', nein: 'Nein', ausgerufen: 'ausgerufen', eigen: 'eigenmächtig ausgerufen' }[v.status])} · ${esc(v.tours.join(', '))}</span>` : ''}<span>Reklamationsbereitschaft: ${b ? new Set([...(b.Maschine || []), ...(b.Hand || []), ...(b.Schild || [])]).size + ' Fahrer seit ' + hm(b.at) : 'noch nicht eingeteilt'}</span>${telBtn(ELOF[g], 'sm')}</div><div class="btns">${v && v.status === 'offen' ? `<button class="btn o" data-act="frei" data-arg="${v.id}">Anfrage entscheiden</button>` : (gt.some((t) => !rufBlocked(t) && !t.vors) ? `<button class="btn o" data-act="empf" data-arg="${g}">Einsatz empfehlen</button>` : '')}${k ? `<button class="btn" data-act="kfView" data-arg="${k.id}">Kontrollfotos</button>` : `<button class="btn" data-act="kfReq">Kontrollfahrt</button>`}</div>${plateList(gt)}`)
  },
  empf(g) {
    const gt = S.tours.filter((t) => t.g === g && !rufBlocked(t) && !t.vors)
    if (!gt.length) { toast('Alle Touren in ' + gn(g) + ' sind schon gerufen oder angefragt'); return }
    sheet('Einsatz empfehlen · ' + gn(g), `<p class="muted">Deine Empfehlung geht an ${esc(nm(ELOF[g]))}. Der Einsatzleiter ruft aus, du rufst nicht selbst.</p><div class="btns"><button type="button" class="btn sm" data-act="rufSel" data-arg="all">Alle wählen</button><button type="button" class="btn sm" data-act="rufSel" data-arg="none">Keine</button></div><div class="list">${gt.map((t) => `<label class="check"><input type="checkbox" value="${esc(t.id)}" ${t.emp ? 'checked' : ''}> <span><b>${esc(t.id)}</b> · ${esc(nm(t.fa))} · ${esc(t.art)}${t.emp ? ' · vom Kontrollfahrer empfohlen' : ''}</span></label>`).join('')}</div><div><span class="lbl">Tätigkeit für die Fahrer</span><div class="chips">${Object.keys(TAET).map((s) => chip('taet', s, TAET[s], s === 'beides')).join('')}</div></div><div><label class="lbl" for="rufNote">Hinweis an die Fahrer (optional)</label><textarea id="rufNote" placeholder="z. B. Rampen und Treppen zuerst"></textarea></div><p class="err" id="err"></p>`, slider('empfSend', g, 'Empfehlung senden', true))
  },
  empfSend(g) {
    const ids = [...$('#sheet').querySelectorAll('.check input:checked')].map((i) => i.value); if (!ids.length) { $('#err').textContent = 'Bitte mindestens eine Tour wählen.'; render2slide(); return }
    const v = { id: uid('v'), st: g, by: ELOF[g], at: now(), tours: ids, cfg: { taet: chipsVal($('#sheet'), 'taet') || 'beides', start: 'hub', zeit: 'sofort', nach: 'beides', note: $('#rufNote').value.trim() || null }, status: 'ja', antwort: { by: meId(), at: now() }, src: 'gl' }; S.vors.push(v); ids.forEach((id) => (T(id).vors = v.id))
    log(`${nm(meId())} empfiehlt Einsatz ${gn(g)}: ${ids.join(', ')}`); closeSheet(); render(); toast('Empfehlung an ' + nm(ELOF[g]))
  },
  wetter(g) {
    const gg = g === 'alle' || !g ? '' : g, isL = S.role === 'gl' || S.role === 'el'
    sheet('Wetter und Vorhersage', `<div class="chips">${chip0('wetter', 'alle', 'Alle Standorte')}${Object.keys(GEB).map((x) => chip0('wetter', x, gn(x))).join('')}</div>${alertsOf(gg ? [gg] : Object.keys(GEB)).map((a) => `<div class="card"><div class="sh"><h3>${esc(a.headline_de)}</h3>${pill([SEV[a.severity] >= 3 ? 'rot' : 'gelb', a.severity === 'extreme' ? 'extrem' : a.severity === 'severe' ? 'Unwetter' : a.severity === 'moderate' ? 'markant' : 'Warnung'])}</div>${a.description_de ? `<span>${esc(a.description_de)}</span>` : ''}<span class="muted">${a.onset ? 'ab ' + new Date(a.onset).toLocaleString('de-DE', { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : ''}${a.expires ? ' bis ' + new Date(a.expires).toLocaleString('de-DE', { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : ''}</span></div>`).join('')}<div style="display:flex;flex-direction:column;gap:10px">${wxInfo(gg)}</div><div class="btns"><a class="btn" style="display:grid;place-items:center;text-decoration:none" href="https://www.dwd.de/DE/leistungen/radarbild_film/radarbild_film.html" target="_blank" rel="noopener">Niederschlagsradar (DWD)</a><a class="btn" style="display:grid;place-items:center;text-decoration:none" href="https://www.dwd.de/DE/wetter/warnungen_gemeinden/warnWetter_node.html" target="_blank" rel="noopener">Warnungen (DWD)</a></div><p class="muted">Daten: Deutscher Wetterdienst über Bright Sky, aktualisiert alle 15 Minuten. Das Glätterisiko ist eine einfache Schätzung aus Temperatur und Niederschlag.</p>`, isL ? `<div class="btns"><button class="btn o" data-act="kfReq">Kontrollfahrt anfragen</button><button class="btn" data-act="close">Schließen</button></div>` : '')
  },
  kfEdit(a) { const [id, i] = a.split('|'); S.kf.find((x) => x.id === id).edit = +i; render(); window.scrollTo(0, 0) },
  // Ruf
  rufSel(a) {
    const sh = $('#sheet'), bx = [...sh.querySelectorAll('.check input:not(:disabled)')], vis = (b) => b.closest('.check').style.display !== 'none'
    if (a === 'none') bx.forEach((b) => (b.checked = false)); else if (a === 'emp') bx.forEach((b) => (b.checked = b.dataset.emp === '1')); else if (a === 'all') bx.forEach((b) => { if (vis(b)) b.checked = true })
  },
  ruf(pre) {
    const sel = (pre || '').split(',').filter(Boolean); const ts = S.tours.filter(canRuf); if (!ts.length) { toast('Ausgerufen wird vom Einsatzleiter am Standort'); return }
    const c = UI.rufCfg || { taet: 'beides', start: 'hub', zeit: 'sofort', nach: 'beides' }; UI.rufCfg = null; const apprT = new Set(S.vors.filter((v) => v.st === myGeb() && v.status === 'ja').flatMap((v) => v.tours))
    const row = (t) => { const bl = rufBlocked(t); return `<label class="check" data-art="${esc(t.art)}"${bl ? ' style="opacity:.6"' : ''}><input type="checkbox" value="${esc(t.id)}" data-emp="${t.emp && !bl ? 1 : 0}" ${sel.includes(t.id) && !bl ? 'checked' : ''} ${bl ? 'disabled' : ''}> <span><b>${esc(t.id)}</b> · ${esc(nm(t.fa))} · ${esc(t.art)}${apprT.has(t.id) ? '<br><small>Gebietsleitung hat zugestimmt</small>' : ''}${bl ? `<br><small>${t.ruf && !pendV(t) ? 'bereits gerufen von ' + esc(nm(t.ruf.by)) + ' um ' + hm(t.ruf.at) : 'Anfrage liegt bei ' + esc(PEL().n)}</small>` : ''}</span></label>` }
    const e = ts.filter((t) => t.emp), o = ts.filter((t) => !t.emp)
    sheet('Touren rufen', `<div><span class="lbl">1 · Stufe</span><div class="chips">${Object.keys(STUFE).map((s) => chip('stufe', s, STUFE[s], s === 'einsatz')).join('')}</div></div>
  <div id="zE"><span class="lbl">2 · Wann?</span><div class="chips">${chip('zm', 'sofort', 'Sofort', c.zeit === 'sofort')}${chip('zm', 'zeit', 'Um Uhrzeit', c.zeit !== 'sofort')}</div><input type="time" id="rufZeit" value="${c.zeit !== 'sofort' ? esc(c.zeit) : hm(now() + 20 * MIN)}" style="margin-top:8px" aria-label="Startzeit"></div>
  <div id="zV" hidden><span class="lbl">2 · Bereithalten im Zeitraum</span><div class="row2x"><label class="lbl">von<input type="time" id="vVon" value="${hm(now() + 60 * MIN)}"></label><label class="lbl">bis<input type="time" id="vBis" value="${hm(now() + 240 * MIN)}"></label></div></div>
  <div><span class="lbl">3 · Touren · alle ${ts.length} zur Auswahl</span><div class="btns" style="margin-bottom:10px"><button type="button" class="btn sm" data-act="rufSel" data-arg="emp">Nur empfohlene</button><button type="button" class="btn sm" data-act="rufSel" data-arg="all">Alle</button><button type="button" class="btn sm" data-act="rufSel" data-arg="none">Keine</button></div><div class="chips">${['Alle Arten', 'Maschine', 'Hand', 'Schild'].map((a, i) => chip('art', a, a, i === 0)).join('')}</div><div class="rg">${e.length ? `<span class="lbl">Empfohlen vom Kontrollfahrer</span><div class="list">${e.map(row).join('')}</div>` : ''}${o.length ? `<span class="lbl">${e.length ? 'Weitere Touren' : 'Touren'}</span><div class="list">${o.map(row).join('')}</div>` : ''}</div></div>
  <div><span class="lbl">4 · Tätigkeit</span><div class="chips">${Object.keys(TAET).map((s) => chip('taet', s, TAET[s], s === c.taet)).join('')}</div><p class="muted" id="belTxt" style="margin-top:8px"></p></div>
  <div><span class="lbl">5 · Start</span><div class="chips">${chip('start', 'hub', 'Am Standort', c.start === 'hub')}${chip('start', 'objekt', 'Direkt am ersten Objekt', c.start !== 'hub')}</div></div>
  <div><span class="lbl">6 · Nach dem Einsatz</span><div class="chips">${Object.keys(NACH).map((s) => chip('nach', s, NACH[s], s === c.nach)).join('')}</div></div>
  <div><label class="lbl" for="rufNote">7 · Hinweis an die Fahrer (optional)</label><textarea id="rufNote" placeholder="z. B. Rampen und Treppen zuerst, Splitt nur an Haltestellen">${esc(c.note || '')}</textarea><p class="muted" style="margin-top:6px">Der Fahrer sieht alle Punkte als Checkliste und hakt sie ab, bevor er zusagt.</p></div><p class="err" id="err"></p>`, '<p class="rufsum" id="rufSum"></p>' + slider('rufSend', '', 'Senden', true))
    const upd = () => setTimeout(() => {
      const sh = $('#sheet'); if (!$('#rufSum')) return; const art = chipsVal(sh, 'art'); sh.querySelectorAll('.check[data-art]').forEach((l) => (l.style.display = !art || art === 'Alle Arten' || l.dataset.art === art ? '' : 'none'))
      const st = chipsVal(sh, 'stufe'), ein = st === 'einsatz', zm = chipsVal(sh, 'zm'); $('#zE').hidden = !ein; $('#zV').hidden = ein; $('#rufZeit').hidden = zm === 'sofort'; $('#belTxt').textContent = chipsVal(sh, 'taet') === 'fegen' ? 'Vor dem Einsatz nicht beladen.' : 'Vor dem Einsatz beladen.'
      const ids = [...sh.querySelectorAll('.check input:checked')].map((i) => i.value), n = ids.length, when = ein ? (zm === 'sofort' ? 'sofort' : 'Start ' + $('#rufZeit').value + ' Uhr') : 'bereithalten ' + $('#vVon').value + ' bis ' + $('#vBis').value + ' Uhr'
      const dest = !ein ? 'geht direkt an die Fahrer' : ids.every((id) => apprT.has(id)) ? 'wird sofort ausgerufen, Gebietsleitung hat zugestimmt' : 'geht als Anfrage an ' + PEL().n
      $('#rufSum').textContent = n ? `${n} ${n > 1 ? 'Touren' : 'Tour'} · ${STUFE[st]} · ${when} · ${TAET[chipsVal(sh, 'taet')]} · danach ${NACH[chipsVal(sh, 'nach')]} → ${dest}` : 'Noch keine Tour gewählt'
    }, 0)
    const bd = $('#sheet .sbd'); bd.addEventListener('click', upd); bd.addEventListener('change', upd); bd.addEventListener('input', upd); upd()
  },
  rufSend() {
    const sh = $('#sheet'); const ids = [...sh.querySelectorAll('.check input:checked')].map((i) => i.value); if (!ids.length) { $('#err').textContent = 'Bitte mindestens eine Tour wählen.'; render2slide(); return }
    const stufe = chipsVal(sh, 'stufe'), ein = stufe === 'einsatz', cfg = { taet: chipsVal(sh, 'taet'), start: chipsVal(sh, 'start'), nach: chipsVal(sh, 'nach'), zeit: ein ? (chipsVal(sh, 'zm') === 'sofort' ? 'sofort' : $('#rufZeit').value) : $('#vVon').value, bis: ein ? null : $('#vBis').value, note: $('#rufNote').value.trim() || null }
    const free = ids.filter((id) => !rufBlocked(T(id))); if (!free.length) { $('#err').textContent = 'Diese Touren sind schon gerufen oder angefragt.'; render2slide(); return } const g = myGeb()
    if (ein) {
      const appr = S.vors.filter((v) => v.st === g && v.status === 'ja'), apprT = new Set(appr.flatMap((v) => v.tours))
      if (free.every((id) => apprT.has(id))) { const ab = appr.find((v) => v.tours.some((id) => free.includes(id))).antwort; doRuf(free, cfg, { abg: { by: ab.by, at: ab.at } }); appr.forEach((v) => { if (v.tours.every((id) => T(id) && T(id).ruf && T(id).ruf.stufe === 'einsatz')) v.status = 'ausgerufen' })
        log(`${nm(meId())} ruft aus: ${free.join(', ')} · ${cfgTxt(cfg)} (abgestimmt mit ${nm(ab.by)})`); closeSheet(); render(); toast('Ausgerufen: ' + free.length + ' Touren'); return }
      const v = { id: uid('v'), st: g, by: meId(), at: now(), tours: free, cfg, status: 'offen', antwort: null, src: 'el' }; S.vors.push(v); free.forEach((id) => (T(id).vors = v.id))
      log(`${nm(meId())} fragt Einsatz ${gn(g)} bei der Gebietsleitung an: ${free.join(', ')}`); closeSheet(); render(); toast('Anfrage an ' + PEL().n); return
    }
    free.forEach((id) => { const t = T(id); t.ruf = { stufe, by: meId(), at: now(), ...cfg, antwort: null, antAt: null }; t.phase = 'ruhe' })
    log(`${nm(meId())}: ${STUFE[stufe]} für ${free.join(', ')} · bereithalten ${cfg.zeit} bis ${cfg.bis}`); closeSheet(); render(); toast(STUFE[stufe] + ' an ' + free.length + ' Fahrer')
  },
  // Zusagen nur mit abgehakter Auftrags-Checkliste
  rufJa(id) {
    const t = T(id), r = t && t.ruf; if (!r || r.antwort) return
    const sw = document.querySelector('.swipe'); if (sw) { sw.style.transform = ''; const st = $('#stamp'); if (st) st.style.opacity = 0 }
    sheet('Auftrag bestätigen · Tour ' + t.id, `<p>Festgelegt von ${esc(nm(r.by))}${r.abg ? ', abgestimmt mit ' + esc(nm(r.abg.by)) : ''}. Hake jeden Punkt ab, dann bestätigst du den Einsatz.</p><div class="list">${auftrag(t, r).map(([k, v], i) => `<label class="check"><input type="checkbox" data-auf="${i}"> <span><b>${esc(k)}:</b> ${esc(v)}</span></label>`).join('')}</div><p class="err" id="err"></p>`, slider('rufJaOk', id, 'Einsatz bestätigen', true))
  },
  rufJaOk(id) {
    const t = T(id); if (!t || !t.ruf || t.ruf.antwort) { closeSheet(); return }
    if ([...$('#sheet').querySelectorAll('[data-auf]')].some((b) => !b.checked)) { $('#err').textContent = 'Bitte jeden Punkt abhaken.'; render2slide(); return }
    t.ruf.antwort = 'ja'; t.ruf.antAt = now(); t.ruf.quittiert = now(); t.phase = 'zugesagt'; log(`${nm(t.fa)} bestätigt den Auftrag und sagt zu für ${t.id}`); closeSheet(); render(); toast('Zugesagt')
  },
  rufUndo(id) { const t = T(id); if (t.fa !== S.fa) return; t.ruf.antwort = null; t.ruf.antAt = null; log(`${nm(t.fa)} ist doch verfügbar für ${t.id}`); render() },
  rufNein(id) { const t = T(id); t.ruf.antwort = 'nein'; t.ruf.antAt = now(); log(`${nm(t.fa)} ist nicht verfügbar für ${t.id}`); render(); toast('Leitung ist informiert') },
  rufAck(id) { const t = T(id); t.ruf.antwort = t.ruf.stufe === 'vorwarnung' ? 'gelesen' : 'bereit'; t.ruf.antAt = now(); log(`${nm(t.fa)}: ${t.ruf.stufe === 'vorwarnung' ? 'Vorwarnung gelesen' : 'Bereitschaft bestätigt'} (${t.id})`); render() },
  angekommen(id) { const t = T(id); t.phase = 'angekommen'; t.ankAt = now(); log(`${nm(t.fa)} ist angekommen (${t.id})`); render() },
  start(id) { const t = T(id); t.phase = 'aktiv'; t.startAt = now(); log(`${nm(t.fa)} startet ${t.id}`); render(); window.scrollTo(0, 0); gps().then((p) => (lastGps = p)) },
  tour(id) {
    const t = T(id); if (!t) return; const r = t.ruf, fz = FZ(t.fz)
    const freeFz = S.fz.filter((f) => f.status !== 'gesperrt' && !S.tours.some((x) => x.fz === f.id)).sort((a, b) => (b.st === t.st) - (a.st === t.st)); const freeFa = Object.keys(P).filter((k) => P[k].r === 'fa' && P[k].g === t.g && !S.tours.some((x) => x.fa === k && x.ruf && x.ruf.antwort !== 'nein' && x.phase !== 'fertig'))
    let act = ''
    if (canRuf(t)) {
      if (noAnswer(t)) act += `<div class="card"><b>Keine Antwort seit ${ago(r.at).replace('vor ', '')}</b><span>Jetzt anrufen: ${esc(P[t.fa] ? P[t.fa].tel : '')}</span>${telBtn(t.fa, 'o')}</div>`
      if ((r && r.antwort === 'nein') || noAnswer(t)) act += `<div><label class="lbl" for="newFa">Anderen Fahrer rufen</label><select id="newFa">${freeFa.map((k) => `<option value="${k}">${esc(P[k].n)}</option>`).join('')}</select></div><button class="btn o" data-act="reassign" data-arg="${esc(t.id)}">Diesen Fahrer verbindlich rufen</button>`
      if (t.kein) act += `<div><label class="lbl" for="newFz">Ersatzfahrzeug</label><select id="newFz">${freeFz.map((f) => `<option value="${f.id}">${esc(f.kz + ' · ' + f.typ + ' · ' + gn(f.st))}</option>`).join('')}</select></div><button class="btn o" data-act="ersatz" data-arg="${esc(t.id)}">Ersatzfahrzeug zuweisen</button>`
      if (!rufBlocked(t)) act += `<button class="btn" data-act="ruf" data-arg="${esc(t.id)}">Diese Tour rufen</button>`
      else if (!noAnswer(t)) act += `<p class="muted">${pendV(t) ? 'Anfrage liegt bei ' + esc(PEL().n) + '.' : 'Bereits verbindlich gerufen von ' + esc(nm(r.by)) + ' um ' + hm(r.at) + '. Ein zweiter Ruf ist gesperrt.'}</p>`
    }
    if (S.role === 'el') act += `<p class="muted">Ausgerufen wird vom Einsatzleiter ${esc(nm(ELOF[t.g]))}.</p>${telBtn(ELOF[t.g], 'sm')}`
    if (S.role === 'gl' || S.role === 'el') act += telBtn(t.fa, 'sm')
    const cs = S.faelle.filter((c) => c.tour === t.id), sd = S.schaeden.filter((d) => d.fz === t.fz && d.status !== 'erledigt')
    sheet('Tour ' + t.id, `<div class="card"><div class="sh"><h3>${esc(nm(t.fa))}</h3>${pill(tStat(t))}</div><span class="muted">${esc(gn(t.st))} · ${esc(t.art)} · ${esc(fz ? fz.kz : 'kein Fahrzeug')} · ${t.objs.length} Objekte</span>${r ? `<span>${esc(STUFE[r.stufe])} von ${esc(nm(r.by))} um ${hm(r.at)}${r.abg ? ' · abgestimmt mit ' + esc(nm(r.abg.by)) : r.eigen ? ' · eigenmächtig' : ''} · ${esc(TAET[r.taet])} · ${esc(rufZeit(r))} ${r.start === 'hub' ? 'am Standort' : 'am ersten Objekt'} · danach ${esc(NACH[r.nach] || '–')}</span><span class="muted">Antwort: ${r.antwort ? esc({ ja: 'Zugesagt', nein: 'Nicht verfügbar', gelesen: 'Gelesen', bereit: 'Bereit' }[r.antwort]) + ' um ' + hm(r.antAt) : 'offen'}</span>` : ''}</div>${act}${okonTour(t)}${cs.length ? `<div><span class="lbl">Meldungen an die Einsatzzentrale</span>${cs.map((c) => `<div class="card"><b>${esc(FTYP[c.typ])}</b><span class="muted">${c.status === 'offen' ? 'in Klärung' : 'geklärt: ' + esc(c.antwort)}</span></div>`).join('')}</div>` : ''}${sd.map((d) => `<div class="card"><b>Schaden: ${esc(d.teil)} · ${esc(DR[d.dring] || '')}</b><span class="muted">${esc(nm(d.team))}${etaTxt(d)} · ${d.status === 'neu' ? 'noch keine Antwort' : esc(d.antwort || d.status)}</span></div>`).join('')}<div class="card">${t.objs.map((x, j) => `<div class="obj"><span class="num ${x.st === 'erledigt' ? 'd' : x.st === 'ausnahme' ? 'x' : ''}">${j + 1}</span><div><b>${esc(x.adr)}</b><div class="muted">${esc(x.kunde)} · Frist ${esc(x.frist)}</div></div><span class="muted">${x.st === 'erledigt' ? hm(x.nw.at) : x.st === 'ausnahme' ? 'Ausnahme' : ''}</span></div>`).join('') || '<span class="muted">Keine Objekte in dieser Tour.</span>'}</div>`)
  },
  reassign(id) { const t = T(id), k = $('#newFa').value; if (!k) return; const old = t.fa, o = t.ruf || { taet: 'beides', start: 'hub', nach: 'beides' }; t.fa = k; t.ruf = { ...o, stufe: 'einsatz', by: meId(), at: now(), zeit: 'sofort', bis: null, antwort: null, antAt: null }; t.phase = 'ruhe'; log(`${nm(meId())} ruft ${nm(k)} für ${t.id} (statt ${nm(old)})`); closeSheet(); render(); toast(nm(k) + ' gerufen') },
  ersatz(id) { const t = T(id), f = $('#newFz').value; if (!f) return; t.fz = f; t.kein = false; const m = D.master.fahrzeuge.get(f); log(`Ersatzfahrzeug ${FZ(f).kz} für ${t.id}`); msg(t.fa, nm(meId()), 'Ersatzfahrzeug', 'Dein Ersatzfahrzeug: ' + FZ(f).kz + '.' + (m && m.fach ? ' Schlüssel im Schließfach ' + m.fach + (m.code ? ', Code ' + m.code : '') + '.' : '')); closeSheet(); render(); toast('Ersatz zugewiesen, Fahrer informiert') },
  // Fahrer
  nachweis(a) {
    const [tid, oid] = a.split('|'), t = T(tid), o = t.objs.find((x) => x.id === oid)
    const mit = CFG.streumittel || CFG0.streumittel
    const fe = t.ruf && t.ruf.taet === 'fegen', dm = fe ? 'Keins' : U.lastNw ? U.lastNw.mit : mit[0], dq = fe ? 0 : U.lastNw ? U.lastNw.menge : 15
    nwGps = gps()
    sheet('Nachweis · ' + o.adr, `<div><span class="lbl">Status</span><div class="chips">${chip('nst', 'erledigt', 'Erledigt', true)}${chip('nst', 'teilweise', 'Teilweise', false)}</div></div><div><span class="lbl">Streumittel</span><div class="chips">${mit.map((s) => chip('mit', s, s, s === dm)).join('')}</div>${fe ? '<p class="muted" style="margin-top:6px">Auftrag: nur fegen</p>' : ''}</div><div><label class="lbl" for="menge">Menge: <span id="mengeV">${dq}</span> kg${U.lastNw && !fe ? ' <span class="muted">(wie beim letzten Objekt)</span>' : ''}</label><input type="range" id="menge" min="0" max="80" step="5" value="${dq}"></div><div><span class="lbl">Foto ${o.foto ? '(Pflicht)' : '(optional)'}</span>${fotoInput()}</div>${o.sign ? `<div><span class="lbl">Unterschrift vor Ort (vereinbart)</span><canvas class="sig" id="sig" width="440" height="120" aria-label="Unterschriftenfeld"></canvas></div>` : ''}<p class="muted">Uhrzeit und GPS werden automatisch gespeichert.</p><p class="err" id="err"></p>`, `<button class="btn o big" data-act="nwSave" data-arg="${esc(a)}">Nachweis speichern, weiter</button>`)
    const r = $('#menge'); r.oninput = () => ($('#mengeV').textContent = r.value); bindFoto(); if (o.sign) bindSig()
  },
  async nwSave(a, btn) {
    const [tid, oid] = a.split('|'), t = T(tid), o = t.objs.find((x) => x.id === oid), sh = $('#sheet')
    if (!fotoCheck()) return
    if (o.foto && !curFoto) { $('#err').textContent = 'Für dieses Objekt ist ein Foto Pflicht.'; return }
    if (o.sign && !sigDone) { $('#err').textContent = 'Bitte unterschreiben lassen.'; return }
    if (btn) { btn.disabled = true; btn.textContent = 'Speichere …' }
    let sig = null
    try { if (o.sign) { const blob = await new Promise((ok) => $('#sig').toBlob(ok, 'image/png')); sig = await hochladen(blob, 'unterschrift', 'image/png') } }
    catch (e) { $('#err').textContent = 'Unterschrift konnte nicht gespeichert werden. Netz prüfen und erneut tippen.'; if (btn) { btn.disabled = false; btn.textContent = 'Nachweis speichern, weiter' } return }
    const pos = await (nwGps || gps()); lastGps = pos
    const nw = { at: now(), gps: pos, status: chipsVal(sh, 'nst'), mittel: chipsVal(sh, 'mit'), menge: +$('#menge').value, foto: curFoto, sign: sig }
    o.st = 'erledigt'; o.nw = nw; U.lastNw = { mit: nw.mittel, menge: nw.menge }; saveU()
    insert('nachweise', { tour_id: t.dbId, objekt_id: oid, status: nw.status, gps: pos, mittel: nw.mittel, menge: nw.menge, foto_path: curFoto ? curFoto.slice(3) : null, unterschrift_path: sig ? sig.slice(3) : null, person_id: meId() })
    curFoto = null; sigDone = false; closeSheet(); render(); toast(o.adr + ' erledigt', 'Rückgängig', 'nwUndo', tid + '|' + oid); window.scrollTo(0, 0)
  },
  ausnahme(a) {
    const [tid, oid] = a.split('|'), o = T(tid).objs.find((x) => x.id === oid); nwGps = gps()
    sheet('Hindernis · ' + o.adr, `<div><span class="lbl">Was ist los?</span><div class="chips">${HGR.map((g, i) => chip('hg', g, g, i === 0)).join('')}</div></div><div><span class="lbl" id="fotoLbl"></span>${fotoInput()}</div><div><label class="lbl" for="aNote" id="noteLbl">Notiz (optional)</label><textarea id="aNote"></textarea></div><p class="muted" id="ausHint"></p><p class="err" id="err"></p>`, `<button class="btn o big" data-act="ausSave" data-arg="${esc(a)}">Melden und weiterfahren</button>`); bindFoto()
    const upd = () => setTimeout(() => { const g = chipsVal($('#sheet'), 'hg'); $('#fotoLbl').textContent = g === 'Schlüssel erforderlich' ? 'Foto der Tür oder des Tors, für die der Schlüssel gebraucht wird (Pflicht)' : 'Foto (Pflicht)'; $('#noteLbl').textContent = g === 'Sonstiges' ? 'Was ist los? (Pflicht)' : 'Notiz (optional)'; $('#ausHint').textContent = g === 'Schlüssel erforderlich' ? 'Geht an die Einsatzzentrale und als Schlüssel-Anforderung in die Schlüsselverwaltung.' : 'Geht an die Einsatzzentrale. Das Objekt wird nicht als erledigt markiert, du fährst weiter.' }, 0)
    $('#sheet .sbd').addEventListener('click', upd); upd()
  },
  async ausSave(a) {
    const [tid, oid] = a.split('|'), t = T(tid), o = t.objs.find((x) => x.id === oid), g = chipsVal($('#sheet'), 'hg'), note = $('#aNote').value.trim(); if (!fotoCheck()) return; if (!curFoto) { $('#err').textContent = 'Ein Foto ist Pflicht.'; return } if (g === 'Sonstiges' && !note) { $('#err').textContent = 'Bitte kurz beschreiben, was los ist.'; return }
    const pos = await (nwGps || gps()); lastGps = pos
    const typ = ['Schlüssel erforderlich', 'Tor oder Tür verschlossen'].includes(g) ? 'zugang' : 'hindernis'; o.st = 'ausnahme'; S.faelle.push({ id: uid('c'), typ, tour: tid, obj: oid, by: t.fa, foto: curFoto, gps: pos, note: g + (note ? ': ' + note : ''), at: now(), status: 'offen', antwort: null })
    insert('nachweise', { tour_id: t.dbId, objekt_id: oid, status: 'ausnahme', gps: pos, foto_path: curFoto.slice(3), person_id: meId() })
    if (g === 'Schlüssel erforderlich') { S.keys.push({ id: uid('s'), obj: oid, adr: o.adr, kunde: o.kunde, tour: tid, foto: curFoto, at: now(), by: t.fa, status: 'angefordert' }); log(`Schlüsselverwaltung: Schlüssel für ${o.adr} (${o.kunde}) angefordert`) }
    curFoto = null; log(`${nm(t.fa)} meldet ${g}: ${o.adr}`); closeSheet(); render(); toast(g === 'Schlüssel erforderlich' ? 'Schlüssel angefordert, Zentrale informiert' : 'An die Einsatzzentrale gemeldet')
  },
  keyOk(id) { const k = S.keys.find((x) => x.id === id); k.status = 'vorhanden'; log(`Schlüssel für ${k.adr} liegt vor`); render(); toast('Vermerkt: Schlüssel liegt vor') },
  hilfe(tid) {
    const t = T(tid), o = t.objs.find((x) => x.st === 'offen') || t.objs[t.objs.length - 1]; nwGps = gps()
    sheet('Soforthilfe', `<p>Die Einsatzzentrale und dein Einsatzleiter werden sofort benachrichtigt und melden sich.</p><div class="chips">${['Unfall', 'Festgefahren', 'Gesundheit', 'Bedrohung', 'Sonstiges'].map((s, i) => chip('hgr', s, s, i === 1)).join('')}</div><p class="muted">Bei Verletzten zuerst 112 wählen.</p><a class="btn r" style="display:grid;place-items:center;text-decoration:none" href="tel:112">112 anrufen</a>`, slider('hilfeSend', tid + '|' + (o ? o.id : ''), 'Soforthilfe senden', true))
  },
  async hilfeSend(a) { const [tid, oid] = a.split('|'), t = T(tid), note = chipsVal($('#sheet'), 'hgr') || ''; closeSheet(); const pos = await (nwGps || gps(3000)); S.faelle.push({ id: uid('c'), typ: 'hilfe', tour: tid, obj: oid, by: t.fa, foto: null, gps: pos, note, at: now(), status: 'offen', antwort: null }); log(`SOFORTHILFE ${nm(t.fa)} (${tid}): ${note}`); render(); toast('Soforthilfe gesendet') },
  ende(tid) {
    if (S.okon.some((k) => k.tour === tid && k.status === 'offen')) { toast('Erst die Nacharbeit erledigen, dann die Tour beenden'); return }
    const t = T(tid), r = t.ruf || {}, d = t.objs.filter((o) => o.st === 'erledigt').length, x = t.objs.filter((o) => o.st === 'ausnahme').length, off = t.objs.filter((o) => o.st === 'offen').length; const it = r.nach === 'beides' ? [['tank', 'Hast du getankt?'], ['bel', 'Hast du beladen?']] : r.nach === 'tanken' ? [['tank', 'Hast du getankt?']] : r.nach === 'beladen' ? [['bel', 'Hast du beladen?']] : []
    sheet('Tour ' + tid + ' beenden', `<div class="hero"><h2>${d} von ${t.objs.length} bearbeitet${x ? ' · ' + x + (x > 1 ? ' Hindernisse' : ' Hindernis') : ''}</h2>${off ? `<p>${off} Objekte bleiben offen und werden nicht als erledigt markiert.</p>` : ''}</div>${it.length ? `<div><span class="lbl">Angeordnet von ${esc(nm(r.by))}: ${esc(NACH[r.nach])}</span>${it.map(([k, q]) => `<div class="card" style="margin-top:8px"><b>${q}</b><div class="chips">${chip('q' + k, 'ja', 'Ja', false)}${chip('q' + k, 'nein', 'Nein', false)}</div></div>`).join('')}</div><div id="ngWrap" hidden><label class="lbl" for="ngGrund">Warum nicht? Geht an ${esc(nm(ELOF[t.g]))}</label><textarea id="ngGrund" placeholder="z. B. Tankstelle geschlossen, kein Salz am Standort"></textarea></div>` : '<p class="muted">Nach dem Einsatz ist nichts angeordnet.</p>'}<p class="muted">Anfahrt und Bearbeitung sind getrennt gespeichert.</p><p class="err" id="err"></p>`, slider('endeOk', tid, 'Tour beenden', true))
    $('#sheet .sbd').addEventListener('click', () => setTimeout(() => { const w = $('#ngWrap'); if (w) w.hidden = !['qtank', 'qbel'].some((g) => chipsVal($('#sheet'), g) === 'nein') }, 0))
  },
  endeOk(tid) {
    const t = T(tid), sh = $('#sheet'), qs = ['qtank', 'qbel'].filter((g) => sh.querySelector(`[data-chip=${g}]`)), ans = qs.map((g) => chipsVal(sh, g))
    if (ans.some((a) => !a)) { $('#err').textContent = 'Bitte jede Frage mit Ja oder Nein beantworten.'; render2slide(); return }
    const nein = ans.includes('nein'), gr = nein ? $('#ngGrund').value.trim() : ''; if (nein && !gr) { $('#err').textContent = 'Bitte kurz den Grund angeben.'; render2slide(); return }
    t.nachOk = qs.length ? { ok: !nein, grund: gr } : null; t.phase = 'fertig'; t.endAt = now(); log(`${nm(t.fa)} beendet ${tid}: ${t.objs.filter((o) => o.st === 'erledigt').length} von ${t.objs.length}${nein ? ' · nicht getankt/beladen: ' + gr : ''}`); closeSheet(); render(); window.scrollTo(0, 0); if (nein) toast(nm(ELOF[t.g]) + ' ist informiert')
  },
  karte(tid) {
    const t = T(tid), open = t.objs.filter((o) => o.st === 'offen'), wp = open.slice(0, 9)
    const all = wp.length ? `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${addrQ(wp[wp.length - 1])}${wp.length > 1 ? '&waypoints=' + wp.slice(0, -1).map(addrQ).join('%7C') : ''}` : ''
    sheet('Route · Tour ' + tid, `${all ? `<a class="btn o big" style="display:grid;place-items:center;text-decoration:none" href="${all}" target="_blank" rel="noopener">Restliche Route in Google Maps${open.length > 9 ? ' (nächste 9)' : ''}</a>` : ''}${t.objs.map((o, i) => `<div class="obj"><span class="num ${o.st === 'erledigt' ? 'd' : o.st === 'ausnahme' ? 'x' : ''}">${i + 1}</span><div><b>${esc(o.adr)}</b><div class="muted">${esc(o.kunde)}</div></div><a class="btn sm" style="display:grid;place-items:center;text-decoration:none" href="${navUrl(o)}" target="_blank" rel="noopener">Navi</a></div>`).join('')}`)
  },
  schaden(tid) {
    const t = T(tid), f = FZ(t.fz); if (!f) return; const offen = S.schaeden.filter((d) => d.fz === f.id && d.status !== 'erledigt')
    gps(4000).then((p) => (lastGps = p))
    sheet('Schaden melden', `<div class="card"><b>${esc(f.kz + ' · ' + f.typ)}</b><span class="muted">${esc(f.an + ' · Heimatstandort ' + gn(f.st))}</span></div>${offen.length ? `<div class="card" style="background:var(--gelbb)"><b>Zu diesem Fahrzeug ist schon ein Schaden offen</b>${offen.map((d) => `<span>${esc(d.teil)}: ${esc(d.text)} · ${esc(nm(d.by))}, ${ago(d.at)} · ${esc(d.status === 'neu' ? 'noch keine Antwort' : d.antwort || d.status)}</span>`).join('')}<span class="muted">Wenn es derselbe Schaden ist, ergänze die Meldung statt eine neue anzulegen.</span><div class="chips">${chip('modus', 'nachtrag', 'Bestehende Meldung ergänzen', true)}${chip('modus', 'neu', 'Neuer, anderer Schaden', false)}</div></div>` : ''}<div><span class="lbl">Was ist beschädigt?</span><div class="chips">${(CFG.schadensteile || CFG0.schadensteile).map((s, i) => chip('teil', s, s, i === 0)).join('')}</div></div><div><span class="lbl">Ist das Fahrzeug noch fahrbereit?</span><div class="chips">${chip('fb', 'ja', 'Ja, fahrbereit', true)}${chip('fb', 'nein', 'Nein, nicht fahrbereit', false)}</div></div><div><span class="lbl">Wie dringend?</span><div class="chips">${Object.keys(DR).map((k) => chip('dr', k, DR[k], k === 'heute')).join('')}</div></div><div class="card"><b>Vorschlag der App</b><span id="route"></span></div><div><span class="lbl">Foto (Pflicht)</span>${fotoInput()}</div><div><label class="lbl" for="sNote">Beschreibung</label><textarea id="sNote" placeholder="z. B. Schild schleift links, Hydraulik verliert Öl"></textarea></div><p class="err" id="err"></p>`, `<button class="btn o big" data-act="schSend" data-arg="${esc(tid)}">An die Werkstatt senden</button>`); bindFoto(); let auto = true
    const upd = (e) => setTimeout(() => { const sh = $('#sheet'); if (e && e.target.closest && e.target.closest('[data-chip=dr]')) auto = false; if (auto && chipsVal(sh, 'fb') === 'nein' && chipsVal(sh, 'dr') !== 'sofort') { const c = sh.querySelector('[data-chip=dr][data-val=sofort]'); sh.querySelectorAll('[data-chip=dr]').forEach((x) => x.classList.remove('on')); c.classList.add('on') } const r = routeSch(t, chipsVal(sh, 'dr')); $('#route').textContent = `${nm(r.team)}${etaTxt(r)} · ${r.reason}` }, 0)
    $('#sheet .sbd').addEventListener('click', upd); upd()
  },
  schSend(tid) {
    const t = T(tid), sh = $('#sheet'); if (!fotoCheck()) return; if (!curFoto) { $('#err').textContent = 'Ein Foto ist Pflicht.'; return } const fb = chipsVal(sh, 'fb') === 'ja', teil = chipsVal(sh, 'teil'), txt = $('#sNote').value.trim() || 'Ohne Beschreibung'
    const f = FZ(t.fz), dr = chipsVal(sh, 'dr') || 'heute', modus = chipsVal(sh, 'modus')
    const offen = S.schaeden.filter((d) => d.fz === f.id && d.status !== 'erledigt')
    if (modus === 'nachtrag' && offen.length) {
      const d = offen[offen.length - 1]; d.nachtrag = [...(d.nachtrag || []), { at: now(), by: t.fa, teil, text: txt, foto: curFoto, fahrbereit: fb }]
      if (!fb) { d.fahrbereit = false; f.status = 'gesperrt'; t.kein = true }
      if (DR[dr] && Object.keys(DR).indexOf(dr) < Object.keys(DR).indexOf(d.dring)) d.dring = dr
      f.akte.push({ at: now(), text: `Nachtrag zum Schaden: ${teil}, ${txt}${fb ? '' : ' (nicht fahrbereit)'}`, by: nm(t.fa) })
      curFoto = null; log(`${nm(t.fa)} ergänzt Schaden an ${f.kz}${fb ? '' : ' · gesperrt'}`); closeSheet(); render(); toast('Nachtrag an ' + nm(d.team) + ' gesendet'); return
    }
    const ro = routeSch(t, dr); S.schaeden.push({ id: uid('d'), fz: t.fz, teil, fahrbereit: fb, text: txt, foto: curFoto, by: t.fa, tour: tid, at: now(), status: 'neu', antwort: null, dring: dr, team: ro.team, km: ro.km, eta: ro.eta, reason: ro.reason, gps: lastGps }); curFoto = null
    f.akte.push({ at: now(), text: `Schaden gemeldet: ${teil}, ${txt} (${fb ? 'fahrbereit' : 'nicht fahrbereit'})`, by: nm(t.fa) })
    if (!fb) { f.status = 'gesperrt'; t.kein = true } log(`${nm(t.fa)} meldet Schaden an ${f.kz}${fb ? '' : ' · gesperrt'}`); closeSheet(); render(); toast((fb ? '' : 'Fahrzeug gesperrt. ') + nm(ro.team) + ' informiert')
  },
  // Prioritätskontrolle und Nacharbeit
  okPick() {
    const sts = kfSts(meId()), ts = S.tours.filter((t) => sts.includes(t.g) && t.startAt)
    sheet('Objekt einer Tour prüfen', ts.length ? ts.map((t) => `<details class="more"><summary>${esc(t.id)} · ${esc(nm(t.fa))} · ${esc(tStat(t)[1])} ▾</summary><div class="card" style="gap:0;padding:4px 16px">${t.objs.map((o, i) => `<button class="kfrow" data-act="okCheck" data-arg="${esc(t.id + '|' + o.id)}"><span class="num${o.st === 'erledigt' ? ' d' : o.st === 'ausnahme' ? ' x' : ''}">${i + 1}</span><span><b>${esc(o.adr)}</b><br><span class="muted">${esc(o.kunde)}${o.prio ? ' · Prioritätsobjekt' : ''}</span></span><span class="muted">${o.st === 'erledigt' ? 'erledigt ' + hm(o.nw.at) : o.st === 'ausnahme' ? 'Hindernis' : 'offen'}</span></button>`).join('')}</div></details>`).join('') : '<div class="empty">Gerade ist keine Tour unterwegs.</div>')
  },
  okCheck(a) {
    const [tid, oid] = a.split('|'), t = T(tid), o = t && t.objs.find((x) => x.id === oid); if (!o) return
    const akt = t.phase === 'aktiv', laeuft = S.okon.find((k) => k.obj === oid && (k.status === 'offen' || k.status === 'bearbeitet'))
    if (laeuft) { closeSheet(); toast('Für dieses Objekt läuft schon eine Nacharbeit'); return }
    if (akt && o.st === 'offen') { closeSheet(); toast('Tour ' + t.id + ' hat dieses Objekt noch nicht bearbeitet. Prüfen geht erst danach.'); return }
    sheet('Objekt prüfen · ' + o.adr, `<div class="card"><b>Tour ${esc(t.id)} · ${esc(nm(t.fa))} · ${esc(tStat(t)[1])}</b><span class="muted">${esc(o.kunde)}${o.fl ? ' · ' + esc(o.fl) : ''}${o.nw ? ' · erledigt ' + hm(o.nw.at) + ' Uhr' : ' · noch nicht erledigt'}</span>${o.nw && o.nw.foto ? `<img class="thumb" ${fsrc(o.nw.foto, 'Nachweisfoto des Fahrers')}>` : ''}</div>
  <div><span class="lbl">Ergebnis</span><div class="chips">${chip('erg', 'ok', 'In Ordnung', true)}${chip('erg', 'mangel', 'Nicht in Ordnung', false)}</div></div>
  <div><span class="lbl" id="okFotoLbl">Foto (optional)</span>${fotoInput()}</div>
  <div><label class="lbl" for="okText" id="okTextLbl">Notiz (optional)</label><textarea id="okText" placeholder="z. B. Rampe am Eingang nicht gestreut, Gehweg links voller Schnee"></textarea></div>
  <p class="muted" id="okHint"></p><p class="err" id="err"></p>`, `<button class="btn o big" data-act="okSave" data-arg="${esc(a)}">In Ordnung, weiter</button>`); bindFoto()
    const upd = () => setTimeout(() => { if (!$('#okHint')) return; const m = chipsVal($('#sheet'), 'erg') === 'mangel'; $('#okFotoLbl').textContent = m ? 'Foto vom Mangel (Pflicht)' : 'Foto (optional)'; $('#okTextLbl').textContent = m ? 'Welche Fläche muss nachgearbeitet werden? (Pflicht)' : 'Notiz (optional)'; $('#okHint').textContent = !m ? 'Das Objekt gilt danach als geprüft.' : akt ? `Tour ${t.id} ist aktiv: ${nm(t.fa)} muss als Nächstes zurück zu diesem Objekt und schickt dir danach ein Foto zur Freigabe.` : `Tour ${t.id} ist nicht mehr aktiv: Es wird eine Reklamation angelegt. ${nm(t.fa)} sieht den Mangel beim nächsten Einsatz an diesem Objekt.`; $('#sheet .sft .btn').textContent = m ? (akt ? 'Nacharbeit einfordern' : 'Reklamation anlegen') : 'In Ordnung, weiter' }, 0)
    $('#sheet .sbd').addEventListener('click', upd); upd()
  },
  okSave(a) {
    const [tid, oid] = a.split('|'), t = T(tid), o = t.objs.find((x) => x.id === oid), m = chipsVal($('#sheet'), 'erg') === 'mangel', text = $('#okText').value.trim(), kf = meId()
    if (!fotoCheck()) return
    if (m && !curFoto) { $('#err').textContent = 'Bitte den Mangel fotografieren.'; return }
    if (m && !text) { $('#err').textContent = 'Bitte beschreiben, welche Fläche nachgearbeitet werden muss.'; return }
    const foto = curFoto; curFoto = null
    if (!m) { S.okon.push({ id: uid('ok'), tour: tid, obj: oid, kf, at: now(), status: 'ok', text: text || null, foto, runden: [] }); log(`${nm(kf)} prüft ${o.adr} (${tid}): in Ordnung`); closeSheet(); render(); toast('Geprüft: in Ordnung'); return }
    if (t.phase === 'aktiv') naNeu(t, o, text, foto); else rekAusKontrolle(t, o, text, foto)
    closeSheet(); render()
  },
  naDone(id) {
    const k = S.okon.find((x) => x.id === id); if (!k || k.status !== 'offen') return; const o = okObj(k), r = lastR(k)
    sheet('Nacharbeit · ' + o.adr, `<div class="alarm"><b class="t">Reklamiert von ${esc(nm(k.kf))} um ${hm(r.at)} Uhr</b><span>${esc(r.text)}</span>${r.foto ? `<img class="thumb" ${fsrc(r.foto, 'Foto vom Mangel')}>` : ''}</div><div><span class="lbl">Foto der bearbeiteten Fläche (Pflicht)</span>${fotoInput()}</div><div><label class="lbl" for="naNote">Notiz (optional)</label><textarea id="naNote"></textarea></div><p class="muted">Das Foto geht nur an den Kontrollfahrer. Es wird kein neuer Nachweis angelegt.</p><p class="err" id="err"></p>`, `<button class="btn o big" data-act="naSend" data-arg="${id}">An Kontrollfahrer senden</button>`); bindFoto()
  },
  naSend(id) {
    const k = S.okon.find((x) => x.id === id); if (!k) return; if (!fotoCheck()) return; if (!curFoto) { $('#err').textContent = 'Bitte die bearbeitete Fläche fotografieren.'; return }
    const r = lastR(k); r.antwort = { at: now(), by: meId(), foto: curFoto, note: $('#naNote').value.trim() || null }; curFoto = null; k.status = 'bearbeitet'
    log(`${nm(meId())} meldet Nacharbeit an ${okObj(k).adr} erledigt`); closeSheet(); render(); window.scrollTo(0, 0); toast('Foto an ' + nm(k.kf) + ' gesendet')
  },
  naFrei(id) {
    const k = S.okon.find((x) => x.id === id); if (!k || k.status !== 'bearbeitet') return; const t = T(k.tour); k.status = 'freigegeben'; k.freiAt = now()
    if (t) msg(t.fa, 'Kontrollfahrer · ' + nm(meId()), 'Nacharbeit freigegeben', okObj(k).adr + ' ist jetzt in Ordnung.')
    log(`${nm(meId())} gibt Nacharbeit an ${okObj(k).adr} frei`); render(); toast('Freigegeben')
  },
  naMehr(id) {
    const k = S.okon.find((x) => x.id === id); if (!k) return; const t = T(k.tour), akt = t && t.phase === 'aktiv'
    sheet('Weitere Nacharbeit · ' + okObj(k).adr, `<div><label class="lbl" for="naText">Was ist noch nicht in Ordnung? (Pflicht)</label><textarea id="naText"></textarea></div><div><span class="lbl">Neues Foto (optional)</span>${fotoInput()}</div><p class="muted">${akt ? `Tour ${esc(k.tour)} ist aktiv: ${esc(nm(t.fa))} muss erneut als Nächstes zurück.` : `Tour ${esc(k.tour)} ist nicht mehr aktiv: Es wird eine Reklamation angelegt, die ${esc(nm(t && t.fa))} beim nächsten Einsatz sieht.`}</p><p class="err" id="err"></p>`, `<button class="btn o big" data-act="naMehrSend" data-arg="${id}">${akt ? 'Weitere Nacharbeit einfordern' : 'Reklamation anlegen'}</button>`); bindFoto()
  },
  naMehrSend(id) {
    const k = S.okon.find((x) => x.id === id), t = T(k.tour), o = okObj(k), text = $('#naText').value.trim(); if (!fotoCheck()) return; if (!text) { $('#err').textContent = 'Bitte beschreiben, was noch fehlt.'; return }
    const foto = curFoto || (lastR(k).antwort && lastR(k).antwort.foto) || lastR(k).foto; curFoto = null
    if (t && t.phase === 'aktiv') { k.runden.push({ at: now(), by: meId(), text, foto, antwort: null }); k.status = 'offen'; msg(t.fa, 'Kontrollfahrer · ' + nm(meId()), 'Weitere Nacharbeit: ' + o.adr, text + ' · Fahr jetzt als Nächstes zurück.'); log(`${nm(meId())} fordert weitere Nacharbeit an ${o.adr}: ${text}`); toast('Weitere Nacharbeit an ' + nm(t.fa)) }
    else if (t) rekAusKontrolle(t, o, text, foto, k)
    closeSheet(); render()
  },
  // Streugut leer: Fahrer meldet sich zum Nachladen am Standort
  nachladen(tid) { const t = T(tid); if (!t || t.nlOffen) return; sheet('Streugut leer', `<p>Der Einsatzleiter ${esc(nm(ELOF[t.g]))} bekommt sofort Bescheid, dass du zum Nachladen nach ${esc(STO[t.st] ? STO[t.st].hub : gn(t.st))} kommst, damit jemand am Streuplatz ist.</p><p class="muted">Nachladungen erscheinen später in der Auswertung.</p>`, slider('nachladenSend', tid, 'Melden und zurückfahren', true)) },
  nachladenSend(tid) { const t = T(tid); if (!t || t.nlOffen) { closeSheet(); return } t.nlOffen = { at: now(), by: meId() }; log(`${nm(t.fa)} (${t.id}): Streugut leer, fährt zum Nachladen`); closeSheet(); render(); toast('Einsatzleiter weiß Bescheid') },
  nlBereit(tid) { const t = T(tid); if (!t || !t.nlOffen || t.nlOffen.bereit) return; t.nlOffen.bereit = { at: now(), by: meId() }; msg(t.fa, nm(meId()), 'Nachladen', 'Streuplatz ist besetzt, du kannst direkt laden.'); log(`${nm(meId())}: Streuplatz besetzt für ${t.id}`); render(); toast('Fahrer weiß: Streuplatz besetzt') },
  nachgeladen(tid) { const t = T(tid); if (!t || !t.nlOffen) return; t.nl.push({ at: t.nlOffen.at, bereitAt: t.nlOffen.bereit ? t.nlOffen.bereit.at : null, fertig: now() }); t.nlOffen = null; log(`${nm(t.fa)} (${t.id}): nachgeladen, weiter`); render(); toast('Nachgeladen, weiter geht es') },
  gespraech(id) { const r = S.rek.find((x) => x.id === id); if (!r || !r.gespraech) return; const g = r.gespraech, t = T(r.tour), o = t && t.objs.find((x) => x.id === r.obj)
    sheet('Gespräch mit ' + nm(g.fa), `<div class="card"><b>Erneute Reklamation an ${esc(o ? o.adr : '')}</b><span>${esc(r.text)}</span><span class="muted">${g.gewarnt ? 'Der Fahrer hatte den Hinweis zur letzten Reklamation bestätigt' + (g.stumm ? ', die Sprach-Hinweise waren stumm geschaltet' : '') + '.' : 'Schon ' + g.vorher + ' Reklamation(en) an diesem Objekt bei diesem Fahrer.'}</span></div><p>Bitte ein Gespräch über die Arbeitsweise führen.</p>${telBtn(g.fa)}`, g.status === 'offen' ? `<button class="btn o big" data-act="gespraechOk" data-arg="${r.id}">Gespräch ist vereinbart</button>` : '') },
  gespraechOk(id) { const r = S.rek.find((x) => x.id === id); if (!r || !r.gespraech) return; r.gespraech.status = 'vereinbart'; r.gespraech.by = meId(); r.gespraech.erledigtAt = now(); log(`${nm(meId())}: Gespräch mit ${nm(r.gespraech.fa)} vereinbart`); closeSheet(); render(); toast('Vermerkt') },
  hinOk(oid) { hinOffen(oid).forEach((h) => { h.status = 'gesehen'; h.gesehenAt = now(); h.gesehenVon = meId(); h.stumm = hinweiseStumm() }); log(`${nm(meId())} hat die Reklamation vom letzten Einsatz gelesen`); render() },
  ceoView(g) { const gt = S.tours.filter((t) => t.g === g); sheet(gn(g), evalView([g]) + `<section class="sec"><div class="sh"><h2>Touren</h2><span>${gt.length}</span></div>${plateList(gt)}</section><section class="sec"><div class="sh"><h2>Reklamationen</h2></div>${rekList(S.rek.filter((r) => T(r.tour) && T(r.tour).g === g), false)}</section>`) },
  // Reklamation
  rek() {
    const ts = S.tours.filter((t) => S.role === 'el' || t.g === myGeb()); if (!ts.length) { toast('Keine Touren vorhanden'); return }
    sheet('Reklamation erfassen', `<div><label class="lbl" for="rTour">Tour</label><select id="rTour">${ts.map((t) => `<option value="${esc(t.id)}">${esc(t.id)} · ${esc(nm(t.fa))} · ${esc(tStat(t)[1])}</option>`).join('')}</select></div><div><label class="lbl" for="rObj">Objekt</label><select id="rObj"></select></div><div><label class="lbl" for="rText">Was wird bemängelt?</label><textarea id="rText" placeholder="z. B. Gehweg vor dem Eingang nicht gestreut"></textarea></div><p class="muted">Während der Tour und bis eine Stunde nach Einsatzende geht die Reklamation direkt an den ursprünglichen Fahrer. Danach an die Reklamationsbereitschaft.</p><p class="err" id="err"></p>`, `<button class="btn o big" data-act="rekSend">Reklamation senden</button>`)
    const fill = () => { const t = T($('#rTour').value); $('#rObj').innerHTML = t.objs.map((o) => `<option value="${o.id}">${esc(o.adr)} · ${esc(o.kunde)}</option>`).join('') }; $('#rTour').onchange = fill; fill()
  },
  rekSend() {
    const t = T($('#rTour').value), o = $('#rObj').value, txt = $('#rText').value.trim(); if (!o) { $('#err').textContent = 'Diese Tour hat keine Objekte.'; return } if (!txt) { $('#err').textContent = 'Bitte kurz beschreiben, was bemängelt wird.'; return }
    const r = rekNeu(t, o, txt); closeSheet(); render(); if (r.fa) toast(r.status === 'beim Fahrer' ? 'Direkt an ' + nm(t.fa) : 'An Bereitschaft: ' + nm(r.fa)); else toast('Kein passender Fahrer, bitte entscheiden')
  },
  rekAns(a) { const [id, ans] = a.split('|'), r = S.rek.find((x) => x.id === id); r.antwort = ans; if (ans === 'ja') { r.status = 'zugewiesen' } else routeRek(r); log(`${nm(r.orig)} zur Reklamation: ${ans === 'ja' ? 'fährt zurück' : 'kann nicht'}${ans === 'nein' ? ' → ' + (r.fa ? 'Bereitschaft ' + nm(r.fa) : 'Entscheidung nötig') : ''}`); popShown = null; render() },
  rekDone(id) { const r = S.rek.find((x) => x.id === id); r.status = 'erledigt'; r.doneBy = S.fa; log(`Reklamation erledigt von ${nm(S.fa)}`); render(); toast('Nacharbeit erledigt') },
  rekAssign(id) { const r = S.rek.find((x) => x.id === id), t = T(r.tour); sheet('Fahrer für Reklamation', `<p>Für ${esc(gn(t.g))} und ${esc(t.art)} ist keine passende Reklamationsbereitschaft verfügbar.</p><div><label class="lbl" for="raFa">Fahrer</label><select id="raFa">${Object.keys(P).filter((k) => P[k].r === 'fa' && P[k].g === t.g).map((k) => `<option value="${k}">${esc(P[k].n)}${k === r.orig ? ' (ursprünglicher Fahrer)' : ''}</option>`).join('')}</select></div><p class="muted">Die Stunde ist eine Leitlinie, keine Sperre. Du kannst auch den ursprünglichen Fahrer wählen.</p>`, `<button class="btn o big" data-act="rekAssignOk" data-arg="${id}">Zuweisen</button>`) },
  rekAssignOk(id) { const r = S.rek.find((x) => x.id === id); r.fa = $('#raFa').value; r.status = 'zugewiesen'; log(`Reklamation zugewiesen an ${nm(r.fa)}`); closeSheet(); render() },
  bereit() {
    const gs = S.role === 'gl' ? [myGeb()] : Object.keys(GEB)
    sheet('Reklamationsbereitschaft', gs.map((g) => { const b = S.bereit[g], fs = Object.keys(P).filter((k) => P[k].r === 'fa' && P[k].g === g); return `<div class="card"><h3>${esc(gn(g))}${b ? ` · eingeteilt ${hm(b.at)}` : ''}</h3><div><span class="lbl">Tatsächliche Schneelage</span><div class="chips">${['Bis 3 cm', '3 bis 10 cm', 'Über 10 cm'].map((s, i) => chip('lage' + g, s, s, b ? b.lage === s : i === 0)).join('')}</div></div>${['Maschine', 'Hand', 'Schild'].map((art) => `<div><span class="lbl">${art} · wer ist bereit?</span><div class="chips">${fs.map((k) => `<button type="button" class="chip${b && (b[art] || []).includes(k) ? ' on' : ''}" data-chip="b${g}${art}" data-multi="1" data-val="${k}">${esc(P[k].n)}</button>`).join('') || '<span class="muted">Keine Fahrer an diesem Standort.</span>'}</div></div>`).join('')}</div>` }).join('') + `<p class="muted">Du legst fest, wie viele Fahrer je Art bereitstehen. Die App verteilt Reklamationen an den Fahrer mit den wenigsten offenen Fällen.</p>`, `<button class="btn o big" data-act="bereitSave">Bereitschaft einteilen</button>`)
  },
  bereitSave() {
    const sh = $('#sheet'), gs = S.role === 'gl' ? [myGeb()] : Object.keys(GEB); gs.forEach((g) => { const sel = (art) => [...sh.querySelectorAll(`[data-chip="b${g}${art}"].on`)].map((c) => c.dataset.val); S.bereit[g] = { lage: chipsVal(sh, 'lage' + g), Maschine: sel('Maschine'), Hand: sel('Hand'), Schild: sel('Schild'), at: now() } })
    S.rek.filter((r) => r.status === 'entscheidung').forEach((r) => routeRek(r)); const n = gs.reduce((a, g) => a + new Set([...S.bereit[g].Maschine, ...S.bereit[g].Hand, ...S.bereit[g].Schild]).size, 0); log(`${nm(meId())} teilt Reklamationsbereitschaft ein: ${n} Fahrer`); closeSheet(); render(); toast(n + ' Fahrer in Reklamationsbereitschaft')
  },
  glStat() { sheet('Auswertung · ' + gn(myGeb()), evalView([myGeb()])) },
  ziele() { sheet('Zielwerte', `<p class="muted">Diese Werte legst du vor dem Einsatz fest. Die Note misst den Einsatz daran.</p><div><label class="lbl" for="zR">Ruf bis Ankunft am Standort, Ziel in Minuten</label><input type="text" inputmode="numeric" id="zR" value="${S.ziele.reakt}"></div><div><label class="lbl" for="zT">Toleranz auf die Soll-Zeit der Tour in Prozent</label><input type="text" inputmode="numeric" id="zT" value="${S.ziele.tol}"></div>`, `<button class="btn o big" data-act="zieleSave">Speichern</button>`) },
  zieleSave() { const r = parseInt($('#zR').value, 10), t = parseInt($('#zT').value, 10); const z = { ...S.ziele }; if (r > 0) z.reakt = r; if (t >= 0) z.tol = t; S.ziele = z; D.master.einstellungen.set('ziele', { key: 'ziele', value: z }); upsert('einstellungen', { key: 'ziele', value: z, changed_by: ME.id }); log(`Zielwerte geändert: Ankunft ${z.reakt} Min, Toleranz ${z.tol} %`); closeSheet(); render(); toast('Zielwerte gespeichert') },
  // Zentrale
  faAns(a) { const i = a.indexOf('|'), id = a.slice(0, i), ans = a.slice(i + 1), c = S.faelle.find((x) => x.id === id); c.status = 'geklaert'; c.antwort = ans; c.antBy = meId(); const t = T(c.tour), o = t && t.objs.find((x) => x.id === c.obj); msg(c.by, 'Einsatzzentrale · ' + nm(meId()), FTYP[c.typ] + ': ' + (o ? o.adr : ''), ans); log(`Zentrale zu ${FTYP[c.typ]} (${c.tour}): ${ans}`); render(); toast('Antwort an ' + nm(c.by) + ' gesendet') },
  msgOk(id) { S.msgs.find((x) => x.id === id).seen = true; popShown = null; render() },
  // Werkstatt
  schAns(a) {
    const [id, ans] = a.split('|'), d = S.schaeden.find((x) => x.id === id), who = nm(meId()), f = FZ(d.fz)
    if (ans === 'busy') { d.status = 'wartet'; d.busyUntil = now() + 15 * MIN; d.antwort = 'Gerade in Reparatur'; f.akte.push({ at: now(), text: who + ': gerade in Reparatur, meldet sich in 15 Min', by: who }); msg(d.by, who, 'Schaden ' + f.kz, 'Gerade in einer Reparatur. Ich melde mich in 15 Minuten.'); log(`${who} zu ${f.kz}: meldet sich in 15 Min`); popShown = null; render(); toast('Fahrer sieht: meldet sich in 15 Min'); return }
    if (ans.startsWith('fwd:')) { const to = ans.slice(4), e = estTeam(to); d.team = to; d.km = e.km; d.eta = e.eta; d.reason = 'weitergegeben von ' + who; d.status = 'neu'; f.akte.push({ at: now(), text: who + ': weitergegeben an ' + nm(to), by: who }); msg(d.by, who, 'Schaden ' + f.kz, 'Weitergegeben an ' + nm(to) + '.'); log(`${who} gibt Schaden ${f.kz} an ${nm(to)}`); popShown = null; render(); toast('An ' + nm(to) + ' weitergegeben'); return }
    d.status = 'angenommen'; d.antwort = ans; d.antAt = now(); f.akte.push({ at: now(), text: who + ': ' + ans, by: who }); msg(d.by, who, 'Schaden ' + f.kz, ans); log(`${who} zu ${f.kz}: ${ans}`); popShown = null; render(); toast('Antwort an ' + nm(d.by) + ' gesendet')
  },
  fzView(id) {
    const f = FZ(id), ds = S.schaeden.filter((d) => d.fz === id && d.status !== 'erledigt'), t = S.tours.find((x) => x.fz === id); const st = ['angenommen', 'in Reparatur', 'erledigt']
    sheet('Fahrzeugakte ' + f.kz, `<div class="card"><div class="sh"><h3>${esc(f.typ)}</h3>${pill(f.status === 'gesperrt' ? ['rot', 'Gesperrt'] : ['gruen', 'Fahrbereit'])}</div><span class="muted">${esc(f.an)} · Standort ${esc(gn(f.st))}${t ? ' · Tour ' + esc(t.id) + ' · ' + esc(nm(t.fa)) : ''}</span></div>${ds.map((d) => `<div class="card"><h3>${esc(d.teil)}: ${esc(d.text)}</h3>${d.foto ? `<img class="thumb" ${fsrc(d.foto, 'Foto vom Schaden')}>` : ''}<span class="muted">${esc(nm(d.by))} · ${ago(d.at)} · ${d.fahrbereit ? 'fahrbereit' : 'nicht fahrbereit'}</span>${(d.nachtrag || []).map((n) => `<div class="kprow">${n.foto ? `<img ${fsrc(n.foto, 'Foto Nachtrag')}>` : '<span class="ph"></span>'}<div><b>Nachtrag ${hm(n.at)}</b><div class="muted">${esc(n.teil)}: ${esc(n.text)} · ${esc(nm(n.by))}${n.fahrbereit ? '' : ' · nicht fahrbereit'}</div></div></div>`).join('')}<div class="chips">${st.map((s) => `<span class="pill c-${st.indexOf(s) <= st.indexOf(d.status === 'neu' ? '' : d.status) ? 'gruen' : 'grau'}">${s === 'erledigt' ? 'Freigabe' : s[0].toUpperCase() + s.slice(1)}</span>`).join('')}</div>${S.role !== 'ws' ? '' : d.status === 'neu' || d.status === 'wartet' ? `<button class="btn o" data-act="schAns" data-arg="${d.id}|Komme sofort">Annehmen</button>` : d.status === 'angenommen' ? `<button class="btn" data-act="schStep" data-arg="${d.id}">Reparatur starten</button>` : slider('schFrei', d.id, 'Fahrzeug freigeben', true)}${telBtn(d.by, 'sm')}</div>`).join('')}<div><span class="lbl">Verlauf</span><div class="hist">${f.akte.slice().reverse().map((a) => `<div>${esc(a.text)}<small>${esc(a.by)} · ${new Date(a.at).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })} ${hm(a.at)}</small></div>`).join('') || '<div class="muted">Noch keine Einträge.</div>'}</div></div>`)
  },
  schStep(id) { const d = S.schaeden.find((x) => x.id === id); d.status = 'in Reparatur'; FZ(d.fz).akte.push({ at: now(), text: 'Reparatur gestartet: ' + d.teil, by: nm(meId()) }); render(); A.fzView(d.fz) },
  schFrei(id) { const d = S.schaeden.find((x) => x.id === id), f = FZ(d.fz); d.status = 'erledigt'; if (!S.schaeden.some((x) => x.fz === f.id && x.status !== 'erledigt')) f.status = 'frei'; f.akte.push({ at: now(), text: 'Repariert und freigegeben: ' + d.teil, by: nm(meId()) }); S.tours.filter((t) => t.fz === f.id).forEach((t) => (t.kein = false)); msg(d.by, nm(meId()), f.kz + ' freigegeben', 'Das Fahrzeug ist repariert und wieder fahrbereit.'); log(`Werkstatt gibt ${f.kz} frei`); render(); A.fzView(f.id); toast(f.kz + ' freigegeben') },
}
// Legt eine Reklamation an: im Zeitfenster direkt an den Fahrer, sonst an die Reklamationsbereitschaft
function rekNeu(t, oid, txt, extra = {}) {
  const r = { id: uid('r'), tour: t.id, obj: oid, text: txt, at: now(), by: meId(), orig: t.fa, fa: null, status: '', antwort: null, doneBy: null, ...extra }
  const inWin = t.phase === 'aktiv' || t.phase === 'angekommen' || (t.phase === 'fertig' && now() - t.endAt < 60 * MIN)
  // Derselbe Fahrer, dasselbe Objekt, schon einmal reklamiert oder gewarnt: Gespräch über die Arbeitsweise
  const warn = S.hin.filter((h) => h.obj === oid && h.gesehenVon === t.fa), frueher = S.rek.filter((x) => x.obj === oid && x.orig === t.fa)
  if (t.fa !== NONE && (warn.length || frueher.length)) { r.gespraech = { fa: t.fa, at: now(), status: 'offen', gewarnt: warn.length > 0, stumm: warn.some((h) => h.stumm), vorher: frueher.length }; log(`Gespräch nötig: ${nm(t.fa)}, erneute Reklamation an ${(t.objs.find((o) => o.id === oid) || {}).adr || oid}`) }
  if (inWin) { r.fa = t.fa; r.status = 'beim Fahrer' } else routeRek(r); S.rek.push(r); log(`Reklamation ${t.id}${extra.quelle === 'kontrolle' ? ' vom Kontrollfahrer ' + nm(r.by) : ''}: ${txt} → ${r.status === 'beim Fahrer' ? 'an ' + nm(t.fa) : r.fa ? 'Bereitschaft ' + nm(r.fa) : 'Entscheidung nötig'}`)
  return r
}
function routeRek(r) { const t = T(r.tour), b = S.bereit[t.g], l = b && [].concat(b[t.art] || []); if (l && l.length) { const load = (k) => S.rek.filter((x) => x.fa === k && x.status !== 'erledigt').length; r.fa = l.slice().sort((a, c) => load(a) - load(c))[0]; r.status = 'zugewiesen' } else { r.fa = null; r.status = 'entscheidung' } }

// ---------- Schieben und Wischen ----------
function fireSlide(el) { const act = el.dataset.slide, arg = el.dataset.arg; if (A[act]) run(act, arg) }
let DRAG = false
function render2slide() { document.querySelectorAll('.slide .knob').forEach((k) => (k.style.transform = '')) }
document.addEventListener('pointerdown', (e) => {
  const k = e.target.closest('.knob')
  if (k) {
    const sl = k.parentElement, max = sl.clientWidth - k.offsetWidth - 10, x0 = e.clientX; let dx = 0; k.setPointerCapture(e.pointerId); sl.classList.remove('done'); DRAG = true
    const mv = (ev) => { dx = Math.max(0, Math.min(max, ev.clientX - x0)); k.style.transform = `translateX(${dx}px)` }
    const up = () => { DRAG = false; k.removeEventListener('pointermove', mv); k.removeEventListener('pointerup', up); k.removeEventListener('pointercancel', up); sl.classList.add('done'); if (dx >= max * 0.85) { k.style.transform = `translateX(${max}px)`; if (navigator.vibrate) navigator.vibrate(30); setTimeout(() => fireSlide(sl), 120) } else k.style.transform = '' }
    k.addEventListener('pointermove', mv); k.addEventListener('pointerup', up); k.addEventListener('pointercancel', up); return
  }
  const sw = e.target.closest('.swipe')
  if (sw && !e.target.closest('button')) {
    const x0 = e.clientX; let dx = 0; sw.setPointerCapture(e.pointerId); DRAG = true; const st = $('#stamp')
    const mv = (ev) => { dx = ev.clientX - x0; sw.style.transform = `translateX(${dx}px) rotate(${dx / 22}deg)`; const p = Math.min(1, Math.abs(dx) / 110); st.style.opacity = p; st.textContent = dx > 0 ? 'ZUSAGE' : 'NICHT VERFÜGBAR'; st.style.color = st.style.borderColor = dx > 0 ? 'var(--gruen)' : 'var(--rot)' }
    const up = () => { DRAG = false; sw.removeEventListener('pointermove', mv); sw.removeEventListener('pointerup', up); sw.removeEventListener('pointercancel', up); sw.style.transition = 'transform .2s'
      if (Math.abs(dx) > 110) { sw.style.transform = `translateX(${dx > 0 ? 600 : -600}px) rotate(${dx > 0 ? 20 : -20}deg)`; setTimeout(() => run(dx > 0 ? 'rufJa' : 'rufNein', sw.dataset.swipe), 180) } else { sw.style.transform = ''; st.style.opacity = 0 } }
    sw.addEventListener('pointermove', mv); sw.addEventListener('pointerup', up); sw.addEventListener('pointercancel', up)
  }
})
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('slide')) { e.preventDefault(); fireSlide(e.target) } if (e.key === 'Escape') { closeSheet() } })

// Führt eine Aktion aus und schreibt Änderungen zurück
async function run(act, arg, el) {
  if (!S || !A[act]) return
  try { await A[act](arg, el) } catch (x) { console.error(x); toast('Das hat nicht geklappt: ' + (x.message || x), null, null, null, true) }
  persist()
}

// ---------- Klicks ----------
document.addEventListener('click', (e) => {
  const c = e.target.closest('[data-chip]')
  if (c) {
    if (c.dataset.chip === 'ein') { run('ein', c.dataset.val); return }
    if (c.dataset.multi) { c.classList.toggle('on'); c.setAttribute('aria-pressed', c.classList.contains('on')) } else { c.parentElement.querySelectorAll(`[data-chip="${c.dataset.chip}"]`).forEach((x) => { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false') }); c.classList.add('on'); c.setAttribute('aria-pressed', 'true') }
    if (c.dataset.chip === 'conf') { U.confirm = c.dataset.val; saveU(); render(); toast(U.confirm === 'slide' ? 'Bestätigen jetzt durch Schieben' : 'Bestätigen jetzt durch Tippen') }
    return
  }
  if (e.target.closest('.slide') && !e.target.closest('.knob')) { toast('Zum Bestätigen den orangen Knopf nach rechts schieben'); return }
  const b = e.target.closest('[data-act]'); if (!b) return
  // Hinweis vom letzten Schritt ausblenden, sobald es weitergeht
  $('#toast').classList.remove('on')
  let act = b.dataset.act, arg = b.dataset.arg || ''; if (act.includes(':')) [act, arg] = act.split(':')
  if (A[act]) { e.preventDefault(); run(act, arg, b) }
})
$('#veil').onclick = closeSheet
new MutationObserver((ms) => { for (const m of ms) { const e = m.target.nodeType === 1 ? m.target : m.target.parentElement; if (e && e.closest && e.closest('.err') && e.textContent.trim()) { e.closest('.err').scrollIntoView({ block: 'center', behavior: 'smooth' }); break } } }).observe($('#sheet'), { subtree: true, childList: true, characterData: true })
setInterval(() => { if (!S) return; if (!DRAG && !sheetOpen()) render(); else $('#clock').textContent = hm(now()) }, 30000)

// ---------- Assistent Schneemann ----------
// Liest dieselben Daten wie der Bildschirm (reactItems, tStat, Auswertung) und führt
// Aktionen über run() aus, also genauso wie ein Tipp auf den Knopf.
function sprachLage() {
  const g = myGeb(), gs = Object.keys(GEB)
  const kfLast = (x) => S.kf.filter((y) => y.sts[0] === x).pop()
  return {
    role: S.role, rolle: ROLE[S.role] || S.role, name: nm(meId()), nurLesen: S.role === 'ceo',
    geb: S.role === 'gl' && g ? g : null,
    standorte: gs.map((id) => ({ id, n: gn(id) })),
    touren: S.tours.map((t) => ({ id: t.id, g: t.g, fa: nm(t.fa), art: t.art, phase: t.phase, stat: tStat(t)[1], erledigt: t.objs.filter((o) => o.st === 'erledigt').length, objekte: t.objs.length, gerufen: !!(t.ruf && t.ruf.stufe === 'einsatz' && t.ruf.antwort !== 'nein'), keineAntwort: !!noAnswer(t), absage: !!(t.ruf && t.ruf.antwort === 'nein') })),
    rek: S.rek.map((r) => ({ g: T(r.tour) ? T(r.tour).g : null, status: r.status })),
    faelle: S.faelle.filter((c) => c.status === 'offen').map((c) => ({ typ: FTYP[c.typ], g: T(c.tour) ? T(c.tour).g : null, tour: c.tour, von: nm(c.by), note: c.note || '' })),
    kontrolle: Object.fromEntries(gs.map((x) => { const k = kfLast(x); return [x, k ? { status: k.status, kf: nm(k.kf), done: kfDone(k), total: kfPts(k).length, belag: k.befund && k.befund.belag, emp: (k.befund && k.befund.emp) || [], note: (k.befund && k.befund.note) || '' } : null] })),
    befunde: Object.fromEntries(S.kf.filter((k) => k.befund).map((k) => [k.id, { g: k.sts[0], emp: k.befund.emp.filter((id) => T(id) && (S.role !== 'gl' || (canRuf(T(id)) && !rufBlocked(T(id))))) }])),
    ein: Object.fromEntries(gs.map((x) => [x, S.ein[x] ? S.ein[x].stufe : null])),
    wetter: Object.fromEntries(gs.map((x) => [x, WXD[x] ? { temp: WXD[x].temp, cond: COND[WXD[x].cond] || WXD[x].cond, warn: alertsOf([x]).map((a) => a.headline_de) } : null])),
    vors: S.vors.map((v) => ({ id: v.id, g: v.st, status: v.status, tours: v.tours, cfg: v.cfg ? cfgTxt(v.cfg) : '' })),
    note: (sts) => evalE(liveE(), sts).note,
    nm, tel: (id) => (P[id] && P[id].tel) || '',
    meldungen: (() => { const sp = sprachItems(); return [...reactItems().filter((m) => !(S.role === 'ws' && sp.length && /^fzView:/.test(m[2]))), ...sp] })().map(([c, t, a, v]) => { const [act, arg] = a.split(':'); return { dringend: c !== 'info', text: t, act, arg: arg || '', voice: v || '' } }),
    fahrer: S.role === 'fa' ? fahrerLage() : null,
    kontrollfahrer: S.role === 'kf' ? { offen: S.kf.filter((k) => k.kf === S.kfp && k.status !== 'befund').map((k) => ({ status: k.status, done: kfDone(k), total: kfPts(k).length })), nacharbeit: S.okon.filter((k) => k.kf === S.kfp && (k.status === 'offen' || k.status === 'bearbeitet')).length, route: (() => { const pr = prioRoute(S.kfp); return { offen: pr.offen.map((o) => o.adr) } })() } : null,
  }
}
// Meldungen, die auf dem Bildschirm als Hauptkarte oder Pop-up stehen (Fahrer, Kontrollfahrer, Zentrale)
function sprachItems() {
  const b = []
  if (S.role === 'fa') {
    myTours().forEach((t) => {
      const r = t.ruf
      if (r && r.stufe === 'einsatz' && !r.antwort) b.push(['rot', `Einsatzruf Tour ${t.id} von ${nm(r.by)}`, 'top:', 'faRuf:' + t.id])
      else if (r && r.stufe !== 'einsatz' && !r.antwort && t.phase === 'ruhe') b.push(['rot', `${STUFE[r.stufe]} Tour ${t.id}, ${rufZeit(r)}`, 'top:', 'faAck:' + t.id])
      const na = S.okon.find((k) => k.tour === t.id && k.status === 'offen')
      if (t.phase === 'aktiv' && na) b.push(['rot', `Nacharbeit an ${okObj(na).adr}: ${lastR(na).text}`, 'top:', 'faNa:' + na.id + '|' + na.runden.length])
      const o = t.phase === 'aktiv' && !na && !t.nlOffen && t.objs.find((x) => x.st === 'offen')
      if (o) b.push(['info', `Nächstes Objekt ${t.objs.indexOf(o) + 1} von ${t.objs.length}: ${o.adr}`, 'top:', 'faObj:' + t.id + '|' + o.id])
      if (t.nlOffen && t.nlOffen.bereit) b.push(['info', `Streuplatz ist besetzt (${nm(t.nlOffen.bereit.by)})`, 'top:', ''])
    })
    const p = pendingPop()
    if (p && p.k === 'rek') { const r = S.rek.find((x) => x.id === p.id), t = T(r.tour), o = t && t.objs.find((x) => x.id === r.obj); b.push(['rot', `Reklamation an ${o ? o.adr : ''}: ${r.text}. Kannst du zurückfahren?`, 'top:', 'pop:rek' + r.id]) }
    if (p && p.k === 'msg') { const m = S.msgs.find((x) => x.id === p.id); b.push(['rot', `Nachricht von ${m.from}: ${m.title}. ${m.text}`, 'top:', 'pop:msg' + m.id]) }
  }
  if (S.role === 'kf') S.kf.filter((k) => k.kf === S.kfp && k.status === 'angefragt').forEach((k) => b.push(['rot', `Kontrollfahrt angefragt von ${nm(k.by)}, Start ${k.zeit} Uhr, ${kfPts(k).length} Punkte`, 'top:', 'kfOk:' + k.id]))
  if (S.role === 'ez') S.faelle.filter((c) => c.status === 'offen').forEach((c) => { const t = T(c.tour), o = t && t.objs.find((x) => x.id === c.obj); b.push(['rot', `${FTYP[c.typ]} von ${nm(c.by)}, Tour ${c.tour}${o ? ', ' + o.adr : ''}${c.note ? ': ' + c.note : ''}`, 'top:', 'ezFall:' + c.id]) })
  if (S.role === 'ws') { const p = pendingPop(); if (p && p.k === 'sch') { const d = S.schaeden.find((x) => x.id === p.id), f = FZ(d.fz); b.push(['rot', `Schaden ${f.kz}, ${d.teil}${d.fahrbereit ? '' : ', nicht fahrbereit'}: ${d.text}`, 'top:', 'pop:sch' + d.id]) } }
  return b
}
// Was der Fahrer über seine laufende Tour wissen will
function fahrerLage() {
  const ts = myTours(), t = ts.find((x) => x.ruf && x.phase !== 'fertig') || ts.find((x) => x.phase === 'fertig') || ts[0]
  if (!t) return null
  const r = t.ruf, o = t.objs.find((x) => x.st === 'offen'), done = t.objs.filter((x) => x.st !== 'offen')
  const proObj = t.startAt && done.length ? (now() - t.startAt) / done.length / MIN : null
  const objInfo = (x) => x && { id: x.id, adr: x.adr, kunde: x.kunde, fl: x.fl, hin: x.hin, key: x.key, prio: x.prio, frist: x.frist, taet: TAET[objTaet(x, r || {})] || '', hinweise: hinOffen(x.id).map((h) => ({ text: h.text, foto: !!h.foto, at: h.at })), nr: t.objs.indexOf(x) + 1 }
  return { tour: t.id, phase: t.phase, ruf: r ? { stufe: STUFE[r.stufe], zeit: rufZeit(r), taet: TAET[r.taet], antwort: r.antwort } : null, auftrag: r ? auftrag(t, r).map(([k, v]) => k + ': ' + v) : [], objekte: t.objs.length, erledigt: done.length, rest: t.objs.length - done.length, naechstes: objInfo(o), danach: objInfo(o && t.objs.slice(t.objs.indexOf(o) + 1).find((x) => x.st === 'offen')), restMin: proObj ? Math.round(proObj * (t.objs.length - done.length)) : null, schluessel: t.objs.filter((x) => x.st === 'offen' && x.key).length, nlOffen: !!t.nlOffen, nachladungen: t.nl.length, nach: NACH[r && r.nach] || 'Nichts' }
}
// Demo: erzeugt eine typische Meldung für die gerade gewählte Rolle, wie sie im Einsatz entsteht
function demoEreignis() {
  const g = myGeb() || Object.keys(GEB)[0], frei = S.tours.filter((t) => t.g === g && !rufBlocked(t) && !t.vors && t.fa !== NONE).slice(0, 2)
  const cfg = { taet: 'beides', start: 'hub', zeit: 'sofort', nach: 'beides' }
  // Fahrer, Kontrollfahrer, Zentrale, Werkstatt: je eine typische Meldung ihrer Rolle
  if (S.role === 'fa') {
    const t = myTours()[0]; if (!t) return
    if (!t.ruf || t.ruf.antwort === 'nein') { t.ruf = { stufe: 'einsatz', by: ELOF[t.g], at: now(), ...cfg, antwort: null, antAt: null }; t.phase = 'ruhe'; log(`${nm(ELOF[t.g])} ruft ${t.id} (Demo)`) }
    else { const o = t.objs.find((x) => x.st !== 'offen') || t.objs[0]; rekNeu(t, o.id, 'Eingang nicht gestreut (Demo)') }
    return render()
  }
  if (S.role === 'kf') { const st = P[S.kfp] && P[S.kfp].g; if (!st) return; S.kf.push({ id: uid('k'), by: ELOF[st], scope: 'einzeln', sts: [st], kf: S.kfp, zeit: hm(now() + 15 * MIN), at: now(), status: 'angefragt', checks: {}, fotos: {}, befund: null, seen: { gl: false, el: false } }); log(`${nm(ELOF[st])} fragt Kontrollfahrt an (Demo)`); return render() }
  if (S.role === 'ez') { const t = S.tours.find((x) => x.fa !== NONE); S.faelle.push({ id: uid('c'), typ: 'zugang', tour: t.id, obj: t.objs[0] ? t.objs[0].id : '', by: t.fa, foto: null, gps: 'kein GPS', note: 'Tor verschlossen', at: now(), status: 'offen', antwort: null }); log(`${nm(t.fa)} meldet: kein Zugang (Demo)`); return render() }
  if (S.role === 'ws') { const f = S.fz.find((x) => x.st === (P[S.wsp] && P[S.wsp].g)) || S.fz[0], t = S.tours.find((x) => x.fz === f.id) || S.tours[0]; S.schaeden.push({ id: uid('d'), fz: f.id, tour: t.id, by: t.fa, teil: 'Streuer', text: 'Streuteller dreht nicht (Demo)', fahrbereit: true, dring: 'sofort', team: S.wsp, reason: 'Demo', at: now(), status: 'neu' }); log(`Schaden ${f.kz} (Demo)`); return render() }
  if (frei.length && (S.role === 'el' || S.role === 'ceo')) {
    const v = { id: uid('v'), st: g, by: ELOF[g], at: now(), tours: frei.map((t) => t.id), cfg, status: 'offen', antwort: null, src: 'el' }; S.vors.push(v); frei.forEach((t) => (t.vors = v.id))
    log(`${nm(ELOF[g])} fragt Einsatz ${gn(g)} bei der Gebietsleitung an: ${v.tours.join(', ')} (Demo)`)
  } else if (frei.length && !S.vors.some((v) => v.st === g && v.status === 'ja')) {
    const v = { id: uid('v'), st: g, by: meId(), at: now(), tours: frei.map((t) => t.id), cfg, status: 'ja', antwort: { by: ELID(), at: now() }, src: 'el' }; S.vors.push(v); frei.forEach((t) => (t.vors = v.id))
    log(`${nm(ELID())} stimmt Einsatz ${gn(g)} zu: ${v.tours.join(', ')} (Demo)`)
  } else {
    const t = S.tours.find((x) => x.g === g && x.fa !== NONE) || S.tours[0]; if (!t) return
    S.faelle.push({ id: uid('c'), typ: 'hilfe', tour: t.id, obj: t.objs[0] ? t.objs[0].id : '', by: t.fa, foto: null, gps: 'kein GPS', note: 'Festgefahren', at: now(), status: 'offen', antwort: null })
    log(`SOFORTHILFE ${nm(t.fa)} (${t.id}): Festgefahren (Demo)`)
  }
  render()
}
if (DEMO) A.demoEreignis = demoEreignis

// ---------- Start ----------
function connTxt(s) {
  const q = queueSize(), el = $('#conn')
  if (!navigator.onLine || s === 'off') { el.textContent = 'Offline' + (q ? ` · ${q} Änderung${q > 1 ? 'en' : ''} warten` : '') + ' · wird nachgesendet'; el.className = 'demo off'; return }
  el.textContent = q ? `Speichere ${q} Änderung${q > 1 ? 'en' : ''} …` : 'Live verbunden · Änderungen sind sofort für alle sichtbar'; el.className = 'demo'
}
let rt = null
function onRemote() { clearTimeout(rt); rt = setTimeout(() => { build(); softRender() }, 150) }
async function neuLaden() { await ladeAlles(); build(); render() }

;(async () => {
  ME = await anmelden($('#loginRoot'), { titel: 'Winterdienst', sprachwahl: sprachLeiste })
  // Sprache gehört zur Person: gespeicherte Wahl übernehmen, sonst die Wahl von der Anmeldeseite speichern
  if (ME.sprache && ME.sprache !== sprache()) spracheSetzen(ME.sprache)
  else if (!ME.sprache && sprache() !== 'de') spracheSpeichern(sprache())
  $('#loginRoot').innerHTML = '<div class="lade">Lade Daten …</div>'
  hooks({
    onErr: (err, q) => { toast(/42501|Berechtigung|eigene Tour/.test((err.code || '') + err.message) ? 'Dafür fehlt dir die Berechtigung.' : 'Speichern fehlgeschlagen: ' + err.message, null, null, null, true); neuLaden() },
    onQueue: () => connTxt(),
  })
  try { await ladeAlles() } catch (e) { $('#loginRoot').innerHTML = `<div class="lade">Daten konnten nicht geladen werden: ${esc(e.message)}<br><br><button class="btn o" onclick="location.reload()">Erneut versuchen</button></div>`; return }
  build()
  const r = RC[ME.rolle] || (ME.rolle === 'admin' ? 'el' : ME.rolle)
  S.role = r
  S.gl = S.kfp = S.fa = S.wsp = S.elp = S.ezp = S.ceop = ME.id
  if (ME.rolle === 'admin') { if (U.role) S.role = U.role; Object.assign(S, Object.fromEntries(Object.entries(U.sel || {}).filter(([, v]) => v && P[v]))) }
  $('#loginRoot').innerHTML = ''
  $('#appRoot').hidden = false
  // Nach einer Unterbrechung der Live-Verbindung (Netz weg oder Realtime unter Last getrennt)
  // fehlen die Änderungen aus der Zwischenzeit: einmal komplett neu laden.
  let liveWeg = false
  live(onRemote, (s) => {
    const weg = s === 'CLOSED' || s === 'CHANNEL_ERROR' || s === 'TIMED_OUT'
    if (weg) liveWeg = true
    else if (s === 'SUBSCRIBED' && liveWeg) { liveWeg = false; neuLaden().catch(() => {}) }
    connTxt(s === 'SUBSCRIBED' ? 'on' : weg ? 'off' : '')
  })
  window.addEventListener('online', () => { connTxt(); neuLaden() })
  window.addEventListener('offline', () => connTxt('off'))
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { flush(); neuLaden() } })
  render()
  schneemann({ lage: sprachLage, run: (act, arg) => run(act, arg), closeSheet, demoEreignis: DEMO ? () => run('demoEreignis') : null })
  connTxt()
  wetterLaden()
  setInterval(wetterLaden, 15 * MIN)
  gps(8000).then((p) => (lastGps = p))
})()
