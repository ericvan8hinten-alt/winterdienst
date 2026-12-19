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

## Sprachen (Deutsch, Englisch, Türkisch, Arabisch)

Jede Person wechselt die Sprache selbst über den Weltkugel-Knopf oben in der Kopfzeile (neben dem Menü),
im Menü oder schon auf der Anmeldeseite. Die Sprachen stehen dort in ihrer eigenen Schrift (Deutsch, English,
Türkçe, العربية), damit man sie auch ohne Deutschkenntnisse findet. Arabisch läuft von rechts nach links.
Die Wahl wird an der Person gespeichert (`personen.sprache`, Funktion `sprache_setzen`) und gilt auf jedem Gerät.
Dafür `supabase/schema.sql` einmal neu ausführen.

- Die App ist weiter auf Deutsch geschrieben. `src/lib/i18n.js` übersetzt die Bildschirmtexte beim Anzeigen,
  die Übersetzungen stehen in `src/lib/texte.js` (eine Zeile je Text). Fehlt eine Zeile, bleibt der Text deutsch.
- Schneemann spricht und hört in der gewählten Sprache. Was er hört, wird vorher ins Deutsche übertragen
  (`src/lib/hoeren.js`), danach versteht er dieselben Stichwörter wie immer.
- Nicht übersetzt werden Eingaben von Personen (Notizen, Hinweise, Reklamationstexte), Namen, Adressen und
  Stammdaten aus dem Backoffice. Das Backoffice selbst bleibt deutsch.

## Assistent Schneemann (Sprachbedienung)

Für alle Rollen gibt es oben unter dem Namen den Knopf
„Assistent Schneemann aktivieren“. Bei einer neuen Meldung kommen ein Ton und „Neue Interaktion“, dann die Meldung
und ein Vorschlag. Antworten: Ja, Nein, Später, Abbrechen, Nochmal. Man kann schon während der Ansage antworten
(Knöpfe in der Leiste). Das Sprechtempo lässt sich in der Leiste einstellen (Normal, Schnell, Sehr schnell).

- **Gleiche Schritte wie am Bildschirm.** Schneemann öffnet dasselbe Formular und füllt es sichtbar aus.
  Beim Einsatzruf fragt er alles ab wie das Formular „Touren rufen“: Touren, Stufe, Startzeit (oder Zeitraum
  für Bereitschaft), Tätigkeit, Start am Standort oder Objekt, Tanken und Beladen danach, Hinweis an die Fahrer.
  Er fragt nur, was noch nicht gesagt wurde: „sofort, nur streuen, danach tanken“ füllt drei Schritte auf einmal,
  „Rest wie vorgeschlagen“ springt zur Zusammenfassung. Gesendet wird erst nach dem Ja auf die Zusammenfassung.
- **Meldungen mit Sprachschritt:** Anfrage zustimmen oder Nein mit Grund, zugestimmten Einsatz ausrufen oder
  vorher ändern, eigenmächtig ausrufen, Befund lesen und Einsatz vorbereiten oder empfehlen, Fahrer ohne Antwort
  anrufen oder anderen Fahrer rufen, Ersatzfahrzeug zuweisen, Reklamation einem Fahrer zuweisen, Fahrer,
  Werkstatt oder Zentrale anrufen. Andere dringende Meldungen öffnet er auf dem Bildschirm.
- **Befehle:** „Einsatz vorbereiten“ (auch mit Touren und Werten), „Kontrollfahrt anfragen“,
  „Einschätzung beobachten“, „Einsatz empfehlen für Spandau“, „Öffne Tour S 2“.
- **Fragen:** „Wie viele Touren sind draußen?“, „… in Tempelhof?“, „Welche Touren sind draußen?“,
  „Wer hat nicht geantwortet?“, „Wie läuft Tour S 2?“, „Was liegt an?“, Befund, Wetter, Reklamationen.
  Fragen gehen auch mitten in einem Ablauf, die offene Frage bleibt stehen.
- Die Geschäftsführung bekommt nur Auskunft, er ändert für sie nichts.
- **Fahrer:** Einsatzruf vorlesen und zusagen oder absagen (mit Bestätigen aller Auftragspunkte wie am Bildschirm).
  Vor jedem Objekt: Adresse, Kunde, Frist, Schlüsselobjekt, die letzte Reklamation (Text, Skizze oder Foto
  liegen auf dem Bildschirm) und ob als Nächstes ein Schlüsselobjekt kommt. „Flächen hören?“ liest die Flächen.
  Fragen: „Was steht noch an?“, „Wie lange noch?“, „Wie viele sind erledigt?“, „Flächen“, „Schlüssel“,
  „Nächstes Objekt“, „Auftrag“, „Worauf achten?“. Befehle: „Streugut leer“ (meldet dem Einsatzleiter, dass der
  Fahrer zum Nachladen kommt), „Nachgeladen“, „Hinweise aus/an“, „Soforthilfe“, „Hindernis“, „Schaden“.
  Ein Befehl mitten in einer offenen Frage wird ausgeführt, die Frage kommt danach wieder.
