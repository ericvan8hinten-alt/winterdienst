// Assistent Schneemann: Sprachbedienung für Leitungsrollen (Einsatzleiter am Standort,
// Gebietsleitung, Geschäftsführung). Er liest dieselben Meldungen und Zahlen wie der Bildschirm
// und arbeitet über dieselben Knöpfe und Formulare: Er öffnet das Formular, das man auch per
// Finger öffnen würde, füllt es per Sprache aus (sichtbar auf dem Bildschirm), liest die
// Zusammenfassung vor und sendet erst nach dem Ja.
//
// Browser-Technik: Sprachausgabe über speechSynthesis, Spracherkennung über SpeechRecognition
// (Chrome, Edge, Safari, Android). Das Headset wird genutzt, wenn das Handy es als Mikrofon
// und Lautsprecher gewählt hat. Mit gesperrtem Bildschirm hört kein Browser zu, deshalb hält
// der Assistent den Bildschirm wach, solange er aktiv ist.
import './schneemann.css'
import { t as uebersetze, sprache, spracheInfo, zuDeutsch, deText, beiSprachwechsel } from '../lib/i18n.js'
import { sb, DEMO } from '../lib/sb.js'

// Alle Rollen, jede mit ihren eigenen Abläufen: Einsatzleiter am Standort (Standortleitung), Gebietsleitung,
// Geschäftsführung, Fahrer, Kontrollfahrer, Einsatzzentrale, Werkstatt
const ROLLEN = ['gl', 'el', 'ceo', 'fa', 'kf', 'ez', 'ws']
const ANSAGE = 'Neue Interaktion.'
const ANTWORT_MS = 30000
const TEMPI = [['1.1', 'Normal'], ['1.3', 'Schnell'], ['1.55', 'Sehr schnell']]
const TKEY = 'wd-schneemann-tempo'
const SKEY = 'wd-schneemann-hinweise-stumm'

let api = null
let on = false
let rec = null, hoert = false, spricht = false, wakeLock = null
let frage = null // offene Frage: { parse, resolve, key, hilfe, tasten, timer }
let laeuft = false // ein Ablauf (Meldung oder Befehl) ist gerade dran
let naechster = null // Befehl, der nach dem laufenden Ablauf drankommt
let letzteRolle = null
let wieder = null // Meldung, die der Befehl unterbrochen hat und danach erneut kommt
let gesehen = new Set()
let schlange = []
let letzteAnsage = ''
let neuSeitStart = false
let tempo = 1.3
try { tempo = +localStorage.getItem(TKEY) || 1.3 } catch (e) {}
let stumm = false // Fahrer: Objekt-Hinweise nicht vorlesen
try { stumm = localStorage.getItem(SKEY) === '1' } catch (e) {}
// Für die Auswertung: hatte der Fahrer die Objekt-Hinweise stumm geschaltet?
export const hinweiseStumm = () => stumm
function stummSetzen(v) {
  stumm = v
  try { localStorage.setItem(SKEY, v ? '1' : '0') } catch (e) {}
  if (ui.stumm) ui.stumm.setAttribute('aria-pressed', String(!v))
}
let ui = {}

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null
const kannSprechen = typeof window !== 'undefined' && 'speechSynthesis' in window
const $s = (sel) => document.querySelector(sel)
const sheetOffen = () => !!$s('#sheet.on')
const warte = (ms) => new Promise((r) => setTimeout(r, ms))

// ---------- Text für die Sprachausgabe ----------
const tourSprech = (id) => String(id).replace(/^([A-Za-zÄÖÜ]+)-?0*(\d+)$/, '$1 $2')
function sprechText(t) {
  return String(t)
    .replace(/\b([A-Z]{1,2})-0*(\d+)\b/g, '$1 $2')
    .replace(/\s*·\s*/g, ', ')
    .replace(/→/g, ', ')
    .replace(/\bMin\b/g, 'Minuten')
    .replace(/\bStd\b/g, 'Stunden')
    .replace(/\bAusn\./g, 'Ausnahmen')
    .replace(/°C/g, ' Grad')
    .replace(/−/g, 'minus ')
    .replace(/\s+,/g, ',')
    .replace(/,(\s*,)+/g, ',')
    .replace(/\s{2,}/g, ' ')
    .trim()
}
const plural = (n, ein, mehr) => `${n === 1 ? 'eine' : n} ${n === 1 ? ein : mehr}`
// "ist eine Tour" / "sind 3 Touren" / "ist keine Tour"
const anz = (n, w) => (n === 0 ? `ist keine ${w}` : n === 1 ? `ist eine ${w}` : `sind ${n} ${w}en`)
const liste = (a) => (a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1])
const norm = (s) => String(s || '').toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9: ]/g, ' ').replace(/\s+/g, ' ').trim()

// ---------- Sprachausgabe ----------
let stimme = null
function stimmeWaehlen() {
  if (!kannSprechen) return
  // Stimme in der gewählten Sprache (Deutsch, Englisch, Türkisch, Arabisch)
  const sr = spracheInfo().sr, kurz = sr.slice(0, 2)
  const vs = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(kurz))
  const genau = (v) => v.lang.toLowerCase().replace('_', '-') === sr.toLowerCase()
  stimme = (kurz === 'de' ? vs.find((v) => genau(v) && /google|anna|petra|helena|katja|markus/i.test(v.name)) : null) || vs.find((v) => genau(v) && /google|natural|premium|enhanced/i.test(v.name)) || vs.find(genau) || vs[0] || null
}
if (kannSprechen) { stimmeWaehlen(); speechSynthesis.onvoiceschanged = stimmeWaehlen }
// Sprache gewechselt: neue Stimme, Spracherkennung in der neuen Sprache neu starten
beiSprachwechsel(() => {
  if (kannSprechen) { stimmeWaehlen(); if (spricht) speechSynthesis.cancel() }
  if (rec) { const alt = rec; rec = null; hoert = false; try { alt.onend = null; alt.abort() } catch (e) {} }
  if (on && !spricht) hoerenStart()
})

function sagen(text, { merken = true, roh = false } = {}) {
  // Schneemann denkt deutsch, gesprochen wird in der gewählten Sprache.
  // roh: Text kommt schon in der gewählten Sprache (vom Sprachmodell)
  const t = sprechText(roh || sprache() === 'de' ? text : uebersetze(String(text)))
  merke('schneemann', t)
  if (merken) letzteAnsage = t
  zeigeGesagt(t)
  if (!kannSprechen || !on) return Promise.resolve()
  return new Promise((ok) => {
    spricht = true
    hoerenStopp()
    status()
    const u = new SpeechSynthesisUtterance(t)
    u.lang = spracheInfo().sr
    if (stimme) u.voice = stimme
    u.rate = tempo
    let fertig = false
    const ende = () => {
      if (fertig) return
      fertig = true
      clearTimeout(notbremse)
      spricht = false
      status()
      hoerenStart()
      ok()
    }
    // manche Browser melden das Ende nicht zuverlässig
    const notbremse = setTimeout(ende, 2000 + (t.length * 85) / tempo)
    u.onend = ende
    u.onerror = ende
    speechSynthesis.speak(u)
  })
}
// Sprechen abbrechen, z. B. wenn man auf dem Bildschirm schon geantwortet hat
function schweigen() {
  if (kannSprechen && spricht) speechSynthesis.cancel()
}

// kurzer Ton vor einer neuen Meldung
function ping() {
  try {
    const C = window.AudioContext || window.webkitAudioContext
    if (!C) return
    ping.ctx = ping.ctx || new C()
    const c = ping.ctx, t = c.currentTime
    ;[880, 1320].forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain()
      o.frequency.value = f
      g.gain.setValueAtTime(0.0001, t + i * 0.12)
      g.gain.exponentialRampToValueAtTime(0.25, t + i * 0.12 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.12 + 0.11)
      o.connect(g).connect(c.destination)
      o.start(t + i * 0.12)
      o.stop(t + i * 0.12 + 0.12)
    })
  } catch (e) {}
}

// ---------- Spracherkennung ----------
function hoerenStart() {
  if (!on || !SR || spricht || hoert) return
  try {
    if (!rec) {
      rec = new SR()
      rec.lang = spracheInfo().sr
      rec.continuous = true
      rec.interimResults = true
      rec.maxAlternatives = 1
      rec.onresult = (e) => {
        let zwischen = ''
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i]
          if (r.isFinal) verstehen(r[0].transcript)
          else zwischen += r[0].transcript
        }
        if (zwischen) zeigeGehoert(zwischen + ' …')
      }
      rec.onend = () => {
        hoert = false
        status()
        if (on && !spricht) setTimeout(hoerenStart, 250)
      }
      rec.onerror = (e) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          ui.hinweis.textContent = 'Das Mikrofon ist nicht freigegeben. In den Browser-Einstellungen das Mikrofon für diese Seite erlauben. Bis dahin unten tippen.'
          rec = null
        }
      }
    }
    rec.start()
    hoert = true
    status()
  } catch (e) {
    hoert = false
  }
}
function hoerenStopp() {
  if (rec && hoert) {
    try { rec.abort() } catch (e) {}
  }
  hoert = false
}

// ---------- Fragen stellen und Antworten verstehen ----------
const JA = /^(ja|jo|jap|jawohl|jep|ok|okay|klar|genau|richtig|passt|gerne|los|gut|stimmt)\b|^(bestatig|mach|zustimm|einverstanden|ausrufen|senden|anrufen|schick)/
const NEIN = /^(nein|nee|ne|no|nicht|halt|stopp?)\b|^(lieber nicht|ablehn)/
const SPAETER = /^(spater|zuruckstell|uberspring|nachste|gleich)/
const NOCHMAL = /(wiederhol|nochmal|noch mal|was hast du gesagt|wie bitte)/
const ABBRUCH = /^(abbrech|abbruch|vergiss es|lass es)/
const jaNein = (t) => (JA.test(t) ? { ja: true } : NEIN.test(t) ? { nein: true } : SPAETER.test(t) ? { spaeter: true } : null)

// Stellt eine Frage und wartet auf eine passende Antwort (per Sprache, Tippen oder Knopf).
// parse(t, roh) gibt ein Ergebnis zurück oder null, wenn die Antwort nicht passt.
function ask(text, { parse = jaNein, key = null, hilfe = 'Ja oder nein?', tasten = true } = {}) {
  return new Promise((resolve) => {
    if (!on) return resolve({ abbruch: true })
    // Die Frage gilt sofort, so kann man schon während der Ansage antworten
    frage = { parse, resolve, key, hilfe, tasten, timer: null, text }
    status()
    sagen(text).then(() => {
      if (frage && frage.resolve === resolve) {
        clearTimeout(frage.timer)
        frage.timer = setTimeout(() => antwort({ timeout: true }), ANTWORT_MS)
      }
    })
  })
}
function antwort(r) {
  const f = frage
  if (!f) return
  clearTimeout(f.timer)
  frage = null
  status()
  schweigen()
  f.resolve(r)
}

