# Winterdienst (Beta)

Einsatz-App (`index.html`) und Backoffice (`backoffice.html`). Vite, Supabase, GitHub Pages.

## Anmeldung

Es gibt keine Selbstregistrierung. Der Admin legt im Backoffice jede Person mit Rolle und Mobilnummer an.
Die Person meldet sich danach mit ihrer Nummer an und bekommt einen SMS-Code. Nummern, die nicht
im Backoffice stehen, werden von der Datenbank abgewiesen.

## Supabase einrichten (einmalig)

1. SQL Editor: Inhalt von `supabase/schema.sql` ausführen (kann gefahrlos wiederholt werden).
2. SQL Editor: `supabase/admin_anlegen.sql` mit eigenem Namen und eigener Mobilnummer ausführen.
3. Authentication → Sign In / Providers → **Phone** aktivieren, SMS-Anbieter (z. B. Twilio) eintragen.
   Zum Testen ohne SMS: unter „Test Phone Numbers“ Nummer und festen Code eintragen (Format `49170…`).
4. Authentication → URL Configuration: Site URL `https://<github-name>.github.io/winterdienst/`.
5. Project URL und publishable key stehen in `.env.production`.

Der secret / service_role Key gehört nie ins Repository.

## Daten

Stammdaten (Standorte, Touren, Objekte, Kunden, Fuhrpark, Benutzer) pflegt das Backoffice,
auch per CSV-Import. „Beispieldaten laden“ füllt ein leeres Projekt mit erfundenen Testdaten.
Echte Kundendaten gehören nie ins Repository.

## Entwicklung

```
npm install
npx supabase start          # lokale Datenbank, schema.sql als Migration einspielen
npm run dev
```

`.env.local` mit `VITE_SUPABASE_URL` und `VITE_SUPABASE_ANON_KEY` der lokalen Instanz anlegen.

## Demo ohne Anmeldung

Zum Durchspielen gibt es einen zweiten Build ohne Login und ohne Datenbank:

- Einsatz-App: `https://<github-name>.github.io/winterdienst/demo/`
- Backoffice: `https://<github-name>.github.io/winterdienst/demo/backoffice.html`

Man ist dort als „Demo Admin“ angemeldet und kann im Menü jede Rolle annehmen. Die Daten kommen aus
`public/beispieldaten.json` und liegen nur im Browser des Geräts (localStorage). App und Backoffice teilen
sie, Änderungen erscheinen im anderen Tab sofort. „Zurücksetzen“ in der orangen Leiste lädt die Beispieldaten neu.
Lokal: `VITE_DEMO=1 npm run dev`. Der normale Build enthält den Demo-Code nicht.

## Assistent Schneemann (Sprachbedienung)

Für Einsatzleiter am Standort, Gebietsleitung und Geschäftsführung gibt es oben unter dem Namen den Knopf
„Assistent Schneemann aktivieren“. Danach liest die App neue Meldungen vor („Achtung, neue Interaktion. Flocke meldet sich …“),
schlägt den nächsten Schritt vor und nimmt die Antwort per Sprache an: Ja, Nein, Später, Wiederholen.
Fragen gehen jederzeit, zum Beispiel „Wie viele Touren sind draußen?“, „Welche Touren sind draußen?“,
„Wer hat nicht geantwortet?“, „Wie läuft Tour S 2?“, „Was liegt an?“, „Wie ist der Befund?“, „Wetter?“, „Reklamationen?“.
„Schneemann aus“ beendet ihn.

- Er liest dieselben Meldungen wie die roten und blauen Hinweise oben auf dem Bildschirm und führt Entscheidungen
  über dieselben Knöpfe und Formulare aus (Zustimmen, Nein mit Grund, Ausrufen, Einsatz vorbereiten, Empfehlung senden).
  Das Protokoll sieht genauso aus wie bei Bedienung per Finger.
- Die Geschäftsführung bekommt nur Auskunft, er ändert für sie nichts.
- Headset: per Bluetooth mit dem Handy verbinden, der Browser nimmt das Mikrofon, das das Handy gewählt hat.
- Spracherkennung braucht Chrome, Edge oder Safari. In anderen Browsern liest er vor, Fragen werden eingetippt.
- Der Bildschirm bleibt an, solange er aktiv ist. Mit gesperrtem Handy hört kein Browser zu.
- Im Demo-Modus erzeugt „Demo: Testmeldung auslösen“ eine typische Meldung für die gewählte Rolle.

Code: `src/einsatz/schneemann.js`. Die Anbindung an die App steht in `src/einsatz/app.js` unter „Assistent Schneemann“.

## Veröffentlichung

Jeder Push auf `main` baut die App und legt sie auf den Branch `gh-pages`.
Einstellungen → Pages → Branch `gh-pages` auswählen. Kostenlose GitHub Pages brauchen ein öffentliches Repository.
