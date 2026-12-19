// Schneemann mit Sprachmodell: Ablauf-Test mit nachgestellter Server-Funktion.
// Die Antworten des Modells sind hier fest vorgegeben, geprüft wird, was die App daraus macht:
// Rückfrage stellen, Befehl über dieselben Formulare ausführen, offene Fragen beantworten,
// ohne Modell auf die eingebauten Regeln zurückfallen.
// Start: Demo-Build in /tmp/demo-ki (VITE_DEMO=1, mit VITE_SUPABASE_URL) auf Port 4173, dann
//   node lasttest/schneemann-ki.cjs
const { chromium } = require('playwright')
const PORT = process.env.PORT || 4173
;(async () => {
  const b = await chromium.launch()
  const ctx = await b.newContext({ viewport: { width: 400, height: 860 } })
  await ctx.addInitScript(() => {
    window.__spoken = []
    window.speechSynthesis.speak = (u) => { window.__spoken.push(u.text); setTimeout(() => u.onend && u.onend(), 15) }
    window.speechSynthesis.cancel = () => {}
    class FakeSR { constructor() { window.__sr = this } start() { this.on = true } abort() { this.on = false; setTimeout(() => this.onend && this.onend(), 5) } stop() { this.abort() } }
    window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR
    window.__say = (t) => { const r = [{ transcript: t }]; r.isFinal = true; window.__sr.onresult({ resultIndex: 0, results: [r] }) }
    navigator.mediaDevices.getUserMedia = async () => ({ getAudioTracks: () => [{ label: 'Headset' }], getTracks: () => [{ stop() {} }] })
  })
  const p = await ctx.newPage()
  let fails = 0
  p.on('pageerror', (e) => { console.log('PAGEERR', e.message); fails++ })

  // Nachgestellte Server-Funktion: Antwort je nach gesagtem Satz
  const anfragen = []
  let modus = 'an'
  const ANTWORTEN = {
    'aktiviere alle touren': { art: 'nicht_erlaubt', befehl: '', text: 'Ausrufen macht der Einsatzleiter. Für welchen Standort soll ich einen Einsatz empfehlen?' },
    'köpenick': { art: 'befehl', befehl: 'einsatz empfehlen fur kopenick alle', text: '' },
    'geht klar': { art: 'antwort_auf_frage', befehl: 'ja', text: '' },
    'wie schaut es draußen aus': { art: 'frage', befehl: 'wie viele touren sind draussen', text: '' },
    'mach mal k 1 und k 3 raus, sofort, nur streuen': { art: 'befehl', befehl: 'einsatz vorbereiten k 1 k 3 sofort nur streuen', text: '' },
    'erzähl mir einen witz': { art: 'unklar', befehl: '', text: 'Das kann ich nicht. Sag zum Beispiel: Touren rausschicken oder Wie viele Touren sind draußen?' },
    'die kollegen reden gerade': { art: 'ignorieren', befehl: '', text: '' },
    'rest so lassen': { art: 'antwort_auf_frage', befehl: 'rest wie vorgeschlagen', text: '' },
  }
  await p.route('**/functions/v1/schneemann', async (route) => {
    const body = JSON.parse(route.request().postData() || '{}')
    anfragen.push(body)
    if (modus === 'aus') return route.fulfill({ status: 404, body: '{"fehler":"nicht gefunden"}' })
    const a = ANTWORTEN[body.text.toLowerCase()] || { art: 'unklar', befehl: '', text: 'Nicht verstanden.' }
    await new Promise((r) => setTimeout(r, 120))
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(a) })
  })

  const wait = (ms) => p.waitForTimeout(ms)
  const spoken = () => p.evaluate(() => window.__spoken)
  const last = async () => (await spoken()).slice(-1)[0]
  const say = async (t, ms = 600) => { const n = (await spoken()).length; await p.evaluate((t) => window.__say(t), t); await wait(ms); const s = await spoken(); const neu = s.slice(n).join(' / ') || '(still)'; console.log('  »' + t + '« → ' + neu); return neu }
  const check = (name, ok) => { console.log((ok ? '  ✓ ' : '  ✗ ') + name); if (!ok) fails++ }
  const logTxt = () => p.evaluate(() => JSON.parse(localStorage.getItem('wd-demo:db-v2')).tables.protokoll.map((x) => x.text).reverse().join(' | '))
  const rolle = async (txt) => { await p.click('[data-act=menu]'); await p.click(`#sheet .rcard:has-text("${txt}")`); await wait(300) }
  const anschalten = async () => { if (!(await p.$('#snowBtn.on'))) await p.click('#snowBtn'); await wait(500) }

  await p.goto(`http://localhost:${PORT}/index.html`)
  await p.waitForSelector('#appRoot:not([hidden])')

  console.log('1 Gebietsleitung: „aktiviere alle Touren“ → Rückfrage Standort → Empfehlung')
  await rolle('Ilkay Yazici'); await anschalten()
  const a1 = await say('aktiviere alle touren')
  check('Schneemann fragt nach dem Standort', /Für welchen Standort/.test(a1))
  check('Anfrage enthält Rolle, Lage und Verlauf', anfragen.length === 1 && anfragen[0].rolle === 'el' && anfragen[0].lage.touren.length > 0 && anfragen[0].verlauf.length > 0)
  const a2 = await say('Köpenick')
  check('Zweite Anfrage enthält die Rückfrage im Verlauf', anfragen[1].verlauf.some((v) => v.wer === 'schneemann' && /Standort/.test(v.text)))
  check('Empfehlung wird zum Senden vorgelesen', /Einsatz-Empfehlung für .* an Köpenick senden\?/.test(a2))
  const a2b = await say('geht klar', 800)
  check('„geht klar“ beantwortet die offene Frage über das Modell', anfragen.length === 3 && anfragen[2].frage && /Empfehlung an/.test(a2b))
  console.log('  Verlauf: ' + (await logTxt()).split(' | ')[0])

  console.log('2 Frage in eigenen Worten → genaue Antwort der App')
  const a3 = await say('wie schaut es draußen aus')
  check('Antwort kommt aus der App', /Touren/.test(a3) && /draußen/.test(a3))

  console.log('3 Unklares und Nebengespräch')
  const a4 = await say('erzähl mir einen witz')
  check('Unklar: ehrliche Antwort mit Beispielen', /Sag zum Beispiel/.test(a4))
  const a5 = await say('die kollegen reden gerade')
  check('Nebengespräch: Schneemann bleibt still', a5 === '(still)')

  console.log('4 Einsatzleiter: freier Satz füllt das Formular, Rest per Modell')
  await rolle('Justin Kollecker · Köpenick'); await anschalten(); await wait(1200)
  // Offene Meldungen erst beiseite
  for (let i = 0; i < 4 && (await p.isVisible('#snowAns')); i++) await say('später', 400)
  const a6 = await say('mach mal k 1 und k 3 raus, sofort, nur streuen', 900)
  check('Formular ist offen mit K 1 und K 3', /K 1 und K 3/.test(a6))
  await say('passt', 500)
  const a7 = await say('rest so lassen', 900)
  check('Zusammenfassung mit sofort und Nur streuen', /sofort/.test(a7) && /Nur streuen/.test(a7))
  await say('abbrechen', 400)

  console.log('5 Ohne Modell (Funktion fehlt): eingebaute Regeln')
  modus = 'aus'
  await rolle('Ilkay Yazici')
  const a8 = await say('aktiviere alle touren', 900)
  check('Regel fragt ebenfalls nach dem Standort', /Für welchen Standort/.test(a8))
  check('Hinweis „Sprachmodell nicht verbunden“ sichtbar', await p.isVisible('#snowKi'))
  const n = anfragen.length
  await say('Köpenick', 600)
  check('Danach keine weiteren Anfragen an die Funktion (Pause)', anfragen.length === n)
  await say('nein', 300)

  console.log(fails ? `FEHLER: ${fails}` : 'ALLES OK')
  await b.close()
  process.exit(fails ? 1 : 0)
})()