- **Hinweise stumm:** Mit dem Schalter „Objekt-Hinweise vorlesen“ (oder „Hinweise aus“) sagt Schneemann nur noch
  die Adresse. Bekommt derselbe Fahrer an einem Objekt erneut eine Reklamation, obwohl er dort schon einen
  Hinweis bestätigt oder eine Reklamation hatte, erscheint bei Einsatzleiter und Gebietsleitung die rote Meldung
  „Gespräch nötig“ (mit Angabe, ob die Hinweise stumm waren). Sie wird mit „Gespräch vereinbart“ abgeschlossen.
- **Nachladen:** „Streugut leer“ erscheint beim Einsatzleiter als „Streuplatz besetzen“. Sein Ja schickt dem
  Fahrer „Streuplatz ist besetzt“. Jede Nachladung wird an der Tour gespeichert und in der Auswertung gezählt
  (Anzahl Nachladungen und betroffene Touren). Die Menge wird nicht abgefragt.
- **Kontrollfahrer:** Kontrollfahrt bestätigen, „Wie viele Punkte noch?“. **Zentrale:** offene Fälle mit den
  Antwortknöpfen per Nummer oder Stichwort beantworten. **Werkstatt:** Schadensmeldung mit denselben Antworten
  wie im Fenster („Komme sofort“, „Nach dem Einsatz“ …).
- Headset: per Bluetooth mit dem Handy verbinden, der Browser nimmt das Mikrofon, das das Handy gewählt hat.
- Spracherkennung braucht Chrome, Edge oder Safari. In anderen Browsern liest er vor, Antworten werden getippt.
- Der Bildschirm bleibt an, solange er aktiv ist. Mit gesperrtem Handy hört kein Browser zu.
- Im Demo-Modus erzeugt „Demo: Testmeldung auslösen“ eine typische Meldung für die gewählte Rolle.

Code: `src/einsatz/schneemann.js`. Die Anbindung an die App steht in `src/einsatz/app.js` unter „Assistent Schneemann“.

### Schneemann mit Sprachmodell

Freie Sätze („aktiviere alle Touren“, „mach K 1 und K 3 raus, sofort, nur streuen“, „wie schaut es draußen aus?“)
versteht Schneemann über ein Sprachmodell (Claude). Die Server-Funktion `supabase/functions/schneemann` übersetzt den
Satz in einen Befehl, den die App kennt, eine Frage, eine Antwort auf die offene Frage oder eine kurze Rückfrage
(„Für welchen Standort?“). Ausgeführt wird nur in der App, über dieselben Formulare wie am Bildschirm, mit
Zusammenfassung und Ja. Darf eine Rolle etwas nicht (Gebietsleitung ruft nicht selbst aus), sagt er das und bietet
an, was die Rolle stattdessen tun kann.

- Kurze Antworten auf eine offene Frage (Ja, Nein, Später, eine Nummer) erkennt die App selbst, ohne Wartezeit.
- An das Modell gehen der erkannte Text, die letzten Sätze des Gesprächs und eine kurze Lage (Touren, Standorte,
  Fahrernamen, offene Meldungen). Keine Tonaufnahme.
- Ohne Netz, ohne eingerichtete Funktion oder bei einer Störung nutzt Schneemann die eingebauten Befehle und zeigt
  das im Schneemann-Feld an. Nach 1 bis 5 Minuten versucht er es wieder.
- Pro Person höchstens 1.500 Anfragen am Tag, die Demo zusammen höchstens 800 (Tabelle `schneemann_nutzung`).
- Modell: Claude Opus 5.5 mit geringer Denktiefe. Mit dem Secret `SCHNEEMANN_MODELL` lässt sich ein anderes setzen,
  zum Beispiel `claude-sonnet-5-5` oder `claude-haiku-5-5`, wenn es schneller antworten soll.

Einrichten (einmalig):

1. `supabase/schema.sql` im SQL Editor erneut ausführen (neue Tabelle für den Tageszähler).
2. Einen API-Schlüssel für Claude anlegen: platform.claude.com, API Keys.
3. Funktion hochladen, entweder per Kommandozeile:
   ```
   npx supabase login
   npx supabase link --project-ref <Projekt-ID>
   npx supabase secrets set ANTHROPIC_API_KEY=<Schlüssel>
   npx supabase functions deploy schneemann --no-verify-jwt
   ```
   oder im Supabase-Dashboard unter Edge Functions: neue Funktion `schneemann` mit dem Inhalt von
   `supabase/functions/schneemann/index.ts`, „Verify JWT“ aus, und unter Edge Functions, Secrets den Eintrag
   `ANTHROPIC_API_KEY`. „Verify JWT“ muss aus sein, weil der öffentliche Schlüssel kein JWT ist. Die Funktion prüft
   die Anmeldung selbst und lässt nur aktive Mitarbeiter zu.
4. Für die Demo zusätzlich das Secret `SCHNEEMANN_DEMO=an` setzen. Ohne dieses Secret nutzt die Demo nur die
   eingebauten Befehle.

Test: `lasttest/schneemann-ki.cjs` spielt die Abläufe mit nachgestellten Antworten des Modells durch.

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

## Lasttest

Ergebnisse und Anleitung: `lasttest/README.md`.

## Veröffentlichung

Jeder Push auf `main` baut die App und legt sie auf den Branch `gh-pages`.
Einstellungen → Pages → Branch `gh-pages` auswählen. Kostenlose GitHub Pages brauchen ein öffentliches Repository.
