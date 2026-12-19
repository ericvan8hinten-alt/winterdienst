// Sprachen der Einsatz-App: Deutsch (Grundlage), Englisch, Türkisch, Arabisch (von rechts nach links).
//
// Die App selbst bleibt auf Deutsch geschrieben. Übersetzt wird am Rand:
// - Bildschirm: Ein Beobachter tauscht jeden sichtbaren Text (und placeholder, aria-label, title, alt)
//   gegen die Übersetzung aus src/lib/texte.js. Der deutsche Text bleibt gemerkt (deText), damit
//   Programmteile, die Text vom Bildschirm lesen (Schneemann), weiter mit dem deutschen Text arbeiten.
// - Sprache: Schneemann übersetzt vor dem Sprechen (t) und übersetzt das Gehörte zurück ins Deutsche
//   (zuDeutsch), bevor er es versteht.
// Fehlt eine Übersetzung, bleibt der deutsche Text stehen.
import TEXTE from './texte.js'
import { HOEREN } from './hoeren.js'

export const SPRACHEN = [
  { id: 'de', name: 'Deutsch', kurz: 'DE', sr: 'de-DE' },
  { id: 'en', name: 'English', kurz: 'EN', sr: 'en-GB' },
  { id: 'tr', name: 'Türkçe', kurz: 'TR', sr: 'tr-TR' },
  { id: 'ar', name: 'العربية', kurz: 'ع', sr: 'ar-SA', rtl: true },
]
const IDX = { en: 0, tr: 1, ar: 2 }
const LKEY = 'wd-sprache'

let lang = 'de'
try { const v = localStorage.getItem(LKEY); if (SPRACHEN.some((s) => s.id === v)) lang = v } catch (e) {}

export const sprache = () => lang
export const spracheInfo = (id = lang) => SPRACHEN.find((s) => s.id === id) || SPRACHEN[0]
const hoerer = new Set()
export const beiSprachwechsel = (f) => hoerer.add(f)

