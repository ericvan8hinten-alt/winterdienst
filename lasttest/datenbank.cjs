// Lasttest: node lasttest/datenbank.cjs (FAKTOR=10 für zehnfache Datenmenge)
// Lasttest gegen echtes Postgres mit dem Winterdienst-Schema (schema.sql) und einer Supabase-Nachbildung.
// Jede Anfrage läuft wie über die Supabase-API: Rolle authenticated, Benutzer-ID im JWT-Claim, RLS aktiv.
const { Pool } = require('pg')
const fs = require('fs')
const D = JSON.parse(fs.readFileSync(require('path').join(__dirname, '../public/beispieldaten.json'), 'utf8'))
const cfg = { connectionString: process.env.DATABASE_URL || 'postgres://postgres:pg@127.0.0.1/wd' }
// Der Test leert die Tabellen und füllt sie mit Beispieldaten. Nie gegen die echte Datenbank laufen lassen.
if (!/@(127\.0\.0\.1|localhost)(:\d+)?\//.test(cfg.connectionString)) { console.error('Nur gegen eine lokale Test-Datenbank erlaubt.'); process.exit(1) }
const admin = new Pool({ ...cfg, max: 5 })
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? Math.round(s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]) : 0 }
const uid = () => require('crypto').randomUUID()

async function seed(faktor) {
  const q = (s, v) => admin.query(s, v)
  await q(`truncate standorte, rollen, personen, kunden, fahrzeuge, touren, objekte, kontrollpunkte, protokoll, nachweise, einsatz_touren, kontrollfahrten, faelle, reklamationen, nachrichten, vorschlaege cascade`)
  await q('delete from auth.users')
  const cols = {}
  for (const r of (await q(`select table_name, column_name from information_schema.columns where table_schema='public'`)).rows) (cols[r.table_name] ||= new Set()).add(r.column_name)
  const ins = async (t, rows) => { for (const r of rows) { const k = Object.keys(r).filter((c) => cols[t].has(c)); await q(`insert into ${t} (${k.join(',')}) values (${k.map((_, i) => '$' + (i + 1)).join(',')}) on conflict do nothing`, k.map((c) => (Array.isArray(r[c]) || (r[c] && typeof r[c] === 'object') ? (t === 'rollen' && c === 'rechte' ? r[c] : JSON.stringify(r[c])) : r[c]))) } }
  await ins('rollen', D.rollen); await ins('standorte', D.standorte); await ins('kunden', D.kunden); await ins('fahrzeuge', D.fahrzeuge)
  // Personen und Touren vervielfachen, damit die Last einem großen Betrieb entspricht
  const P = [], T = [], O = []
  for (let f = 0; f < faktor; f++) {
    const sx = f ? '_' + f : ''
    D.personen.forEach((p) => P.push({ ...p, id: p.id + sx, name: p.name + sx, tel: null }))
    D.touren.forEach((t) => T.push({ ...t, id: t.id + sx, code: t.code + sx, fahrer: t.fahrer ? t.fahrer + sx : null }))
    D.objekte.forEach((o) => O.push({ ...o, id: o.id + sx, tour: o.tour ? o.tour + sx : null }))
  }
  await q('alter table auth.users disable trigger user')
  for (const p of P) { const id = uid(); await q('insert into auth.users (id) values ($1)', [id]); p.auth_user_id = id }
  await q('alter table auth.users enable trigger user')
  await q('alter table personen disable trigger user'); await ins('personen', P); await q('alter table personen enable trigger user')
  await ins('touren', T); await ins('objekte', O); await ins('kontrollpunkte', D.kontrollpunkte)
  return { P, T, O }
}

// Eine Anfrage wie über die API: eigene Transaktion, Rolle authenticated, Benutzer im Claim
async function als(pool, person, fn) {
  const c = await pool.connect()
  try {
    await c.query('begin')
    await c.query(`set local role authenticated`)
    await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [person.auth_user_id])
    const r = await fn(c)
    await c.query('commit')
    return r
  } catch (e) { await c.query('rollback').catch(() => {}); throw e } finally { c.release() }
}