function verstehen(roh, { deutsch = false } = {}) {
  // Gehörtes zuerst ins Deutsche übertragen, dann wie immer verstehen
  let t = norm(deutsch ? roh : zuDeutsch(roh))
  if (!t) return
  zeigeGehoert(roh)
  const angesprochen = /\b(schneemann|schnee mann)\b/.test(t)
  t = t.replace(/\b(hey|hallo|ok)?\s*(schneemann|schnee mann)\b/g, '').trim()

  if (/^(aus|beenden|deaktivier|ausschalten)\b/.test(t) && angesprochen) return aus(true)
  if (/^assistent (aus|beenden)/.test(t)) return aus(true)
  if (NOCHMAL.test(t)) { schweigen(); return sagen(letzteAnsage || 'Ich habe noch nichts gesagt.', { merken: false }) }
  if (/^(hilfe|was kannst du)/.test(t)) return hilfe()

  merke('person', roh)
  if (frage) {
    if (ABBRUCH.test(t)) return antwort({ abbruch: true })
    // Kurze Antworten (ja, nein, später, eine Nummer) erkennt die App selbst, das geht sofort
    const r = frage.parse(t, roh)
    if (r) return antwort(r)
    if (kiBereit()) return kiVerstehen(roh, t, angesprochen)
    return regelnMitFrage(t, roh)
  }
  // Freie Sätze versteht das Sprachmodell; ohne Netz die eingebauten Regeln
  if (kiBereit()) return kiVerstehen(roh, t, angesprochen)
  return regeln(t, roh, angesprochen)
}

// Eingebaute Regeln (ohne Sprachmodell oder wenn es nicht erreichbar ist)
function regelnMitFrage(t, roh) {
  // Ein Befehl ("nachgeladen") hat Vorrang: offene Frage zurückstellen, Befehl danach ausführen
  const bf = befehl(t, roh)
  if (bf) return befehlNachFrage(bf)
  // Zwischenfrage beantworten, die offene Frage bleibt stehen
  const a = fragen(t)
  if (a) return sagen(a, { merken: false })
  schweigen()
  return sagen('Nicht verstanden. ' + frage.hilfe, { merken: false })
}
function regeln(t, roh, angesprochen) {
  const b = befehl(t, roh)
  if (b) return starte(b)
  const a = fragen(t)
  if (a) return sagen(a)
  if (angesprochen) return sagen('Nicht verstanden. Frag zum Beispiel: Wie viele Touren sind draußen?')
  // sonst: Gespräch im Hintergrund, nicht reagieren
}
function befehlNachFrage(bf) {
  naechster = bf
  wieder = frage.key || null
  return antwort({ spaeter: true, stumm: true })
}

// ---------- Sprachmodell (Server-Funktion "schneemann") ----------
// Das Modell führt nichts aus. Es übersetzt den Satz in einen Befehl, den die Regeln oben kennen,
// eine Frage, eine Antwort auf die offene Frage oder eine kurze Rückfrage.
const KI_URL = import.meta.env.VITE_SUPABASE_URL ? import.meta.env.VITE_SUPABASE_URL.replace(/\/$/, '') + '/functions/v1/schneemann' : ''
const KI_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''
const KI_AUS = import.meta.env.VITE_SCHNEEMANN_KI === 'aus'
let kiPause = 0 // bis wann das Modell als nicht erreichbar gilt
let kiSeq = 0
let denkt = false
let verlauf = []
function merke(wer, text) {
  if (!text) return
  verlauf.push({ wer, text: String(text).slice(0, 400) })
  if (verlauf.length > 12) verlauf = verlauf.slice(-12)
}
const kiBereit = () => !!KI_URL && !KI_AUS && Date.now() > kiPause && (typeof navigator === 'undefined' || navigator.onLine !== false)
function kiHinweis(t) { if (ui.ki) { ui.ki.textContent = t; ui.ki.hidden = !t } }

function kiLage() {
  const L = api.lage()
  return {
    uhrzeit: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }),
    rolle: L.rolle, name: L.name, eigenerStandort: L.geb, nurLesen: L.nurLesen,
    standorte: L.standorte,
    touren: L.touren.map((x) => ({ tour: x.id, standort: x.g, fahrer: x.fa, phase: x.phase, status: x.stat, erledigt: x.erledigt, objekte: x.objekte, gerufen: x.gerufen, ohneAntwort: x.keineAntwort, abgesagt: x.absage })),
    meldungen: (L.meldungen || []).slice(0, 15).map((m) => m.text),
    offeneFaelle: L.faelle, einschaetzung: L.ein, kontrolle: L.kontrolle,
    fahrer: L.fahrer || undefined, kontrollfahrer: L.role === 'kf' ? L.kontrollfahrer : undefined,
  }
}

async function kiFragen(text) {
  const ctl = new AbortController()
  const zeit = setTimeout(() => ctl.abort(), 12000)
  try {
    let auth = 'Bearer ' + KI_KEY
    const kopf = { 'Content-Type': 'application/json', apikey: KI_KEY }
    if (DEMO) kopf['x-schneemann-demo'] = '1'
    else {
      const { data } = await sb.auth.getSession()
      if (data && data.session) auth = 'Bearer ' + data.session.access_token
    }
    kopf.Authorization = auth
    const res = await fetch(KI_URL, {
      method: 'POST', headers: kopf, signal: ctl.signal,
      body: JSON.stringify({ text, rolle: api.lage().role, sprache: sprache(), lage: kiLage(), verlauf: verlauf.slice(0, -1), frage: frage ? { text: frage.text, hilfe: frage.hilfe } : null }),
    })
    const j = await res.json().catch(() => null)
    if (!res.ok || !j || !j.art) {
      // Nicht eingerichtet oder Limit: eine Weile mit den Regeln weiterarbeiten
      kiPause = Date.now() + (res.status === 429 ? 3600e3 : 5 * 60e3)
      kiHinweis(uebersetze('Sprachmodell nicht verbunden, Schneemann nutzt die eingebauten Befehle.'))
      return null
    }
    kiHinweis('')
    return j
  } catch (e) {
    kiPause = Date.now() + 60e3
    kiHinweis(uebersetze('Sprachmodell nicht erreichbar, Schneemann nutzt die eingebauten Befehle.'))
    return null
  } finally {
    clearTimeout(zeit)
  }
}

async function kiVerstehen(roh, t, angesprochen) {
  const seq = ++kiSeq
  const f = frage
  denkt = true
  status()
  const r = await kiFragen(roh)
  if (seq !== kiSeq) return // inzwischen wurde schon wieder etwas gesagt
  denkt = false
  status()
  if (!on) return
  // Die offene Frage ist inzwischen anders beantwortet oder geschlossen
  const offen = frage && frage === f ? frage : null
  if (!r) return offen ? regelnMitFrage(t, roh) : regeln(t, roh, angesprochen)
  const bt = norm(r.befehl)
  if (r.art === 'antwort_auf_frage' && offen) {
    const a = offen.parse(bt, r.befehl)
    if (a) return antwort(a)
    return sagen('Nicht verstanden. ' + offen.hilfe, { merken: false })
  }
  if (r.art === 'befehl' || (r.art === 'antwort_auf_frage' && !offen)) {
    const bf = befehl(bt, r.befehl)
    if (!bf) return r.text ? sagen(r.text, { roh: true }) : sagen('Das kann ich hier nicht auslösen. Bitte am Bildschirm.')
    return offen ? befehlNachFrage(bf) : starte(bf)
  }
  if (r.art === 'frage') {
    const a = fragen(bt)
    if (a) return sagen(a, { merken: !offen })
    if (r.text) return sagen(r.text, { roh: true, merken: !offen })
  }
  if (r.art === 'ignorieren' && !angesprochen && !offen) return
  if (r.text) return sagen(r.text, { roh: true, merken: !offen })
  if (offen) return sagen('Nicht verstanden. ' + offen.hilfe, { merken: false })
  if (angesprochen) return sagen('Nicht verstanden. Frag zum Beispiel: Wie viele Touren sind draußen?')
}

// Abläufe laufen nacheinander, nie zwei gleichzeitig
async function starte(fn) {
  if (laeuft) return sagen('Moment, erst die laufende Sache.', { merken: false })
  laeuft = true
  try { await fn() } catch (e) { console.error(e); await sagen('Das hat nicht geklappt. Bitte am Bildschirm prüfen.') } finally { laeuft = false }
  if (naechster) {
    const b = naechster
    if (wieder) { gesehen.add(wieder); schlange.unshift(wieder) }
    naechster = wieder = null
    return starte(b)
  }
  weiter()
}
// ---------- Fragen beantworten ----------
function scope(t, L) {
  const st = L.standorte.find((s) => norm(s.n).split(' ').some((w) => w.length > 3 && t.includes(w)))
  if (st) return { gs: [st.id], name: st.n, eins: true }
  if (/\b(alle|gesamt|insgesamt|uberall)\b/.test(t) || !L.geb) return { gs: L.standorte.map((s) => s.id), name: L.standorte.length > 1 ? 'allen Standorten zusammen' : (L.standorte[0] || {}).n, eins: L.standorte.length === 1 }
  return { gs: [L.geb], name: L.standorte.find((s) => s.id === L.geb)?.n || 'deinem Standort', eins: true }
}
const DRAUSSEN = ['zugesagt', 'angekommen', 'aktiv']

