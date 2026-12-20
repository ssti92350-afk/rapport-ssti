/* ===== Tests dynamométriques ↔ GMAO =====
   Branche l'application dynamo.html sur la GMAO (base Supabase de weld-loaner-ledger), avec la session GMAO du membre :
   - clients de la GMAO (table clients) et machines connues (machines_connues()) ;
   - appareils de mesure de la GMAO (appareils_mesure_tests()) : dynamomètre, thermocouple, capteur de pression, tachymètre ;
   - case facultative « Relier à un rapport d'intervention » : rapports de la machine (même n° de série) et reprise de leurs
     appareils de mesure (donnees.eqSel), le dynamomètre choisi est gardé ;
   - enregistrement du dossier dans la table tests_dynamometriques (migration 0090 de la GMAO, n° TD-AAAA-NNN) :
     brouillon → en attente de signature (visible depuis tout PC / Mac connecté) → validé par une personne habilitée (verrouillé).
   Dans la GMAO (cadre /ssti) la session est fournie par la GMAO ; ouvert seul, connexion avec ses identifiants GMAO
   (même session que le formulaire de rapport, même site). Sans réseau ni connexion, l'application marche comme avant
   (fichier, dossier partagé Drive). */
(()=>{
const GMC={url:'https://ocvmabxnmvbrvqpouqae.supabase.co',key:'sb_publishable_xnPZV1U4PFySdG9W1kqm-A_JYFRgiZ2'};
const GMAO_APP='https://weld-loaner-ledger.lovable.app';
const IN_FRAME=window.parent!==window;
const okOrigin=o=>/^https:\/\/([a-z0-9-]+\.)*(lovable\.app|lovableproject\.com)$/.test(o);
const LS=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k));if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}};
const H=t=>({apikey:GMC.key,Authorization:'Bearer '+(t||GMC.key),'Content-Type':'application/json'});
const STATUT={brouillon:'brouillon',attente:'attente_signature',valide:'valide'};
const DE_STATUT={brouillon:'brouillon',attente_signature:'attente',valide:'valide'};
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').replace(/\bSAINTE\b/g,'STE').replace(/\bSAINT\b/g,'ST').replace(/\bCENTRE HOSPITALIER UNIVERSITAIRE\b/g,'CHU').replace(/\bCENTRE HOSPITALIER\b/g,'CH').trim();
const sn=s=>String(s||'').replace(/\s+/g,'').toUpperCase();
const isoVersFr=d=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(d||'');return m?`${m[3]}/${m[2]}/${m[1]}`:(d||'')};
const frVersIso=d=>{const m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(d||'').trim());return m?`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:null};
const fin=v=>Number.isFinite(v)?Math.round(v*100)/100:null;

/* ---------- Session (partagée avec le formulaire de rapport, même site) ---------- */
let SESS=IN_FRAME?null:LS('ssti_gmao_sess'),frameWait=null,lastErr='',busy=false;
if(IN_FRAME){addEventListener('message',e=>{if(!okOrigin(e.origin)||e.source!==window.parent)return;const d=e.data;if(!d||d.type!=='gmao-session')return;
  SESS=d.access_token?{access_token:d.access_token,expires_at:d.expires_at,email:d.email,frame:true}:null;if(frameWait){frameWait();frameWait=null}})}
function askParent(){return new Promise(ok=>{frameWait=ok;try{window.parent.postMessage({type:'ssti-need-session'},'*')}catch(e){}setTimeout(()=>{if(frameWait){frameWait=null;ok()}},4000)})}
async function token(){
  if(SESS&&SESS.expires_at&&SESS.expires_at*1000-Date.now()>90000)return SESS.access_token;
  if(IN_FRAME){await askParent();return SESS&&SESS.access_token}
  if(!SESS||!SESS.refresh_token)return null;
  const r=await fetch(GMC.url+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:H(),body:JSON.stringify({refresh_token:SESS.refresh_token})}).catch(()=>null);
  if(!r)return null;
  if(!r.ok){if(r.status===400||r.status===401){SESS=null;LS('ssti_gmao_sess',null);lastErr='Connexion à la GMAO expirée : reconnectez-vous.'}return null}
  const j=await r.json();SESS={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:j.expires_at,email:(j.user&&j.user.email)||SESS.email};LS('ssti_gmao_sess',SESS);return SESS.access_token;
}
async function login(email,pw){
  const r=await fetch(GMC.url+'/auth/v1/token?grant_type=password',{method:'POST',headers:H(),body:JSON.stringify({email:email.trim().toLowerCase(),password:pw})});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(r.status===400?'Adresse e-mail ou mot de passe incorrect':'Connexion impossible ('+r.status+')');
  SESS={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:j.expires_at,email:(j.user&&j.user.email)||email};LS('ssti_gmao_sess',SESS);
}
function logout(){if(IN_FRAME)return;SESS=null;LS('ssti_gmao_sess',null);GM.ready=false;GM.canSign=null;renderSide()}
async function api(path,opt={}){const t=await token();if(!t)throw new Error('Connectez-vous à la GMAO.');
  const r=await fetch(GMC.url+'/rest/v1/'+path,{...opt,headers:{...H(t),...(opt.headers||{})}});
  if(!r.ok){const j=await r.json().catch(()=>({}));const e=new Error(j.message||('Erreur GMAO '+r.status));e.code=j.code;e.status=r.status;throw e}
  return r.status===204?null:r.json().catch(()=>null);
}
const rpc=(f,body={})=>api('rpc/'+f,{method:'POST',body:JSON.stringify(body)});

/* ---------- Données de la GMAO (gardées sur l'appareil pour marcher sans réseau) ---------- */
const CACHE='dyn.gmao.cache.v1';
const GM={ready:false,canSign:null,clients:[],machines:[],park:[],rapports:{},...(LS(CACHE)||{})};GM.rapports={};GM.ready=false;
const CAT=d=>/dynamom|force|peel|pelage/i.test(d)?'force':/thermo|couple|temp|t°/i.test(d)?'temp':/pression|press|capteur/i.test(d)?'press':/tachy|vitesse|speed/i.test(d)?'speed':null;
async function chargerGmao(){
  const t=await token();if(!t){renderSide();return}
  const [cl,ma,pk,sg]=await Promise.allSettled([
    api('clients?select=organisation,adresse,code_postal,ville&order=organisation.asc&limit=5000'),
    rpc('machines_connues'),rpc('appareils_mesure_tests'),rpc('peut_signer_tests_dynamo')]);
  if(cl.status==='fulfilled'&&Array.isArray(cl.value))GM.clients=cl.value.filter(c=>c&&String(c.organisation||'').trim());
  if(ma.status==='fulfilled'&&Array.isArray(ma.value))GM.machines=ma.value.filter(m=>m&&!m.pret&&(m.modele||m.numero_serie));
  if(pk.status==='fulfilled'&&Array.isArray(pk.value))GM.park=pk.value;
  GM.canSign=sg.status==='fulfilled'?sg.value===true:null;
  GM.migration=pk.status==='fulfilled'||sg.status==='fulfilled';
  GM.ready=true;LS(CACHE,{clients:GM.clients,machines:GM.machines,park:GM.park,at:Date.now()});
  fusionner();render();
}
/* Clients et appareils de la GMAO ajoutés aux listes de l'application (les saisies locales restent). */
function fusionner(){
  const vus=new Set(S.clients.map(c=>norm(c.nom)));
  GM.clients.forEach(c=>{const k=norm(c.organisation);if(vus.has(k))return;vus.add(k);
    S.clients.push({nom:String(c.organisation).trim(),adresse:[c.adresse,[c.code_postal,c.ville].filter(Boolean).join(' ')].filter(Boolean).join('\n'),code:'',gmao:true})});
  S.clients.sort((a,b)=>a.nom.localeCompare(b.nom,'fr'));
  GM.park.forEach(e=>{const k=CAT(e.designation||'');if(!k||!e.serial_number)return;S.park[k]=S.park[k]||[];
    const x={name:e.designation||'',serial:String(e.serial_number).trim(),cal:isoVersFr(e.expires_on),cert:e.certificate_number||'',gmao:e.id};
    const i=S.park[k].findIndex(y=>sn(y.serial)===sn(x.serial));if(i<0)S.park[k].push(x);else S.park[k][i]={...S.park[k][i],...x}});
  saveSettings();
}
function machinesDuClient(){const c=norm(D.client);
  const l=c?GM.machines.filter(m=>{const o=norm(m.organisation);return o&&(o===c||(c.length>=4&&(o.includes(c)||c.includes(o))))}):[];
  return l.length?l:GM.machines;}

/* Rapports d'intervention de la machine (même n° de série) pour la case « Relier à un rapport d'intervention ». */
function eqDepuisRapport(eqSel){const eq={};(Array.isArray(eqSel)?eqSel:[]).forEach(x=>{const k=CAT(x.n||'');if(k&&x.s&&!eq[k])eq[k]={name:x.n||'',serial:String(x.s).trim(),cal:isoVersFr(x.e),cert:x.c||''}});return eq}
const enCours=new Set();
async function rapportsMachine(serie){const k=sn(serie);if(!k||GM.rapports[k]||enCours.has(k)||!SESS&&!IN_FRAME)return;enCours.add(k);
  try{const motif=encodeURIComponent(String(serie).trim().replace(/[*,()]/g,''));
    const rows=await api(`rapports_intervention?select=id,numero,provisoire,date_intervention,defSig:donnees->f->>defSig,kind:donnees->>kind,eqSel:donnees->eqSel&numero_serie=ilike.${motif}&order=date_intervention.desc.nullslast&limit=20`);
    GM.rapports[k]=(rows||[]).filter(r=>r.numero&&r.kind!=='pret').map(r=>({ref:r.numero,rid:r.id,
      type:/CURATIF/i.test(r.defSig||'')?'curatif':'préventif',date:isoVersFr(r.date_intervention),url:'',eq:eqDepuisRapport(r.eqSel),gmao:true}));
    if(tab==='param'&&G()&&sn(G().serie)===k)renderMain();
  }catch(e){GM.rapports[k]=[]}finally{enCours.delete(k)}}

/* ---------- Enregistrement du dossier dans la GMAO ---------- */
function ligne(){
  const groupes=D.groups||[];
  // Une entrée par machine (n° de série, sinon modèle) : ses échantillons A, B, C… avant / après stérilisation.
  const parMachine=new Map();
  groupes.forEach(g=>{const r=groupResults(g);const f=r.done.length?r.done.reduce((s,x)=>s+(x.mean||0),0)/r.done.length:NaN;
    const cle=sn(g.serie)||('M:'+norm(g.appareil));
    let m=parMachine.get(cle);
    if(!m){m={modele:g.appareil||'',numero_serie:g.serie||'',type:g.type,rapport_id:null,rapport_numero:null,facturer:false,date:null,echantillons:[],_avant:0,_apres:0};parMachine.set(cle,m)}
    if(g.interLinked&&g.interRef&&!m.rapport_numero){m.rapport_numero=g.interRef;m.rapport_id=g.interRid||null}
    if(g.forfait!==false){m.facturer=true;(g.sterilise?m._apres++:m._avant++)}
    const d=frVersIso(g.date);if(d&&(!m.date||d<m.date))m.date=d;
    m.echantillons.push({echantillon:g.echantillon||'',sterilise:!!g.sterilise,materiau:g.materiau||'',complet:!!r.complete,conforme:r.complete?!!r.ok:null,largeur_mm:fin(r.meanW),force_moy:fin(f),bandelettes:r.done.length});
  });
  // Un test dynamométrique facturé (90 € HT) = 3 échantillons : une série avant stérilisation, une autre après.
  const machines=[...parMachine.values()].map(({_avant,_apres,...m})=>{const e=m.echantillons;
    return {...m,forfaits:Math.ceil(_avant/3)+Math.ceil(_apres/3),complet:e.length>0&&e.every(x=>x.complet),conforme:e.every(x=>x.complet)?e.every(x=>x.conforme):null}});
  const dyn=groupes.map(g=>g.eq&&g.eq.force).find(x=>x&&x.serial)||null;
  const dates=machines.map(m=>m.date).filter(Boolean).sort();
  const donnees={...D};delete donnees.gmao;
  return {client:D.client||'',date_test:dates[0]||null,statut:STATUT[D.status]||'brouillon',machines,
    dynamometre:dyn?{designation:dyn.name||'',serie:dyn.serial,echeance:dyn.cal||'',certificat:dyn.cert||''}:null,
    prepare_par:D.preparedBy||null,valide_par:D.status==='valide'?(D.sign&&D.sign.name)||null:null,donnees};
}
async function enregistrer(){
  if(busy)return false;busy=true;lastErr='';renderSide();
  try{const body=ligne();let rows;
    if(D.gmao&&D.gmao.id){rows=await api('tests_dynamometriques?id=eq.'+D.gmao.id+'&select=id,numero,updated_at',{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify(body)});}
    if(!rows||!rows.length){rows=await api('tests_dynamometriques?select=id,numero,updated_at',{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify(body)});}
    const r=rows&&rows[0];if(!r)throw new Error('Réponse vide de la GMAO');
    D.gmao={id:r.id,numero:r.numero,maj:r.updated_at,statut:D.status};saveLocal();return true;
  }catch(e){lastErr=e.code==='42P01'||e.code==='PGRST205'?'La GMAO n\'a pas encore la mise à jour « 0090 tests dynamométriques ».':e.message;return Object.assign(new Error(lastErr),{code:e.code})}
  finally{busy=false;renderSide()}
}
async function ouvrirTest(id,{demander=true}={}){
  const rows=await api('tests_dynamometriques?id=eq.'+encodeURIComponent(id)+'&select=id,numero,statut,donnees,updated_at');
  const r=rows&&rows[0];if(!r)throw new Error('Test introuvable dans la GMAO (ou accès refusé).');
  if(demander&&!confirmLeave())return false;
  const d=r.donnees&&r.donnees.groups?r.donnees:newDossier();
  D=d;D.id=D.id||uid();D.history=D.history||[];D.status=DE_STATUT[r.statut]||'brouillon';if(D.status!=='valide')D.sign=null;
  D.gmao={id:r.id,numero:r.numero,maj:r.updated_at,statut:D.status};
  selId=D.groups[0]?.id||null;tab=D.status==='brouillon'?'param':'rep';saveLocal();render();return true;
}


/* ---------- PDF du test validé rangé dans le Drive (par la GMAO) ----------
   Rapport réglementaire puis rapport visuel de chaque soudeuse, dessinés tels qu'à l'écran (mentions inchangées),
   une page A4 chacun, envoyés à la GMAO qui les range dans « Tests dynamométriques » du Drive (une copie par test, remplacée
   si le test est revalidé). Sans réseau, le PDF attend sur ce poste et repart au retour de la connexion. */
const FILE_DRIVE='dyn.drive.queue.v1';
const fileDrive=()=>LS(FILE_DRIVE)||{};
function chargerPdfLib(){return window.PDFLib?Promise.resolve(window.PDFLib):new Promise((ok,ko)=>{const sc=document.createElement('script');sc.src='pdf-lib.min.js';sc.onload=()=>ok(window.PDFLib);sc.onerror=()=>ko(new Error('Générateur PDF indisponible (pdf-lib)'));document.head.appendChild(sc)})}
const styleTexte=()=>[...document.querySelectorAll('style')].map(x=>x.textContent).join('\n');
async function pageImage(html){
  const box=document.createElement('div');box.style.cssText='position:fixed;left:-10000px;top:0;width:794px;background:#fff';box.innerHTML=html;document.body.append(box);
  try{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const w=794,h=Math.max(1123,Math.ceil(box.scrollHeight));
    const ser=new XMLSerializer(),xhtml=[...box.childNodes].map(n=>ser.serializeToString(n)).join('');
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${w}px;background:#fff"><style>${styleTexte().replace(/[<>&]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;'}[c]))}</style>${xhtml}</div></foreignObject></svg>`;
    const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await img.decode();
    const k=2,c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.scale(k,k);x.drawImage(img,0,0);
    const b=await new Promise(ok=>c.toBlob(ok,'image/jpeg',0.85));return {bytes:new Uint8Array(await b.arrayBuffer()),w,h};
  }finally{box.remove()}
}
async function pdfDuTest(){
  const {PDFDocument}=await chargerPdfLib();const pdf=await PDFDocument.create();
  pdf.setTitle(`${(D.gmao&&D.gmao.numero)||'Test dynamométrique'} ${D.client||''}`.trim());pdf.setProducer('SSTI tests dynamométriques');
  const pages=[...D.groups.map(g=>reportHTML(g)),...D.groups.map(g=>visualHTML(g))];
  for(const html of pages){const im=await pageImage(html);const jpg=await pdf.embedJpg(im.bytes);
    const A4W=595.28,A4H=841.89,m=14,sc=Math.min((A4W-2*m)/im.w,(A4H-2*m)/im.h);const pw=im.w*sc,ph=im.h*sc;
    const pg=pdf.addPage([A4W,A4H]);pg.drawImage(jpg,{x:(A4W-pw)/2,y:A4H-m-ph,width:pw,height:ph})}
  return pdf.save();
}
const enBase64=bytes=>new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=()=>ko(r.error);r.readAsDataURL(new Blob([bytes],{type:'application/pdf'}))});
async function envoyerDrive(item){const t=await token();if(!t)throw new Error('Connexion GMAO requise pour ranger le PDF dans le Drive.');
  const r=await fetch(GMAO_APP+'/api/public/test-dynamo-drive',{method:'POST',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify(item)});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||('Rangement Drive refusé ('+r.status+')'));return j}
