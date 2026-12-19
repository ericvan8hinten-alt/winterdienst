# Lasttest Winterdienst

Stand 19.12.2026. Geprüft wurden drei Stellen, an denen sich im Einsatz etwas aufstauen kann:
die Datenbank, die Live-Verteilung an alle Geräte (Supabase Realtime) und die App auf dem Handy.

## So wurde getestet

- **Datenbank:** Postgres 16 mit `supabase/schema.sql`, Rechte und Anmeldung wie bei Supabase nachgebildet
  (`supabase-nachbildung.sql`). Jede Anfrage läuft wie über die Supabase-API: eigene Transaktion, Rolle
  `authenticated`, Benutzer im Anmelde-Token, Zeilenrechte (RLS) aktiv. Daten: Beispieldaten (56 Personen,
  36 Touren, 218 Objekte) und zehnfach (560 Personen, 360 Touren, 2180 Objekte).
  Zwischen API und Datenbank liegen bei Supabase nur wenige Verbindungen, deshalb mit 15 und mit 60 Verbindungen.
- **App:** 1000 Live-Änderungen auf einmal an eine geöffnete Einsatz-App (Demo-Build, Chromium).
- **Live-Verteilung:** gezählt, wie viele Änderungen Realtime verteilen muss, und mit den Grenzen der
  Supabase-Tarife verglichen (Supabase-Doku „Realtime limits“).

Ausführen (nur gegen eine lokale Test-Datenbank, der Test leert die Tabellen):

```
psql -d wd -f lasttest/supabase-nachbildung.sql
psql -d wd -f supabase/schema.sql
psql -d wd -c 'grant all on all tables in schema public to anon, authenticated' -c 'grant all on all sequences in schema public to anon, authenticated'
npm i pg && node lasttest/datenbank.cjs          # FAKTOR=10 für zehnfache Datenmenge
```

## Ergebnisse Datenbank (4 Prozessorkerne, ohne Netz-Laufzeit)

| Test | Ergebnis |
| --- | --- |
| 1000 gleichzeitige Änderungen (Mischung Einsatzspitze: Nachweise, Protokoll, Kontrollfahrt, Fälle, Rufe) | alle 1000 angenommen, keine Fehler, fertig nach 0,6 s, langsamste Anfrage 0,55 s |
| 1000 gleichzeitige Änderungen an derselben Tour, jede an einem anderen Feld | alle 1000 angekommen, **keine verlorene Änderung**, fertig nach 1,8 s |
| 200 verbotene Änderungen (Fahrer an fremder Tour) | alle 200 abgewiesen |
| 1000 Geräte starten gleichzeitig (jedes lädt alle Tabellen) | Beispieldaten: alle nach 4,2 s geladen. Zehnfache Daten: 9,1 s |

Gefunden und behoben: Die Leserechte prüften „ist Mitarbeiter“ für **jede Zeile** neu. Bei zehnfacher
Datenmenge dauerte der gleichzeitige Start von 1000 Geräten dadurch 15,3 s. Jetzt wird die Prüfung einmal
je Abfrage gemacht (`(select ist_mitarbeiter())`, so empfiehlt es Supabase), danach 9,1 s.
Dafür `supabase/schema.sql` einmal im SQL Editor neu ausführen.

## Ergebnis App

1000 Live-Änderungen auf einmal: Die App zeigt den neuen Stand nach 0,2 s, der Bildschirm blockiert dabei nicht.
Die App fasst schnelle Änderungen zusammen (150 ms) und baut die Ansicht dann einmal neu.

Gefunden und behoben: Wenn die Live-Verbindung abreißt (Netz weg oder Realtime trennt unter Last),
verbindet sich die App neu, holte aber die Änderungen aus der Zwischenzeit nicht nach. Jetzt lädt sie
nach jeder Wiederverbindung einmal alles neu.

## Engpass: Live-Verteilung (Supabase Realtime)

Jede Änderung geht an **jedes** verbundene Gerät. 1000 Änderungen bei 56 Geräten sind 56 000 Nachrichten.

| Tarif | Geräte gleichzeitig | Nachrichten pro Sekunde | 1000 Änderungen auf einmal, 56 Geräte |
| --- | --- | --- | --- |
| Free | 200 | 100 | etwa 9 Minuten Stau, Geräte werden zeitweise getrennt |
| Pro | 10 000 | 2 500 | etwa 22 Sekunden Stau |

Im normalen Einsatz (36 Touren, etwa eine Änderung pro Sekunde) sind das bei 56 Geräten rund 56 Nachrichten
pro Sekunde. Das liegt im Free-Tarif schon nahe an der Grenze von 100. **Für den echten Betrieb sollte das
Supabase-Projekt im Pro-Tarif laufen.**

Spätere Verbesserung, falls es mehr Geräte werden: Fahrer bekommen nur noch Änderungen ihrer eigenen Tour
und nicht das Protokoll aller. Das senkt die Nachrichten deutlich.
