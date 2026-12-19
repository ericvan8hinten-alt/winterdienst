// Schneemann versteht freie Sätze: Diese Funktion übersetzt einen gesprochenen Satz in einen Befehl,
// den die App kennt, eine Frage, eine Antwort auf Schneemanns offene Frage oder eine kurze Rückfrage.
// Ausgeführt wird nichts hier. Die App führt den Befehl über dieselben Knöpfe und Formulare aus wie
// am Bildschirm und fragt vor dem Senden nach dem Ja.
//
// Einrichten (einmalig, siehe README „Schneemann mit Sprachmodell“):
//   supabase secrets set ANTHROPIC_API_KEY=...
//   supabase functions deploy schneemann
// Optional: SCHNEEMANN_MODELL (Standard claude-opus-5-5), SCHNEEMANN_DEMO=an (Demo ohne Anmeldung, mit Tageslimit)
import Anthropic from 'npm:@anthropic-ai/sdk@1.22.0'
import { createClient } from 'npm:@supabase/supabase-js@2'

const MODELL = Deno.env.get('SCHNEEMANN_MODELL') || 'claude-opus-5-5'
const DEMO_AN = Deno.env.get('SCHNEEMANN_DEMO') === 'an'
const LIMIT_PERSON = 1500 // Anfragen pro Person und Tag
const LIMIT_DEMO = 800 // Anfragen pro Tag für die ganze Demo
const SB_URL = Deno.env.get('SUPABASE_URL') ?? ''
const ANON = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-schneemann-demo',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

// Was jede Rolle per Sprache auslösen kann, in der Form, die die App erkennt.
// [Befehl (genau so zurückgeben, Platzhalter in <>), Bedeutung]
const WERTE = `Werte, die in Einsatz-Befehlen stehen dürfen (nur, wenn die Person sie genannt hat):
- Touren: Kürzel wie "k 1 k 3", oder "alle", oder "empfohlene"
- Zeit: "sofort" oder "um 5:30" (24-Stunden-Uhr)
- Stufe: "vorwarnung" oder "bereitschaft" (sonst verbindlicher Einsatz, dann nichts schreiben)
- Tätigkeit: "nur fegen", "nur streuen" oder "fegen und streuen"
- Start: "am standort" oder "direkt am objekt"
- Danach: "danach tanken", "danach beladen", "danach tanken und beladen" oder "danach nichts"
Fehlende Werte fragt die App selbst nach. Erfinde keine Werte.`

const KATALOG: Record<string, [string, string][]> = {
  gl: [
    ['einsatz vorbereiten <touren> <werte>', 'Touren rufen, Einsatz ausrufen, Touren aktivieren, losschicken, rausschicken. Ob es sofort ausgerufen wird oder erst als Anfrage an die Gebietsleitung geht, entscheidet die App.'],
    ['kontrollfahrt anfragen', 'Kontrollfahrer losschicken, Kontrolle bestellen'],
    ['einschatzung ruhig', 'eigene Einschätzung an die Gebietsleitung: ruhig'],
    ['einschatzung beobachten', 'eigene Einschätzung: beobachten'],
    ['einschatzung einsatz empfohlen', 'eigene Einschätzung: Einsatz empfohlen'],
    ['offne tour <tour>', 'eine Tour auf dem Bildschirm öffnen'],
  ],
  el: [
    ['einsatz empfehlen fur <standort> <touren>', 'Einsatz an einem Standort anstoßen. Die Gebietsleitung ruft selbst nicht aus, sie empfiehlt dem Einsatzleiter. „Touren aktivieren“ oder „Touren rausschicken“ heißt bei ihr: Einsatz empfehlen. Standort ist Pflicht, wenn es mehrere gibt.'],
    ['kontrollfahrt anfragen', 'Kontrollfahrer losschicken'],
    ['offne tour <tour>', 'eine Tour auf dem Bildschirm öffnen'],
  ],
  ceo: [],
  fa: [
    ['streugut leer', 'Streugut ist alle, muss nachladen, fährt zum Streuplatz'],
    ['nachgeladen', 'wieder beladen, weiter geht es'],
    ['erledigt', 'Objekt fertig, Nachweis machen'],
    ['hindernis', 'kommt nicht ran, Tor zu, Auto im Weg, kein Zugang'],
    ['soforthilfe', 'Notfall, Unfall, festgefahren'],
    ['schaden', 'Fahrzeug oder Streuer kaputt'],
    ['ich achte darauf', 'Hinweis zum Objekt gelesen und verstanden'],
    ['hinweise aus', 'Objekt-Hinweise nicht mehr vorlesen'],
    ['hinweise an', 'Objekt-Hinweise wieder vorlesen'],
  ],
  kf: [['offne tour <tour>', 'eine Tour auf dem Bildschirm öffnen']],
  ez: [],
  ws: [],
}
const FRAGEN: Record<string, string[]> = {
  alle: [
    'wie viele touren sind draussen', 'wie viele touren sind draussen in <standort>', 'welche touren sind draussen',
    'wer hat nicht geantwortet', 'wer hat abgesagt', 'welche touren sind fertig', 'welche touren sind gerufen',
    'wie lauft tour <tour>', 'was liegt an', 'reklamationen', 'offene falle', 'kontrollfahrt befund', 'wetter',
    'einschatzung', 'bewertung', 'offene anfragen', 'wie spat ist es', 'welche rolle habe ich',
  ],
  fa: ['was steht noch an', 'wie lange noch', 'wie viele sind erledigt', 'flachen', 'schlussel', 'nachstes objekt', 'auftrag', 'worauf achten'],
  kf: ['wie viele punkte noch'],
}
const ROLLENNAME: Record<string, string> = {
  gl: 'Einsatzleiter am Standort', el: 'Gebietsleitung', ceo: 'Geschäftsführung (nur Auskunft, ändert nichts)',
  fa: 'Fahrer', kf: 'Kontrollfahrer', ez: 'Einsatzzentrale', ws: 'Werkstatt',
}
const SPRACHE: Record<string, string> = { de: 'Deutsch', en: 'Englisch', tr: 'Türkisch', ar: 'Arabisch' }