async function welle(name, n, pool, fn) {
  const lat = [], errs = {}; let ok = 0
  const t0 = performance.now()
  await Promise.all(Array.from({ length: n }, async (_, i) => {
    const s = performance.now()
    try { await fn(i); ok++; lat.push(performance.now() - s) } catch (e) { const k = e.code || e.message.slice(0, 40); errs[k] = (errs[k] || 0) + 1 }
  }))
  const total = performance.now() - t0
  const r = { name, n, ok, fehler: errs, gesamt_ms: Math.round(total), median_ms: pct(lat, 50), p95_ms: pct(lat, 95), max_ms: pct(lat, 100), pro_s: Math.round(ok / (total / 1000)) }
  console.log(JSON.stringify(r))
  return r
}

;(async () => {
  const faktor = +(process.env.FAKTOR || 1)
  const { P, T, O } = await seed(faktor)
  const fahrer = P.filter((p) => p.rolle === 'fahrer'), el = P.filter((p) => p.rolle === 'einsatzleiter'), kf = P.filter((p) => p.rolle === 'kontrollfahrer'), alle = P.filter((p) => p.rolle !== 'admin')
  const tourVon = (p) => T.find((t) => t.fahrer === p.id)
  const objsVon = (t) => O.filter((o) => o.tour === t.id)
  console.log(`Daten: ${P.length} Personen, ${T.length} Touren, ${O.length} Objekte (Faktor ${faktor})`)
  try { await admin.query(`select pg_drop_replication_slot('rt')`) } catch (e) {}
  await admin.query(`select pg_create_logical_replication_slot('rt', 'test_decoding')`)
  const ergebnis = { faktor, personen: P.length, touren: T.length, objekte: O.length, wellen: [] }
  for (const poolGr of [15, 60]) {
    const pool = new Pool({ ...cfg, max: poolGr })
    console.log(`--- Verbindungen zur Datenbank: ${poolGr}`)
    // 1) 1000 gleichzeitige Schreibanfragen, Mischung wie in der Einsatzspitze
    const fahrerMitTour = fahrer.filter(tourVon)
    ergebnis.wellen.push({ pool: poolGr, ...(await welle('1000 gleichzeitige Änderungen (Einsatzspitze)', 1000, pool, (i) => {
      const r = i % 20
      if (r < 11) { // Fahrer erfasst Nachweis: Objektstatus in seiner Tour + Nachweis-Zeile
        const p = fahrerMitTour[i % fahrerMitTour.length], t = tourVon(p), o = objsVon(t)[i % Math.max(1, objsVon(t).length)]
        return als(pool, p, async (c) => {
          await c.query('select patch_doc($1,$2,$3,$4)', ['einsatz_touren', t.id, JSON.stringify({ phase: 'aktiv', objs: { [o ? o.id : 'x']: { st: 'erledigt', nw: { at: Date.now() } } } }), []])
          await c.query('insert into nachweise (tour_id, objekt_id, status, gps, person_id) values ($1,$2,$3,$4,$5)', [t.id, o ? o.id : 'x', 'erledigt', '52.5, 13.4', p.id])
        })
      }
      if (r < 14) return als(pool, alle[i % alle.length], (c) => c.query('insert into protokoll (text, person_id, quelle) values ($1,$2,$3)', ['Lasttest ' + i, alle[i % alle.length].id, 'app']))
      if (r < 16) { const k = kf[i % kf.length]; return als(pool, k, (c) => c.query('select patch_doc($1,$2,$3,$4)', ['kontrollfahrten', 'lt_' + k.id, JSON.stringify({ kf: k.id, status: 'bestaetigt', ['p' + i]: 'Glatteis' }), []])) }
      if (r < 18) { const p = fahrerMitTour[i % fahrerMitTour.length]; return als(pool, p, (c) => c.query('select patch_doc($1,$2,$3,$4)', ['faelle', 'lt_' + i, JSON.stringify({ typ: 'hindernis', tour: tourVon(p).code, by: p.id, status: 'offen', at: Date.now() }), []])) }
      const e = el[i % el.length], t = T[i % T.length]
      return als(pool, e, (c) => c.query('select patch_doc($1,$2,$3,$4)', ['einsatz_touren', t.id, JSON.stringify({ ruf: { stufe: 'einsatz', by: e.id, at: Date.now(), zeit: 'sofort', taet: 'beides' } }), []]))
    })) })
    // 2) 1000 Geräte laden gleichzeitig die App (alle Tabellen wie ladeAlles)
    const TAB = ['standorte', 'rollen', 'personen', 'kunden', 'fahrzeuge', 'touren', 'objekte', 'kontrollpunkte', 'einstellungen', 'einsatz_touren', 'kontrollfahrten', 'vorschlaege', 'faelle', 'schaeden', 'reklamationen', 'schluessel', 'einschaetzungen', 'bereitschaft', 'nachrichten', 'fahrzeug_status', 'einsatz_status', 'objektkontrollen', 'objekt_hinweise']
    ergebnis.wellen.push({ pool: poolGr, ...(await welle('1000 Geräte starten gleichzeitig (alle Tabellen laden)', 1000, pool, async (i) => {
      const p = alle[i % alle.length]
      await Promise.all(TAB.map((t) => als(pool, p, (c) => c.query(`select * from ${t} limit 1000`))))
      await als(pool, p, (c) => c.query('select id, at, text from protokoll order by at desc limit 80'))
    })) })
    await pool.end()
  }
  // 3) Keine verlorenen Änderungen: 1000 gleichzeitige Änderungen an DERSELBEN Tour, jede an einem anderen Feld
  const pool = new Pool({ ...cfg, max: 60 }), e = el[0], t = T[0]
  await admin.query('delete from einsatz_touren where id = $1', [t.id])
  ergebnis.wellen.push({ pool: 60, ...(await welle('1000 gleichzeitige Änderungen an derselben Tour', 1000, pool, (i) => als(pool, e, (c) => c.query('select patch_doc($1,$2,$3,$4)', ['einsatz_touren', t.id, JSON.stringify({ ['feld' + i]: i }), []])))) })
  const doc = (await admin.query('select data from einsatz_touren where id = $1', [t.id])).rows[0].data
  const felder = Object.keys(doc).filter((k) => k.startsWith('feld')).length
  ergebnis.verlorene_aenderungen = 1000 - felder
  console.log(`Felder angekommen: ${felder} von 1000 (verloren: ${1000 - felder})`)
  // 4) Berechtigung unter Last: Fahrer versucht fremde Tour, Geschäftsführung versucht zu schreiben
  const fa = fahrer.find(tourVon), fremd = T.find((x) => x.fahrer && x.fahrer !== fa.id)
  const sperre = await welle('200 verbotene Änderungen (fremde Tour)', 200, pool, () => als(pool, fa, (c) => c.query('select patch_doc($1,$2,$3,$4)', ['einsatz_touren', fremd.id, '{"phase":"fertig"}', []])))
  ergebnis.verbotene_abgewiesen = Object.values(sperre.fehler).reduce((a, b) => a + b, 0)
  await pool.end()
  // 5) Live-Aktualisierung: wie viele Änderungen müsste Realtime an jedes Gerät verteilen?
  const ch = (await admin.query(`select count(*)::int n from pg_logical_slot_get_changes('rt', null, null) where data like 'table public.%'`)).rows[0].n
  ergebnis.aenderungen_fuer_realtime = ch
  console.log(`Änderungen im Replikationsstrom (gehen per Realtime an jedes verbundene Gerät): ${ch}`)
  await admin.query(`select pg_drop_replication_slot('rt')`)
  fs.writeFileSync(require('path').join(__dirname, `ergebnis_faktor${faktor}.json`), JSON.stringify(ergebnis, null, 1))
  await admin.end()
})().catch((e) => { console.error(e); process.exit(1) })