// ---------- Wörterbuch ----------
const ws = (s) => String(s).replace(/\s+/g, ' ').trim()
const EXAKT = new Map() // deutscher Text → [en, tr, ar]
const MUSTER = [] // { re, lit, tr: [en, tr, ar] } für Texte mit Platzhaltern {}
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
for (const [de, tr] of Object.entries(TEXTE)) {
  const k = ws(de)
  if (!k.includes('{}')) { EXAKT.set(k, tr); continue }
  const teile = k.split('{}')
  const lit = teile.join('').replace(/[^\p{L}]/gu, '')
  if (lit.length < 3) continue // zu allgemein, z. B. "{} {}"
  if (/\{\}[^\p{L}\p{N}{]*\{\}/u.test(k)) continue // zwei Platzhalter nur durch Satzzeichen getrennt: nicht eindeutig
  // Platzhalter greifen nie über " · " oder ein Satzende hinweg, sonst schluckt "{} von {}" ganze Absätze
  // Platzhalter direkt hinter einem Buchstaben ist eine Endung ("Objekt{}" → Objekte): nur Buchstaben
  let quelle = '^' + reEsc(teile[0])
  for (let j = 1; j < teile.length; j++) {
    const endung = /\p{L}$/u.test(teile[j - 1]) && !/^\p{L}/u.test(teile[j])
    quelle += (endung ? '(\\p{L}{0,3})' : '((?:[^·.?!]|[.?!](?!\\s))*?)') + reEsc(teile[j])
  }
  MUSTER.push({ re: new RegExp(quelle + '$', 'u'), lit: lit.length, tr })
}
MUSTER.sort((a, b) => b.lit - a.lit)

function einsetzen(vorlage, werte) {
  let i = 0
  return vorlage.replace(/\{(\d?)\}/g, (_, n) => (n ? werte[+n - 1] : werte[i++]) ?? '')
}

const cache = new Map()
// Übersetzt einen deutschen Text in die gewählte Sprache (oder in l)
export function t(s, l = lang) {
  if (l === 'de' || s == null) return s
  const roh = String(s)
  const k = ws(roh)
  if (!k || !/\p{L}/u.test(k)) return roh
  const ck = l + '\u0000' + k
  let r = cache.get(ck)
  if (r === undefined) {
    r = uebersetzen(k, IDX[l], 0)
    if (cache.size > 5000) cache.clear()
    cache.set(ck, r)
  }
  if (r === k) return roh
  // Leerzeichen am Rand erhalten (Text zwischen Tags)
  const vorn = roh.match(/^\s*/)[0], hinten = roh.match(/\s*$/)[0]
  return vorn + r + hinten
}

const RAND = /^([\s←→›▾✓✕+•·:–\-]*)(.*?)([\s.,:;!?…›▾→]*)$/s
function uebersetzen(k, i, tiefe) {
  const e = EXAKT.get(k)
  if (e && e[i]) return e[i]
  if (tiefe > 4) return k
  // Zeichen am Rand abtrennen ("← Zurück", "Achtung:", "Frist 07:00 Uhr.")
  const m = k.match(RAND)
  if (m && (m[1] || m[3]) && m[2]) {
    const kern = m[2]
    const ek = EXAKT.get(kern)
    if (ek && ek[i]) return m[1] + ek[i] + (i === 2 ? m[3].replace(/\?/g, '؟') : m[3])
  }
  // Texte mit Platzhaltern
  const satz = k.match(/^(.*?)([.?!…]*)$/s)
  for (const p of MUSTER) {
    let mm = k.match(p.re), ende = ''
    if (!mm && satz[2]) { mm = satz[1].match(p.re); ende = i === 2 ? satz[2].replace(/\?/g, '؟') : satz[2] }
    if (mm && p.tr[i]) return einsetzen(p.tr[i], mm.slice(1).map((w) => (w ? uebersetzen(w.trim(), i, tiefe + 1) : w))) + ende
  }
  // In Teile zerlegen: " · ", Sätze, Kommas
  for (const sep of [/(\s+·\s+)/, /(?<=[.?!])(\s+)/, /(:\s+)/, /(,\s+)/, /(\s+→\s+)/]) {
    const teile = k.split(sep)
    if (teile.length < 3) continue
    let geaendert = false
    const neu = teile.map((x, j) => {
      if (j % 2 || !x) return x
      const r = uebersetzen(x, i, tiefe + 1)
      if (r !== x) geaendert = true
      return r
    })
    if (geaendert) return neu.map((x, j) => (j % 2 && i === 2 ? x.replace(',', '،') : x)).join('')
  }
  if (m && (m[1] || m[3]) && m[2] && m[2] !== k) {
    const r = uebersetzen(m[2], i, tiefe + 1)
    if (r !== m[2]) return m[1] + r + m[3]
  }
  return k
}

// ---------- Bildschirm ----------
const ORIG = new WeakMap() // Textknoten → { de, out }
const ATTR = ['placeholder', 'aria-label', 'title', 'alt']
const AORIG = new WeakMap() // Element → { attr: { de, out } }
const AUSLASSEN = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE']) // Inhalt nicht übersetzen (placeholder schon)

function ohneUebersetzung(el) {
  for (let e = el; e; e = e.parentElement) {
    if (AUSLASSEN.has(e.tagName)) return true
    if (e.getAttribute && e.getAttribute('translate') === 'no') return true
  }
  return false
}
function knoten(n) {
  const o = ORIG.get(n)
  if (o && n.data === o.out) {
    // schon übersetzt, nur bei Sprachwechsel neu setzen
    const neu = t(o.de)
    if (neu !== n.data) { o.out = neu; n.data = neu }
    return
  }
  const de = n.data
  if (!/\p{L}/u.test(de)) return
  if (n.parentElement && ohneUebersetzung(n.parentElement)) return
  const out = t(de)
  ORIG.set(n, { de, out })
  if (out !== de) n.data = out
}
function attribute(el) {
  if (!el.getAttribute) return
  let m = AORIG.get(el)
  for (const a of ATTR) {
    const v = el.getAttribute(a)
    if (v == null || !/\p{L}/u.test(v)) continue
    const o = m && m[a]
    const de = o && v === o.out ? o.de : v
    const out = t(de)
    if (!m) { m = {}; AORIG.set(el, m) }
    m[a] = { de, out }
    if (out !== v) el.setAttribute(a, out)
  }
}
function baum(root) {
  if (root.nodeType === 3) return knoten(root)
  if (root.nodeType !== 1) return
  if (ohneUebersetzung(root)) { if (root.tagName === 'TEXTAREA' && !ohneUebersetzung(root.parentElement)) attribute(root); return }
  attribute(root)
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: (n) => {
      if (n.nodeType !== 1) return NodeFilter.FILTER_ACCEPT
      if (n.getAttribute('translate') === 'no') return NodeFilter.FILTER_REJECT
      if (AUSLASSEN.has(n.tagName)) { if (n.tagName === 'TEXTAREA') attribute(n); return NodeFilter.FILTER_REJECT }
      return NodeFilter.FILTER_ACCEPT
    },
  })
  for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeType === 3 ? knoten(n) : attribute(n)
}

// Deutscher Text eines Elements (oder Knotens), auch wenn der Bildschirm übersetzt ist
export function deText(el) {
  if (!el) return ''
  if (el.nodeType === 3) { const o = ORIG.get(el); return o && el.data === o.out ? o.de : el.data }
  let s = ''
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  for (let n = w.nextNode(); n; n = w.nextNode()) { const o = ORIG.get(n); s += o && n.data === o.out ? o.de : n.data }
  return s
}