let driveBusy=false;
async function viderFileDrive(){if(driveBusy||!navigator.onLine||(!SESS&&!IN_FRAME))return;const q=fileDrive();const ids=Object.keys(q);if(!ids.length)return;driveBusy=true;
  try{for(const id of ids){try{await envoyerDrive(q[id]);const n=fileDrive();delete n[id];LS(FILE_DRIVE,n)}catch(e){lastErr='Drive : '+e.message}}}finally{driveBusy=false;renderSide()}}
async function rangerDansDrive(){
  if(!D.gmao||!D.gmao.id||D.status!=='valide')return;
  try{const pdf=await pdfDuTest();const q=fileDrive();q[D.gmao.id]={id:D.gmao.id,updatedAt:D.gmao.maj,pdfBase64:await enBase64(pdf)};LS(FILE_DRIVE,q);
    await viderFileDrive();return !fileDrive()[D.gmao.id];
  }catch(e){lastErr='PDF pour le Drive : '+e.message;renderSide();return false}
}
addEventListener('online',()=>viderFileDrive());

/* ---------- Branchements dans l'application ---------- */
// Garde locale sans envoi (évite une boucle avec l'envoi automatique).
const saveStateOrig=saveState;const saveLocal=()=>saveStateOrig();
let minuteur=null;
saveState=function(){saveStateOrig();
  // Dossier déjà dans la GMAO : chaque modification y part quelques secondes plus tard (reprise sur un autre poste).
  if(!D.gmao||!D.gmao.id||(!SESS&&!IN_FRAME))return;
  clearTimeout(minuteur);minuteur=setTimeout(async()=>{
    if(!D.gmao||!D.gmao.id||(D.status==='valide'&&D.gmao.statut==='valide'))return; // test validé : rien à renvoyer (verrouillé par la GMAO)
    const avant=D.gmao.statut;const ok=await enregistrer();
    if(ok!==true&&ok&&ok.code==='42501'){alert(ok.message);try{await ouvrirTest(D.gmao.id,{demander:false})}catch(e){}}
    else if(ok===true&&avant!==D.status)render()},2500)};