function fahrerFragen(t, L) {
  const f = L.fahrer
  if (!f) return null
  const n = f.naechstes
  if (/(erledigt|geschafft|fertig hab)/.test(t) && /(wie viel|was|hab ich)/.test(t)) return f.phase === 'aktiv' ? `${f.erledigt} von ${f.objekte} Objekten erledigt, noch ${f.rest}.` : 'Gerade läuft kein Einsatz.'
  if (/(was steht (noch )?an|wie viel(e)? noch|wie lange noch|wann bin ich fertig|was fehlt noch|wie weit)/.test(t)) {
    if (f.phase !== 'aktiv') return `Tour ${tourSprech(f.tour)}: ${f.ruf ? f.ruf.stufe + ', ' + f.ruf.zeit : 'kein Einsatz'}.`
    return `Noch ${f.rest} von ${f.objekte} Objekten.${f.restMin != null ? ` Bei deinem Tempo etwa ${f.restMin} Minuten.` : ''}${n ? ' Nächstes: ' + n.adr + '.' : ''}${f.schluessel ? ` ${f.schluessel === 1 ? 'Ein Schlüsselobjekt' : f.schluessel + ' Schlüsselobjekte'} noch offen.` : ''} Danach: ${f.nach}.`
  }
  if (/(flache|flachen)/.test(t)) return n ? `${n.adr}: ${n.fl || 'keine Fläche hinterlegt'}. ${n.taet}.` : 'Kein offenes Objekt.'
  if (/(schlussel)/.test(t)) return n && n.key ? `${n.adr}: Schlüssel ${n.key}. ${n.hin}` : n ? `${n.adr} ist kein Schlüsselobjekt.${f.schluessel ? ' Später kommen noch ' + f.schluessel + ' Schlüsselobjekte.' : ''}` : 'Kein offenes Objekt.'
  if (/(nachstes objekt|wohin|wo muss ich hin|adresse)/.test(t)) return n ? `Objekt ${n.nr}: ${n.adr}, ${n.kunde}. Frist ${n.frist}.` : 'Kein offenes Objekt.'
  if (/(auftrag|was soll ich machen)/.test(t)) return f.auftrag.length ? f.auftrag.join('. ') + '.' : 'Kein Auftrag.'
  if (/(reklamation|worauf achten|achten)/.test(t)) return n && n.hinweise.length ? 'Letztes Mal: ' + n.hinweise.map((h) => h.text).join('. ') + '.' : 'Am nächsten Objekt gab es keine Reklamation.'
  return null
}
function fragen(t) {
  const L = api.lage()
  const fa = L.role === 'fa' && fahrerFragen(t, L)
  if (fa) return fa
  if (L.role === 'kf' && /(wie viele punkte|wie weit|was fehlt)/.test(t)) {
    const k = L.kontrollfahrer, o = k.offen[0]
    return (o ? `Kontrollfahrt: ${o.done} von ${o.total} Punkten.` : 'Keine offene Kontrollfahrt.') + (k.route.offen.length ? ` Kontrollroute: noch ${k.route.offen.length}, als Nächstes ${k.route.offen[0]}.` : '') + (k.nacharbeit ? ` ${k.nacharbeit} Nacharbeit offen.` : '')
  }
  const sc = scope(t, L)
  const inS = (x) => sc.gs.includes(x.g)
  const gname = (g) => L.standorte.find((s) => s.id === g)?.n || g

  // Tour mit Kennung, z. B. "Tour S 2", "wie läuft tour p07"
  const tm = t.match(/\btour\s+([a-z])\s*(\d{1,3})\b/)
  if (tm) {
    const b = tm[1].toUpperCase(), n = parseInt(tm[2], 10)
    const tr = L.touren.find((x) => { const m = String(x.id).match(/^([A-Za-z]+)-?0*(\d+)$/); return m && m[1].toUpperCase() === b && +m[2] === n })
    if (tr) return `Tour ${tourSprech(tr.id)}, ${gname(tr.g)}, Fahrer ${tr.fa}: ${tr.stat}.` + (tr.phase === 'aktiv' ? ` ${tr.erledigt} von ${tr.objekte} Objekten erledigt.` : '')
    if (/\btour\b/.test(t)) return `Eine Tour ${b} ${n} kenne ich nicht.`
  }

  if (/(was liegt an|was ist offen|was gibt es|was gibts|was steht an|neuigkeiten|was muss ich|offene meldung|meldungen|lage|zusammenfassung|uberblick)/.test(t)) {
    const m = L.meldungen
    if (!m.length) return 'Gerade liegt nichts an. ' + kurzLage(L)
    schlange = m.map(keyOf)
    setTimeout(weiter, 50)
    return `Es ${m.length === 1 ? 'liegt eine Meldung' : 'liegen ' + m.length + ' Meldungen'} an. ${m.filter((x) => x.dringend).length ? 'Davon dringend: ' + m.filter((x) => x.dringend).length + '.' : ''} Ich gehe sie mit dir durch.`
  }

  if (/(reklamation|beschwerde|nacharbeit)/.test(t)) {
    const r = L.rek.filter((x) => !L.geb || inS(x)), off = r.filter((x) => x.status !== 'erledigt'), ent = r.filter((x) => x.status === 'entscheidung')
    const s = off.length === 0 ? 'Keine Reklamation ist offen' : off.length === 1 ? 'Eine Reklamation ist offen' : off.length + ' Reklamationen sind offen'
    return s + (r.length > off.length ? ', ' + (r.length - off.length) + ' erledigt' : '') + '.' + (ent.length ? ` ${ent.length === 1 ? 'Eine braucht' : ent.length + ' brauchen'} deine Entscheidung, weil kein passender Fahrer da ist.` : '')
  }

  if (/(soforthilfe|hilferuf|notfall|hindernis|kein zugang|falle|fall offen|zentrale)/.test(t)) {
    const f = L.faelle.filter((x) => !L.geb || inS(x))
    return f.length ? `Offen bei der Zentrale: ${liste(f.map((x) => `${x.typ} von ${x.von}, Tour ${tourSprech(x.tour)}${x.note ? ', ' + x.note.split(':')[0] : ''}`))}.` : 'Bei der Zentrale ist kein Fall offen.'
  }

  if (/(kontrollfahrt|kontrolle|befund|kontrollfahrer)/.test(t)) {
    return sc.gs.map((g) => {
      const k = L.kontrolle[g]
      if (!k) return `${gname(g)}: keine Kontrollfahrt.`
      if (k.status === 'befund') return `${gname(g)}: Befund von ${k.kf}, ${k.belag}, ${plural(k.emp.length, 'Tour', 'Touren')} empfohlen${k.emp.length ? ': ' + liste(k.emp.map(tourSprech)) : ''}.${k.note ? ' Notiz: ' + k.note + '.' : ''}`
      if (k.status === 'angefragt') return `${gname(g)}: Kontrollfahrt angefragt, ${k.kf} hat noch nicht bestätigt.`
      return `${gname(g)}: ${k.kf} ist unterwegs, ${k.done} von ${k.total} Punkten erfasst.`
    }).join(' ')
  }

  if (/(wetter|warnung|temperatur|grad|glatte|glatteis|schnee|frost|regen|kalt)/.test(t)) {
    const w = sc.gs.map((g) => [g, L.wetter[g]]).filter(([, x]) => x)
    if (!w.length) return 'Ich habe gerade keine Wetterdaten.'
    const warn = [...new Set(w.flatMap(([, x]) => x.warn))]
    return w.map(([g, x]) => `${gname(g)} ${x.temp == null ? 'ohne Messwert' : String(Math.round(x.temp * 10) / 10).replace('.', ',') + ' Grad'}${x.cond ? ', ' + x.cond : ''}`).join('. ') + '. ' + (warn.length ? 'Amtliche Warnung: ' + warn.slice(0, 2).join('. ') + '.' : 'Keine amtliche Warnung.')
  }

  if (/(einschatzung)/.test(t)) return sc.gs.map((g) => `${gname(g)}: ${L.ein[g] || 'keine Einschätzung'}`).join('. ') + '.'

  if (/(bewertung|note|auswertung|wie laufts|wie lauft es)/.test(t)) {
    const n = L.note(sc.gs)
    return n == null ? `Für ${sc.name} gibt es noch keine Bewertung. Die entsteht, sobald Touren gefahren werden.` : `Bewertung ${sc.name}: Note ${String(n.toFixed(1)).replace('.', ',')}.`
  }

  if (/(anfrage|freigabe|zustimmung|entscheidung)/.test(t)) {
    const v = L.vors.filter((x) => x.status === 'offen' && (!L.geb || inS(x)))
    return v.length ? `Offen bei der Gebietsleitung: ${liste(v.map((x) => `${gname(x.g)}, ${plural(x.tours.length, 'Tour', 'Touren')}`))}.` : 'Es liegt keine offene Anfrage bei der Gebietsleitung.'
  }

  if (/(\btour|touren|draussen|unterwegs|nicht geantwortet|keine antwort|abgesagt|nicht verfugbar)/.test(t)) {
    const ts = L.touren.filter(inS), ort = sc.eins ? 'In ' + sc.name : 'An ' + sc.name
    const dr = ts.filter((x) => DRAUSSEN.includes(x.phase)), akt = ts.filter((x) => x.phase === 'aktiv'), fertig = ts.filter((x) => x.phase === 'fertig')
    const ger = ts.filter((x) => x.gerufen && x.phase === 'ruhe'), still = ts.filter((x) => x.keineAntwort), abs = ts.filter((x) => x.absage && x.phase === 'ruhe')
    if (/(ohne antwort|nicht geantwortet|keine antwort|meldet sich nicht|reagiert nicht)/.test(t)) return still.length ? `Keine Antwort auf den Einsatzruf: ${liste(still.map((x) => tourSprech(x.id) + ' mit ' + x.fa))}.` : `${ort} gibt es keine Tour ohne Antwort.`
    if (/(abgesagt|nicht verfugbar|absage)/.test(t)) return abs.length ? `Nicht verfügbar: ${liste(abs.map((x) => tourSprech(x.id) + ', ' + x.fa))}.` : 'Niemand hat abgesagt.'
    if (/(fertig|erledigt|abgeschlossen)/.test(t)) return `${ort} ${anz(fertig.length, 'Tour')} von ${ts.length} fertig.`
    if (/(gerufen|ausgerufen)/.test(t) && !/draussen/.test(t)) return `${ort} ${anz(ts.filter((x) => x.gerufen).length, 'Tour')} verbindlich gerufen, ${ger.length} davon noch ohne Zusage.`
    if (/(welche|wer)/.test(t)) {
      if (!dr.length) return `${ort} ist gerade keine Tour draußen.`
      const top = dr.slice(0, 6).map((x) => `${tourSprech(x.id)} mit ${x.fa}${x.phase === 'aktiv' ? `, ${x.erledigt} von ${x.objekte}` : x.phase === 'angekommen' ? ', angekommen' : ', unterwegs zum Start'}`)
      return `Draußen sind ${liste(top)}${dr.length > 6 ? ` und ${dr.length - 6} weitere` : ''}.`
    }
    let s = dr.length === 0 ? `${ort} ist keine der ${ts.length} Touren draußen` : `${ort} ${dr.length === 1 ? 'ist eine' : 'sind ' + dr.length} von ${ts.length} Touren draußen`
    if (dr.length) s += `: ${akt.length} aktiv, ${dr.length - akt.length} auf dem Weg oder angekommen`
    s += '.'
    if (!sc.eins) {
      const pro = L.standorte.map((x) => [x.n, L.touren.filter((y) => y.g === x.id && DRAUSSEN.includes(y.phase)).length]).filter(([, n]) => n)
      if (pro.length > 1) s += ' ' + pro.map(([n, k]) => `${n} ${k}`).join(', ') + '.'
    }
    if (fertig.length) s += ` Fertig: ${fertig.length}.`
    if (ger.length) s += ` Gerufen, aber noch nicht zugesagt: ${ger.length}.`
    if (still.length) s += ` Ohne Antwort: ${liste(still.map((x) => tourSprech(x.id)))}.`
    return s
  }

  if (/(wie spat|uhrzeit|wie viel uhr)/.test(t)) return 'Es ist ' + new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr.'
  if (/(wer bin ich|welche rolle)/.test(t)) return `Du bist ${L.name}, ${L.rolle}${L.geb ? ', Standort ' + gname(L.geb) : ''}.`
  return null
}
function rollenLage(L) {
  const f = L.fahrer
  if (L.role === 'fa') return !f ? 'Dir ist keine Tour zugeordnet.' : f.phase === 'aktiv' ? `Tour ${tourSprech(f.tour)}, ${f.erledigt} von ${f.objekte} erledigt.` : `Tour ${tourSprech(f.tour)}, ${f.ruf ? f.ruf.stufe : 'kein Einsatz'}.`
  if (L.role === 'kf') return L.kontrollfahrer.offen.length ? 'Eine Kontrollfahrt ist offen.' : 'Keine offene Kontrollfahrt.'
  if (L.role === 'ez') return `${L.faelle.length === 1 ? 'Ein Fall' : L.faelle.length + ' Fälle'} offen.`
  if (L.role === 'ws') return ''
  return kurzLage(L)
}
function kurzLage(L) {
  const gs = L.geb ? [L.geb] : L.standorte.map((s) => s.id)
  const ts = L.touren.filter((x) => gs.includes(x.g)), dr = ts.filter((x) => DRAUSSEN.includes(x.phase)).length
  return dr === 0 ? `Keine der ${ts.length} Touren ist draußen.` : `${dr === 1 ? 'Eine' : dr} von ${ts.length} Touren ${dr === 1 ? 'ist' : 'sind'} draußen.`
}
function hilfe() {
  const L = api.lage()
  if (L.role === 'fa') return sagen('Ich sage dir das nächste Objekt an, Schlüssel, Flächen und Reklamationen vom letzten Mal. Frag: Was steht noch an? Wie lange noch? Flächen? Sag: Streugut leer, Nachgeladen, Erledigt, Hindernis, Soforthilfe, Hinweise aus. Beenden: Schneemann aus.')
  if (L.role !== 'gl' && L.role !== 'el' && L.role !== 'ceo') return sagen('Ich sage neue Meldungen an und lese die Antworten vor, die auf dem Bildschirm stehen. Antwort per Nummer oder Stichwort. Beenden: Schneemann aus.')
  return sagen(`Ich sage neue Meldungen an und frage, was zu tun ist. Antwort: Ja, Nein, Später, oder Abbrechen.${L.nurLesen ? ' Für die Geschäftsführung gebe ich nur Auskunft.' : ''} Fragen: Wie viele Touren sind draußen? Wer hat nicht geantwortet? Wie läuft Tour S 2? Was liegt an? Befund, Wetter, Reklamationen.${L.role === 'gl' ? ' Befehle: Einsatz vorbereiten, Kontrollfahrt anfragen, Einschätzung beobachten, Öffne Tour S 2.' : L.role === 'el' ? ' Befehle: Kontrollfahrt anfragen, Einsatz empfehlen für Spandau, Öffne Tour S 2.' : ''} Beenden: Schneemann aus.`)
}