function systemText(rolle: string, sprache: string) {
  const kat = KATALOG[rolle] || []
  const fragen = [...(FRAGEN[rolle] || []), ...FRAGEN.alle]
  return `Du bist Schneemann, der Sprachassistent einer Winterdienst-App. Du hörst, was die Person sagt, und übersetzt es in genau eine Antwort im vorgegebenen JSON-Format. Du führst nichts selbst aus: Die App führt Befehle über dieselben Formulare aus wie am Bildschirm, fragt fehlende Angaben nach und lässt vor dem Senden bestätigen.

Rolle der Person: ${ROLLENNAME[rolle] || rolle}.

Befehle dieser Rolle (Feld "befehl" genau in dieser Form, kleingeschrieben, ohne Umlaute, Platzhalter ersetzt):
${kat.length ? kat.map(([b, d]) => `- "${b}": ${d}`).join('\n') : '- keine. Diese Rolle beantwortet nur Meldungen, wenn Schneemann sie fragt, und stellt Fragen.'}

${kat.some(([b]) => b.includes('<werte>')) ? WERTE : ''}

Fragen, die die App selbst genau beantwortet (Feld "befehl" in dieser Form):
${fragen.map((f) => `- "${f}"`).join('\n')}

So entscheidest du ("art"):
- "befehl": Die Person will etwas auslösen, das im Katalog steht. Schreibe alles hinein, was sie genannt hat. Fehlt nur etwas, das die App ohnehin abfragt (Touren, Zeit, Tätigkeit usw.), trotzdem "befehl".
- "rueckfrage": Es fehlt eine Pflichtangabe aus dem Katalog, oder es ist unklar, welcher Befehl gemeint ist. "text" ist genau eine kurze Frage.
- "nicht_erlaubt": Die Rolle hat diesen Befehl nicht. "text" sagt kurz, wer das macht, und bietet als Frage an, was diese Rolle stattdessen tun kann. Sagt die Person danach ja, ist das ein "befehl".
- "frage": Eine Frage zur Lage, die einer Frage aus der Liste entspricht. "befehl" ist diese Frage.
- "auskunft": Eine andere Frage, die du aus der Lage beantworten kannst. "text" ist die Antwort. Erfinde nichts, was nicht in der Lage steht.
- "antwort_auf_frage": Schneemann hat gerade eine Frage gestellt (steht unter "Offene Frage") und die Person beantwortet sie. "befehl" ist die Antwort in der kurzen Form, die der Hinweis zur Frage nennt, z. B. "ja", "nein", "spater", eine Zahl, "um 6:00", "nur streuen", ein Standortname.
- "unklar": Du verstehst nicht, was gemeint ist. "text" sagt das kurz und nennt zwei Beispiele, die zu dieser Rolle passen.
- "ignorieren": Der Satz ist offensichtlich nicht an Schneemann gerichtet (Gespräch nebenbei, Radio) und es ist keine Frage offen.

Regeln:
- Tourkürzel und Standorte nur aus der Lage nehmen. Tourkürzel so schreiben: "k 1" für K-01.
- Der Gesprächsverlauf zeigt, was zuletzt gesagt wurde. Eine kurze Antwort wie "Köpenick" oder "ja" bezieht sich auf Schneemanns letzte Frage.
- "text" ist gesprochene Sprache in ${sprache}: höchstens zwei kurze Sätze, keine Aufzählungszeichen, keine Abkürzungen. Bei "befehl", "frage" und "antwort_auf_frage" ist "text" leer.`
}

