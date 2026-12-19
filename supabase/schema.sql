-- =====================================================================
-- Winterdienst · Datenbankschema für Supabase
-- Einmalig im Supabase-Dashboard unter "SQL Editor" einfügen und "Run".
-- Das Skript kann erneut ausgeführt werden (idempotent).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Stammdaten (werden im Backoffice gepflegt)
-- ---------------------------------------------------------------------
create table if not exists standorte (
  id text primary key,
  name text not null,
  region text,
  kuerzel text,
  hub text,
  tel text,
  salz numeric,
  lat double precision,             -- Koordinaten für Wetter und Entfernung
  lon double precision,
  changed_at timestamptz default now(),
  changed_by text
);

alter table standorte add column if not exists lat double precision;
alter table standorte add column if not exists lon double precision;

create table if not exists rollen (
  id text primary key,
  name text not null,
  ebene text default 'M',
  geraet text default 'smartphone',
  rechte text[] not null default '{}',
  changed_at timestamptz default now(),
  changed_by text
);

create table if not exists personen (
  id text primary key,
  name text not null,
  rolle text not null references rollen(id) on update cascade,
  standort text references standorte(id) on update cascade on delete set null,
  tel text,                         -- Anzeige, z. B. "0151 555 2001"
  tel_login text unique,            -- automatisch: nur Ziffern im internationalen Format, z. B. "491515552001"
  email text,                       -- nicht mehr benutzt: Anlage und Anmeldung nur per Handynummer
  aktiv boolean not null default true,
  notiz text,
  auth_user_id uuid unique references auth.users(id) on delete set null,
  registriert_at timestamptz,
  sprache text,                     -- Sprache der Einsatz-App: de, en, tr, ar (leer = Deutsch)
  changed_at timestamptz default now(),
  changed_by text
);
alter table personen add column if not exists sprache text;

create table if not exists kunden (
  id text primary key,
  name text not null,
  ansprech text,
  tel text,
  email text,
  vertrag text default 'saison',
  kontrolle boolean default false,
  notiz text,
  changed_at timestamptz default now(),
  changed_by text
);

create table if not exists fahrzeuge (
  id text primary key,
  kz text not null unique,
  standort text not null references standorte(id) on update cascade,
  typ text,
  anbau text,
  status text default 'frei',
  fach text,
  code text,
  tuev date,
  notiz text,
  changed_at timestamptz default now(),
  changed_by text
);

create table if not exists touren (
  id text primary key,
  code text not null,
  standort text not null references standorte(id) on update cascade,
  art text default 'Maschine',
  soll integer default 12,
  fahrer text references personen(id) on update cascade on delete set null,
  fahrzeug text references fahrzeuge(id) on update cascade on delete set null,
  aktiv boolean default true,
  changed_at timestamptz default now(),
  changed_by text
);
create unique index if not exists touren_code_unique on touren (lower(code));

create table if not exists objekte (
  id text primary key,
  adresse text not null,
  plz text,
  kunde text not null references kunden(id) on update cascade,
  standort text not null references standorte(id) on update cascade,
  tour text references touren(id) on update cascade on delete set null,
  pos integer,
  flaeche text,
  taet text default 'beides',
  frist text,
  foto boolean default true,
  unterschrift boolean default false,
  schluessel text,
  hinweis text,
  changed_at timestamptz default now(),
  changed_by text
);
create index if not exists objekte_tour on objekte (tour, pos);
-- Prioritätsobjekte prüft der Kontrollfahrer im laufenden Einsatz
alter table objekte add column if not exists prio boolean default false;

create table if not exists kontrollpunkte (
  id text primary key,
  name text not null,
  standort text not null references standorte(id) on update cascade,
  pos integer,
  kunde text references kunden(id) on update cascade on delete set null,
  changed_at timestamptz default now(),
  changed_by text
);

-- Auswahllisten, Zielwerte, Wetterwarnung usw.
create table if not exists einstellungen (
  key text primary key,
  value jsonb not null,
  changed_at timestamptz default now(),
  changed_by text
);

-- ---------------------------------------------------------------------
-- 2. Protokoll: nur anhängen, nie ändern oder löschen
-- ---------------------------------------------------------------------
create table if not exists protokoll (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  text text not null,
  quelle text not null default 'app',   -- 'app' oder 'backoffice'
  person_id text,
  auth_user_id uuid default auth.uid()
);
create index if not exists protokoll_at on protokoll (at desc);

