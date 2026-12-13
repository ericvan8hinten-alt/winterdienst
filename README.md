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

## Veröffentlichung

Jeder Push auf `main` baut die App und legt sie auf den Branch `gh-pages`.
Einstellungen → Pages → Branch `gh-pages` auswählen. Kostenlose GitHub Pages brauchen ein öffentliches Repository.