// Clients : liste de la GMAO ; machines du client et n° de série proposés.
const viewParamOrig=viewParam;
viewParam=function(g){let h=viewParamOrig(g);
  const ms=machinesDuClient();
  if(ms.length)h+=`<datalist id="gmSerie">${ms.filter(m=>m.numero_serie).map(m=>`<option value="${esc(m.numero_serie)}">${esc([m.modele,m.organisation].filter(Boolean).join(' · '))}</option>`).join('')}</datalist>
    <datalist id="gmModele">${[...new Set(ms.map(m=>m.modele).filter(Boolean))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`;
  if(g.interLinked&&g.serie)rapportsMachine(g.serie);
  return h};
const bindParamOrig=bindParam;
bindParam=function(g){bindParamOrig(g);
  const s=document.querySelector('#tabBody [data-k="serie"]'),a=document.querySelector('#tabBody [data-k="appareil"]');
  if(s&&document.getElementById('gmSerie'))s.setAttribute('list','gmSerie');
  if(a&&document.getElementById('gmModele'))a.setAttribute('list','gmModele');
  if(s)s.addEventListener('change',()=>{const m=GM.machines.find(x=>sn(x.numero_serie)===sn(s.value));if(!m)return;
    if(!g.appareil&&m.modele){g.appareil=m.modele}
    const M=String(g.appareil||'').toUpperCase().replace(/\s+/g,'');if(/^HM\d+AS/.test(M))g.type='impulsion';else if(/^HM\d+D|D$|DCV$|^(HD|HPL|ECOPA)/.test(M))g.type='defilement';
    saveState();renderSide();renderMain()});
  const ir=document.querySelector('#tabBody [data-k="interRef"]');
  if(ir){const fixe=()=>{const h=interChoices(g).find(x=>x.ref===ir.value);g.interRid=h&&h.rid?h.rid:'';saveState()};ir.addEventListener('input',fixe);ir.addEventListener('change',fixe);
    const card=ir.closest('.card');if(card&&!card.querySelector('.gm-note')){const p=document.createElement('p');p.className='small muted gm-note';p.style.margin='8px 0 0';
      const l=GM.rapports[sn(g.serie)];
      p.textContent=!SESS&&!IN_FRAME?'Connectez-vous à la GMAO (encadré à gauche) pour choisir parmi les rapports d\'intervention de cette machine.':
        !g.serie?'Saisissez le n° de série : les rapports d\'intervention de la machine dans la GMAO seront proposés.':
        !l?'Recherche des rapports d\'intervention de cette machine dans la GMAO…':
        l.length?l.length+' rapport(s) d\'intervention de cette machine dans la GMAO : en choisir un reprend ses appareils de mesure (le dynamomètre choisi est gardé).':
        'Aucun rapport d\'intervention de cette machine dans la GMAO : le n° peut être saisi à la main.';
      card.insertBefore(p,card.querySelector('label.chk:last-of-type'))}}
  if(s)s.addEventListener('change',()=>{if(g.interLinked)rapportsMachine(s.value)});
};
const interChoicesOrig=interChoices;
interChoices=function(g){const l=interChoicesOrig(g);const gm=GM.rapports[sn(g.serie)]||[];
  gm.forEach(x=>{const i=l.findIndex(y=>y.ref===x.ref);if(i<0)l.unshift(x);else l[i]={...l[i],...x}});return l};

