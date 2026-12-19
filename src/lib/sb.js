// Supabase-Verbindung, Anmeldung per Telefon, Fotos
import { createClient } from '@supabase/supabase-js'
import { demoClient, demoBereit, demoZuruecksetzen } from './demo.js'

// Demo-Build (VITE_DEMO=1): keine Anmeldung, Daten nur im Browser, keine echte Datenbank
export const DEMO = import.meta.env.VITE_DEMO === '1'
// Eigene Schlüssel im Browser-Speicher, damit Demo und echte App sich nicht mischen
export const KEYPFX = DEMO ? 'wd-demo:' : ''

const SB_URL = import.meta.env.VITE_SUPABASE_URL ?? ''
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY ?? ''
export const configured = DEMO || Boolean(SB_URL && KEY)

export const sb = DEMO
  ? demoClient()
  : createClient(SB_URL || 'https://example.supabase.co', KEY || 'missing-key', {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
      realtime: { params: { eventsPerSecond: 20 } },
    })

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

// "0151 555 2001" → "+491515552001"
export function telE164(t) {
  const raw = String(t || '').trim()
  let d = raw.replace(/\D/g, '')
  if (!d) return ''
  if (raw.startsWith('+')) return '+' + d
  if (d.startsWith('00')) return '+' + d.slice(2)
  if (d.startsWith('0')) return '+49' + d.slice(1)
  return '+' + d
}

function loginErr(e) {
  const m = String((e && (e.message || e.error_description)) || e || '')
  if (/Database error|nicht freigeschaltet|saving new user/i.test(m)) return 'Diese Nummer ist nicht freigeschaltet. Bitte bei der Verwaltung melden.'
  if (/expired|invalid|Token has expired/i.test(m)) return 'Der Code ist falsch oder abgelaufen. Bitte neu anfordern.'
  if (/rate|too many|security purposes/i.test(m)) return 'Zu viele Versuche. Bitte einen Moment warten und erneut versuchen.'
  if (/Kein aktiver Zugang/i.test(m)) return 'Für diese Nummer ist kein aktiver Zugang hinterlegt.'
  if (/fetch|network/i.test(m)) return 'Keine Verbindung. Bitte Netz prüfen.'
  return m || 'Unbekannter Fehler'
}

// Zeigt den Anmeldebildschirm, bis die Person angemeldet und freigeschaltet ist.
// Gibt die Person aus der Tabelle "personen" zurück.
// sprachwahl: Funktion, die über dem Anmeldeformular eine Sprachwahl einfügt (nur Einsatz-App)
export async function anmelden(root, { titel = 'Winterdienst', sprachwahl = null } = {}) {
  if (DEMO) {
    await demoBereit()
    demoLeiste()
    const { data } = await sb.rpc('anmeldung_abschliessen')
    return data
  }
  if (!configured) {
    root.innerHTML = `<div class="login"><h1>${esc(titel)}</h1><p>Die App ist noch nicht mit der Datenbank verbunden. In <code>.env.production</code> fehlen Project URL und Key.</p></div>`
    return new Promise(() => {})
  }
  const { data } = await sb.auth.getSession()
  if (data.session) {
    const p = await personLaden()
    if (p) return p
  }
  const leiste = sprachwahl ? sprachwahl(root) : null
  return new Promise((resolve) => {
    let phone = ''
    const step1 = (msg = '') => {
      root.innerHTML = `<form class="login" id="lf1" novalidate>
        <div class="llogo"><svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="#ff6a13" stroke-width="2.4" stroke-linecap="round"><path d="M16 3v26M5 9.5l22 13M5 22.5l22-13M12 5l4 4 4-4M12 27l4-4 4 4"/></svg>${esc(titel)}</div>
        <h1>Anmelden</h1>
        <p>Mit der Telefonnummer, die die Verwaltung für dich hinterlegt hat. Du bekommst einen Code per SMS.</p>
        <label class="lbl" for="ltel">Telefonnummer</label>
        <input id="ltel" type="tel" inputmode="tel" autocomplete="tel" placeholder="0151 2345678" value="${esc(phone)}" required>
        <p class="err" id="lerr">${esc(msg)}</p>
        <button class="btn o big" type="submit">Code per SMS senden</button>
      </form>`
      root.querySelector('#ltel').focus()
      root.querySelector('#lf1').onsubmit = async (e) => {
        e.preventDefault()
        const v = root.querySelector('#ltel').value
        phone = v
        const n = telE164(v)
        if (n.replace(/\D/g, '').length < 10) return (root.querySelector('#lerr').textContent = 'Bitte eine vollständige Nummer eingeben.')
        const b = root.querySelector('button[type=submit]')
        b.disabled = true
        b.textContent = 'Sende Code …'
        const { error } = await sb.auth.signInWithOtp({ phone: n })
        if (error) return step1(loginErr(error))
        step2(n)
      }
    }
    const step2 = (n, msg = '') => {
      root.innerHTML = `<form class="login" id="lf2" novalidate>
        <div class="llogo"><svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="#ff6a13" stroke-width="2.4" stroke-linecap="round"><path d="M16 3v26M5 9.5l22 13M5 22.5l22-13M12 5l4 4 4-4M12 27l4-4 4 4"/></svg>${esc(titel)}</div>
        <h1>Code eingeben</h1>
        <p>Wir haben einen Code an <b>${esc(n)}</b> geschickt.</p>
        <label class="lbl" for="lcode">Code aus der SMS</label>
        <input id="lcode" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="123456" required>
        <p class="err" id="lerr">${esc(msg)}</p>
        <button class="btn o big" type="submit">Anmelden</button>
        <button class="btn" type="button" id="lback">Andere Nummer oder Code neu senden</button>
      </form>`
      const c = root.querySelector('#lcode')
      c.focus()
      root.querySelector('#lback').onclick = () => step1()
      root.querySelector('#lf2').onsubmit = async (e) => {
        e.preventDefault()
        const token = c.value.replace(/\D/g, '')
        if (token.length < 6) return (root.querySelector('#lerr').textContent = 'Bitte den Code aus der SMS eingeben.')
        const b = root.querySelector('button[type=submit]')
        b.disabled = true
        b.textContent = 'Prüfe …'
        const { error } = await sb.auth.verifyOtp({ phone: n, token, type: 'sms' })
        if (error) return step2(n, loginErr(error))
        const { data: p, error: e2 } = await sb.rpc('anmeldung_abschliessen')
        if (e2 || !p) {
          await sb.auth.signOut()
          return step1(loginErr(e2 || 'Kein aktiver Zugang'))
        }
        if (leiste) leiste.remove()
        resolve(p)
      }
    }
    step1()
  })
}

