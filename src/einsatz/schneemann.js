// Assistent Schneemann: Sprachbedienung für Leitungsrollen (Einsatzleiter, Standortleitung,
// Gebietsleitung, CEO). Er liest dieselben Meldungen und Zahlen wie der Bildschirm und löst
// dieselben Aktionen aus wie die Knöpfe. Er hat keine eigene Logik für Entscheidungen:
// Was er ausführt, öffnet und bestätigt er über die bestehenden Bildschirm-Schritte.
//
// Browser-Technik: Sprachausgabe über speechSynthesis, Spracherkennung über SpeechRecognition
// (Chrome, Edge, Safari, Android). Das Headset wird genutzt, wenn das Handy es als Mikrofon
// und Lautsprecher gewählt hat. Mit gesperrtem Bildschirm hört kein Browser zu, deshalb hält
// der Assistent den Bildschirm wach, solange er aktiv ist.
import './schneemann.css'

const ROLLEN = ['gl', 'el', 'ceo'] // Einsatzleiter am Standort (Standortleitung), Gebietsleitung, CEO (Geschäftsführung)
const NUR_LESEN = ['ceo']
const ANSAGE = 'Achtung, neue Interaktion. Flocke meldet sich.'
const ANTWORT_MS = 25000

let api = null
let on = false
let rec = null, hoert = false, spricht = false, wakeLock = null
let frage = null // offene Frage: { key, text, ja, nein, spaeter, grund }
let gesehen = new Set()
let schlange = []
let letzteAnsage = ''
let frageTimer = null
let ui = {}

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null
const kannSprechen = typeof window !== 'undefined' && 'speechSynthesis' in window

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
const norm = (s) => String(s || '').toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()

// ---------- Sprachausgabe ----------
let stimme = null
function stimmeWaehlen() {
  if (!kannSprechen) return
  const vs = speechSynthesis.getVoices().filter((v) => /^de/i.test(v.lang))
  stimme = vs.find((v) => /de-DE/i.test(v.lang) && /google|anna|petra|helena|katja|markus/i.test(v.name)) || vs.find((v) => /de-DE/i.test(v.lang)) || vs[0] || null
}
if (kannSprechen) { stimmeWaehlen(); speechSynthesis.onvoiceschanged = stimmeWaehlen }

function sagen(text, { merken = true } = {}) {
  const t = sprechText(text)
  if (merken) letzteAnsage = t
  zeigeGesagt(t)
  if (!kannSprechen || !on) return Promise.resolve()
  return new Promise((ok) => {
    spricht = true
    hoerenStopp()
    status()
    const u = new SpeechSynthesisUtterance(t)
    u.lang = 'de-DE'
    if (stimme) u.voice = stimme
    u.rate = 1.05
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
    const notbremse = setTimeout(ende, 2500 + t.length * 90)
    u.onend = ende
    u.onerror = ende
    speechSynthesis.speak(u)
  })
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
      g.gain.setValueAtTime(0.0001, t + i * 0.16)
      g.gain.exponentialRampToValueAtTime(0.25, t + i * 0.16 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.16 + 0.15)
      o.connect(g).connect(c.destination)
      o.start(t + i * 0.16)
      o.stop(t + i * 0.16 + 0.16)
    })
  } catch (e) {}
}

