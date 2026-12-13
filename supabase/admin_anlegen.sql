-- Ersten Admin anlegen. Einmal im SQL Editor ausführen, NACH schema.sql.
-- Name und Mobilnummer anpassen. Danach kann sich diese Nummer per SMS-Code anmelden
-- und alle weiteren Benutzer im Backoffice anlegen.
insert into personen (id, name, rolle, tel, aktiv)
values ('admin-1', 'Vorname Nachname', 'admin', '+49 170 0000000', true)
on conflict (id) do update set name = excluded.name, tel = excluded.tel, rolle = 'admin', aktiv = true;