// Test enregistré dans la GMAO : pas de copie dans le dossier partagé (Drive), sauf repli demandé.
let versDrive=false;const writeSharedOrig=writeShared;
writeShared=function(...a){if(D.gmao&&D.gmao.id&&(SESS||IN_FRAME)&&!versDrive)return Promise.resolve(false);return writeSharedOrig(...a)};

// Mise en attente de signature : dans la GMAO (sinon dossier partagé / fichier, comme avant).
const putPendingOrig=putPending;
putPending=async function(){
  if(!SESS&&!IN_FRAME)return putPendingOrig();
  if(!D.groups.some(g=>g.tests.some(Boolean))&&!confirm('Aucun test enregistré. Mettre quand même en attente ?'))return;
  const who=prompt('Rapport préparé par :',S.userName||D.groups[0]?.verificateur||'');if(who===null)return;
  S.userName=who;saveSettings();const avant={status:D.status,preparedBy:D.preparedBy};
  D.status='attente';D.preparedBy=who;D.history.push({act:'mis en attente de signature (GMAO)',by:who,at:new Date().toLocaleString('fr-FR')});saveLocal();
  const ok=await enregistrer();
  if(ok===true){alert(`Test ${D.gmao.numero} en attente de signature dans la GMAO. Une personne habilitée peut l'ouvrir depuis n'importe quel poste (« Tests en attente de signature », ou menu « Tests dynamométriques » de la GMAO).`);render();return}
  if(confirm('Enregistrement dans la GMAO impossible : '+ok.message+'\n\nDéposer plutôt le dossier sur le Drive partagé ?')){D.status=avant.status;D.preparedBy=avant.preparedBy;D.history.pop();saveLocal();versDrive=true;try{return await putPendingOrig()}finally{versDrive=false}}
  render();
};

