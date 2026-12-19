// Durchspielen aller Schneemann-Abläufe im Demo-Build mit nachgebildeter Sprachein- und -ausgabe.
// VITE_DEMO=1 npx vite build --base=./ --outDir /tmp/demo; (cd /tmp/demo && python3 -m http.server 4173) ; node lasttest/schneemann-ablaeufe.cjs
const { chromium } = require('playwright')
const PORT = process.env.PORT || 4173
;(async () => {
  const b = await chromium.launch()
  const ctx = await b.newContext({ viewport: { width: 400, height: 860 } })
  await ctx.addInitScript(() => {
    window.__spoken = []
    window.speechSynthesis.speak = (u) => { window.__spoken.push(u.text); window.__rate = u.rate; setTimeout(() => u.onend && u.onend(), 15) }
    window.speechSynthesis.cancel = () => {}
    class FakeSR { constructor() { window.__sr = this } start() { this.on = true } abort() { this.on = false; setTimeout(() => this.onend && this.onend(), 5) } stop() { this.abort() } }
    window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR
    window.__say = (t) => { const r = [{ transcript: t }]; r.isFinal = true; window.__sr.onresult({ resultIndex: 0, results: [r] }) }
    navigator.mediaDevices.getUserMedia = async () => ({ getAudioTracks: () => [{ label: 'AirPods Pro' }], getTracks: () => [{ stop() {} }] })
  })
  const p = await ctx.newPage()
  let fails = 0
  p.on('pageerror', (e) => { console.log('PAGEERR', e.message); fails++ })
  const wait = (ms) => p.waitForTimeout(ms)
  const last = async () => (await p.evaluate(() => window.__spoken)).slice(-1)[0]
  const say = async (t, ms = 350) => { await p.evaluate((t) => window.__say(t), t); await wait(ms); const l = await last(); console.log('  »' + t + '« → ' + l); return l }
  const check = (name, ok) => { console.log((ok ? '  ✓ ' : '  ✗ ') + name); if (!ok) fails++ }
  const logTxt = () => p.$eval('.hist', (e) => e.textContent)
  const db = (fn, arg) => p.evaluate(([f, a]) => { const d = JSON.parse(localStorage.getItem('wd-demo:db-v2')); new Function('db', 'a', f)(d, a); localStorage.setItem('wd-demo:db-v2', JSON.stringify(d)) }, [fn, arg])
  const rolle = async (txt) => { await p.click('[data-act=menu]'); await p.click(`#sheet .rcard:has-text("${txt}")`); await wait(300) }
  const neu = async () => { await p.reload(); await p.waitForSelector('#appRoot:not([hidden])'); await wait(200) }
  const anschalten = async () => { if (!(await p.$('#snowBtn.on'))) await p.click('#snowBtn'); await wait(500) }

  await p.goto(`http://localhost:${PORT}/index.html`)
  await p.waitForSelector('#appRoot:not([hidden])')

  console.log('1 Gebietsleitung: Zustimmen und Nein mit Grund')
  await rolle('Ilkay Yazici'); await anschalten()
  console.log('  Begrüßung: ' + await last())
  check('kein Flocke', !(await p.evaluate(() => window.__spoken.join(' '))).includes('Flocke'))
  check('Tempo 1.3', Math.abs((await p.evaluate(() => window.__rate)) - 1.3) < 0.01)
  await p.click('text=Demo: Testmeldung auslösen'); await wait(1600)
  console.log('  Ansage: ' + await last())
  await say('wie viele touren sind draußen')
  check('Frage bleibt offen nach Zwischenfrage', await p.isVisible('#snowAns'))
  await say('ja', 600)
  check('Zustimmung im Verlauf', /stimmt Einsatz .* zu/.test(await logTxt()))
  await p.click('text=Demo: Testmeldung auslösen'); await wait(1600)
  await say('nein'); await say('kontrollfahrt abwarten', 600)
  check('Nein mit Grund im Verlauf', /sagt nein zum Einsatz .*Erst Kontrollfahrt abwarten/.test(await logTxt()))
  await say('kontrollfahrt anfragen'); await say('nur köpenick'); await say('um 6 Uhr', 600)
  check('Kontrollfahrt angefragt Köpenick 06:00', /fragt Kontrollfahrt an: Köpenick, Start 06:00/.test(await logTxt()))

  console.log('2 Einsatzleiter Köpenick: Ausrufen mit Ändern, alle Abfragen')
  await rolle('Justin Kollecker · Köpenick'); await anschalten(); await wait(1500)
  console.log('  Ansage: ' + await last())
  await say('ändern', 500)
  await say('passt'); await say('ja'); await say('um 5 uhr 30'); await say('nur streuen'); await say('nein'); await say('direkt am ersten objekt'); await say('danach nur tanken'); await say('Rampen und Treppen zuerst', 500)
  const sum = await last()
  check('Zusammenfassung enthält 05:30, Nur streuen, Nur tanken', /05:30/.test(sum) && /Nur streuen/.test(sum) && /Nur tanken/.test(sum))
  await say('ja', 700)
  const lg = await logTxt()
  check('Ausgerufen mit Einstellungen', /ruft aus: .*Nur streuen · Start 05:30 Uhr · am ersten Objekt · nach dem Einsatz: Nur tanken/.test(lg))

  console.log('3 Einsatzleiter: Befund → Einsatz vorbereiten in einem Satz')
  await db(`const kf=db.tables.personen.find(x=>x.rolle==='kontrollfahrer'&&x.standort==='kop');const el=db.tables.personen.find(x=>x.rolle==='einsatzleiter'&&x.standort==='kop');db.tables.kontrollfahrten.push({id:'kTest',data:{kf:kf.id,by:el.id,sts:['kop'],zeit:'05:00',at:Date.now(),status:'befund',checks:{},fotos:{},befund:{belag:'Glatteis',note:'Brücken glatt',emp:['K-07','K-10'],at:Date.now()},seen:{gl:false,el:true}}})`)
  await neu(); await anschalten(); await wait(1500)
  console.log('  Ansage: ' + await last())
  await say('ja', 500)
  await say('passt'); await say('sofort, fegen und streuen, rest wie vorgeschlagen', 500)
  await say('ja', 700)
  check('Anfrage an Gebietsleitung gesendet', /fragt Einsatz Köpenick bei der Gebietsleitung an: K-07, K-10/.test(await logTxt()))

  console.log('4 Einsatzleiter: Fahrer antwortet nicht → anderen Fahrer rufen')
  await db(`const t=db.tables.touren.find(x=>x.code==='K-03');let r=db.tables.einsatz_touren.find(x=>x.id===t.id);if(!r){r={id:t.id,data:{}};db.tables.einsatz_touren.push(r)}r.data.ruf={stufe:'einsatz',by:'x',at:Date.now()-9*60000,taet:'beides',start:'hub',zeit:'sofort',nach:'beides',antwort:null,antAt:null};r.data.phase=null`)
  await neu(); await anschalten(); await wait(1200)
  console.log('  Ansage: ' + await last())
  await say('anderer fahrer', 500); await say('ja', 700)
  check('Neuer Fahrer gerufen', /ruft .* für K-03 \(statt/.test(await logTxt()))

  console.log('5 Einsatzleiter: Fahrzeug gesperrt → Ersatz')
  await db(`const t=db.tables.touren.find(x=>x.code==='K-07');let r=db.tables.einsatz_touren.find(x=>x.id===t.id);if(!r){r={id:t.id,data:{}};db.tables.einsatz_touren.push(r)}r.data.kein=true`)
  await neu(); await anschalten(); await wait(1200)
  console.log('  Ansage: ' + await last())
  await say('ja', 500); await say('ja', 700)
  check('Ersatzfahrzeug im Verlauf', /Ersatzfahrzeug .* für K-07/.test(await logTxt()))

  console.log('6 Befehle Einsatzleiter')
  await say('einschätzung beobachten', 500)
  check('Einschätzung gesetzt', /Einschätzung Köpenick „Beobachten“/.test(await logTxt()))
  await say('Einsatz vorbereiten K 1 sofort nur fegen', 500)
  await say('alle'); await say('rest wie vorgeschlagen', 500)
  const s6 = await last(); check('Zusammenfassung Nur fegen', /Nur fegen/.test(s6))
  await say('abbrechen', 400)
  check('Abbrechen schließt Formular', !(await p.isVisible('#sheet.on')))

  console.log('7 Geschäftsführung')
  await rolle('Carla Brenner'); await anschalten()
  console.log('  Begrüßung: ' + await last())
  await say('einsatz vorbereiten'); await say('wie viele touren sind gerufen')

  console.log('8 Tempo')
  await p.click('[data-tempo="1.55"]'); await wait(200)
  check('Tempo sehr schnell', Math.abs((await p.evaluate(() => window.__rate)) - 1.55) < 0.01)
  await p.screenshot({ path: '/tmp/e2e.png' })
  console.log(fails ? `FEHLER: ${fails}` : 'ALLES OK')
  await b.close()
})()