// ---------- Spracherkennung ----------
function hoerenStart() {
  if (!on || !SR || spricht || hoert) return
  try {
    if (!rec) {
      rec = new SR()
      rec.lang = 'de-DE'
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
        if (on && !spricht) setTimeout(hoerenStart, 300)
      }
      rec.onerror = (e) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          ui.hinweis.textContent = 'Das Mikrofon ist nicht freigegeben. In den Browser-Einstellungen das Mikrofon für diese Seite erlauben. Bis dahin Fragen unten eintippen.'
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

// ---------- Verstehen ----------
const JA = /^(ja|jo|jap|jawohl|jep|ok|okay|klar|genau|richtig|passt|gerne|los)\b|^(bestatig|mach|zustimm|einverstanden|ausrufen|senden|anrufen)/
const NEIN = /^(nein|nee|ne|no|nicht|halt|stopp?)\b|^(lieber nicht|ablehn|abbrech)/
const SPAETER = /^(spater|zuruck|weiter|uberspring|nachste|gleich)/
const NOCHMAL = /(wiederhol|nochmal|noch mal|was hast du gesagt|wie bitte)/

function verstehen(roh) {
  let t = norm(roh)
  if (!t) return
  zeigeGehoert(roh)
  const angesprochen = /\b(schneemann|schnee mann)\b/.test(t)
  t = t.replace(/\b(hey|hallo|ok)?\s*(schneemann|schnee mann)\b/g, '').trim()

  if (/\b(schneemann|assistent)?\s*(aus|beenden|deaktivier|ausschalten)\b/.test(t) && (angesprochen || /assistent/.test(t))) return aus(true)
  if (NOCHMAL.test(t)) return sagen(letzteAnsage || 'Ich habe noch nichts gesagt.', { merken: false })
  if (/^(hilfe|was kannst du)/.test(t)) return hilfe()

  if (frage) {
    if (frage.grund) {
      const g = frage.grund.find(([re]) => re.test(t))
      if (g) return antworten((f) => f.grundWahl(g[1]))
      if (NEIN.test(t) || SPAETER.test(t)) return antworten((f) => f.abbruch())
      return sagen('Welcher Grund? ' + frage.grundText)
    }
    if (JA.test(t) && frage.ja) return antworten(frage.ja)
    if (NEIN.test(t)) return antworten(frage.nein || (() => sagen('Gut, nichts geändert. Es bleibt auf dem Bildschirm.')))
    if (SPAETER.test(t)) return antworten(() => sagen('Zurückgestellt. Frag mich nach offenen Meldungen, dann komme ich darauf zurück.'))
  }
  const a = fragen(t)
  if (a) return sagen(a)
  if (angesprochen || frage) return sagen(frage ? 'Bitte mit Ja, Nein oder Später antworten.' : 'Das habe ich nicht verstanden. Frag zum Beispiel: Wie viele Touren sind draußen?')
  // sonst: Gespräch im Hintergrund, nicht reagieren
}

async function antworten(fn) {
  const f = frage
  frageSchliessen()
  try { await fn(f) } catch (e) { console.error(e); await sagen('Das hat nicht geklappt. Bitte am Bildschirm prüfen.') }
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

function fragen(t) {
  const L = api.lage()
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
function kurzLage(L) {
  const gs = L.geb ? [L.geb] : L.standorte.map((s) => s.id)
  const ts = L.touren.filter((x) => gs.includes(x.g)), dr = ts.filter((x) => DRAUSSEN.includes(x.phase)).length
  return dr === 0 ? `Keine der ${ts.length} Touren ist draußen.` : `${dr === 1 ? 'Eine' : dr} von ${ts.length} Touren ${dr === 1 ? 'ist' : 'sind'} draußen.`
}
function hilfe() {
  return sagen(`Ich lese dir neue Meldungen vor und frage, was zu tun ist. Antworte mit Ja, Nein oder Später.${api.lage().nurLesen ? ' Als CEO lese ich nur vor und ändere nichts.' : ''} Du kannst mich fragen: Wie viele Touren sind draußen? Welche Touren sind draußen? Wer hat nicht geantwortet? Wie läuft Tour S 2? Was liegt an? Wie ist das Wetter? Gibt es Reklamationen? Wie ist der Befund? Zum Beenden: Schneemann aus.`)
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
  // Meldung wurde inzwischen am Bildschirm erledigt
  if (frage && frage.key && !keys.has(frage.key) && !frage.fluss) {
    frageSchliessen()
    sagen('Das hat sich erledigt, es wurde schon bearbeitet.').then(weiter)
    return
  }
  weiter()
}
let neuSeitStart = false
function weiter() {
  if (!on || spricht || frage || !schlange.length) return
  const k = schlange.shift(), L = api.lage(), m = L.meldungen.find((x) => keyOf(x) === k)
  if (!m) return weiter()
  ansagen(m, L)
}

function ansagen(m, L) {
  const intro = neuSeitStart ? ANSAGE + ' ' : ''
  zeigeGehoert('')
  if (neuSeitStart) ping()
  const text = intro + m.text + '.'
  if (L.nurLesen) return sagen(text).then(weiter)
  const [art, id] = m.voice.split(':')
  const key = keyOf(m)
  const F = (frageText, ja, extra = {}) => {
    sagen(text + ' ' + frageText).then(() => frageStellen({ key, text: frageText, ja, ...extra }))
  }
  if (art === 'ausrufen') return F('Soll ich jetzt ausrufen? Ja, nein oder später.', async () => { await api.run('ausrufen', id); await sagen('Ausgerufen. Die Fahrer sind benachrichtigt.') })
  if (art === 'eigen') return F('Soll ich eigenmächtig ausrufen? Das wird so dokumentiert.', async () => { await api.run('eigen', id); await sagen('Eigenmächtig ausgerufen und dokumentiert.') })
  if (art === 'anrufen') {
    const tel = L.tel(id)
    if (!tel) return sagen(text + ' Für diese Person ist keine Telefonnummer hinterlegt.').then(weiter)
    return F(`Soll ich ${L.nm(id)} anrufen?`, async () => { await sagen('Ich rufe an.'); location.href = 'tel:' + tel.replace(/[^\d+]/g, '') })
  }
  if (art === 'frei') {
    return F('Stimmst du zu? Ja, nein oder später.', async () => {
      await api.run('frei', id)
      await api.run('freiOk', id)
      await sagen('Zugestimmt. Der Einsatzleiter kann jetzt ausrufen.')
    }, {
      nein: (f) => {
        const gr = [[/beobacht/, 'Lage weiter beobachten'], [/kontroll/, 'Erst Kontrollfahrt abwarten'], [/bereitschaft/, 'Nur Bereitschaft schicken']]
        const gt = 'Lage weiter beobachten, erst Kontrollfahrt abwarten, oder nur Bereitschaft schicken?'
        return sagen('Warum nicht? ' + gt).then(() => frageStellen({
          key: f.key, text: 'Grund', grund: gr, grundText: gt,
          grundWahl: async (g) => {
            await api.run('frei', id)
            const c = document.querySelector(`#sheet [data-chip="grund"][data-val="${g}"]`)
            if (c) c.click()
            await api.run('freiNein', id)
            await sagen(`Nein mit Grund: ${g}. Der Einsatzleiter ist informiert.`)
          },
          abbruch: () => sagen('Gut, keine Antwort gesendet.'),
        }))
      },
    })
  }
  if (art === 'glBefund' || art === 'elBefund') {
    const b = L.befunde[id]
    const gesehenMarkieren = async () => { await api.run('kfView', id); api.closeSheet() }
    if (!b || !b.emp.length) return sagen(text).then(gesehenMarkieren).then(weiter)
    const frageText = art === 'glBefund' ? 'Soll ich den Einsatz für die empfohlenen Touren vorbereiten?' : `Soll ich dem Einsatzleiter den Einsatz für ${liste(b.emp.map(tourSprech))} empfehlen?`
    return F(frageText, async () => {
      await gesehenMarkieren()
      if (art === 'glBefund') {
        await api.run('ruf', b.emp.join(','))
        await zuSheetFrage(key, 'rufSum', 'rufSend', '', 'Senden?', 'Gesendet.')
      } else {
        await api.run('empf', b.g)
        const n = document.querySelectorAll('#sheet .check input:checked').length
        if (!document.querySelector('#sheet.on')) return sagen('Alle Touren dort sind schon gerufen oder angefragt.')
        await zuSheetFrage(key, null, 'empfSend', b.g, `Empfehlung für ${plural(n, 'Tour', 'Touren')} an den Einsatzleiter senden?`, 'Empfehlung gesendet.')
      }
    }, { nein: () => gesehenMarkieren().then(() => sagen('Befund als gelesen markiert.')) })
  }
  // Meldungen ohne eigenen Sprachschritt
  if (m.dringend) return F('Das entscheidest du am Bildschirm. Soll ich es öffnen?', async () => { await api.run(m.act, m.arg); await sagen('Geöffnet.') })
  return sagen(text).then(weiter)
}

// Öffnetes Formular: Zusammenfassung vom Bildschirm vorlesen und bestätigen lassen
async function zuSheetFrage(key, sumId, act, arg, frageText, ok) {
  await new Promise((r) => setTimeout(r, 30))
  const sum = sumId && document.getElementById(sumId) ? document.getElementById(sumId).textContent : ''
  await sagen((sum ? sum + '. ' : '') + frageText + ' Ja oder nein.')
  frageStellen({
    key, fluss: true, text: frageText,
    ja: async () => {
      await api.run(act, arg)
      if (document.querySelector('#sheet.on')) {
        const err = document.querySelector('#sheet #err')
        return sagen((err && err.textContent) || 'Das ging nicht. Bitte am Bildschirm prüfen.')
      }
      // dieselbe Rückmeldung wie auf dem Bildschirm
      const t = document.querySelector('#toast.on span')
      await sagen(t && t.textContent ? t.textContent + '.' : ok)
    },
    nein: async () => { api.closeSheet(); await sagen('Abgebrochen, nichts gesendet.') },
  })
}

function frageStellen(f) {
  if (!on) return
  frage = f
  clearTimeout(frageTimer)
  frageTimer = setTimeout(() => {
    if (frage !== f) return
    const fl = f.fluss
    frageSchliessen()
    if (fl) api.closeSheet()
    sagen('Keine Antwort. Ich lasse es auf dem Bildschirm stehen.').then(weiter)
  }, ANTWORT_MS)
  status()
}
function frageSchliessen() {
  frage = null
  clearTimeout(frageTimer)
  status()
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
    <p class="said" id="snowSaid"></p><p class="heard" id="snowHeard"></p>
    <div class="snowans" id="snowAns" hidden><button type="button" class="btn o sm" data-sn="ja">Ja</button><button type="button" class="btn sm" data-sn="nein">Nein</button><button type="button" class="btn sm" data-sn="spaeter">Später</button><button type="button" class="btn sm" data-sn="nochmal">Wiederholen</button></div>
    <form class="snowtype" id="snowForm"><input id="snowIn" type="text" placeholder="Frage tippen, z. B. Wie viele Touren sind draußen?" aria-label="Frage an Schneemann" autocomplete="off"><button class="btn sm" type="submit">Fragen</button></form>
    <p class="snowhint" id="snowHint"></p>`
  document.querySelector('header.top').after(p)
  ui = { btn, p, st: p.querySelector('#snowSt'), said: p.querySelector('#snowSaid'), heard: p.querySelector('#snowHeard'), ans: p.querySelector('#snowAns'), hinweis: p.querySelector('#snowHint') }
  p.querySelector('#snowOff').onclick = () => aus(true)
  p.querySelector('#snowForm').onsubmit = (e) => {
    e.preventDefault()
    const i = p.querySelector('#snowIn')
    if (i.value.trim()) verstehen(i.value)
    i.value = ''
  }
  ui.ans.onclick = (e) => {
    const b = e.target.closest('[data-sn]')
    if (!b) return
    verstehen({ ja: 'ja', nein: 'nein', spaeter: 'später', nochmal: 'wiederholen' }[b.dataset.sn])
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
function zeigeGehoert(t) { if (ui.heard) ui.heard.textContent = t ? 'Du: ' + t : '' }
function status() {
  if (!ui.btn) return
  ui.btn.setAttribute('aria-pressed', String(on))
  ui.btn.classList.toggle('on', on)
  ui.btn.querySelector('.tx').textContent = on ? 'Schneemann ist aktiv' : 'Assistent Schneemann aktivieren'
  ui.p.hidden = !on
  ui.p.dataset.st = spricht ? 'spricht' : frage ? 'frage' : hoert ? 'hoert' : 'still'
  ui.st.textContent = spricht ? 'Schneemann spricht …' : frage ? (frage.grund ? 'Wartet auf den Grund' : 'Wartet auf deine Antwort: Ja, Nein oder Später') : hoert ? 'Schneemann hört zu' : SR ? 'Schneemann ist bereit' : 'Schneemann liest vor'
  ui.ans.hidden = !frage || !!frage.grund
}

// Sichtbarkeit des Knopfs je nach Rolle (auch beim Rollenwechsel im Admin-Menü)
export function schneemannRolle() {
  if (!ui.btn || !api) return
  const r = api.lage().role
  ui.btn.hidden = !ROLLEN.includes(r)
  if (on && !ROLLEN.includes(r)) aus(false)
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
  const gruss = `Schneemann ist aktiv. Du bist ${L.rolle}${L.nurLesen ? ', ich lese nur vor' : ''}. ${kurzLage(L)} ${m.length ? (m.length === 1 ? 'Eine Meldung liegt an.' : m.length + ' Meldungen liegen an.') : 'Gerade liegt nichts an.'}`
  m.forEach((x) => { const k = keyOf(x); gesehen.add(k); schlange.push(k) })
  const s = sagen(gruss)
  let hinw = []
  if (!SR) hinw.push('Dieser Browser kann keine Sprache erkennen. Schneemann liest vor, Fragen bitte unten eintippen. Am besten Chrome oder Safari nutzen.')
  if (!kannSprechen) hinw.push('Dieser Browser kann nicht vorlesen.')
  try {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true })
      const lbl = st.getAudioTracks()[0]?.label || ''
      st.getTracks().forEach((x) => x.stop())
      hinw.push(lbl ? `Mikrofon: ${lbl}.` + (/blue|bt|headset|airpods|buds|hands|jabra|plantronics|poly|bose|sony/i.test(lbl) ? '' : ' Für das Headset es per Bluetooth mit dem Handy verbinden, dann nimmt das Handy es automatisch.') : 'Mikrofon freigegeben. Ein verbundenes Bluetooth-Headset nutzt das Handy automatisch.')
    }
  } catch (e) {
    hinw.push('Das Mikrofon wurde nicht freigegeben. Schneemann liest trotzdem vor, Fragen bitte unten eintippen.')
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
  frageSchliessen()
  schlange = []
  if (kannSprechen) speechSynthesis.cancel()
  if (sagenOk && kannSprechen) {
    const u = new SpeechSynthesisUtterance('Schneemann ist aus.')
    u.lang = 'de-DE'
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
  setInterval(pruefen, 1500)
}

// für Tests ohne Mikrofon
export const _test = { verstehen, fragen: (t) => fragen(norm(t)), sprechText }