// ---------- Werte aus gesprochenem Text ----------
const ZAHLW = { null: 0, ein: 1, eins: 1, eine: 1, zwei: 2, drei: 3, vier: 4, funf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwolf: 12, dreizehn: 13, vierzehn: 14, funfzehn: 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19, zwanzig: 20, dreissig: 30, vierzig: 40, funfzig: 50 }
function zahlen(t) {
  return t
    .replace(/\b(ein|zwei|drei|vier|funf|sechs|sieben|acht|neun)und(zwanzig|dreissig|vierzig|funfzig)\b/g, (m, a, b) => String(ZAHLW[a] + ZAHLW[b]))
    .replace(/\b(null|eins|ein|zwei|drei|vier|funf|sechs|sieben|acht|neun|zehn|elf|zwolf|dreizehn|vierzehn|funfzehn|sechzehn|siebzehn|achtzehn|neunzehn|zwanzig|dreissig|vierzig|funfzig)\b/g, (m) => String(ZAHLW[m]))
    .replace(/\bviertel\b/g, '15').replace(/\bdreiviertel\b/g, '45')
}
const hhmm = (h, m) => (h >= 0 && h < 24 && m >= 0 && m < 60 ? String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') : null)
// "um 5 uhr 30", "5:30", "halb 6", "in 20 minuten" → "05:30"
function zeitAus(t) {
  t = zahlen(t)
  let m = t.match(/\bin (\d{1,3}) minuten?\b/)
  if (m) { const d = new Date(Date.now() + +m[1] * 6e4); return hhmm(d.getHours(), d.getMinutes()) }
  m = t.match(/\bhalb (\d{1,2})\b/)
  if (m) return hhmm((+m[1] + 23) % 24, 30)
  m = t.match(/\b(\d{1,2}):(\d{2})\b/) || t.match(/\b(\d{1,2}) uhr(?: (\d{1,2}))?\b/) || t.match(/\bum (\d{1,2})(?: (\d{1,2}))?\b/)
  if (m) return hhmm(+m[1], +(m[2] || 0))
  return null
}
// Erkennt alle Einsatz-Einstellungen in einem Satz, z. B. "sofort, nur streuen, danach tanken"
function rufWerte(t) {
  const w = {}
  if (/vorwarn/.test(t)) w.stufe = 'vorwarnung'
  else if (/bereitschaft|bereithalten/.test(t)) w.stufe = 'bereitschaft'
  else if (/verbindlich|einsatzruf/.test(t)) w.stufe = 'einsatz'
  if (/\b(sofort|jetzt gleich|gleich los)\b/.test(t)) w.zeit = 'sofort'
  else {
    const v = zahlen(t).match(/\bvon (\d{1,2})(?::| uhr ?)?(\d{2})? bis (\d{1,2})(?::| uhr ?)?(\d{2})?/)
    if (v) { w.von = hhmm(+v[1], +(v[2] || 0)); w.bis = hhmm(+v[3], +(v[4] || 0)) }
    else { const z = zeitAus(t); if (z) w.zeit = z }
  }
  if (/fegen und streuen|streuen und fegen|beides/.test(t) && !/tank|belad/.test(t)) w.taet = 'beides'
  else if (/fegen/.test(t) && !/streuen/.test(t)) w.taet = 'fegen'
  else if (/streuen/.test(t) && !/fegen/.test(t)) w.taet = 'streuen'
  if (/standort|betriebshof|hof\b|depot/.test(t)) w.start = 'hub'
  else if (/objekt|direkt/.test(t)) w.start = 'objekt'
  const n = t.match(/\b(danach|nachher|anschliessend|nach dem einsatz)\b(.*)$/)
  const nt = n ? n[2] : /tank|belad/.test(t) ? t : ''
  if (nt) {
    if (/nichts|gar nicht|kein/.test(nt)) w.nach = 'nichts'
    else if (/tank/.test(nt) && /belad|laden/.test(nt)) w.nach = 'beides'
    else if (/tank/.test(nt)) w.nach = 'tanken'
    else if (/belad|laden/.test(nt)) w.nach = 'beladen'
  }
  return w
}
// Tour-Kennungen aus Text, z. B. "k 7 und k 10" → ['K-07', 'K-10'] (nur bekannte)
function tourenAus(t, ids) {
  const out = []
  for (const m of zahlen(t).matchAll(/\b([a-z])\s*-?\s*(\d{1,3})\b/g)) {
    const id = ids.find((x) => { const k = String(x).match(/^([A-Za-z]+)-?0*(\d+)$/); return k && k[1].toLowerCase() === m[1] && +k[2] === +m[2] })
    if (id && !out.includes(id)) out.push(id)
  }
  return out
}

// ---------- Formular auf dem Bildschirm bedienen ----------
// Alles, was Schneemann einträgt, passiert sichtbar im selben Formular wie per Finger.
const chipAn = (g) => $s(`#sheet [data-chip="${g}"].on`)
const chipText = (g) => (chipAn(g) ? deText(chipAn(g)).trim() : '')
function chipSetzen(g, v) {
  const c = $s(`#sheet [data-chip="${g}"][data-val="${v}"]`)
  if (c && !c.classList.contains('on')) c.click()
  return !!c
}
function feldSetzen(id, v) {
  const i = $s('#sheet #' + id)
  if (!i) return
  i.value = v
  i.dispatchEvent(new Event('input', { bubbles: true }))
  i.dispatchEvent(new Event('change', { bubbles: true }))
}
const gewaehlt = () => [...document.querySelectorAll('#sheet .check input:checked')].map((i) => i.value)
const waehlbar = () => [...document.querySelectorAll('#sheet .check input:not(:disabled)')].map((i) => i.value)
function tourenSetzen(ids) {
  document.querySelectorAll('#sheet .check input:not(:disabled)').forEach((i) => { i.checked = ids.includes(i.value) })
  $s('#sheet .sbd').dispatchEvent(new Event('change', { bubbles: true }))
}
const zusammenfassung = () => ($s('#rufSum') ? deText($s('#rufSum')) : '')
const toastText = () => { const t = $s('#toast.on span'); return t ? deText(t) : '' }
async function ergebnis(ok) {
  await warte(30)
  if (sheetOffen()) {
    const e = $s('#sheet #err')
    return sagen((e && deText(e)) || 'Das ging nicht. Bitte am Bildschirm prüfen.')
  }
  return sagen(toastText() ? toastText() + '.' : ok)
}
const erledigtNicht = (r) => (r.stumm ? Promise.resolve() : sagen(r.timeout ? 'Keine Antwort, es bleibt auf dem Bildschirm.' : r.weg ? 'Hat sich erledigt.' : 'Gut, nichts geändert.'))

// Einsatz rufen: dieselben Schritte wie im Formular „Touren rufen“
async function rufDialog(key) {
  await warte(30)
  if (!sheetOffen() || !$s('#rufSum')) return sagen('Ausgerufen wird vom Einsatzleiter am Standort.')
  const erledigt = new Set()
  const anwenden = (w) => {
    if (w.stufe && chipSetzen('stufe', w.stufe)) erledigt.add('stufe')
    if (w.zeit === 'sofort' && chipSetzen('zm', 'sofort')) erledigt.add('zeit')
    else if (w.zeit) { chipSetzen('zm', 'zeit'); feldSetzen('rufZeit', w.zeit); erledigt.add('zeit') }
    if (w.von) { feldSetzen('vVon', w.von); if (w.bis) feldSetzen('vBis', w.bis); erledigt.add('zeit') }
    if (w.taet && chipSetzen('taet', w.taet)) erledigt.add('taet')
    if (w.start && chipSetzen('start', w.start)) erledigt.add('start')
    if (w.nach && chipSetzen('nach', w.nach)) erledigt.add('nach')
  }
  const REST = /(rest|alles andere|sonst alles) (wie|so)|wie vorgeschlagen|standard/
  let rest = false
  // Ein Schritt: fragt nur, wenn der Wert noch nicht genannt wurde
  const schritt = async (feld, text, hilfe, eigen) => {
    if (rest || erledigt.has(feld)) return true
    let frageText = text
    for (;;) {
    const r = await ask(frageText, {
      key, hilfe,
      parse: (t, roh) => {
        if (REST.test(t)) return { rest: true }
        if (eigen) { const e = eigen(t, roh); if (e) return e }
        const w = rufWerte(t)
        if (Object.keys(w).length) return { w }
        if (JA.test(t) || /^(weiter|so|lassen|bleibt)\b/.test(t)) return { ok: true }
        if (NEIN.test(t)) return { nein: true }
        return null
      },
    })
    if (r.timeout || r.abbruch || r.weg) return false
    // "Nein" heißt hier: anderer Wert gewünscht
    if (r.nein) { frageText = hilfe; continue }
    if (r.rest) rest = true
    if (r.w) anwenden(r.w)
    if (r.w && !erledigt.has(feld) && !r.rest) { frageText = text; continue }
    erledigt.add(feld)
    return true
    }
  }
  const aus = async () => { api.closeSheet(); await sagen('Abgebrochen, nichts gesendet.') }
  // 1 Touren
  const ids = waehlbar()
  const tourText = () => (gewaehlt().length ? 'Touren ' + liste(gewaehlt().map(tourSprech)) + '. Passt?' : 'Welche Touren? Alle, empfohlene, oder Touren nennen.')
  for (;;) {
    const r = await ask(tourText(), {
      key, hilfe: 'Passt, alle, empfohlene, oder Touren nennen.',
      parse: (t) => {
        if (REST.test(t)) return { rest: true }
        const ts = tourenAus(t, ids)
        if (ts.length) return { ts }
        if (/\balle\b/.test(t)) return { sel: 'all' }
        if (/empfohl/.test(t)) return { sel: 'emp' }
        if (JA.test(t)) return { ok: true }
        if (NEIN.test(t)) return { leer: true }
        const w = rufWerte(t)
        return Object.keys(w).length ? { w } : null
      },
    })
    if (r.timeout || r.abbruch || r.weg) return aus()
    if (r.ts) tourenSetzen(r.ts)
    if (r.sel) { const b = $s(`#sheet [data-act="rufSel"][data-arg="${r.sel}"]`); if (b) b.click() }
    if (r.leer) tourenSetzen([])
    if (r.w) anwenden(r.w)
    if (r.rest) rest = true
    await warte(20)
    if (gewaehlt().length && (r.ok || r.rest || r.w)) break
    if (gewaehlt().length && (r.ts || r.sel)) continue
  }
  // 2 bis 6: Stufe, Zeit, Tätigkeit, Start, Nach dem Einsatz
  if (!(await schritt('stufe', (chipText('stufe') || 'Verbindlicher Einsatzruf') + '?', 'Einsatz, Bereitschaft oder Vorwarnung?'))) return aus()
  const einsatz = (chipAn('stufe') || {}).dataset?.val === 'einsatz'
  const zeitText = einsatz ? ((chipAn('zm') || {}).dataset?.val === 'sofort' ? 'Start sofort?' : 'Start um ' + $s('#rufZeit').value + '?') : `Bereithalten von ${$s('#vVon').value} bis ${$s('#vBis').value}?`
  if (!(await schritt('zeit', zeitText, einsatz ? 'Sofort, oder eine Uhrzeit wie 5 Uhr 30.' : 'Zum Beispiel: von 4 bis 8 Uhr.'))) return aus()
  if (!(await schritt('taet', chipText('taet') + '?', 'Fegen, streuen oder beides?'))) return aus()
  if (!(await schritt('start', (chipText('start') || 'Am Standort') + ' starten?', 'Am Standort oder direkt am ersten Objekt?'))) return aus()
  if (!(await schritt('nach', 'Danach ' + chipText('nach') + '?', 'Tanken und beladen, nur tanken, nur beladen, oder nichts?'))) return aus()
  // 7 Hinweis an die Fahrer
  if (!rest && $s('#rufNote')) {
    const r = await ask('Hinweis an die Fahrer?', {
      key, hilfe: 'Sag den Hinweis, oder: kein Hinweis.',
      parse: (t, roh) => (/^(kein|keiner|nein|ohne|nichts|weiter|passt)\b/.test(t) ? { ok: true } : { text: String(roh).trim() }),
    })
    if (r.timeout || r.abbruch || r.weg) return aus()
    if (r.text) feldSetzen('rufNote', r.text)
  }
  // Zusammenfassung vom Bildschirm vorlesen, erst dann senden
  await warte(20)
  for (;;) {
    const r = await ask(zusammenfassung() + '. Senden?', {
      key, hilfe: 'Senden, oder sag, was du ändern willst.',
      parse: (t) => {
        if (JA.test(t)) return { ja: true }
        if (NEIN.test(t)) return { nein: true }
        const w = rufWerte(t)
        return Object.keys(w).length ? { w } : null
      },
    })
    if (r.w) { anwenden(r.w); await warte(20); continue }
    if (!r.ja) return aus()
    await api.run('rufSend', '')
    return ergebnis('Gesendet.')
  }
}

// Auswahl in einem Formular-Feld (Fahrer, Fahrzeug) per Name treffen, dann bestätigen
async function auswahlDialog(key, feldId, was, act, arg, ok) {
  await warte(30)
  const sel = $s('#sheet #' + feldId)
  if (!sel || !sel.options.length) { api.closeSheet(); return sagen(`Kein ${was} frei. Bitte am Bildschirm entscheiden.`) }
  const opts = [...sel.options]
  for (;;) {
    const cur = deText(sel.options[sel.selectedIndex]).split('·')[0].trim()
    const r = await ask(`${was}: ${cur}?`, {
      key, hilfe: `Ja, oder einen anderen ${was} nennen.`,
      parse: (t) => {
        if (JA.test(t)) return { ja: true }
        const o = opts.find((x) => norm(deText(x)).split(' ').some((w) => w.length > 2 && t.split(' ').includes(w)))
        if (o) return { v: o.value }
        if (/^(andere|nachste|weiter)/.test(t)) return { next: true }
        if (NEIN.test(t)) return { nein: true }
        return null
      },
    })
    if (r.v) { sel.value = r.v; continue }
    if (r.next) { sel.selectedIndex = (sel.selectedIndex + 1) % opts.length; continue }
    if (!r.ja) { api.closeSheet(); return erledigtNicht(r) }
    await api.run(act, arg)
    return ergebnis(ok)
  }
}

// Kontrollfahrt anfragen: dieselben Felder wie im Formular
async function kfDialog() {
  await api.run('kfReq', '')
  await warte(30)
  if (!sheetOffen()) return
  const L = api.lage()
  if ($s('#sheet [data-chip="scope"]')) {
    const r = await ask('Kontrollfahrt für alle Standorte?', {
      hilfe: 'Alle, oder Standorte nennen.',
      parse: (t) => {
        const st = L.standorte.filter((s) => norm(s.n).split(' ').some((w) => w.length > 3 && t.includes(w)))
        if (st.length) return { st }
        if (JA.test(t) || /\balle\b/.test(t)) return { ja: true }
        return NEIN.test(t) ? { nein: true } : null
      },
    })
    if (r.timeout || r.abbruch || r.nein) { api.closeSheet(); return erledigtNicht(r) }
    if (r.st) {
      chipSetzen('scope', r.st.length === 1 ? 'einzeln' : 'standort')
      document.querySelectorAll('#sheet [data-chip="sts"]').forEach((c) => { const soll = r.st.some((s) => s.id === c.dataset.val); if (soll !== c.classList.contains('on')) c.click() })
    }
  }
  const r2 = await ask(`Start ${$s('#kfZeit').value === new Date().toTimeString().slice(0, 5) ? 'jetzt' : 'um ' + $s('#kfZeit').value}?`, {
    hilfe: 'Ja, oder eine Uhrzeit nennen.',
    parse: (t) => { const z = zeitAus(t); if (z) return { z }; if (JA.test(t) || /jetzt|sofort/.test(t)) return { ja: true }; return NEIN.test(t) ? { nein: true } : null },
  })
  if (r2.timeout || r2.abbruch || r2.nein) { api.closeSheet(); return erledigtNicht(r2) }
  if (r2.z) feldSetzen('kfZeit', r2.z)
  await api.run('kfSend', '')
  return ergebnis('Kontrollfahrt angefragt.')
}

// ---------- Meldungen ansagen ----------
const keyOf = (m) => m.act + ':' + m.voice + ':' + norm(m.text).replace(/\d+/g, '#')
function pruefen() {
  if (!on || !api) return
  const L = api.lage()
  if (!ROLLEN.includes(L.role)) return aus(false)
  const ms = L.meldungen, keys = new Set(ms.map(keyOf))
  ms.forEach((m) => {
    const k = keyOf(m)
    if (!gesehen.has(k)) {
      gesehen.add(k)
      schlange.push(k)
    }
  })
  schlange = schlange.filter((k) => keys.has(k))
  // Meldung wurde inzwischen am Bildschirm (oder von jemand anderem) erledigt
  if (frage && frage.key && !keys.has(frage.key) && !sheetOffen()) antwort({ weg: true })
  weiter()
}
function weiter() {
  if (!on || laeuft || !schlange.length) return
  starte(async () => {
    while (on && schlange.length) {
      const k = schlange.shift(), m = api.lage().meldungen.find((x) => keyOf(x) === k)
      if (m) await ablauf(m)
    }
  })
}

async function ablauf(m) {
  const L = api.lage()
  if (neuSeitStart) ping()
  const text = (neuSeitStart ? ANSAGE + ' ' : '') + m.text.replace(/[.!?\s]+$/, '') + '.'
  zeigeGehoert('')
  if (L.nurLesen) return sagen(text)
  const [art, id] = m.voice.split(':')
  const key = keyOf(m)
  const frag = (f, o = {}) => ask(text + ' ' + f, { key, ...o })

  if (art === 'ausrufen') {
    const v = L.vors.find((x) => x.id === id)
    const r = await frag(`${v ? v.cfg + '.' : ''} Ausrufen?`, { hilfe: 'Ja, ändern, oder später.', parse: (t) => (/andern|anpass|aender/.test(t) ? { aendern: true } : jaNein(t)) })
    if (r.aendern) { await api.run('anpassen', id); return rufDialog(key) }
    if (!r.ja) return erledigtNicht(r)
    await api.run('ausrufen', id)
    return ergebnis('Ausgerufen.')
  }
  if (art === 'eigen') {
    const r = await frag('Eigenmächtig ausrufen? Wird dokumentiert.')
    if (!r.ja) return erledigtNicht(r)
    await api.run('eigen', id)
    return ergebnis('Eigenmächtig ausgerufen.')
  }
  if (art === 'anrufen') {
    const tel = L.tel(id)
    if (!tel) return sagen(text + ' Keine Telefonnummer hinterlegt.')
    const r = await frag(`${L.nm(id)} anrufen?`)
    if (!r.ja) return erledigtNicht(r)
    await sagen('Ich rufe an.')
    location.href = 'tel:' + tel.replace(/[^\d+]/g, '')
    return
  }
  if (art === 'keineAntwort') {
    const [tid, pid] = id.split('|'), tel = L.tel(pid)
    const r = await frag(`${tel ? 'Anrufen oder anderen Fahrer rufen?' : 'Anderen Fahrer rufen?'}`, { hilfe: 'Anrufen, anderer Fahrer, oder später.', parse: (t) => (/anruf|telefon/.test(t) ? { anruf: true } : /ander|neu|ersatz|jemand/.test(t) ? { neu: true } : JA.test(t) && !tel ? { neu: true } : jaNein(t)) })
    if (r.anruf && tel) { await sagen('Ich rufe an.'); location.href = 'tel:' + tel.replace(/[^\d+]/g, ''); return }
    if (!r.neu) return erledigtNicht(r)
    await api.run('tour', tid)
    return auswahlDialog(key, 'newFa', 'Fahrer', 'reassign', tid, 'Neuer Fahrer gerufen.')
  }
  if (art === 'neu') {
    const r = await frag('Anderen Fahrer rufen?')
    if (!r.ja) return erledigtNicht(r)
    await api.run('tour', id)
    return auswahlDialog(key, 'newFa', 'Fahrer', 'reassign', id, 'Neuer Fahrer gerufen.')
  }
  if (art === 'ersatz') {
    const r = await frag('Ersatzfahrzeug zuweisen?')
    if (!r.ja) return erledigtNicht(r)
    await api.run('tour', id)
    return auswahlDialog(key, 'newFz', 'Fahrzeug', 'ersatz', id, 'Ersatzfahrzeug zugewiesen.')
  }
  if (art === 'rekFa') {
    const r = await frag('Fahrer bestimmen?')
    if (!r.ja) return erledigtNicht(r)
    await api.run('rekAssign', id)
    return auswahlDialog(key, 'raFa', 'Fahrer', 'rekAssignOk', id, 'Reklamation zugewiesen.')
  }
  if (art === 'frei') {
    const v = L.vors.find((x) => x.id === id)
    const k = v && L.kontrolle[v.g]
    const info = [v && v.cfg, k && k.status === 'befund' ? `Befund ${k.belag}` : 'Kein Befund', v && L.ein[v.g] ? 'Einsatzleiter: ' + L.ein[v.g] : ''].filter(Boolean).join('. ')
    const r = await frag(info + '. Zustimmen?', { hilfe: 'Ja, nein, oder später.' })
    if (r.ja) {
      await api.run('frei', id)
      await api.run('freiOk', id)
      return ergebnis('Zugestimmt.')
    }
    if (!r.nein) return erledigtNicht(r)
    const gr = [[/beobacht/, 'Lage weiter beobachten'], [/kontroll/, 'Erst Kontrollfahrt abwarten'], [/bereitschaft/, 'Nur Bereitschaft schicken']]
    const g = await ask('Grund? Beobachten, Kontrollfahrt abwarten, oder nur Bereitschaft.', { key, hilfe: 'Beobachten, Kontrollfahrt, oder Bereitschaft.', parse: (t) => { const x = gr.find(([re]) => re.test(t)); return x ? { g: x[1] } : null } })
    if (!g.g) return erledigtNicht(g)
    await api.run('frei', id)
    const c = $s(`#sheet [data-chip="grund"][data-val="${g.g}"]`)
    if (c) c.click()
    await api.run('freiNein', id)
    return ergebnis(`Nein gesendet: ${g.g}.`)
  }
  if (art === 'glBefund' || art === 'elBefund') {
    const b = L.befunde[id]
    const gelesen = async () => { await api.run('kfView', id); api.closeSheet() }
    const kb = b && L.kontrolle[b.g]
    const was = kb && kb.status === 'befund' ? `${kb.belag}${kb.note ? ', ' + kb.note : ''}. ` : ''
    if (!b || !b.emp.length) { await sagen(text + ' ' + was); return gelesen() }
    if (art === 'glBefund') {
      const r = await frag(`${was}Empfohlen ${liste(b.emp.map(tourSprech))}. Einsatz vorbereiten?`)
      await gelesen()
      if (!r.ja) return r.nein ? sagen('Als gelesen markiert.') : erledigtNicht(r)
      await api.run('ruf', b.emp.join(','))
      return rufDialog(key)
    }
    const r = await frag(`${was}Einsatzleiter den Einsatz für ${liste(b.emp.map(tourSprech))} empfehlen?`)
    await gelesen()
    if (!r.ja) return r.nein ? sagen('Als gelesen markiert.') : erledigtNicht(r)
    await api.run('empf', b.g)
    await warte(30)
    if (!sheetOffen()) return sagen(toastText() || 'Dort ist schon alles gerufen oder angefragt.')
    const r2 = await ask(`Empfehlung für ${liste(gewaehlt().map(tourSprech))} senden?`, { key })
    if (!r2.ja) { api.closeSheet(); return erledigtNicht(r2) }
    await api.run('empfSend', b.g)
    return ergebnis('Empfehlung gesendet.')
  }
  // ----- Fahrer -----
  if (art === 'faRuf') {
    const f = L.fahrer
    const r = await ask(`${text} ${f.auftrag.join('. ')}. Zusagen?`, { key, hilfe: 'Zusagen, nicht verfügbar, oder später.', parse: (t) => (/nicht verfugbar|kann nicht|absag/.test(t) ? { nein: true } : /zusag/.test(t) ? { ja: true } : jaNein(t)) })
    if (r.ja) {
      // Der Auftrag wurde vorgelesen und bestätigt: dieselben Haken wie auf dem Bildschirm
      await api.run('rufJa', id)
      await warte(30)
      document.querySelectorAll('#sheet [data-auf]').forEach((b) => { b.checked = true })
      await api.run('rufJaOk', id)
      return ergebnis('Zugesagt.')
    }
    if (!r.nein) return erledigtNicht(r)
    const r2 = await ask('Als nicht verfügbar melden?', { key })
    if (!r2.ja) return erledigtNicht(r2)
    await api.run('rufNein', id)
    return ergebnis('Die Leitung ist informiert.')
  }
  if (art === 'faAck') {
    const r = await frag('Bestätigen?')
    if (!r.ja) return erledigtNicht(r)
    await api.run('rufAck', id)
    return sagen('Bestätigt.')
  }
  if (art === 'faNa') return sagen(text + ' Fahr als Nächstes dorthin zurück.')
  if (art === 'faObj') {
    const f = L.fahrer, o = f && f.naechstes
    if (!o) return
    if (stumm) return sagen(`Nächstes Objekt: ${o.adr}.`)
    const teile = [`${neuSeitStart ? ANSAGE + ' ' : ''}Nächstes Objekt, ${o.nr} von ${f.objekte}: ${o.adr}, ${o.kunde}.`]
    if (o.key) teile.push(`Schlüsselobjekt${o.hin ? ': ' + o.hin : ''}.`)
    teile.push(`Frist ${o.frist}.${o.prio ? ' Wird kontrolliert.' : ''}`)
    if (o.hinweise.length) teile.push(`Achtung, Reklamation vom letzten Einsatz: ${o.hinweise.map((h) => h.text).join('. ')}.${o.hinweise.some((h) => h.foto) ? ' Foto auf dem Bildschirm.' : ''}`)
    if (f.danach && f.danach.key) teile.push(`Danach kommt ein Schlüsselobjekt: ${f.danach.adr}.`)
    if (o.fl) {
      const r = await ask(teile.join(' ') + ' Flächen hören?', { key })
      if (r.ja) await sagen(`${o.fl}. ${o.taet}.${o.hin && !o.key ? ' Hinweis: ' + o.hin + '.' : ''}`)
      else if (r.weg || r.abbruch) return
    } else await sagen(teile.join(' '))
    if (o.hinweise.length) {
      const r = await ask('Achtest du diesmal darauf?', { key })
      if (!r.ja) return erledigtNicht(r)
      await api.run('hinOk', o.id)
      return sagen('Danke. Danach den Nachweis erfassen.')
    }
    return
  }
  if (art === 'pop') return wahlDialog('#pop.on', key, text)
  // ----- Kontrollfahrer, Zentrale, Einsatzleiter -----
  if (art === 'kfOk') {
    const r = await frag('Bestätigen?')
    if (!r.ja) return erledigtNicht(r)
    await api.run('kfOk', id)
    return sagen('Bestätigt. Die Route steht auf dem Bildschirm.')
  }
  if (art === 'ezFall') return wahlDialog(`#main`, key, text, (b) => b.dataset.act === 'faAns' && b.dataset.arg.startsWith(id + '|'))
  if (art === 'nlBereit') {
    const r = await frag('Ist jemand am Streuplatz?', { hilfe: 'Ja, sobald jemand dort ist, oder später.' })
    if (!r.ja) return erledigtNicht(r)
    await api.run('nlBereit', id)
    return ergebnis('Fahrer weiß Bescheid.')
  }
  if (art === 'gespraech') {
    const r = await frag('Gespräch vereinbaren? Ich öffne die Details.')
    if (!r.ja) return erledigtNicht(r)
    await api.run('gespraech', id)
    const r2 = await ask('Ist das Gespräch vereinbart?', { key })
    if (!r2.ja) { api.closeSheet(); return erledigtNicht(r2) }
    await api.run('gespraechOk', id)
    return ergebnis('Vermerkt.')
  }
  // Meldungen ohne eigenen Sprachschritt
  if (m.dringend) {
    const r = await frag('Am Bildschirm öffnen?')
    if (!r.ja) return erledigtNicht(r)
    await api.run(m.act, m.arg)
    return sagen('Ist offen.')
  }
  return sagen(text)
}

// Auswahl unter den Knöpfen, die gerade auf dem Bildschirm stehen (Pop-up oder Karte):
// vorlesen, Antwort per Nummer oder Stichwort, dann denselben Knopf drücken
const ORDNUNG = { erst: 1, eins: 1, zweit: 2, zwei: 2, dritt: 3, drei: 3, viert: 4, vier: 4 }
function wahl(t, labels) {
  const z = zahlen(t).match(/\b([1-9])\b/) || t.match(/\b(erst|zweit|dritt|viert)/)
  if (z) { const i = (+z[1] || ORDNUNG[z[1]]) - 1; if (i >= 0 && i < labels.length) return { i } }
  const ws = t.split(' ').filter((w) => w.length > 3)
  let best = -1, bestN = 0
  labels.forEach((l, i) => { const n = norm(l).split(' ').filter((w) => ws.includes(w)).length; if (n > bestN) { bestN = n; best = i } })
  return best >= 0 ? { i: best } : null
}
async function wahlDialog(sel, key, text, filter) {
  await warte(30)
  const knoepfe = () => [...document.querySelectorAll(sel + ' button[data-act]')].filter((b) => (filter ? filter(b) : true))
  const bs = knoepfe()
  if (!bs.length) return sagen(text)
  const labels = bs.map((b) => deText(b).trim())
  let frageText, parse
  if (bs.length === 1) { frageText = labels[0] + '?'; parse = (t) => (JA.test(t) ? { i: 0 } : jaNein(t)) }
  else if (bs.length === 2 && /^ja/i.test(labels[0])) { frageText = ''; parse = (t) => (JA.test(t) ? { i: 0 } : NEIN.test(t) ? { i: 1 } : SPAETER.test(t) ? { spaeter: true } : null) }
  else { frageText = labels.map((l, i) => `${i + 1}: ${l}`).join('. ') + '.'; parse = (t) => wahl(t, labels) || (SPAETER.test(t) ? { spaeter: true } : null) }
  const r = await ask(text + ' ' + frageText, { key, parse, hilfe: bs.length > 2 ? 'Nummer oder Stichwort.' : 'Ja oder nein?' })
  if (r.i == null) return erledigtNicht(r)
  const b = knoepfe().find((x) => deText(x).trim() === labels[r.i])
  if (!b) return sagen('Hat sich erledigt.')
  b.click()
  await warte(50)
  return sagen(toastText() ? toastText() + '.' : 'Erledigt: ' + labels[r.i] + '.')
}

// Hauptknopf eines geöffneten Formulars auslösen (Schieben oder Tippen, wie am Bildschirm)
async function formularSenden(frageText, key) {
  await warte(30)
  const b = $s('#sheet.on .sft [data-slide], #sheet.on .sft [data-act]')
  if (!b) return sagen('Das Formular ist offen, bitte am Bildschirm abschließen.')
  const r = await ask(frageText, { key })
  if (!r.ja) { api.closeSheet(); return erledigtNicht(r) }
  await api.run(b.dataset.slide || b.dataset.act, b.dataset.arg || '')
  return ergebnis('Gesendet.')
}

function fahrerBefehl(t, L) {
  const f = L.fahrer
  // Fragen sind keine Befehle ("Wie viele sind erledigt?")
  if (/^(wie|was|wann|wo|welche|wer|gibt es|habe ich|hab ich|ist|sind)\b/.test(t)) return null
  if (/(hinweise|ansagen|objekt hinweise) (aus|stumm)|stumm schalten/.test(t)) return () => { stummSetzen(true); return sagen('Objekt-Hinweise sind stumm. Ich sage nur noch die Adresse.') }
  if (/(hinweise|ansagen|objekt hinweise) (an|ein|wieder)/.test(t)) return () => { stummSetzen(false); return sagen('Objekt-Hinweise sind wieder an.') }
  if (!f) return null
  if (/(nachgeladen|wieder (voll|beladen)|fertig (geladen|beladen))/.test(t)) return async () => { if (!f.nlOffen) return sagen('Es ist kein Nachladen gemeldet.'); await api.run('nachgeladen', f.tour); return ergebnis('Nachgeladen, weiter.') }
  if (/(streugut|salz|splitt|granulat|streuer).*(leer|alle|aus|weg)|nachladen|kein (streugut|salz)|muss (neu )?(laden|beladen)/.test(t)) return async () => {
    if (f.phase !== 'aktiv') return sagen('Nachladen geht nur während der Tour.')
    if (f.nlOffen) return sagen('Ist schon gemeldet. Sag „nachgeladen“, wenn du wieder voll bist.')
    await api.run('nachladen', f.tour)
    return formularSenden('Dem Einsatzleiter melden: Streugut leer, du kommst zum Nachladen?', null)
  }
  if (/(soforthilfe|notfall|unfall|festgefahren)/.test(t)) return async () => { await api.run('hilfe', f.tour); return formularSenden('Soforthilfe an Zentrale und Einsatzleiter senden? Bei Verletzten zuerst 112.', null) }
  if (/(hindernis|komme nicht rein|kein zugang|zugang)/.test(t) && f.naechstes) return async () => { await api.run('ausnahme', f.tour + '|' + f.naechstes.id); return sagen('Hindernis melden ist offen. Grund und Foto am Bildschirm.') }
  if (/(erledigt|nachweis|fertig hier)/.test(t) && f.naechstes) return async () => {
    if (f.naechstes.hinweise.length) return sagen('Erst die Reklamation vom letzten Einsatz bestätigen. Sag: ich achte darauf.')
    await api.run('nachweis', f.tour + '|' + f.naechstes.id); return sagen('Nachweis ist offen. Foto am Bildschirm.')
  }
  if (/(ich achte darauf|gelesen)/.test(t) && f.naechstes && f.naechstes.hinweise.length) return async () => { await api.run('hinOk', f.naechstes.id); return sagen('Danke.') }
  if (/(schaden)/.test(t)) return async () => { await api.run('schaden', f.tour); return sagen('Schaden melden ist offen.') }
  return null
}

// ---------- Befehle ohne Meldung ----------
// "Touren aktivieren", "Einsatz starten", "alle rausschicken" … meint: Einsatz rufen
const EINSATZ_WORT = /(einsatz (vorbereiten|ausrufen|starten|losschicken)|touren? (rufen|ausrufen|raus|aktivier|losschick|rausschick|starten|losfahren)|ausrufen|aktivier\w* (die |alle )?(touren?|fahrer|einsatz)|(alle|fahrer|touren?) (raus|losschicken|rausschicken))/
function standortAus(t, L) {
  return L.standorte.find((s) => norm(s.n).split(' ').some((w) => w.length > 3 && t.includes(w))) || null
}
async function empfehlenAblauf(st, t) {
  await api.run('empf', st.id)
  await warte(30)
  if (!sheetOffen()) return sagen(toastText() || 'Dort ist schon alles gerufen oder angefragt.')
  const ts = tourenAus(t, waehlbar())
  if (ts.length) tourenSetzen(ts)
  else if (!gewaehlt().length) tourenSetzen(waehlbar())
  const r = await ask(`Einsatz-Empfehlung für ${liste(gewaehlt().map(tourSprech))} an ${st.n} senden?`)
  if (!r.ja) { api.closeSheet(); return erledigtNicht(r) }
  await api.run('empfSend', st.id)
  return ergebnis('Empfehlung gesendet.')
}
function befehl(t) {
  const L = api.lage()
  if (L.role === 'fa') return fahrerBefehl(t, L)
  const istFrage = /^(wie|was|wann|wo|welche|wer|sind|ist|gibt|hat|haben)\b/.test(t)
  if (L.nurLesen) return /\b(ausrufen|rufen|vorbereiten|anfragen|empfehlen|zustimmen|einschatzung)\b/.test(t) || (!istFrage && EINSATZ_WORT.test(t)) ? () => sagen('Als Geschäftsführung kann ich für dich nur vorlesen.') : null
  if (L.role === 'gl' && !istFrage && EINSATZ_WORT.test(t)) {
    return async () => {
      const ids = L.touren.filter((x) => x.g === L.geb)
      const vor = tourenAus(t, ids.map((x) => x.id))
      const emp = vor.length ? vor : (L.befunde && Object.values(L.befunde).filter((b) => b.g === L.geb).flatMap((b) => b.emp)) || []
      await api.run('ruf', emp.join(','))
      await warte(30)
      if (vor.length && !gewaehlt().length && sheetOffen()) await sagen(`${liste(vor.map(tourSprech))} ${vor.length === 1 ? 'ist' : 'sind'} schon gerufen oder angefragt.`)
      // Werte aus dem Befehl gleich übernehmen, z. B. "Einsatz vorbereiten, sofort, nur streuen"
      await warte(30)
      const w = rufWerte(t)
      if (w.zeit === 'sofort') chipSetzen('zm', 'sofort'); else if (w.zeit) { chipSetzen('zm', 'zeit'); feldSetzen('rufZeit', w.zeit) }
      if (w.stufe) chipSetzen('stufe', w.stufe)
      if (w.taet) chipSetzen('taet', w.taet)
      if (w.start) chipSetzen('start', w.start)
      if (w.nach) chipSetzen('nach', w.nach)
      return rufDialog(null)
    }
  }
  if ((L.role === 'gl' || L.role === 'el') && /kontrollfahrt (anfragen|anfordern|bestellen|losschicken)|kontrollfahrt bitte/.test(t)) return kfDialog
  // Die Gebietsleitung ruft nicht selbst aus, sie empfiehlt dem Einsatzleiter einen Einsatz
  if (L.role === 'el' && !istFrage && (/einsatz empfehlen/.test(t) || EINSATZ_WORT.test(t))) {
    const st = standortAus(t, L)
    const empfehlen = /empfehl/.test(t)
    return async () => {
      let s2 = st
      if (!s2 && L.standorte.length === 1) s2 = L.standorte[0]
      if (!s2) {
        const r = await ask(empfehlen ? 'Für welchen Standort?' : 'Ausrufen macht der Einsatzleiter am Standort. Für welchen Standort soll ich einen Einsatz empfehlen?', {
          parse: (x) => { const f = standortAus(x, L); return f ? { st: f } : NEIN.test(x) ? { nein: true } : null },
          hilfe: 'Standort nennen, zum Beispiel ' + L.standorte.map((x) => x.n).slice(0, 2).join(' oder ') + '.',
        })
        if (!r.st) return erledigtNicht(r)
        s2 = r.st
      }
      return empfehlenAblauf(s2, t)
    }
  }
  if (L.role === 'gl') {
    const e = t.match(/einschatzung\b.*\b(ruhig|beobachten|einsatz empfohlen|einsatz)\b/)
    if (e) {
      const v = { ruhig: 'Ruhig', beobachten: 'Beobachten', 'einsatz empfohlen': 'Einsatz empfohlen', einsatz: 'Einsatz empfohlen' }[e[1]]
      return async () => { await api.run('ein', v); await sagen(`Einschätzung ${v} an die Gebietsleitung.`) }
    }
  }
  const o = t.match(/\b(offne|zeig|zeige)\b.*\btour\s+([a-z])\s*(\d{1,3})\b/)
  if (o) {
    const id = tourenAus(o[2] + ' ' + o[3], L.touren.map((x) => x.id))[0]
    if (id) return async () => { await api.run('tour', id); await sagen('Tour ' + tourSprech(id) + ' ist offen.') }
  }
  return null
}

// ---------- Oberfläche ----------
function bauen() {
  const who = document.querySelector('.who')
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.className = 'snowbtn'
  btn.id = 'snowBtn'
  btn.hidden = true
  btn.setAttribute('aria-pressed', 'false')
  btn.innerHTML = '<span class="ic" aria-hidden="true">☃</span><span class="tx">Assistent Schneemann aktivieren</span>'
  btn.onclick = () => (on ? aus(true) : an())
  who.append(btn)

  const p = document.createElement('section')
  p.className = 'snow'
  p.id = 'snow'
  p.hidden = true
  p.setAttribute('aria-label', 'Assistent Schneemann')
  p.innerHTML = `<div class="snowhead"><span class="dot" aria-hidden="true"></span><b id="snowSt">Schneemann</b><button type="button" class="snowx" id="snowOff">Beenden</button></div>
    <p class="said" id="snowSaid"></p><p class="heard" id="snowHeard" translate="no"></p>
    <div class="snowans" id="snowAns" hidden><button type="button" class="btn o sm" data-sn="ja">Ja</button><button type="button" class="btn sm" data-sn="nein">Nein</button><button type="button" class="btn sm" data-sn="spaeter">Später</button><button type="button" class="btn sm" data-sn="nochmal">Nochmal</button></div>
    <form class="snowtype" id="snowForm"><input id="snowIn" type="text" placeholder="Tippen, z. B. Wie viele Touren sind draußen?" aria-label="An Schneemann" autocomplete="off"><button class="btn sm" type="submit">Senden</button></form>
    <div class="snowtempo" role="group" aria-label="Sprechtempo"><span>Tempo</span>${TEMPI.map(([v, l]) => `<button type="button" data-tempo="${v}" aria-pressed="${+v === tempo}">${l}</button>`).join('')}</div>
    <button type="button" class="snowstumm" id="snowStumm" aria-pressed="${!stumm}" hidden>Objekt-Hinweise vorlesen</button>
    <p class="snowhint" id="snowKi" hidden></p><p class="snowhint" id="snowHint"></p>`
  document.querySelector('header.top').after(p)
  ui = { stumm: p.querySelector('#snowStumm'), btn, p, st: p.querySelector('#snowSt'), said: p.querySelector('#snowSaid'), heard: p.querySelector('#snowHeard'), ans: p.querySelector('#snowAns'), hinweis: p.querySelector('#snowHint'), ki: p.querySelector('#snowKi') }
  p.querySelector('#snowOff').onclick = () => aus(true)
  ui.stumm.onclick = () => { stummSetzen(!stumm); sagen(stumm ? 'Objekt-Hinweise stumm.' : 'Objekt-Hinweise an.', { merken: false }) }
  p.querySelector('#snowForm').onsubmit = (e) => {
    e.preventDefault()
    const i = p.querySelector('#snowIn')
    if (i.value.trim()) verstehen(i.value)
    i.value = ''
  }
  ui.ans.onclick = (e) => {
    const b = e.target.closest('[data-sn]')
    if (!b) return
    verstehen({ ja: 'ja', nein: 'nein', spaeter: 'später', nochmal: 'wiederholen' }[b.dataset.sn], { deutsch: true })
  }
  p.querySelector('.snowtempo').onclick = (e) => {
    const b = e.target.closest('[data-tempo]')
    if (!b) return
    tempo = +b.dataset.tempo
    try { localStorage.setItem(TKEY, String(tempo)) } catch (x) {}
    p.querySelectorAll('[data-tempo]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)))
    if (!spricht && !frage) sagen('So schnell spreche ich jetzt.', { merken: false })
  }
  // Demo: Testmeldung für die aktuelle Rolle auslösen
  if (api.demoEreignis) {
    const d = document.createElement('button')
    d.type = 'button'
    d.className = 'btn sm'
    d.textContent = 'Demo: Testmeldung auslösen'
    d.onclick = () => api.demoEreignis()
    p.append(d)
  }
}
function zeigeGesagt(t) { if (ui.said) ui.said.textContent = t }
function zeigeGehoert(t) { if (ui.heard) ui.heard.textContent = t ? uebersetze('Du:') + ' ' + t : '' }
function status() {
  if (!ui.btn) return
  ui.btn.setAttribute('aria-pressed', String(on))
  ui.btn.classList.toggle('on', on)
  ui.btn.querySelector('.tx').textContent = on ? 'Schneemann ist aktiv' : 'Assistent Schneemann aktivieren'
  ui.p.hidden = !on
  ui.p.dataset.st = spricht ? 'spricht' : frage ? 'frage' : hoert ? 'hoert' : 'still'
  ui.st.textContent = denkt ? uebersetze('Schneemann überlegt …') : frage ? 'Wartet auf deine Antwort' + (spricht ? ' · spricht' : '') : spricht ? 'Schneemann spricht' : hoert ? 'Schneemann hört zu' : SR ? 'Schneemann ist bereit' : 'Schneemann liest vor'
  ui.ans.hidden = !frage
}

// Sichtbarkeit des Knopfs je nach Rolle (auch beim Rollenwechsel im Admin-Menü)
export function schneemannRolle() {
  if (!ui.btn || !api) return
  const r = api.lage().role
  ui.btn.hidden = !ROLLEN.includes(r)
  ui.stumm.hidden = r !== 'fa'
  if (on && !ROLLEN.includes(r)) aus(false)
  // Rolle gewechselt (nur Admin): offene Frage der alten Rolle still schließen
  if (on && letzteRolle && r !== letzteRolle) { schlange = []; naechster = wieder = null; if (frage) antwort({ abbruch: true, stumm: true }) }
  letzteRolle = r
}

async function an() {
  on = true
  neuSeitStart = false
  gesehen = new Set()
  schlange = []
  status()
  ui.hinweis.textContent = ''
  // Sprechen direkt im Klick starten, sonst blockiert iOS die Ausgabe
  const L = api.lage()
  const m = L.meldungen
  const gruss = `Schneemann aktiv${L.nurLesen ? ', nur Auskunft' : ''}. ${rollenLage(L)} ${m.length ? (m.length === 1 ? 'Eine Meldung.' : m.length + ' Meldungen.') : 'Nichts offen.'}`
  m.forEach((x) => { const k = keyOf(x); gesehen.add(k); schlange.push(k) })
  const s = sagen(gruss)
  const hinw = []
  if (!SR) hinw.push('Dieser Browser kann keine Sprache erkennen. Schneemann liest vor, Antworten bitte unten tippen. Am besten Chrome oder Safari nutzen.')
  if (!kannSprechen) hinw.push('Dieser Browser kann nicht vorlesen.')
  try {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true })
      const lbl = st.getAudioTracks()[0]?.label || ''
      st.getTracks().forEach((x) => x.stop())
      hinw.push(lbl ? `Mikrofon: ${lbl}.` + (/blue|bt|headset|airpods|buds|hands|jabra|plantronics|poly|bose|sony/i.test(lbl) ? '' : ' Für das Headset es per Bluetooth mit dem Handy verbinden, dann nimmt das Handy es automatisch.') : 'Mikrofon freigegeben. Ein verbundenes Bluetooth-Headset nutzt das Handy automatisch.')
    }
  } catch (e) {
    hinw.push('Das Mikrofon wurde nicht freigegeben. Schneemann liest trotzdem vor, Antworten bitte unten tippen.')
  }
  try { if (navigator.wakeLock) wakeLock = await navigator.wakeLock.request('screen') } catch (e) {}
  hinw.push('Bildschirm bleibt an, solange Schneemann aktiv ist. Mit gesperrtem Handy hört der Browser nicht zu.')
  ui.hinweis.textContent = hinw.join(' ')
  await s
  neuSeitStart = true
  weiter()
}