// Signature : réservée aux personnes habilitées (contrôlée aussi par la GMAO), puis enregistrée dans la GMAO.
const openSignOrig=openSign;
openSign=function(){
  if((SESS||IN_FRAME)&&GM.canSign===false){alert('Votre compte GMAO n\'est pas habilité à signer les tests dynamométriques. Mettez le test en attente de signature : une personne habilitée le signera.');return}
  openSignOrig();
  const b=document.getElementById('signOk'),h=b.onclick;
  b.onclick=async()=>{const avant=D.status;await h();
    if(D.status!=='valide'||avant==='valide'||(!SESS&&!IN_FRAME))return;
    if(GM.ready&&!GM.migration)return;
    const ok=await enregistrer();
    if(ok===true){const drv=await rangerDansDrive();alert(`Test ${D.gmao.numero} validé et signé dans la GMAO.`+(drv?' Le PDF est rangé dans le Drive (« Tests dynamométriques »).':' Le PDF sera rangé dans le Drive dès que possible (encadré GMAO).'));return}
    alert('La GMAO a refusé la validation : '+ok.message+'\nLe test revient à son état précédent.');
    D.status=avant;D.sign=null;D.history.push({act:'validation refusée par la GMAO',by:S.userName,at:new Date().toLocaleString('fr-FR')});saveLocal();render()};
};

