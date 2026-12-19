# Winterdienst (Beta)

Einsatz-App (`index.html`) und Backoffice (`backoffice.html`). Vite, Supabase, GitHub Pages.

## Anmeldung

Es gibt keine Selbstregistrierung und keine E-Mail-Bestätigung. Der Admin legt im Backoffice jede Person
nur mit Name, Rolle und Handynummer an.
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

## Abläufe im Einsatz (Auszug)

- **Fahrer-Auftrag:** Einsatzleiter oder Gebietsleitung legen beim Ruf Tätigkeit, Start, Beladen, Nachbereitung
  und einen Hinweis fest. Der Fahrer hakt diese Punkte als Checkliste ab, bevor er zusagt.
- **Geschäftsführung** (Rolle `geschaeftsfuehrung`): nur Information über alle Standorte und die Bewertung,
  keine Bearbeitung. Die Datenbank lässt für diese Rolle keine Änderungen zu.
- **Prioritätskontrolle:** Objekte mit Haken „Prioritätsobjekt“ bilden für den Kontrollfahrer eine
  tourenübergreifende Kontrollroute. Eine Stunde nach Start der ersten Tour kommt der Hinweis zum Losfahren.
- **Nacharbeit:** Ist die Tour noch aktiv, muss sie das reklamierte Objekt als Nächstes anfahren und schickt
  ein Foto an den Kontrollfahrer (kein neuer Nachweis). Er gibt frei oder fordert weitere Nacharbeit.
  Ist die Tour nicht mehr aktiv, entsteht eine Reklamation, und der Fahrer sieht den Mangel beim nächsten
  Einsatz an diesem Objekt, bevor er den Nachweis erfassen kann.

## Offene Punkte

- **Schließfachsystem** (noch nicht gebaut): Fächer für Tourenordner, Fahrzeugschlüssel, Powerbanks und
  Equipment. Der Code wird erst angezeigt, wenn der Fahrer am Schließfach steht, damit er kein Fach für
  andere öffnen kann. Admin und Einsatzleiter können Codes ändern.
- Gebietsleitung: Sinn der Reklamationserfassung klären (vorerst unverändert).
- Geschäftsführung: bewusstes Eingreifen als eigene Funktion, falls gewünscht.

## Veröffentlichung

Jeder Push auf `main` baut die App und legt sie auf den Branch `gh-pages`.
Einstellungen → Pages → Branch `gh-pages` auswählen. Kostenlose GitHub Pages brauchen ein öffentliches Repository.