async function personLaden() {
  const { data, error } = await sb.rpc('anmeldung_abschliessen')
  if (error || !data) {
    await sb.auth.signOut()
    return null
  }
  return data
}

// Hinweisleiste oben im Demo-Modus: Wechsel zwischen App und Backoffice, Zurücksetzen
function demoLeiste() {
  const el = document.createElement('div')
  el.className = 'demobar'
  el.innerHTML = `<b>Demo</b><span>ohne Anmeldung · Testdaten nur auf diesem Gerät</span>
    <a href="./">App</a><a href="backoffice.html">Backoffice</a><button type="button">Zurücksetzen</button>`
  const st = document.createElement('style')
  st.textContent = `.demobar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:6px 12px;background:#ff6a13;color:#fff;font:600 13px/1.3 system-ui,sans-serif;position:relative;z-index:5}
    .demobar span{font-weight:400;flex:1 1 auto}.demobar a{color:#fff}.demobar button{background:#fff;color:#b84400;border:0;border-radius:6px;padding:4px 10px;font:inherit;cursor:pointer}`
  document.head.append(st)
  document.body.prepend(el)
  const b = el.querySelector('button')
  let armed = false
  b.onclick = () => {
    if (!armed) {
      armed = true
      b.textContent = 'Wirklich alles zurücksetzen?'
      setTimeout(() => {
        armed = false
        b.textContent = 'Zurücksetzen'
      }, 4000)
      return
    }
    demoZuruecksetzen()
    location.reload()
  }
}

export async function abmelden() {
  if (DEMO) return location.reload()
  await sb.auth.signOut()
  location.reload()
}

// ---------- Fotos ----------
// Verkleinert ein Bild (max. 1600 px) und lädt es in den privaten Speicher.
export async function fotoVerkleinern(file, max = 1600, q = 0.72) {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((ok, fail) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = fail
      i.src = url
    })
    const s = Math.min(1, max / Math.max(img.width, img.height))
    const c = document.createElement('canvas')
    c.width = Math.round(img.width * s)
    c.height = Math.round(img.height * s)
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    return await new Promise((ok) => c.toBlob(ok, 'image/jpeg', q))
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function hochladen(blob, ordner = 'foto', typ = 'image/jpeg') {
  const tag = new Date().toISOString().slice(0, 10)
  const ext = typ === 'image/png' ? 'png' : 'jpg'
  const path = `${ordner}/${tag}/${crypto.randomUUID()}.${ext}`
  let last
  for (let i = 0; i < 3; i++) {
    const { error } = await sb.storage.from('fotos').upload(path, blob, { contentType: typ, upsert: false })
    if (!error) return 'sb:' + path
    last = error
    await new Promise((r) => setTimeout(r, 800 * (i + 1)))
  }
  throw last
}

// Signierte Links für Bilder, gesammelt abgefragt und zwischengespeichert
const signed = new Map()
export function fsrc(v, alt = '') {
  if (!v) return ''
  if (!String(v).startsWith('sb:')) return `src="${esc(v)}" alt="${esc(alt)}"`
  const p = String(v).slice(3)
  const c = signed.get(p)
  if (c && c.until > Date.now()) return `src="${esc(c.url)}" alt="${esc(alt)}"`
  return `data-sb="${esc(p)}" alt="${esc(alt)}"`
}
export async function bilderLaden(root = document) {
  const els = [...root.querySelectorAll('img[data-sb]')]
  if (!els.length) return
  const need = [...new Set(els.map((e) => e.dataset.sb).filter((p) => !(signed.get(p)?.until > Date.now())))]
  if (need.length) {
    const { data } = await sb.storage.from('fotos').createSignedUrls(need, 3600)
    ;(data || []).forEach((d) => d.signedUrl && signed.set(d.path, { url: d.signedUrl, until: Date.now() + 3500e3 }))
  }
  els.forEach((e) => {
    const c = signed.get(e.dataset.sb)
    if (c) {
      e.src = c.url
      e.removeAttribute('data-sb')
    }
  })
}

// GPS mit Zeitlimit; ohne Freigabe "kein GPS"
let lastPos = null
export function gps(timeout = 6000) {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(lastPos || 'kein GPS')
    let done = false
    const t = setTimeout(() => {
      if (!done) {
        done = true
        resolve(lastPos || 'kein GPS')
      }
    }, timeout)
    navigator.geolocation.getCurrentPosition(
      (p) => {
        if (done) return
        done = true
        clearTimeout(t)
        lastPos = p.coords.latitude.toFixed(5) + ', ' + p.coords.longitude.toFixed(5)
        resolve(lastPos)
      },
      () => {
        if (done) return
        done = true
        clearTimeout(t)
        resolve(lastPos || 'kein GPS')
      },
      { enableHighAccuracy: true, maximumAge: 60000, timeout },
    )
  })
}