// Liste des tests en attente : ceux de la GMAO (sinon le dossier partagé, comme avant).
const openPendingOrig=openPendingList;
openPendingList=async function(){
  if(!SESS&&!IN_FRAME)return openPendingOrig();
  const body=document.getElementById('pendBody'),dlg=document.getElementById('dlgPend');
  body.innerHTML='<p class="muted">Lecture des tests en attente dans la GMAO…</p>';if(!dlg.open)dlg.showModal();
  let rows=[],err='';
  try{rows=await api('tests_dynamometriques?select=id,numero,client,machines,prepare_par,updated_at&statut=eq.attente_signature&order=updated_at.desc&limit=200')||[]}catch(e){err=e.code==='42P01'||e.code==='PGRST205'?'La GMAO n\'a pas encore la mise à jour « 0090 tests dynamométriques ».':e.message}
  body.innerHTML=`${err?`<div class="note">${esc(err)}</div>`:''}
   <p class="small muted">${GM.canSign?'Vous êtes habilité à vérifier, signer et valider ces tests.':'Seule une personne habilitée (droit « Signer les tests dynamométriques » dans la GMAO) peut les signer.'}</p>
   ${rows.length?`<table class="t"><tr><th>N°</th><th>Client</th><th>Soudeuses</th><th>Préparé par</th><th>Mis à jour</th><th></th></tr>${rows.map((r,i)=>`<tr><td>${esc(r.numero||'')}</td><td>${esc(r.client)}</td><td>${(r.machines||[]).map(m=>esc([m.modele,m.numero_serie&&'SN '+m.numero_serie].filter(Boolean).join(' '))).join('<br>')}</td><td>${esc(r.prepare_par||'')}</td><td>${esc(new Date(r.updated_at).toLocaleString('fr-FR'))}</td><td><button class="primary small" data-gop="${i}">Ouvrir pour vérifier</button></td></tr>`).join('')}</table>`:err?'':'<p>Aucun test en attente de signature.</p>'}
   <div class="row" style="margin-top:12px"><button id="gmDrive">Dossier partagé (Drive)…</button><button id="opFile2">Ouvrir un fichier…</button></div>`;
  body.querySelectorAll('[data-gop]').forEach(b=>b.onclick=async()=>{try{if(await ouvrirTest(rows[+b.dataset.gop].id))dlg.close()}catch(e){alert(e.message)}});
  body.querySelector('#gmDrive').onclick=()=>openPendingOrig();
  body.querySelector('#opFile2').onclick=()=>{dlg.close();document.getElementById('fileOpen').click()};
};