let beob = null
export function bildschirmUebersetzen() {
  if (beob || typeof MutationObserver === 'undefined') return
  beob = new MutationObserver((ms) => {
    if (lang === 'de') return
    for (const m of ms) {
      if (m.type === 'characterData') knoten(m.target)
      else if (m.type === 'attributes') attribute(m.target)
      else m.addedNodes.forEach(baum)
    }
  })
  seiteAusrichten()
  beob.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR })
  if (lang !== 'de') baum(document.body)
}

function seiteAusrichten() {
  const s = spracheInfo()
  document.documentElement.lang = s.id
  document.documentElement.dir = s.rtl ? 'rtl' : 'ltr'
}
export function spracheSetzen(id) {
  if (!SPRACHEN.some((s) => s.id === id) || id === lang) return
  lang = id
  try { localStorage.setItem(LKEY, id) } catch (e) {}
  seiteAusrichten()
  if (beob) {
    // zurück auf Deutsch: gemerkte Texte wiederherstellen, sonst neu übersetzen
    baum(document.body)
    beob.takeRecords()
  }
  hoerer.forEach((f) => { try { f(id) } catch (e) {} })
}

// ---------- Gehörtes zurück ins Deutsche ----------
// 1. feste Wörter und Wendungen je Sprache (hoeren.js), 2. alle Bildschirmtexte rückwärts.
const ZIFFERN = { '٠': 0, '١': 1, '٢': 2, '٣': 3, '٤': 4, '٥': 5, '٦': 6, '٧': 7, '٨': 8, '٩': 9, '۰': 0, '۱': 1, '۲': 2, '۳': 3, '۴': 4, '۵': 5, '۶': 6, '۷': 7, '۸': 8, '۹': 9 }
function klein(x, l) {
  x = String(x).replace(/[٠-٩۰-۹]/g, (c) => ZIFFERN[c]).replace(/[\u064B-\u0652\u0640]/g, '').replace(/،/g, ',').replace(/؟/g, '?').replace(/[“”„"]/g, '')
  x = x.toLocaleLowerCase(l)
  if (l === 'ar') x = x.replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة(?=\s|$)/g, 'ة')
  return x.replace(/\s+/g, ' ').trim()
}
const RUECK = {}
function rueckTabelle(l) {
  if (RUECK[l]) return RUECK[l]
  const i = IDX[l]
  const paare = new Map()
  for (const [de, tr] of EXAKT) {
    const x = tr[i] && klein(tr[i], l).replace(/[.?!:…]+$/, '').trim()
    if (x && x.length >= 3 && !paare.has(x)) paare.set(x, de.replace(/[.?!:…]+$/, ''))
  }
  const regeln = []
  ;(HOEREN[l] || []).forEach(([von, zu]) => (von instanceof RegExp ? regeln.push([von, zu]) : paare.set(klein(von, l), zu)))
  const keys = [...paare.keys()].sort((a, b) => b.length - a.length)
  const re = keys.length ? new RegExp('(?<![\\p{L}\\p{N}])(' + keys.map(reEsc).join('|') + ')(?![\\p{L}\\p{N}])', 'gu') : null
  return (RUECK[l] = { re, paare, regeln })
}
export function zuDeutsch(s, l = lang) {
  if (l === 'de' || !s) return s
  let x = klein(s, l)
  const { re, paare, regeln } = rueckTabelle(l)
  regeln.forEach(([r, z]) => { x = x.replace(r, z) })
  if (re) x = x.replace(re, (w) => ' ' + paare.get(w) + ' ')
  return x.replace(/\s+/g, ' ').trim()
}

// Sprachwahl oben auf der Anmeldeseite (nur Einsatz-App): in der eigenen Schrift jeder Sprache,
// damit sie auch ohne Deutschkenntnisse zu finden ist.
export function sprachLeiste(root) {
  const el = document.createElement('div')
  el.className = 'lsprache'
  el.setAttribute('translate', 'no')
  el.setAttribute('role', 'group')
  el.setAttribute('aria-label', 'Sprache · Language · Dil · اللغة')
  const zeichnen = () => {
    el.innerHTML = SPRACHEN.map((l) => `<button type="button" data-lang="${l.id}" lang="${l.id}" aria-pressed="${l.id === sprache()}">${l.name}</button>`).join('')
  }
  zeichnen()
  el.onclick = (e) => {
    const b = e.target.closest('[data-lang]')
    if (!b) return
    spracheSetzen(b.dataset.lang)
    zeichnen()
  }
  root.before(el)
  return el
}