-- ---------------------------------------------------------------------
-- 3. Laufender Einsatz (Einsatz-App)
--    Jede Sammlung ist eine Tabelle mit id + data (JSON). Änderungen laufen
--    über die Funktion patch_doc, die nur geänderte Felder zusammenführt
--    und die Rolle prüft.
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['einsatz_touren','kontrollfahrten','vorschlaege','faelle','schaeden',
                           'reklamationen','schluessel','einschaetzungen','bereitschaft',
                           'nachrichten','fahrzeug_status','einsatz_status',
                           'objektkontrollen','objekt_hinweise']
  loop
    execute format('create table if not exists %I (
      id text primary key,
      data jsonb not null default ''{}''::jsonb,
      updated_at timestamptz not null default now(),
      updated_by uuid default auth.uid()
    )', t);
  end loop;
end $$;

-- Nachweise je Objekt: dauerhaft, auch nach Einsatzende (für Abrechnung)
create table if not exists nachweise (
  id bigint generated always as identity primary key,
  einsatz_id text,
  tour_id text,
  objekt_id text,
  status text not null,             -- erledigt, teilweise, ausnahme, rueckgaengig
  at timestamptz not null default now(),
  gps text,
  mittel text,
  menge numeric,
  foto_path text,
  unterschrift_path text,
  person_id text,
  auth_user_id uuid default auth.uid()
);
create index if not exists nachweise_objekt on nachweise (objekt_id, at desc);

-- Abgeschlossene Einsätze (Momentaufnahme für Auswertung)
create table if not exists einsaetze (
  id text primary key,
  name text,
  start_at timestamptz,
  ende_at timestamptz default now(),
  snapshot jsonb not null,
  abgeschlossen_von text
);

-- ---------------------------------------------------------------------
-- 4. Hilfsfunktionen für Rechte
-- ---------------------------------------------------------------------
create or replace function nur_ziffern(t text) returns text
language sql immutable as $$
  select nullif(regexp_replace(coalesce(t,''), '\D', '', 'g'), '')
$$;

-- Deutsche Nummer in internationales Format ohne +: 0151 555 → 49151555
create or replace function tel_normal(t text) returns text
language sql immutable as $$
  select case
    when nur_ziffern(t) is null then null
    when coalesce(t,'') ~ '^\s*\+' then nur_ziffern(t)
    when nur_ziffern(t) like '00%' then substr(nur_ziffern(t), 3)
    when nur_ziffern(t) like '0%' then '49' || substr(nur_ziffern(t), 2)
    else nur_ziffern(t)
  end
$$;

create or replace function personen_tel_login() returns trigger
language plpgsql as $$
begin
  new.tel_login := tel_normal(new.tel);
  new.changed_at := now();
  return new;
end $$;
drop trigger if exists personen_tel_login on personen;
create trigger personen_tel_login before insert or update on personen
  for each row execute function personen_tel_login();

create or replace function ich() returns personen
language sql stable security definer set search_path = public as $$
  select * from personen where auth_user_id = auth.uid() and aktiv limit 1
$$;

create or replace function meine_rolle() returns text
language sql stable security definer set search_path = public as $$
  select rolle from personen where auth_user_id = auth.uid() and aktiv limit 1
$$;

create or replace function hat_recht(r text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from personen p join rollen ro on ro.id = p.rolle
    where p.auth_user_id = auth.uid() and p.aktiv and r = any(ro.rechte)
  )
$$;

create or replace function ist_mitarbeiter() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from personen where auth_user_id = auth.uid() and aktiv)
$$;

-- ---------------------------------------------------------------------
-- 5. Anmeldung per Telefonnummer
--    Nur Nummern, die im Backoffice bei einer aktiven Person stehen,
--    dürfen sich registrieren. Sonst wird keine SMS verschickt.
-- ---------------------------------------------------------------------
create or replace function auth_neuer_benutzer() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.phone is null or new.phone = '' then
    raise exception 'Anmeldung nur per Telefonnummer';
  end if;
  if not exists (select 1 from public.personen where tel_login = nur_ziffern(new.phone) and aktiv) then
    raise exception 'Telefonnummer ist nicht freigeschaltet';
  end if;
  return new;
end $$;
drop trigger if exists auth_neuer_benutzer on auth.users;
create trigger auth_neuer_benutzer before insert on auth.users
  for each row execute function auth_neuer_benutzer();