// Encadré GMAO dans la colonne de gauche.
const renderSideOrig=renderSide;
renderSide=function(){renderSideOrig();
  const el=document.getElementById('side');const box=document.createElement('div');box.className='card';box.style.padding='12px';
  const co=!!(SESS||IN_FRAME);
  box.innerHTML=co?`<div class="row" style="justify-content:space-between;margin-bottom:6px"><b>☁ GMAO</b>${D.gmao&&D.gmao.numero?`<span class="badge">${esc(D.gmao.numero)}</span>`:''}</div>
     <div class="small muted">${IN_FRAME?'Session de la GMAO':'Connecté : '+esc(SESS.email||'')}${GM.ready?` · ${GM.clients.length} clients, ${GM.park.length} appareils de mesure`:' · chargement…'}${GM.canSign?' · habilité à signer':''}</div>
     ${lastErr?`<div class="small" style="color:var(--ko);margin-top:6px">${esc(lastErr)}</div>`:''}
     ${Object.keys(fileDrive()).length?`<div class="small" style="margin-top:6px">${Object.keys(fileDrive()).length} PDF en attente de rangement dans le Drive <button id="gmDrv" class="small">Réessayer</button></div>`:''}${D.status==='valide'&&D.gmao&&D.gmao.id?'<button id="gmDrvRe" class="small" style="margin-top:6px">Ranger le PDF dans le Drive</button>':''}
     <div class="stack" style="gap:6px;margin-top:8px">${D.status!=='valide'?`<button id="gmSave" ${busy?'disabled':''}>${busy?'Enregistrement…':D.gmao&&D.gmao.id?'Enregistré dans la GMAO ✓ (mise à jour auto)':'Enregistrer dans la GMAO'}</button>`:''}
     ${!IN_FRAME?'<button id="gmOut" class="small">Se déconnecter</button>':''}</div>`
   :`<b>☁ GMAO</b><p class="small muted" style="margin:4px 0 8px">Connectez-vous avec vos identifiants GMAO : clients, machines, appareils de mesure, rapports d'intervention et signature partagée.</p>
     <div class="stack" style="gap:6px"><input id="gmMail" type="email" placeholder="E-mail GMAO" autocomplete="username"><input id="gmPw" type="password" placeholder="Mot de passe" autocomplete="current-password">
     <button id="gmIn" class="primary">Se connecter</button>${lastErr?`<div class="small" style="color:var(--ko)">${esc(lastErr)}</div>`:''}</div>`;
  el.prepend(box);
  const wl=el.querySelector('#wfList');if(wl&&co)wl.textContent='Tests en attente de signature…';
  const sv=box.querySelector('#gmSave');if(sv)sv.onclick=async()=>{const ok=await enregistrer();if(ok!==true)alert('Enregistrement dans la GMAO impossible : '+ok.message)};
  const dr=box.querySelector('#gmDrv');if(dr)dr.onclick=()=>{lastErr='';viderFileDrive()};
  const dre=box.querySelector('#gmDrvRe');if(dre)dre.onclick=async()=>{dre.disabled=true;dre.textContent='Préparation du PDF…';const ok=await rangerDansDrive();alert(ok?'PDF rangé dans le Drive (« Tests dynamométriques »).':'PDF pas encore rangé : '+(lastErr||'réessayez plus tard'));renderSide()};
  const lo=box.querySelector('#gmOut');if(lo)lo.onclick=()=>{if(confirm('Se déconnecter de la GMAO sur ce poste ?'))logout()};
  const li=box.querySelector('#gmIn');if(li)li.onclick=async()=>{li.disabled=true;try{await login(box.querySelector('#gmMail').value,box.querySelector('#gmPw').value);lastErr='';await chargerGmao()}catch(e){lastErr=e.message;renderSide()}};
};

/* ---------- Démarrage ---------- */
if(GM.clients.length||GM.park.length)fusionner();
render();
(async()=>{await chargerGmao().catch(()=>{});viderFileDrive();
  const id=new URLSearchParams(location.search).get('test');
  if(id&&/^[0-9a-f-]{36}$/i.test(id)&&(!D.gmao||D.gmao.id!==id)){try{await ouvrirTest(id)}catch(e){alert(e.message)}}
})();
})();