function aus(sagenOk) {
  if (!on) return
  if (frage) antwort({ abbruch: true })
  schlange = []
  if (kannSprechen) speechSynthesis.cancel()
  if (sagenOk && kannSprechen) {
    const u = new SpeechSynthesisUtterance(uebersetze('Schneemann aus.'))
    u.lang = spracheInfo().sr
    u.rate = tempo
    if (stimme) u.voice = stimme
    speechSynthesis.speak(u)
  }
  on = false
  spricht = false
  hoerenStopp()
  try { wakeLock && wakeLock.release() } catch (e) {}
  wakeLock = null
  status()
}

document.addEventListener('visibilitychange', async () => {
  if (!on) return
  if (document.visibilityState === 'visible') {
    try { if (navigator.wakeLock && !wakeLock) wakeLock = await navigator.wakeLock.request('screen') } catch (e) {}
    hoerenStart()
  } else wakeLock = null
})

// Start aus der App: api = { lage, run, closeSheet, demoEreignis? }
export function schneemann(a) {
  api = a
  bauen()
  schneemannRolle()
  setInterval(pruefen, 1000)
}

// für Tests ohne Mikrofon
export const _test = { verstehen, fragen: (t) => fragen(norm(t)), sprechText, zeitAus: (t) => zeitAus(norm(t)), rufWerte: (t) => rufWerte(norm(t)) }