const SCHEMA = {
  type: 'object',
  properties: {
    art: { type: 'string', enum: ['befehl', 'rueckfrage', 'nicht_erlaubt', 'frage', 'auskunft', 'antwort_auf_frage', 'unklar', 'ignorieren'] },
    befehl: { type: 'string' },
    text: { type: 'string' },
  },
  required: ['art', 'befehl', 'text'],
  additionalProperties: false,
}

const kurz = (s: unknown, n: number) => String(s ?? '').slice(0, n)

async function zaehlen(wer: string, limit: number) {
  if (!SERVICE) return true
  const admin = createClient(SB_URL, SERVICE)
  const { data, error } = await admin.rpc('schneemann_zaehlen', { wer })
  if (error) return true // Zählen darf die Bedienung nicht blockieren
  return Number(data) <= limit
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ fehler: 'Nur POST' }, 405)
  if (!Deno.env.get('ANTHROPIC_API_KEY')) return json({ fehler: 'ANTHROPIC_API_KEY fehlt' }, 503)

  // Nur angemeldete Mitarbeiter, oder die Demo, wenn sie freigeschaltet ist
  const auth = req.headers.get('Authorization') || ''
  const demo = req.headers.get('x-schneemann-demo') === '1'
  let wer = 'demo'
  if (demo) {
    if (!DEMO_AN) return json({ fehler: 'Demo ist für das Sprachmodell nicht freigeschaltet' }, 403)
  } else {
    const nutzer = createClient(SB_URL, ANON, { global: { headers: { Authorization: auth } } })
    const { data: u } = await nutzer.auth.getUser(auth.replace(/^Bearer\s+/i, ''))
    if (!u?.user) return json({ fehler: 'Nicht angemeldet' }, 401)
    const { data: ok } = await nutzer.rpc('ist_mitarbeiter')
    if (!ok) return json({ fehler: 'Kein aktiver Zugang' }, 403)
    wer = u.user.id
  }
  if (!(await zaehlen(wer, demo ? LIMIT_DEMO : LIMIT_PERSON))) return json({ fehler: 'Tageslimit erreicht' }, 429)

  let b: Record<string, unknown>
  try { b = await req.json() } catch { return json({ fehler: 'Ungültige Anfrage' }, 400) }
  const rolle = kurz(b.rolle, 4)
  if (!(rolle in KATALOG)) return json({ fehler: 'Unbekannte Rolle' }, 400)
  const sprache = SPRACHE[kurz(b.sprache, 2)] || 'Deutsch'
  const verlauf = Array.isArray(b.verlauf) ? b.verlauf.slice(-10).map((v: any) => `${v?.wer === 'schneemann' ? 'Schneemann' : 'Person'}: ${kurz(v?.text, 400)}`).join('\n') : ''
  const offen = b.frage && typeof b.frage === 'object' ? `Offene Frage von Schneemann: ${kurz((b.frage as any).text, 600)}\nHinweis zur Antwort: ${kurz((b.frage as any).hilfe, 200)}` : 'Offene Frage: keine'
  const inhalt = `Lage (aus der App, aktuell):\n${kurz(JSON.stringify(b.lage ?? {}), 14000)}\n\nGesprächsverlauf:\n${verlauf || '(leer)'}\n\n${offen}\n\nDie Person sagt jetzt: "${kurz(b.text, 500)}"`

  const client = new Anthropic()
  try {
    const r = await client.beta.messages.create({
      model: MODELL,
      max_tokens: 2000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: systemText(rolle, sprache),
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
      messages: [{ role: 'user', content: inhalt }],
    })
    if (r.stop_reason === 'refusal') return json({ art: 'unklar', befehl: '', text: '' })
    if (r.stop_reason === 'max_tokens') return json({ fehler: 'Antwort zu lang' }, 502)
    const t = r.content.find((c: any) => c.type === 'text') as any
    const aus = JSON.parse(t?.text || '{}')
    return json({ art: aus.art, befehl: kurz(aus.befehl, 300), text: kurz(aus.text, 400) })
  } catch (e) {
    console.error(e)
    return json({ fehler: 'Sprachmodell nicht erreichbar' }, 502)
  }
})