create or replace function auth_benutzer_verknuepfen() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.personen set auth_user_id = new.id
   where tel_login = nur_ziffern(new.phone) and aktiv and auth_user_id is null;
  return new;
end $$;
drop trigger if exists auth_benutzer_verknuepfen on auth.users;
create trigger auth_benutzer_verknuepfen after insert on auth.users
  for each row execute function auth_benutzer_verknuepfen();

-- Nach der Code-Bestätigung: Person verknüpfen (falls Nummer später geändert wurde)
create or replace function anmeldung_abschliessen() returns personen
language plpgsql security definer set search_path = public as $$
declare p personen; v_tel text;
begin
  select phone into v_tel from auth.users where id = auth.uid();
  update personen set auth_user_id = auth.uid(),
         registriert_at = coalesce(registriert_at, now())
   where tel_login = nur_ziffern(v_tel) and aktiv
     and (auth_user_id is null or auth_user_id = auth.uid())
  returning * into p;
  if p.id is null then
    raise exception 'Kein aktiver Zugang für diese Telefonnummer';
  end if;
  return p;
end $$;

-- Jede Person wählt ihre Sprache in der App selbst (nur die eigene Zeile, nur diese Spalte)
create or replace function sprache_setzen(s text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if s is null or s not in ('de','en','tr','ar') then
    raise exception 'Unbekannte Sprache';
  end if;
  update personen set sprache = s where auth_user_id = auth.uid() and aktiv;
end $$;

-- ---------------------------------------------------------------------
-- 6. Änderungen im laufenden Einsatz
-- ---------------------------------------------------------------------
-- Welche Rolle darf welche Sammlung ändern
create or replace function darf_aendern(coll text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(case coll
    when 'einsatz_touren'   then meine_rolle() in ('einsatzleiter','gebietsleitung','kontrollfahrer','fahrer','admin')
    when 'kontrollfahrten'  then meine_rolle() in ('einsatzleiter','gebietsleitung','kontrollfahrer','admin')
    when 'vorschlaege'      then meine_rolle() in ('einsatzleiter','gebietsleitung','admin')
    when 'einschaetzungen'  then meine_rolle() in ('einsatzleiter','gebietsleitung','admin')
    when 'bereitschaft'     then meine_rolle() in ('einsatzleiter','gebietsleitung','admin')
    when 'faelle'           then meine_rolle() in ('fahrer','zentrale','einsatzleiter','gebietsleitung','admin')
    when 'schluessel'       then meine_rolle() in ('fahrer','zentrale','admin')
    when 'schaeden'         then meine_rolle() in ('fahrer','werkstatt','einsatzleiter','gebietsleitung','admin')
    when 'fahrzeug_status'  then meine_rolle() in ('fahrer','werkstatt','einsatzleiter','gebietsleitung','admin')
    when 'reklamationen'    then meine_rolle() in ('einsatzleiter','gebietsleitung','kontrollfahrer','fahrer','zentrale','admin')
    -- Prüfung der Prioritätsobjekte und Nacharbeit im laufenden Einsatz
    when 'objektkontrollen' then meine_rolle() in ('kontrollfahrer','fahrer','einsatzleiter','gebietsleitung','admin')
    -- Hinweise am Objekt für den nächsten Einsatz (bleiben nach Einsatzende erhalten)
    when 'objekt_hinweise'  then meine_rolle() in ('kontrollfahrer','fahrer','einsatzleiter','gebietsleitung','admin')
    when 'nachrichten'      then ist_mitarbeiter()
    when 'einsatz_status'   then meine_rolle() in ('einsatzleiter','gebietsleitung','admin')
    else false end, false)
$$;

-- Führt nur die übergebenen Felder zusammen (kein Überschreiben fremder Änderungen)
create or replace function patch_doc(coll text, doc_id text, patch jsonb, remove text[] default '{}')
returns jsonb
language plpgsql security definer set search_path = public as $$
declare res jsonb;
begin
  if not darf_aendern(coll) then
    raise exception 'Keine Berechtigung für %', coll using errcode = '42501';
  end if;
  -- Fahrer dürfen nur ihre eigenen Touren ändern
  if coll = 'einsatz_touren' and coalesce(meine_rolle(), '') = 'fahrer' then
    if not exists (
      select 1 from touren t
       where t.id = doc_id
         and (t.fahrer = (ich()).id
              or (select data->>'fa' from einsatz_touren where id = doc_id) = (ich()).id)
    ) then
      raise exception 'Nur die eigene Tour' using errcode = '42501';
    end if;
  end if;
  execute format(
    'insert into %I as d (id, data, updated_at, updated_by) values ($1, $2, now(), auth.uid())
       on conflict (id) do update set data = (d.data || $2) - $3, updated_at = now(), updated_by = auth.uid()
     returning data', coll)
  into res using doc_id, patch, remove;
  return res;
end $$;

-- Einsatz abschließen: Momentaufnahme sichern, laufende Daten leeren.
-- Schäden, Fahrzeugstatus, Schlüssel und Hinweise am Objekt bleiben erhalten.
create or replace function einsatz_abschliessen(einsatz_name text) returns text
language plpgsql security definer set search_path = public as $$
declare eid text := to_char(now() at time zone 'Europe/Berlin', 'YYYY-MM-DD"_"HH24MI');
        snap jsonb := '{}'::jsonb; part jsonb; t text; st timestamptz;
begin
  if coalesce(meine_rolle() not in ('gebietsleitung','admin'), true) then
    raise exception 'Nur die Gebietsleitung kann einen Einsatz abschließen' using errcode = '42501';
  end if;
  foreach t in array array['einsatz_touren','kontrollfahrten','vorschlaege','faelle',
                           'reklamationen','einschaetzungen','bereitschaft','einsatz_status','nachrichten',
                           'objektkontrollen']
  loop
    execute format('select coalesce(jsonb_object_agg(id, data), ''{}''::jsonb) from %I', t) into part;
    snap := snap || jsonb_build_object(t, part);
  end loop;
  select min(updated_at) into st from einsatz_touren;
  insert into einsaetze (id, name, start_at, snapshot, abgeschlossen_von)
    values (eid, einsatz_name, st, snap, (ich()).id);
  delete from einsatz_touren; delete from kontrollfahrten; delete from vorschlaege;
  delete from faelle; delete from reklamationen; delete from einschaetzungen;
  delete from bereitschaft; delete from einsatz_status; delete from nachrichten;
  delete from objektkontrollen;
  insert into protokoll (text, person_id) values ('Einsatz abgeschlossen: ' || coalesce(einsatz_name, eid), (ich()).id);
  return eid;
end $$;

-- ---------------------------------------------------------------------
-- 7. Zugriffsregeln (Row Level Security)
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  -- Stammdaten: lesen alle Mitarbeiter, ändern nur mit Recht "stammdaten"
  foreach t in array array['standorte','kunden','fahrzeuge','touren','objekte','kontrollpunkte','einstellungen']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists lesen on %I', t);
    execute format('drop policy if exists schreiben on %I', t);
    execute format('create policy lesen on %I for select to authenticated using ((select ist_mitarbeiter()))', t);
    execute format('create policy schreiben on %I for all to authenticated using ((select hat_recht(''stammdaten''))) with check ((select hat_recht(''stammdaten'')))', t);
  end loop;
  -- Benutzer und Rollen: ändern nur mit Recht "benutzer"
  foreach t in array array['personen','rollen']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists lesen on %I', t);
    execute format('drop policy if exists schreiben on %I', t);
    execute format('create policy lesen on %I for select to authenticated using ((select ist_mitarbeiter()))', t);
    execute format('create policy schreiben on %I for all to authenticated using ((select hat_recht(''benutzer''))) with check ((select hat_recht(''benutzer'')))', t);
  end loop;
  -- Laufender Einsatz: lesen alle Mitarbeiter, ändern nur über patch_doc
  foreach t in array array['einsatz_touren','kontrollfahrten','vorschlaege','faelle','schaeden',
                           'reklamationen','schluessel','einschaetzungen','bereitschaft',
                           'nachrichten','fahrzeug_status','einsatz_status','einsaetze',
                           'objektkontrollen','objekt_hinweise']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists lesen on %I', t);
    execute format('create policy lesen on %I for select to authenticated using ((select ist_mitarbeiter()))', t);
  end loop;
end $$;

-- Einstellungen: Wetterwarnung und Zielwerte darf auch die Gebietsleitung setzen
drop policy if exists leitung on einstellungen;
create policy leitung on einstellungen for all to authenticated
  using (key in ('wetterwarnung','ziele') and (select hat_recht('ziele')))
  with check (key in ('wetterwarnung','ziele') and (select hat_recht('ziele')));

-- Protokoll: lesen alle Mitarbeiter, anhängen alle Mitarbeiter, nie ändern
alter table protokoll enable row level security;
drop policy if exists lesen on protokoll;
drop policy if exists anhaengen on protokoll;
create policy lesen on protokoll for select to authenticated using ((select ist_mitarbeiter()));
create policy anhaengen on protokoll for insert to authenticated with check ((select ist_mitarbeiter()) and auth_user_id = (select auth.uid()));

-- Nachweise: lesen alle Mitarbeiter, anhängen alle Mitarbeiter, nie ändern
alter table nachweise enable row level security;
drop policy if exists lesen on nachweise;
drop policy if exists anhaengen on nachweise;
create policy lesen on nachweise for select to authenticated using ((select ist_mitarbeiter()));
create policy anhaengen on nachweise for insert to authenticated with check ((select ist_mitarbeiter()) and auth_user_id = (select auth.uid()));

grant execute on function patch_doc(text, text, jsonb, text[]) to authenticated;
grant execute on function anmeldung_abschliessen() to authenticated;
grant execute on function sprache_setzen(text) to authenticated;
revoke execute on function sprache_setzen(text) from anon;
grant execute on function einsatz_abschliessen(text) to authenticated;
revoke execute on function patch_doc(text, text, jsonb, text[]) from anon;
revoke execute on function einsatz_abschliessen(text) from anon;

-- ---------------------------------------------------------------------
-- 8. Fotos und Unterschriften (privater Speicher)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "fotos lesen" on storage.objects;
drop policy if exists "fotos hochladen" on storage.objects;
create policy "fotos lesen" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (select public.ist_mitarbeiter()));
create policy "fotos hochladen" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (select public.ist_mitarbeiter()));

-- ---------------------------------------------------------------------
-- 9. Live-Aktualisierung für alle Geräte
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['standorte','rollen','personen','kunden','fahrzeuge','touren','objekte',
                           'kontrollpunkte','einstellungen','protokoll',
                           'einsatz_touren','kontrollfahrten','vorschlaege','faelle','schaeden',
                           'reklamationen','schluessel','einschaetzungen','bereitschaft',
                           'nachrichten','fahrzeug_status','einsatz_status',
                           'objektkontrollen','objekt_hinweise']
  loop
    begin
      execute format('alter publication supabase_realtime add table %I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 10. Rollen (Grundausstattung, im Backoffice änderbar)
-- ---------------------------------------------------------------------
insert into rollen (id, name, ebene, geraet, rechte) values
 ('gebietsleitung','Gebietsleitung','F','tablet','{wetter,kfAnfragen,einschaetzung,freigabe,rekBereit,bewertung,ziele}'),
 ('einsatzleiter','Einsatzleiter','F','smartphone','{wetter,kfAnfragen,einschaetzung,vorwarnung,ausrufen,rekBereit,bewertung}'),
 ('kontrollfahrer','Kontrollfahrer','M','smartphone','{wetter,befund}'),
 ('fahrer','Fahrer','M','smartphone','{tour}'),
 ('zentrale','Einsatzzentrale','M','web','{zentrale}'),
 ('werkstatt','Werkstatt','M','beides','{werkstatt}'),
 ('tourenplanung','Tourenplanung','M','web','{stammdaten}'),
 ('buchhaltung','Buchhaltung','M','web','{abrechnung}'),
 ('admin','Administrator','F','web','{stammdaten,benutzer,ziele,bewertung}'),
 ('geschaeftsfuehrung','Geschäftsführung','F','beides','{wetter,bewertung}')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- 11. Schneemann mit Sprachmodell: Anfragen pro Tag zählen (Schutz vor Missbrauch und Kosten)
--     Nur die Server-Funktion "schneemann" schreibt hier (mit dem Service-Schlüssel).
-- ---------------------------------------------------------------------
create table if not exists schneemann_nutzung (
  tag    date not null default (now() at time zone 'Europe/Berlin')::date,
  wer    text not null,
  anzahl integer not null default 0,
  primary key (tag, wer)
);
alter table schneemann_nutzung enable row level security;

create or replace function schneemann_zaehlen(wer text) returns integer
language sql security definer set search_path = public as $$
  insert into schneemann_nutzung as n (tag, wer, anzahl)
  values ((now() at time zone 'Europe/Berlin')::date, wer, 1)
  on conflict (tag, wer) do update set anzahl = n.anzahl + 1
  returning anzahl;
$$;
revoke all on function schneemann_zaehlen(text) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function schneemann_zaehlen(text) to service_role;
  end if;
end $$;
