// Winterdienst Backoffice (Beta) · Stammdaten in Supabase
// Oberfläche aus dem Backoffice-Prototyp, Datenhaltung neu.
import { sb, anmelden, abmelden } from '../lib/sb.js'
{
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const fmt=ts=>ts?new Date(ts).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';

// ---------- Fachliche Konstanten ----------
const TAET={beides:'Fegen und streuen',streuen:'Nur streuen',fegen:'Nur fegen'};
const ART={Maschine:'Maschine',Hand:'Hand',Schild:'Schild'};
const FZST={frei:'Fahrbereit',reserve:'Reserve',gesperrt:'Gesperrt',werkstatt:'In der Werkstatt'};
const VERTRAG={saison:'Saisonpauschale',einsatz:'Pro Einsatz',gemischt:'Gemischt'};
const SCHL={'':'Nicht nötig',hinterlegt:'Hinterlegt',fehlt:'Fehlt, angefordert'};
const EBENE={F:'Führung',M:'Mitarbeiter'};
const GERAET={smartphone:'Smartphone',web:'Web',beides:'Web und Smartphone',tablet:'Web und Tablet'};
const RECHTE=[['wetter','Wetterwarnung und Radar sehen'],['kfAnfragen','Kontrollfahrt anfragen'],['befund','Kontrollfahrt fahren, Befund senden'],['einschaetzung','Einschätzung abgeben'],['vorwarnung','Vorwarnung und Bereitschaft senden'],['freigabe','Einsatz freigeben'],['ausrufen','Einsatz ausrufen'],['tour','Tour fahren, Nachweis erfassen'],['zentrale','Ausnahmen und Soforthilfe klären'],['rekBereit','Reklamationsbereitschaft beauftragen'],['werkstatt','Schäden bearbeiten, Fahrzeug freigeben'],['bewertung','Einsatzbewertung sehen'],['ziele','Zielwerte festlegen'],['stammdaten','Stammdaten pflegen'],['benutzer','Benutzer und Rollen verwalten'],['abrechnung','Nachweise abrechnen']];
const SECTION={dat:'Dateneingabe',adm:'Administration'};

// ---------- Tabellen-Schema ----------
const E={
 objekte:{pl:r=>[lab('touren',r.tour),r.adresse,[lab('kunden',r.kunde),r.flaeche,r.frist?'Frist '+r.frist:'',r.prio?'Prioritätsobjekt':'']],t:'Objekte',one:'Objekt',sec:'dat',lab:r=>r.adresse,sort:'adresse',intro:'Jede Adresse, die im Einsatz angefahren wird, mit Leistung, Frist und Nachweis-Pflichten.',
  f:[{k:'adresse',l:'Adresse',req:1,col:1},{k:'plz',l:'PLZ',w:1},{k:'kunde',l:'Kunde',t:'ref',ref:'kunden',col:1,req:1},{k:'standort',l:'Standort',t:'ref',ref:'standorte',col:1,req:1,w:1},{k:'tour',l:'Tour',t:'ref',ref:'touren',col:1,w:1},{k:'pos',l:'Reihenfolge',t:'num',w:1,h:'Position in der Tour'},{k:'flaeche',l:'Fläche',col:1,ph:'z. B. Gehweg 30 m und Hauseingang'},{k:'taet',l:'Leistung',t:'sel',o:TAET,d:'beides',w:1},{k:'frist',l:'Frist (Sondervereinbarung)',t:'time',w:1,h:'Leer lassen für die gesetzliche Frist'},{k:'foto',l:'Foto ist Pflicht',t:'bool',d:true},{k:'unterschrift',l:'Unterschrift vor Ort vereinbart',t:'bool'},{k:'prio',l:'Prioritätsobjekt: wird im Einsatz vom Kontrollfahrer geprüft',t:'bool'},{k:'schluessel',l:'Schlüssel',t:'sel',o:SCHL},{k:'hinweis',l:'Hinweis für den Fahrer',t:'area',ph:'z. B. Schlüsselkasten Code 2580, Rampe zuerst streuen'}],
  warn:r=>!r.tour?['gelb','Ohne Tour']:r.schluessel==='fehlt'?['rot','Schlüssel fehlt']:null},
 kunden:{pl:r=>[null,r.name,[r.ansprech,VERTRAG[r.vertrag],r.kontrolle?'Kontrollnachweis':'',E.kunden.extra(r)]],t:'Kunden',one:'Kunde',sec:'dat',lab:r=>r.name,sort:'name',intro:'Auftraggeber mit Vertrag und den Leistungen, die sie gebucht haben.',
  f:[{k:'name',l:'Name',req:1,col:1},{k:'ansprech',l:'Ansprechpartner',col:1,w:1},{k:'tel',l:'Telefon',t:'tel',col:1,w:1},{k:'email',l:'E-Mail',t:'email'},{k:'vertrag',l:'Abrechnung',t:'sel',o:VERTRAG,d:'saison',col:1,w:1},{k:'kontrolle',l:'Kontrollnachweis gebucht',t:'bool'},{k:'notiz',l:'Notiz',t:'area'}],
  extra:r=>{const n=all('objekte').filter(o=>o.kunde===r.id).length;return n+' Objekte'}},
 touren:{pl:r=>[r.code,lab('personen',r.fahrer)||'Kein Fahrer',[lab('standorte',r.standort),r.art,lab('fahrzeuge',r.fahrzeug),E.touren.extra(r)]],t:'Touren',one:'Tour',sec:'dat',lab:r=>r.code,sort:'code',intro:'Feste Touren je Standort mit Fahrer, Fahrzeug und Objekten in Fahrreihenfolge.',
  f:[{k:'code',l:'Tour-Nummer',req:1,col:1,w:1,ph:'z. B. P-03',uniq:1},{k:'standort',l:'Standort',t:'ref',ref:'standorte',req:1,col:1,w:1},{k:'art',l:'Art',t:'sel',o:ART,d:'Maschine',col:1,w:1},{k:'soll',l:'Soll-Zeit je Objekt (Min)',t:'num',d:12,w:1},{k:'fahrer',l:'Fahrer',t:'ref',ref:'personen',col:1,flt:p=>p.rolle==='fahrer'},{k:'fahrzeug',l:'Fahrzeug',t:'ref',ref:'fahrzeuge',col:1},{k:'aktiv',l:'Tour ist aktiv',t:'bool',d:true}],
  extra:r=>all('objekte').filter(o=>o.tour===r.id).length+' Objekte',
  warn:r=>!r.fahrer?['rot','Kein Fahrer']:!r.fahrzeug?['rot','Kein Fahrzeug']:(get('fahrzeuge',r.fahrzeug)||{}).status==='gesperrt'?['rot','Fahrzeug gesperrt']:!all('objekte').some(o=>o.tour===r.id)?['gelb','Keine Objekte']:r.aktiv===false?['grau','Inaktiv']:null},
 kontrollpunkte:{pl:r=>[String(r.pos??''),r.name,[lab('standorte',r.standort),r.kunde?'Kunde '+lab('kunden',r.kunde):'']],t:'Kontrollpunkte',one:'Kontrollpunkt',sec:'dat',lab:r=>r.name,sort:'pos',intro:'Die feste Kontrollroute je Standort. Der Kontrollfahrer fotografiert jeden Punkt und erfasst den Belag.',
  f:[{k:'name',l:'Bezeichnung',req:1,col:1,ph:'z. B. Brücke Bornholmer Str.'},{k:'standort',l:'Standort',t:'ref',ref:'standorte',req:1,col:1,w:1},{k:'pos',l:'Reihenfolge',t:'num',col:1,w:1},{k:'kunde',l:'Kunde mit gebuchter Kontrolle',t:'ref',ref:'kunden',col:1,h:'Bekommt den Kontrollnachweis'}]},
 personen:{pl:r=>[null,r.name,[lab('rollen',r.rolle),lab('standorte',r.standort),r.tel,r.auth_user_id?'angemeldet'+(r.registriert_at?' seit '+new Date(r.registriert_at).toLocaleDateString('de-DE'):''):'']],t:'Benutzer',one:'Benutzer',sec:'adm',lab:r=>r.name,sort:'name',intro:'Alle Personen, die mit der App arbeiten, mit Rolle, Standort und Mobilnummer. Angelegt wird nur mit Handynummer, ohne E-Mail und ohne E-Mail-Bestätigung. Wer hier mit Nummer und aktivem Zugang steht, meldet sich in der App mit dieser Nummer an und bekommt einen SMS-Code. Die Rolle bestimmt, was jemand sieht und auslösen darf.',
  f:[{k:'name',l:'Name',req:1,col:1},{k:'rolle',l:'Rolle',t:'ref',ref:'rollen',req:1,col:1,w:1},{k:'standort',l:'Standort',t:'ref',ref:'standorte',col:1,w:1,h:'Leer bei standortübergreifenden Rollen'},{k:'tel',l:'Mobilnummer für die Anmeldung',t:'tel',col:1,w:1,req:1,uniq:1,h:'An diese Nummer geht der SMS-Code. Format z. B. 0151 2345678 oder +49 151 2345678.'},{k:'aktiv',l:'Zugang aktiv',t:'bool',d:true,h:'Ohne Haken kann sich die Person nicht mehr anmelden.'},{k:'notiz',l:'Notiz',t:'area'}],
  warn:r=>r.aktiv===false?['grau','Gesperrt']:!r.tel?['rot','Ohne Mobilnummer']:!r.auth_user_id?['blau','Noch nicht angemeldet']:null},
 rollen:{pl:r=>[null,r.name,[EBENE[r.ebene],GERAET[r.geraet],(r.rechte||[]).length+' Rechte',E.rollen.extra(r)]],t:'Rollen und Rechte',one:'Rolle',sec:'adm',lab:r=>r.name,sort:'name',intro:'Jede Rolle hat feste Rechte. Ein Haken in der Rechte-Tabelle unter der Liste wirkt sofort für alle Benutzer dieser Rolle.',
  f:[{k:'name',l:'Name',req:1,col:1},{k:'ebene',l:'Ebene',t:'sel',o:EBENE,d:'M',col:1,w:1},{k:'geraet',l:'Gerät',t:'sel',o:GERAET,d:'smartphone',col:1,w:1},{k:'rechte',l:'Darf',t:'multi',o:Object.fromEntries(RECHTE)}],
  extra:r=>all('personen').filter(p=>p.rolle===r.id).length+' Benutzer'},
 standorte:{pl:r=>[r.kuerzel,r.name,[r.region,E.standorte.extra(r)]],t:'Standorte',one:'Standort',sec:'adm',lab:r=>r.name,sort:'name',intro:'Die Standorte mit Hub-Adresse und Gebiet. Touren, Fahrzeuge und Kontrollpunkte hängen an einem Standort.',
  f:[{k:'name',l:'Name',req:1,col:1},{k:'region',l:'Gebiet',col:1,w:1,ph:'z. B. Nord'},{k:'kuerzel',l:'Kürzel für Tour-Nummern',w:1,ph:'z. B. P'},{k:'hub',l:'Hub-Adresse',col:1},{k:'tel',l:'Telefon Werkstatt',t:'tel',w:1},{k:'salz',l:'Streugut am Hub (t)',t:'num',w:1},{k:'lat',l:'Breitengrad',t:'num',w:1,ph:'z. B. 52.5200',h:'Für Wetter und Entfernungen. In Google Maps: Rechtsklick auf den Standort, erste Zahl.'},{k:'lon',l:'Längengrad',t:'num',w:1,ph:'z. B. 13.4050'}],
  extra:r=>all('touren').filter(t=>t.standort===r.id).length+' Touren · '+all('kontrollpunkte').filter(k=>k.standort===r.id).length+' Kontrollpunkte',
  warn:r=>all('kontrollpunkte').filter(k=>k.standort===r.id).length!==10?['gelb','Nicht 10 Kontrollpunkte']:null},
 fahrzeuge:{pl:r=>[String(r.kz||'').replace(/^B-WD /,''),r.typ||r.kz,[r.kz,r.anbau,lab('standorte',r.standort),E.fahrzeuge.extra(r)]],t:'Fuhrpark',one:'Fahrzeug',sec:'adm',lab:r=>r.kz,sort:'kz',intro:'Fahrzeuge und Anbaugeräte mit Heimatstandort, Schließfach und Status.',
  f:[{k:'kz',l:'Kennzeichen',req:1,col:1,w:1,uniq:1},{k:'standort',l:'Heimatstandort',t:'ref',ref:'standorte',req:1,col:1,w:1},{k:'typ',l:'Fahrzeugtyp',col:1,ph:'z. B. Multicar M31'},{k:'anbau',l:'Anbaugeräte',col:1,ph:'z. B. Streuer und Schild'},{k:'status',l:'Status',t:'sel',o:FZST,d:'frei',w:1},{k:'fach',l:'Schließfach',w:1},{k:'code',l:'Code Schließfach',w:1},{k:'tuev',l:'Nächster Saisoncheck',t:'date',w:1},{k:'notiz',l:'Notiz',t:'area'}],
  extra:r=>{const t=all('touren').find(x=>x.fahrzeug===r.id);return t?'Tour '+t.code:'keiner Tour zugeordnet'},
  warn:r=>r.status==='gesperrt'?['rot','Gesperrt']:r.status==='werkstatt'?['gelb','Werkstatt']:r.status==='reserve'?['blau','Reserve']:null}
};
const ORDER=['objekte','kunden','touren','kontrollpunkte','personen','rollen','standorte','fahrzeuge'];
const CFG0={streumittel:['Salz','Splitt','Granulat','Keins'],belag:['Trocken','Nass','Reifglätte','Glatteis','Schnee'],hindernis:['Schlüssel erforderlich','Tor oder Tür verschlossen','Fahrzeug parkt','Baustelle','Sonstiges'],schadensteile:['Fahrzeug','Streuer','Schild','Sonstiges'],leistungen:['Winterdienst'],ziele:{reakt:30,tol:10},frist:{werktag:'07:00',sonntag:'09:00',tagsueber:'unverzüglich, bis 20:00'}};
const LISTS=[['streumittel','Streumittel','Auswahl im Nachweis des Fahrers'],['belag','Belag','Auswahl des Kontrollfahrers je Kontrollpunkt'],['hindernis','Hindernisgründe','Auswahl bei „Hindernis melden“'],['schadensteile','Schadensteile','Auswahl bei „Schaden melden“'],['leistungen','Leistungsarten','Phase 1 nur Winterdienst; später Grünpflege, Reinigung, Hausmeisterdienste']];

// ---------- Datenhaltung (Supabase) ----------
const D={};ORDER.forEach(c=>D[c]=new Map());let CFG=null,LOG=[];
let me=null,ME=null,mode='wait',canWrite=false,RIGHTS=new Set();
const all=c=>[...D[c].values()];
const get=(c,id)=>D[c].get(id);
const lab=(c,id)=>{const r=get(c,id);return r?E[c].lab(r):''};
const can=c=>(c==='personen'||c==='rollen')?RIGHTS.has('benutzer'):RIGHTS.has('stammdaten');
const canonV=v=>v==null||v===''?'':Array.isArray(v)?JSON.stringify([...v].sort()):String(v);
function dbErr(e){const c=e&&e.code||'',m=e&&e.message||String(e||'');
 if(c==='23505')return /tel_login/.test(m)?'Diese Mobilnummer ist schon bei einer anderen Person hinterlegt.':/kz/.test(m)?'Dieses Kennzeichen gibt es schon.':/code/.test(m)?'Diese Tour-Nummer gibt es schon.':'Diesen Eintrag gibt es schon.';
 if(c==='23503')return 'Ein Verweis passt nicht (zum Beispiel unbekannter Standort oder Kunde) oder der Eintrag wird noch verwendet.';
 if(c==='23502')return 'Ein Pflichtfeld fehlt.';
 if(c==='42501'||/row-level security/.test(m))return 'Dafür fehlt deiner Rolle die Berechtigung.';
 if(/fetch|network/i.test(m))return 'Keine Verbindung.';return m||'Unbekannter Fehler'}
function toRow(c,id,data){const row={id:String(id)};E[c].f.forEach(f=>{let v=data[f.k];if(v===undefined)return;if(['ref','num','date','time'].includes(f.t)&&(v===''||v==null||Number.isNaN(v)))v=null;if(f.t==='multi'&&!Array.isArray(v))v=[];row[f.k]=v});row.changed_by=me;row.changed_at=new Date().toISOString();return row}
const fromRow=(c,r)=>({...r,changedAt:r.changed_at?Date.parse(r.changed_at):null,changedBy:r.changed_by||''});
async function put(c,id,data){const{data:r,error}=await sb.from(c).upsert(toRow(c,id,data)).select().single();if(error)throw error;D[c].set(r.id,fromRow(c,r));return r}
// Viele Einträge in Paketen zu 200 (Import, Beispieldaten)
async function putMany(items,progress){const DEP=['standorte','rollen','kunden','personen','fahrzeuge','touren','objekte','kontrollpunkte'];let done=0;
 for(const c of DEP){const rs=items.filter(x=>x[0]===c).map(([,id,d])=>toRow(c,id,d));for(let i=0;i<rs.length;i+=200){const part=rs.slice(i,i+200);const{data,error}=await sb.from(c).upsert(part).select();if(error){error.done=done;throw error}(data||[]).forEach(r=>D[c].set(r.id,fromRow(c,r)));done+=part.length;if(progress)progress(done)}}
 return done}
async function del(c,id){const{error}=await sb.from(c).delete().eq('id',id);if(error)throw error;D[c].delete(id)}
async function putCfg(cfg){const{error}=await sb.from('einstellungen').upsert([{key:'stammdaten',value:cfg,changed_by:me},{key:'ziele',value:cfg.ziele,changed_by:me}]);if(error)throw error;CFG=cfg}
async function log(text){const e={at:Date.now(),text,by:me||''};LOG.unshift(e);try{await sb.from('protokoll').insert({text,quelle:'backoffice',person_id:me})}catch(x){}if(R.v==='start')renderBody()}
function rechteHtml(){const rs=all('rollen').sort((a,b)=>a.name.localeCompare(b.name,'de'));const dis=canWrite?'':' disabled';
 return`<section class="card" style="margin-top:16px"><h3>Rechte-Tabelle</h3><p class="muted">Haken setzen oder entfernen wirkt sofort für alle Benutzer der Rolle.</p><div class="scroll"><table class="pv"><thead><tr><th>Recht</th>${rs.map(r=>`<th>${esc(r.name)}</th>`).join('')}</tr></thead><tbody>${RECHTE.map(([k,l])=>`<tr><td>${esc(l)}</td>${rs.map(r=>`<td style="text-align:center"><input type="checkbox" aria-label="${esc(r.name+': '+l)}" data-mx="${esc(r.id)}|${k}" ${(r.rechte||[]).includes(k)?'checked':''}${dis}></td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`}
const cfg=()=>CFG||CFG0;

// ---------- Navigation ----------
const R={v:'start',q:'',st:'',sortK:'',sortD:1,limit:200,flt:''};
const VIEWS={start:['Übersicht','dat'],import:['Import und Export','dat'],listen:['Auswahllisten und Ziele','adm'],protokoll:['Protokoll','adm']};
function hdr(){canWrite=can(R.v);const e=E[R.v];$('#hT').textContent=e?e.t:VIEWS[R.v][0];$('#hS').textContent=e?(SECTION[e.sec]+' · '+D[R.v].size+' Einträge'):R.v==='start'?'Stammdaten für die Winterdienst-App':SECTION[VIEWS[R.v][1]];
 const n=$('#dNew');if(e){n.hidden=false;n.disabled=!canWrite;n.textContent='+ '+(e.one==='Benutzer'?'Neuer Benutzer':(['Objekt','Fahrzeug'].includes(e.one)?'Neues ':['Tour','Rolle'].includes(e.one)?'Neue ':'Neuer ')+e.one)}else{n.hidden=true}
 $('#dock .in').style.gridTemplateColumns=e?'':'minmax(0,1fr)';$('#dHome').hidden=R.v==='start'&&!e;$('#dock').hidden=R.v==='start'}
function areasHtml(){const item=(v,t)=>`<a class="rcard${R.v===v?' on':''}" href="#${v}"><b>${esc(t)}</b><span>${E[v]?D[v].size+' ›':'›'}</span></a>`;
 return`${item('start','Übersicht')}<div><span class="lbl">Dateneingabe</span><div class="list">${ORDER.filter(c=>E[c].sec==='dat').map(c=>item(c,E[c].t)).join('')}${item('import','Import und Export')}</div></div><div class="list"><a class="rcard" href="./"><b>Zur Einsatz-App</b><span>›</span></a><button class="rcard" data-act="logout"><b>Abmelden</b><span>${esc(ME?ME.name:'')} ›</span></button></div><div><span class="lbl">Administration</span><div class="list">${ORDER.filter(c=>E[c].sec==='adm').map(c=>item(c,E[c].t)).join('')}${item('listen','Auswahllisten und Ziele')}${item('protokoll','Protokoll')}</div></div>`}
let PEND='';
function route(){const h=location.hash.slice(1);R.v=E[h]||VIEWS[h]?h:'start';R.q='';R.st='';R.flt=PEND;PEND='';R.sortK='';R.limit=200;closeDrawer();renderAll();window.scrollTo(0,0)}
window.addEventListener('hashchange',route);

// ---------- Rendern ----------
function renderAll(){hdr();
 if(mode==='wait'){$('#main').innerHTML='<p class="muted">Lade Daten …</p>';return}
 const banner=mode==='local'?`<div class="note">Keine Verbindung zur gemeinsamen Datenbank. Änderungen werden nur in diesem Browser gespeichert.</div>`:!canWrite?`<div class="note i">Du kannst die Daten ansehen, aber nicht ändern. Für Änderungen braucht deine Rolle das Recht „Stammdaten pflegen“ (Benutzer und Rollen: „Benutzer verwalten“).</div>`:'';
 if(E[R.v]){const e=E[R.v],hasSt=e.f.some(f=>f.k==='standort');
  const sts=all('standorte').sort((a,b)=>a.name.localeCompare(b.name));
  $('#main').innerHTML=`<p class="muted">${esc(e.intro)}</p>${banner}<div class="sec"><input type="search" id="q" placeholder="${esc(e.t)} durchsuchen …" aria-label="${esc(e.t)} durchsuchen" value="${esc(R.q)}">${hasSt||e.warn?`<div class="chips row" id="fchips"></div>`:''}</div><div id="body"></div>`;
  $('#q').oninput=ev=>{R.q=ev.target.value;R.limit=200;renderBody()}}
 else $('#main').innerHTML=`${banner}<div id="body"></div>`;
 renderBody()}
function renderBody(){const b=$('#body');if(!b)return;hdr();
 if(E[R.v]){b.innerHTML=tableHtml(R.v);const fc=$('#fchips');if(fc){const e=E[R.v],hasSt=e.f.some(f=>f.k==='standort');fc.innerHTML=(hasSt?[['','Alle Standorte'],...all('standorte').sort((a,b)=>a.name.localeCompare(b.name)).map(s=>[s.id,s.name])].map(([v,l])=>`<button class="chip${R.st===v?' on':''}" data-act="stF" data-arg="${esc(v)}" aria-pressed="${R.st===v}">${esc(l)}</button>`).join(''):'')+(e.warn?`<button class="chip${R.flt==='warn'?' on':''}" data-act="wF" aria-pressed="${R.flt==='warn'}">Nur mit Hinweis</button>`:'')}return}
 if(R.v==='start')b.innerHTML=startHtml();else if(R.v==='import')b.innerHTML=importHtml();else if(R.v==='listen')b.innerHTML=listenHtml();else if(R.v==='protokoll')b.innerHTML=protoHtml(200);
 if(R.v==='start'||R.v==='protokoll')resolveNames()}
function cell(c,f,r){const v=r[f.k];if(f.t==='ref')return esc(lab(f.ref,v));if(f.t==='sel')return esc(f.o[v??'']??v??'');if(f.t==='bool')return v?'Ja':'–';if(f.k==='code'||f.k==='kz')return`<span class="code">${esc(v)}</span>`;return esc(v)}
function rows(c){const e=E[c],q=R.q.trim().toLowerCase();let rs=all(c);
 if(R.st)rs=rs.filter(r=>r.standort===R.st);if(R.flt==='warn'&&e.warn)rs=rs.filter(r=>e.warn(r));
 if(q)rs=rs.filter(r=>e.f.some(f=>String(f.t==='ref'?lab(f.ref,r[f.k]):f.t==='sel'?f.o[r[f.k]]||'':r[f.k]??'').toLowerCase().includes(q)));
 const k=R.sortK||e.sort,fd=e.f.find(f=>f.k===k);const val=r=>fd&&fd.t==='ref'?lab(fd.ref,r[k]):r[k];
 return rs.sort((a,b)=>{const x=val(a),y=val(b);if(typeof x==='number'||typeof y==='number')return((x??1e9)-(y??1e9))*R.sortD;return String(x??'').localeCompare(String(y??''),'de',{numeric:true})*R.sortD})}
function tableHtml(c){const e=E[c],rs=rows(c);if(c==='rollen'&&D[c].size)return tableHtml0(c,rs)+rechteHtml();return tableHtml0(c,rs)}
function tableHtml0(c,rs){const e=E[c];
 if(!D[c].size)return`<div class="empty">Noch keine ${esc(e.t)}. Tippe unten auf „Neu“ oder lies eine Liste unter <a href="#import">Import und Export</a> ein.</div>`;
 if(!rs.length)return`<div class="empty">Keine Treffer.</div>`;
 const shown=rs.slice(0,R.limit);
 const sk=R.sortK||e.sort,sf=e.f.filter(f=>f.col&&f.t!=='multi');return`<div class="sh"><h2>${esc(e.t)}</h2><span>${rs.length} von ${D[c].size}</span></div><div class="addrow"><select id="sortSel" aria-label="Sortieren nach">${sf.map(f=>`<option value="${f.k}"${f.k===sk?' selected':''}>Sortiert nach ${esc(f.l)}</option>`).join('')}</select><button class="btn sm" data-act="sortDir" aria-label="Reihenfolge umkehren">${R.sortD>0?'A → Z':'Z → A'}</button></div><div class="list">${shown.map(r=>{const w=e.warn&&e.warn(r),[cd,t,m]=e.pl(r);return`<button class="plate${cd==null?' nc':''}" data-act="edit" data-arg="${esc(r.id)}">${cd==null?'':`<span class="code">${esc(cd||'–')}</span>`}<div><div class="pt">${esc(t)}</div><div class="pm">${esc(m.filter(Boolean).join(' · '))}</div></div>${w?`<span class="pill c-${w[0]}">${esc(w[1])}</span>`:''}</button>`}).join('')}</div>${rs.length>R.limit?`<button class="btn" data-act="more">Weitere ${Math.min(200,rs.length-R.limit)} anzeigen</button>`:''}`}
function quality(){const o=all('objekte'),t=all('touren'),p=all('personen'),f=all('fahrzeuge'),s=all('standorte');
 return[['objekte','warn','Objekte ohne Tour',o.filter(x=>!x.tour).length],['objekte','warn','Objekte mit fehlendem Schlüssel',o.filter(x=>x.schluessel==='fehlt').length],['touren','warn','Touren ohne Fahrer oder Fahrzeug',t.filter(x=>!x.fahrer||!x.fahrzeug).length],['touren','warn','Touren ohne Objekte',t.filter(x=>!o.some(y=>y.tour===x.id)).length],['fahrzeuge','warn','Fahrzeuge gesperrt oder in der Werkstatt',f.filter(x=>x.status==='gesperrt'||x.status==='werkstatt').length],['personen','warn','Benutzer ohne Telefon',p.filter(x=>!x.tel&&x.aktiv!==false).length],['standorte','warn','Standorte ohne 10 Kontrollpunkte',s.filter(x=>all('kontrollpunkte').filter(k=>k.standort===x.id).length!==10).length]]}
function startHtml(){if(['standorte','touren','objekte','kunden'].every(c=>!D[c].size))return`<section class="hero" style="grid-template-columns:minmax(0,1fr)"><div><div class="k">Erster Start</div><h2>Noch keine Stammdaten</h2><p style="margin-top:10px">Für den echten Betrieb: Standorte anlegen, dann Kunden, Fahrzeuge, Benutzer mit Mobilnummer, Touren und Objekte, am schnellsten per Import aus Excel. Zum Ausprobieren gibt es die Beispieldaten aus dem Prototyp (erfundene Namen und Nummern).</p><div class="bar" style="margin-top:16px"><button class="btn o" data-act="seed"${canWrite?'':' disabled'}>Beispieldaten laden</button><a class="btn" style="display:grid;place-items:center;text-decoration:none;background:var(--night2);color:#fff" href="#import">Eigene Liste importieren</a></div><div id="rsOut" style="margin-top:12px"></div></div></section>`;const q=quality(),open=q.reduce((a,x)=>a+x[3],0);const fz=all('fahrzeuge'),frei=fz.filter(f=>f.status==='frei'||f.status==='reserve').length;
 return`<section class="hero"><div><div class="k">Stammdaten für die Einsatz-App</div><h2>${open?open+' Einträge brauchen Pflege':'Alle Stammdaten vollständig'}</h2><p style="margin-top:10px">Was hier steht, sehen Fahrer, Kontrollfahrer und Leitungen im Einsatz: Touren mit Objekten in Fahrreihenfolge, Fahrzeuge mit Schließfach, Kontrollrouten und Rollen. Lücken zeigen sich im Einsatz als „Kein Fahrzeug“ oder fehlender Nachweis, deshalb stehen sie gleich darunter.</p><div class="bar" style="margin-top:16px"><a class="btn o" style="display:grid;place-items:center;text-decoration:none" href="#objekte">Objekte pflegen</a><a class="btn" style="display:grid;place-items:center;text-decoration:none;background:var(--night2);color:#fff" href="#import">Liste importieren</a></div></div>
 <div class="qual">${q.map(([c,f,l,n])=>`<button class="qrow${n?'':' ok'}" data-act="goWarn" data-arg="${c}"><span>${esc(l)}</span><b>${n||'✓'}</b></button>`).join('')}</div></section>
 <div class="tiles">${ORDER.map(c=>`<a class="tile" href="#${c}"><span>${esc(E[c].t)}</span><b>${D[c].size}</b></a>`).join('')}<a class="tile" href="#fahrzeuge"><span>Fahrzeuge einsatzbereit</span><b>${frei}/${fz.length}</b></a></div>
 <div class="cols"><section class="card"><h3>Touren je Standort</h3>${all('standorte').sort((a,b)=>a.name.localeCompare(b.name)).map(s=>{const ts=all('touren').filter(t=>t.standort===s.id),ob=all('objekte').filter(o=>o.standort===s.id).length,mx=Math.max(1,...all('standorte').map(x=>all('touren').filter(t=>t.standort===x.id).length));return`<div><div style="display:flex;justify-content:space-between;font-weight:700"><span>${esc(s.name)}</span><span class="muted">${ts.length} Touren · ${ob} Objekte</span></div><div style="height:10px;border-radius:5px;background:var(--panel2);margin-top:4px;overflow:hidden"><i style="display:block;height:100%;width:${Math.round(ts.length/mx*100)}%;background:var(--night2)"></i></div></div>`}).join('')||'<p class="muted">Noch keine Standorte.</p>'}</section>
 <section class="card"><h3>Letzte Änderungen</h3>${protoHtml(8)}<a href="#protokoll" class="muted">Ganzes Protokoll</a></section></div>`}
function protoHtml(n){const ls=LOG.slice().sort((a,b)=>b.at-a.at).slice(0,n);if(!ls.length)return'<p class="muted">Noch keine Änderungen.</p>';return`<div class="hist">${ls.map(l=>`<div>${esc(l.text)}<small>${fmt(l.at)}${l.by?` · <span data-who="${esc(l.by)}"></span>`:''}</small></div>`).join('')}</div>`}
function resolveNames(){document.querySelectorAll('[data-who]').forEach(e=>e.textContent=lab('personen',e.dataset.who)||'jemand aus dem Team')}
function listenHtml(){const c=cfg();
 return`<div class="cols">${LISTS.map(([k,l,h])=>`<section class="card"><h3>${esc(l)}</h3><p class="muted">${esc(h)}</p><div class="chips">${(c[k]||[]).map((v,i)=>`<span class="chip x">${esc(v)}<button data-act="lDel" data-arg="${k}|${i}" aria-label="${esc(v)} entfernen"${canWrite?'':' disabled'}>×</button></span>`).join('')}</div><div class="addrow"><input id="add_${k}" placeholder="Neuer Eintrag" aria-label="Neuer Eintrag für ${esc(l)}"><button class="btn" data-act="lAdd" data-arg="${k}"${canWrite?'':' disabled'}>Hinzufügen</button></div></section>`).join('')}
 <section class="card"><h3>Zielwerte der Einsatzbewertung</h3><p class="muted">Daran misst die App jeden Einsatz und vergibt die Schulnote.</p><div class="two"><div class="fld"><label for="zR">Ruf bis Ankunft, Ziel in Minuten</label><input id="zR" type="number" min="1" value="${esc(c.ziele.reakt)}"></div><div class="fld"><label for="zT">Toleranz auf die Soll-Zeit in %</label><input id="zT" type="number" min="0" value="${esc(c.ziele.tol)}"></div></div></section>
 <section class="card"><h3>Gesetzliche Fristen</h3><p class="muted">Standard nach Berliner Straßenreinigungsgesetz. Eine Frist am Objekt überschreibt diese Werte.</p><div class="two"><div class="fld"><label for="fW">Werktags geräumt bis</label><input id="fW" type="time" value="${esc(c.frist.werktag)}"></div><div class="fld"><label for="fS">Sonn- und feiertags bis</label><input id="fS" type="time" value="${esc(c.frist.sonntag)}"></div></div><div class="fld"><label for="fT">Bei Schneefall tagsüber</label><input id="fT" value="${esc(c.frist.tagsueber)}"></div></section></div>
 <div class="bar"><button class="btn o" data-act="cfgSave"${canWrite?'':' disabled'}>Zielwerte und Fristen speichern</button></div>`}
function importHtml(){return`<div class="cols"><section class="card"><h3>Liste importieren</h3><p class="muted">Aus Excel oder xRouten: Zeilen samt Überschrift markieren, kopieren und hier einfügen, oder eine CSV-Datei wählen. Die Spalten werden über die Überschrift zugeordnet; Standort, Kunde, Tour, Rolle und Fahrer dürfen als Name drinstehen.</p>
 <div class="fld"><label for="impT">Ziel</label><select id="impT">${ORDER.filter(c=>c!=='rollen').map(c=>`<option value="${c}">${esc(E[c].t)}</option>`).join('')}</select></div>
 <div class="fld"><label for="impX">Daten</label><textarea id="impX" style="min-height:160px" placeholder="Adresse;PLZ;Kunde;Standort;Tour&#10;Florastr. 41;13187;Wohnbau Nordstern;Pankow-Reinickendorf;P-03"></textarea></div>
 <div class="bar"><label class="btn" style="display:grid;place-items:center">CSV-Datei wählen<input type="file" id="impF" accept=".csv,.txt,text/csv" hidden></label><button class="btn" data-act="impPrev">Vorschau</button></div><div id="impOut"></div></section>
 <section class="card"><h3>Exportieren</h3><p class="muted">Kopiert eine Tabelle mit Tabulatoren, sie lässt sich direkt in Excel einfügen. „Alles als JSON“ ist für die Übergabe an die Einsatz-App oder das CRM.</p><div class="bar">${ORDER.map(c=>`<button class="btn sm" data-act="copy" data-arg="${c}">${esc(E[c].t)}</button>`).join('')}</div><button class="btn" data-act="copyJson">Alles als JSON kopieren</button></section>
 <section class="card"><h3>Sicherung einspielen</h3><p class="muted">Eine mit „Alles als JSON“ kopierte Sicherung hier einfügen. Einträge, die es schon gibt, bleiben unverändert; nur fehlende werden angelegt.</p><textarea id="rsX" aria-label="Sicherung als JSON" placeholder='{"objekte":[…]}'></textarea><div class="bar"><button class="btn" data-act="rsGo"${canWrite?'':' disabled'}>Sicherung einspielen</button><button class="btn" data-act="seed"${canWrite?'':' disabled'}>Beispieldaten laden (nur zum Testen)</button></div><div id="rsOut"></div></section></div>`}

// ---------- Formular ----------
let cur=null;
function inputHtml(f,v,c){const id='f_'+f.k,ph=f.ph?` placeholder="${esc(f.ph)}"`:'',dis=canWrite?'':' disabled';
 if(f.t==='bool')return`<label class="check"><input type="checkbox" id="${id}" ${v?'checked':''}${dis}> ${esc(f.l)}</label>`;
 let inp;
 if(f.t==='sel')inp=`<select id="${id}"${dis}>${Object.entries(f.o).map(([k,l])=>`<option value="${esc(k)}"${String(v??'')===k?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
 else if(f.t==='ref'){let rs=all(f.ref);if(f.flt)rs=rs.filter(f.flt);if(f.ref==='touren'||f.ref==='fahrzeuge'){const st=cur&&cur.data.standort;if(st)rs.sort((a,b)=>(b.standort===st)-(a.standort===st))}rs.sort((a,b)=>E[f.ref].lab(a).localeCompare(E[f.ref].lab(b),'de',{numeric:true}));
  inp=`<select id="${id}"${dis}><option value="">${f.req?'Bitte wählen':'–'}</option>${rs.map(r=>`<option value="${esc(r.id)}"${v===r.id?' selected':''}>${esc(E[f.ref].lab(r))}${r.standort&&f.ref!=='standorte'?' · '+esc(lab('standorte',r.standort)):''}</option>`).join('')}</select>`}
 else if(f.t==='multi')return`<div class="fld"><span class="lbl">${esc(f.l)}</span><div style="display:flex;flex-direction:column;gap:6px">${Object.entries(f.o).map(([k,l])=>`<label class="check"><input type="checkbox" data-multi="${f.k}" value="${k}" ${(v||[]).includes(k)?'checked':''}${dis}> ${esc(l)}</label>`).join('')}</div></div>`;
 else if(f.t==='area')inp=`<textarea id="${id}"${ph}${dis}>${esc(v)}</textarea>`;
 else inp=`<input id="${id}" type="${{num:'number',time:'time',tel:'tel',email:'email',date:'date'}[f.t]||'text'}" value="${esc(v)}"${ph}${dis}>`;
 return`<div class="fld"><label for="${id}">${esc(f.l)}${f.req?' *':''}</label>${inp}${f.h?`<div class="h">${esc(f.h)}</div>`:''}</div>`}
function formHtml(c,r){const e=E[c];let out='',buf=[];const flush=()=>{if(buf.length){out+=buf.length>1?`<div class="two">${buf.join('')}</div>`:buf[0];buf=[]}};
 e.f.forEach(f=>{const h=inputHtml(f,r[f.k]??(r.id?'':f.d),c);if(f.w){buf.push(h);if(buf.length===2)flush()}else{flush();out+=h}});flush();return out}
function openDrawer(c,id){canWrite=can(c);const e=E[c],r=id?{...get(c,id)}:{};cur={c,id,data:r};
 const extra=id&&c==='touren'?tourObjHtml(id):id&&c==='standorte'?`<div class="fld"><span class="lbl">Kontrollroute</span>${kpHtml(id)}</div>`:'';
 $('#drawer').innerHTML=`<div class="dh"><h2 id="dTitle">${id?esc(e.lab(r)||e.one):'Neu: '+esc(e.one)}</h2><button class="x" data-act="close" aria-label="Schließen">✕</button></div><div class="db">${formHtml(c,r)}${extra}${id&&r.changedAt?`<p class="muted">Zuletzt geändert ${fmt(r.changedAt)}${r.changedBy&&lab('personen',r.changedBy)?' von '+esc(lab('personen',r.changedBy)):''}</p>`:''}<p class="err" id="err"></p><div id="delConf"></div></div><div class="df"><button class="btn o" data-act="save"${canWrite?'':' disabled'}>Speichern</button>${id?`<button class="btn" data-act="delAsk"${canWrite?'':' disabled'}>Löschen</button>`:''}</div>`;
 $('#drawer').classList.add('on');$('#veil').classList.add('on');
 const st=$('#f_standort');if(st&&(c==='objekte'))st.onchange=()=>{cur.data.standort=st.value};
 setTimeout(()=>{const f=$('#drawer .db input,#drawer .db select');if(f)f.focus()},60)}
function closeDrawer(){cur=null;$('#drawer').classList.remove('on');$('#veil').classList.remove('on')}
function tourObjHtml(tid){const os=all('objekte').filter(o=>o.tour===tid).sort((a,b)=>(a.pos??999)-(b.pos??999));const t=get('touren',tid),free=all('objekte').filter(o=>!o.tour&&(!t||o.standort===t.standort)).sort((a,b)=>a.adresse.localeCompare(b.adresse,'de',{numeric:true}));
 return`<div class="fld"><span class="lbl">Objekte in Fahrreihenfolge (${os.length})</span><div class="ol">${os.map((o,i)=>`<div class="orow"><span class="num">${i+1}</span><span><b>${esc(o.adresse)}</b><br><span class="muted">${esc(lab('kunden',o.kunde))}${o.frist?' · Frist '+esc(o.frist):''}</span></span><span class="btns"><button class="btn" data-act="oMove" data-arg="${esc(o.id)}|-1" aria-label="Nach oben"${i&&canWrite?'':' disabled'}>↑</button><button class="btn" data-act="oMove" data-arg="${esc(o.id)}|1" aria-label="Nach unten"${i<os.length-1&&canWrite?'':' disabled'}>↓</button><button class="btn" data-act="oOut" data-arg="${esc(o.id)}" aria-label="Aus der Tour nehmen"${canWrite?'':' disabled'}>×</button></span></div>`).join('')||'<p class="muted">Noch keine Objekte.</p>'}</div>
 ${free.length?`<div class="addrow" style="margin-top:8px"><select id="oAdd" aria-label="Objekt ohne Tour hinzufügen"><option value="">Objekt ohne Tour hinzufügen …</option>${free.map(o=>`<option value="${esc(o.id)}">${esc(o.adresse)} · ${esc(lab('kunden',o.kunde))}</option>`).join('')}</select><button class="btn" data-act="oIn"${canWrite?'':' disabled'}>Hinzufügen</button></div>`:'<p class="muted" style="margin-top:6px">Alle Objekte dieses Standorts haben eine Tour.</p>'}</div>`}
function kpHtml(sid){const ks=all('kontrollpunkte').filter(k=>k.standort===sid).sort((a,b)=>(a.pos??99)-(b.pos??99));return ks.length?`<div class="ol">${ks.map((k,i)=>`<div class="orow" style="grid-template-columns:28px minmax(0,1fr)"><span class="num">${i+1}</span><span>${esc(k.name)}${k.kunde?`<br><span class="muted">Kunde ${esc(lab('kunden',k.kunde))}</span>`:''}</span></div>`).join('')}</div>`:'<p class="muted">Noch keine Kontrollpunkte.</p>'}
function readForm(c){const e=E[c],o={};e.f.forEach(f=>{if(f.t==='multi'){o[f.k]=[...document.querySelectorAll(`[data-multi="${f.k}"]:checked`)].map(x=>x.value);return}const el=$('#f_'+f.k);if(!el)return;if(f.t==='bool')o[f.k]=el.checked;else if(f.t==='num')o[f.k]=el.value===''?null:Number(el.value);else o[f.k]=el.value.trim()});return o}
function refsTo(c,id){const out=[];ORDER.forEach(x=>E[x].f.forEach(f=>{if(f.t==='ref'&&f.ref===c)all(x).forEach(r=>{if(r[f.k]===id)out.push([x,r,f.k])})}));return out}

// ---------- Import ----------
function parseCsv(txt){const first=txt.split(/\r?\n/)[0]||'';const sep=first.includes('\t')?'\t':(first.split(';').length>=first.split(',').length?';':',');const rows=[];let row=[],f='',q=false;
 for(let i=0;i<txt.length;i++){const ch=txt[i];if(q){if(ch==='"'){if(txt[i+1]==='"'){f+='"';i++}else q=false}else f+=ch}else if(ch==='"')q=true;else if(ch===sep){row.push(f);f=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&txt[i+1]==='\n')i++;row.push(f);f='';if(row.some(x=>x.trim()))rows.push(row);row=[]}else f+=ch}
 row.push(f);if(row.some(x=>x.trim()))rows.push(row);return rows}
const norm=s=>String(s).toLowerCase().replace(/[^a-z0-9äöüß]/g,'');
function mapCols(c,head){const fs=E[c].f;return head.map(h=>{const n=norm(h);return fs.find(f=>norm(f.l)===n||norm(f.k)===n)||fs.find(f=>n&&(norm(f.l).startsWith(n)||n.startsWith(norm(f.k))))||null})}
function resolveRef(f,v){v=String(v).trim();if(!v)return'';if(D[f.ref].has(v))return v;const r=all(f.ref).find(x=>norm(E[f.ref].lab(x))===norm(v)||(f.ref==='standorte'&&(norm(x.kuerzel)===norm(v)||norm(x.id)===norm(v))));return r?r.id:null}
let IMP=null;
function impPrepare(){const c=$('#impT').value,rows=parseCsv($('#impX').value);if(rows.length<2){$('#impOut').innerHTML='<p class="err">Bitte mindestens eine Überschrift und eine Datenzeile einfügen.</p>';return}
 const map=mapCols(c,rows[0]),recs=[],probs=[];
 rows.slice(1).forEach((r,i)=>{const o={};map.forEach((f,j)=>{if(!f)return;let v=(r[j]??'').trim();if(f.t==='ref'){const id=resolveRef(f,v);if(id===null){probs.push(`Zeile ${i+2}: „${v}“ bei ${f.l} nicht gefunden`);v=''}else v=id}else if(f.t==='num')v=v===''?null:Number(v.replace(',','.'));else if(f.t==='bool')v=/^(ja|j|x|1|true|wahr)$/i.test(v);else if(f.t==='sel'){const k=Object.entries(f.o).find(([k,l])=>norm(k)===norm(v)||norm(l)===norm(v));v=k?k[0]:(f.d||'')}o[f.k]=v});
  E[c].f.forEach(f=>{if(o[f.k]===undefined&&f.d!==undefined)o[f.k]=f.d});const miss=E[c].f.filter(f=>f.req&&!o[f.k]);if(miss.length)probs.push(`Zeile ${i+2}: ${miss.map(f=>f.l).join(', ')} fehlt`);else recs.push(o)});
 IMP={c,recs};const cols=E[c].f.filter(f=>map.includes(f));
 $('#impOut').innerHTML=`<p><b>${recs.length} von ${rows.length-1} Zeilen bereit.</b> Erkannte Spalten: ${cols.map(f=>esc(f.l)).join(', ')||'keine'}${map.some(m=>!m)?`. Ignoriert: ${rows[0].filter((h,j)=>!map[j]).map(esc).join(', ')}`:''}</p>${probs.length?`<details><summary class="err">${probs.length} Hinweise</summary><p class="muted">${probs.slice(0,30).map(esc).join('<br>')}</p></details>`:''}
 <div class="scroll"><table class="pv"><thead><tr>${cols.map(f=>`<th>${esc(f.l)}</th>`).join('')}</tr></thead><tbody>${recs.slice(0,5).map(r=>`<tr>${cols.map(f=>`<td>${cell(c,f,r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${recs.length?`<button class="btn o" data-act="impGo"${canWrite?'':' disabled'}>${recs.length} ${esc(E[c].t)} anlegen</button>`:''}`}
async function impGo(){if(!IMP)return;const{c,recs}=IMP,b=$('[data-act=impGo]');b.disabled=true;let n=0;
 const items=recs.map(r=>[c,c==='touren'&&r.code&&!get('touren',r.code)?String(r.code).trim():uid(c.slice(0,3)+'-'),r]);try{n=await putMany(items,(k)=>b.textContent=`${k} von ${recs.length} angelegt …`)}catch(e){n=e.done||0;toast('Import angehalten nach '+n+' Einträgen: '+dbErr(e))}
 await log(`Import: ${n} ${E[c].t} angelegt`);IMP=null;$('#impOut').innerHTML=`<p class="note i">${n} ${esc(E[c].t)} angelegt.</p>`;$('#impX').value='';renderBody2()}
let busy=false;
async function restore(j,what){if(busy)return;busy=true;const o=()=>$('#rsOut');const todo=[];
 const DEP=['standorte','rollen','kunden','personen','fahrzeuge','touren','objekte','kontrollpunkte'];
 DEP.forEach(c=>(Array.isArray(j[c])?j[c]:[]).forEach(r=>{if(r&&typeof r==='object'&&r.id&&/^[\w.~:@+-]{1,120}$/.test(String(r.id))&&!D[c].has(String(r.id))){const{id,changedAt,changedBy,...data}=r;todo.push([c,String(id),data])}}));
 let n=0,err='';try{n=await putMany(todo,(k)=>{const t=`${k} von ${todo.length} Einträgen angelegt …`;if(o())o().innerHTML=`<p class="muted">${t}</p>`})}catch(e){n=e.done||0;err=dbErr(e)}
 if(!err&&j.stammdaten&&!CFG&&typeof j.stammdaten==='object'){try{await putCfg({...CFG0,...j.stammdaten})}catch(e){}}
 busy=false;if(n)await log(`${what}: ${n} Einträge angelegt`);const msg=err?`${n} von ${todo.length} angelegt. ${err}`:todo.length?`${n} Einträge angelegt.`:'Alles schon vorhanden, nichts angelegt.';renderAll();if(o())o().innerHTML=`<p class="note${err?'':' i'}">${esc(msg)}</p>`;toast(msg)}
function renderBody2(){hdr()}
function tsv(c){const fs=E[c].f.filter(f=>f.t!=='multi');return[fs.map(f=>f.l).join('\t')].concat(rows(c).map(r=>fs.map(f=>{const v=r[f.k];return String(f.t==='ref'?lab(f.ref,v):f.t==='sel'?f.o[v??'']??'':f.t==='bool'?(v?'ja':'nein'):v??'').replace(/[\t\n]/g,' ')}).join('\t'))).join('\n')}
async function copy(txt,what){try{await navigator.clipboard.writeText(txt);toast(what+' kopiert')}catch(e){toast('Kopieren nicht möglich')}}

// ---------- Aktionen ----------
let undo=null;
const A={
 neu(){openDrawer(R.v,null)},
 edit(id){openDrawer(R.v,id)},
 close(){closeDrawer()},
 sort(k){if(R.sortK===k||(!R.sortK&&E[R.v].sort===k))R.sortD*=-1;else{R.sortK=k;R.sortD=1}renderBody()},
 more(){R.limit+=200;renderBody()},
 sortDir(){R.sortD*=-1;renderBody()},
 stF(v){R.st=v;R.limit=200;renderBody()},
 wF(){R.flt=R.flt==='warn'?'':'warn';renderBody()},
 areas(){cur=null;$('#drawer').innerHTML=`<div class="dh"><h2 id="dTitle">Bereiche</h2><button class="x" data-act="close" aria-label="Schließen">✕</button></div><div class="db">${areasHtml()}</div>`;$('#drawer').classList.add('on');$('#veil').classList.add('on')},
 goWarn(c){if(location.hash.slice(1)===c){R.flt='warn';renderAll()}else{PEND='warn';location.hash=c}},
 async save(){const{c,id}=cur,e=E[c],o=readForm(c);const miss=e.f.filter(f=>f.req&&(o[f.k]===''||o[f.k]==null));if(miss.length){$('#err').textContent='Bitte ausfüllen: '+miss.map(f=>f.l).join(', ');return}
  const dup=e.f.find(f=>f.uniq&&all(c).some(r=>r.id!==id&&norm(r[f.k])===norm(o[f.k])));if(dup){$('#err').textContent=`${dup.l} „${o[dup.k]}“ gibt es schon.`;return}
  if(c==='objekte'&&o.tour&&o.pos==null)o.pos=all('objekte').filter(x=>x.tour===o.tour&&x.id!==id).length+1;
  const nid=id||(c==='touren'?String(o.code).trim():uid(c.slice(0,3)+'-')),old=id?get(c,id):null;
  if(old&&e.f.every(f=>canonV(o[f.k])===canonV(old[f.k]))){closeDrawer();toast('Keine Änderung');return}
  if(!id&&get(c,nid)){$('#err').textContent='Diese Kennung gibt es schon.';return}
  try{await put(c,nid,{...(old||{}),...o});await log(`${e.one} „${e.lab(o)}“ ${id?'geändert':'angelegt'}`);closeDrawer();renderBody();toast(`${e.one} gespeichert`)}catch(x){$('#err').textContent='Speichern nicht möglich: '+dbErr(x)}},
 delAsk(){const{c,id}=cur,refs=refsTo(c,id);if(refs.length){const by=[...new Set(refs.map(r=>E[r[0]].t))];$('#delConf').innerHTML=`<div class="note"><b>Löschen nicht möglich.</b> ${refs.length} Einträge verweisen darauf (${esc(by.join(', '))}). Bitte diese zuerst einem anderen Eintrag zuordnen oder löschen.${c==='personen'||c==='fahrzeuge'?' Tipp: Statt zu löschen kannst du den Eintrag auf inaktiv oder gesperrt stellen.':''}<div class="muted" style="margin-top:8px">${refs.slice(0,8).map(([x,rr])=>esc(E[x].one+': '+E[x].lab(rr))).join('<br>')}${refs.length>8?'<br>…':''}</div></div>`;return}$('#delConf').innerHTML=`<div class="note">Wirklich löschen?<div class="bar" style="margin-top:10px"><button class="btn r" data-act="delGo">Ja, löschen</button><button class="btn" data-act="delNo">Nein</button></div></div>`},
 delNo(){$('#delConf').innerHTML=''},
 async delGo(){const{c,id}=cur,r=get(c,id),refs=refsTo(c,id),e=E[c];
  if(refs.length){A.delAsk();return}try{await del(c,id);await log(`${e.one} „${e.lab(r)}“ gelöscht`);undo={c,r,refs};closeDrawer();renderBody();toast(`${e.one} gelöscht`,'Rückgängig','undoDel')}catch(x){$('#err').textContent='Löschen nicht möglich: '+dbErr(x)}},
 async undoDel(){if(!undo)return;const{c,r,refs}=undo;undo=null;await put(c,r.id,r);for(const[x,rr,k]of refs)await put(x,rr.id,{...get(x,rr.id),[k]:r.id});await log(`${E[c].one} „${E[c].lab(r)}“ wiederhergestellt`);renderBody();toast('Wiederhergestellt')},
 async oMove(a){const[oid,d]=a.split('|'),o=get('objekte',oid),os=all('objekte').filter(x=>x.tour===o.tour).sort((a,b)=>(a.pos??999)-(b.pos??999)),i=os.indexOf(o),j=i+Number(d);if(j<0||j>=os.length)return;[os[i],os[j]]=[os[j],os[i]];
  for(let k=0;k<os.length;k++)if(os[k].pos!==k+1)await put('objekte',os[k].id,{...os[k],pos:k+1});refreshTour()},
 async oOut(oid){const o=get('objekte',oid);await put('objekte',oid,{...o,tour:'',pos:null});await log(`Objekt „${o.adresse}“ aus Tour ${lab('touren',cur.id)} genommen`);refreshTour()},
 async oIn(){const oid=$('#oAdd').value;if(!oid)return;const o=get('objekte',oid),n=all('objekte').filter(x=>x.tour===cur.id).length;await put('objekte',oid,{...o,tour:cur.id,pos:n+1});await log(`Objekt „${o.adresse}“ zu Tour ${lab('touren',cur.id)}`);refreshTour()},
 copy(c){copy(tsv(c),E[c].t)},
 copyJson(){const j={exportiert:new Date().toISOString(),stammdaten:cfg()};ORDER.forEach(c=>j[c]=all(c));copy(JSON.stringify(j,null,1),'Alle Daten')},
 impPrev(){impPrepare()},
 async rsGo(){let j;try{j=JSON.parse($('#rsX').value)}catch(e){$('#rsOut').innerHTML='<p class="err">Das ist kein gültiges JSON.</p>';return}await restore(j,'Sicherung')},
 async seed(){const o=$('#rsOut');if(o)o.innerHTML='<p class="muted">Lade Startdaten …</p>';let j;try{const r=await fetch('beispieldaten.json');j=await r.json()}catch(e){if(o)o.innerHTML='<p class="err">Startdaten konnten nicht geladen werden.</p>';return}await restore(j,'Startdaten aus dem Prototyp')},
 impGo(){impGo()},
 async lAdd(k){const el=$('#add_'+k),v=el.value.trim();if(!v)return;const c=structuredClone(cfg());c[k]=[...(c[k]||[]),v];await putCfg(c);await log(`Auswahlliste ${k}: „${v}“ ergänzt`);renderBody()},
 async lDel(a){const[k,i]=a.split('|'),c=structuredClone(cfg()),v=c[k][i];c[k].splice(i,1);await putCfg(c);await log(`Auswahlliste ${k}: „${v}“ entfernt`);renderBody();toast(`„${v}“ entfernt`)},
 async cfgSave(){const c=structuredClone(cfg()),r=parseInt($('#zR').value,10),t=parseInt($('#zT').value,10);if(r>0)c.ziele.reakt=r;if(t>=0)c.ziele.tol=t;c.frist.werktag=$('#fW').value||c.frist.werktag;c.frist.sonntag=$('#fS').value||c.frist.sonntag;c.frist.tagsueber=$('#fT').value.trim()||c.frist.tagsueber;await putCfg(c);await log(`Zielwerte und Fristen geändert: Ankunft ${c.ziele.reakt} Min, Toleranz ${c.ziele.tol} %, Frist ${c.frist.werktag}/${c.frist.sonntag}`);toast('Gespeichert')}
};
function refreshTour(){if(!cur||cur.c!=='touren')return;const h=tourObjHtml(cur.id);const el=[...document.querySelectorAll('#drawer .db > .fld')].pop();if(el)el.outerHTML=h;renderBody()}
function toast(t,lb,act){const e=$('#toast');e.innerHTML=`<span>${esc(t)}</span>`+(lb?`<button class="tact" data-act="${act}">${esc(lb)}</button>`:'');e.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>e.classList.remove('on'),lb?7000:2600)}

document.addEventListener('click',ev=>{const b=ev.target.closest('[data-act]');if(!b)return;if(b.closest('#toast'))$('#toast').classList.remove('on');const a=A[b.dataset.act];if(a){ev.preventDefault();a(b.dataset.arg)}});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape')closeDrawer();if(ev.key==='Enter'&&ev.target.id&&ev.target.id.startsWith('add_'))A.lAdd(ev.target.id.slice(4))});
document.addEventListener('change',async ev=>{if(ev.target.id==='sortSel'){R.sortK=ev.target.value;renderBody();return}const m=ev.target.dataset&&ev.target.dataset.mx;if(m){const[rid,k]=m.split('|'),r=get('rollen',rid),s=new Set(r.rechte||[]);ev.target.checked?s.add(k):s.delete(k);try{await put('rollen',rid,{...r,rechte:[...s]});await log(`Rolle „${r.name}“: ${RECHTE.find(x=>x[0]===k)[1]} ${ev.target.checked?'erlaubt':'entzogen'}`);toast('Recht '+(ev.target.checked?'erteilt':'entzogen'))}catch(e){ev.target.checked=!ev.target.checked;toast('Ändern nicht möglich')}return}
 if(ev.target.id==='impF'){const f=ev.target.files[0];if(!f)return;const buf=await f.arrayBuffer();let t=new TextDecoder('utf-8').decode(buf);if(t.includes(String.fromCharCode(65533)))t=new TextDecoder('windows-1252').decode(buf);$('#impX').value=t;impPrepare()}});
$('#veil').onclick=closeDrawer;

// ---------- Start ----------
{const h=location.hash.slice(1);if(E[h]||VIEWS[h])R.v=h}
A.logout=()=>abmelden();
let rt=null;const soon=()=>{clearTimeout(rt);rt=setTimeout(()=>{const a=document.activeElement;if(cur||a&&a.closest&&a.closest('.addrow,#impX,#rsX,.card input'))hdr();else renderBody()},150)};
async function ladeTabelle(c){const out=[];for(let f=0;;f+=1000){const{data,error}=await sb.from(c).select('*').range(f,f+999);if(error)throw error;out.push(...data);if(data.length<1000)break}D[c]=new Map(out.map(r=>[r.id,fromRow(c,r)]))}
async function ladeAlles(){await Promise.all([...ORDER.map(ladeTabelle),
 (async()=>{const{data,error}=await sb.from('einstellungen').select('*').eq('key','stammdaten').maybeSingle();if(error)throw error;CFG=data?data.value:null})(),
 (async()=>{const{data,error}=await sb.from('protokoll').select('at,text,person_id').order('at',{ascending:false}).limit(200);if(error)throw error;LOG=(data||[]).map(l=>({at:Date.parse(l.at),text:l.text,by:l.person_id||''}))})()])}
(async()=>{
 const p=await anmelden($('#loginRoot'),{titel:'Winterdienst Backoffice'});
 me=p.id;ME=p;
 const{data:ro}=await sb.from('rollen').select('rechte').eq('id',p.rolle).maybeSingle();RIGHTS=new Set((ro&&ro.rechte)||[]);
 $('#loginRoot').innerHTML='';$('#appRoot').hidden=false;
 if(!RIGHTS.has('stammdaten')&&!RIGHTS.has('benutzer')){$('#dock').hidden=true;$('#conn').textContent='Angemeldet als '+p.name;$('#main').innerHTML=`<div class="note">Deine Rolle hat keinen Zugang zum Backoffice.</div><div class="bar"><a class="btn o" style="display:grid;place-items:center;text-decoration:none" href="./">Zur Einsatz-App</a><button class="btn" data-act="logout">Abmelden</button></div>`;return}
 try{await ladeAlles()}catch(e){$('#main').innerHTML=`<div class="note">Daten konnten nicht geladen werden: ${esc(dbErr(e))}</div><button class="btn o" onclick="location.reload()">Erneut versuchen</button>`;return}
 mode='db';$('#dock').hidden=false;$('#conn').textContent='Angemeldet als '+p.name+' · verbinde live …';renderAll();
 const ch=sb.channel('bo-live');
 ORDER.forEach(c=>ch.on('postgres_changes',{event:'*',schema:'public',table:c},pl=>{if(pl.eventType==='DELETE')D[c].delete(pl.old.id);else D[c].set(pl.new.id,fromRow(c,pl.new));soon()}));
 ch.on('postgres_changes',{event:'*',schema:'public',table:'einstellungen'},pl=>{if(pl.new&&pl.new.key==='stammdaten'){CFG=pl.new.value;soon()}});
 ch.on('postgres_changes',{event:'INSERT',schema:'public',table:'protokoll'},pl=>{const i=LOG.findIndex(l=>l.text===pl.new.text&&Date.now()-l.at<60000&&!l.id);if(i>=0)LOG.splice(i,1);LOG.unshift({id:pl.new.id,at:Date.parse(pl.new.at),text:pl.new.text,by:pl.new.person_id||''});if(R.v==='start'||R.v==='protokoll')soon()});
 ch.subscribe(s=>{$('#conn').textContent='Angemeldet als '+p.name+(s==='SUBSCRIBED'?' · Änderungen sind sofort für alle sichtbar':s==='CHANNEL_ERROR'||s==='TIMED_OUT'||s==='CLOSED'?' · Live-Verbindung unterbrochen, bitte Seite neu laden':'')});
 document.addEventListener('visibilitychange',async()=>{if(document.visibilityState==='visible'){try{await ladeAlles();soon()}catch(e){}}});
})();
}
