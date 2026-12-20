/* ===== Tests dynamométriques : échantillons A, B, C… avant / après stérilisation =====
   Une ligne « Soudeuses / échantillons » = un échantillon d'une machine (5 bandelettes = courbes 1 à 5),
   avant stérilisation ou après stérilisation (case « Matériau stérilisé »).
   Un test dynamométrique (un forfait, 90 € HT) = 3 échantillons A, B, C ; avant et après stérilisation = deux tests.
   « ＋ Échantillon suivant » reprend toute la saisie de l'échantillon affiché (machine, réglages, matériau, appareils de mesure,
   rapport d'intervention lié) avec la lettre suivante ; « ＋ Après stérilisation » fait de même pour la série après stérilisation.
   Le rapport réglementaire n'est pas modifié ; la lettre et l'état apparaissent dans la liste, les titres et le rapport visuel. */
(()=>{
const LETTRES='ABCDEFGHIJ';
const meme=(a,b)=>String(a.serie||'').trim().toUpperCase()===String(b.serie||'').trim().toUpperCase()&&String(a.appareil||'').trim().toUpperCase()===String(b.appareil||'').trim().toUpperCase();
const etat=g=>g.sterilise?'après stérilisation':'avant stérilisation';
const libelle=g=>[g.echantillon?'Éch. '+g.echantillon:'',etat(g)].filter(Boolean).join(' · ');
window.libelleEchantillon=libelle;

/** Lettre suivante pour cette machine et cet état (A si aucun échantillon). */
function lettreSuivante(ref,sterilise){
  const pris=new Set(D.groups.filter(g=>meme(g,ref)&&!!g.sterilise===!!sterilise).map(g=>g.echantillon).filter(Boolean));
  return [...LETTRES].find(l=>!pris.has(l))||'';
}
function copie(ref,sterilise){
  const g=structuredClone(ref);g.id=uid();g.tests=g.tests.map(()=>null);g.largManuelle='';g.note='';
  g.fibres=0;g.irreg=0;g.dommages=0;g.sterilise=!!sterilise;g.echantillon=lettreSuivante(ref,sterilise);g.date=today();
  return g;
}
function ajouter(sterilise){
  if(locked())return alert('Dossier validé : rouvrez-le pour le modifier.');
  const ref=G();if(!ref)return;
  const g=copie(ref,sterilise);const i=D.groups.indexOf(ref);
  // Rangé après le dernier échantillon de la même machine.
  let pos=i;D.groups.forEach((x,k)=>{if(meme(x,ref))pos=k});
  D.groups.splice(pos+1,0,g);selId=g.id;tab='param';activeSlot=0;saveState();render();
}

const newGroupOrig=newGroup;
newGroup=function(){const g=newGroupOrig();g.echantillon='A';return g};

const groupTitleOrig=groupTitle;
groupTitle=function(g,i){const t=groupTitleOrig(g,i);return g.echantillon||g.sterilise?t+' · '+libelle(g):t};

const viewParamOrig=viewParam;
viewParam=function(g){
  const h=viewParamOrig(g);
  const champ=`<label class="f"><span>Échantillon (5 bandelettes)</span><select data-k="echantillon"><option value="">—</option>${[...LETTRES].map(l=>`<option ${g.echantillon===l?'selected':''}>${l}</option>`).join('')}</select></label>`;
  return h.replace(`<h3>Matériau d'emballage</h3><div class="grid g4">`,`<h3>Matériau d'emballage</h3><div class="grid g4">${champ}`)
    .replace(/(<input type="checkbox" data-k="forfait"[^>]*>[^<]*)<\/label>/,'$1 <span class="small muted">— un test facturé = 3 échantillons (A, B, C), compté à part avant et après stérilisation</span></label>');
};

const visualOrig=visualHTML;
visualHTML=function(g){
  const h=visualOrig(g);
  return g.echantillon||g.sterilise?h.replace('<b>Rapport de test dynamométrique</b>',`<b>Rapport de test dynamométrique</b><span style="display:block;font-weight:600">Échantillon ${esc(g.echantillon||'–')} · ${etat(g)}</span>`):h;
};

const renderSideOrig=renderSide;
renderSide=function(){
  renderSideOrig();
  const el=document.getElementById('side');
  el.querySelectorAll('.grp[data-g]').forEach(n=>{const g=D.groups.find(x=>x.id===n.dataset.g);if(!g)return;
    const s=document.createElement('span');s.className='small';s.style.fontWeight='600';s.textContent=libelle(g);n.querySelector('b')?.after(s)});
  const add=el.querySelector('#addG');
  if(add&&G()){const row=document.createElement('div');row.className='row';row.style.cssText='gap:6px;flex-wrap:wrap';
    row.innerHTML='<button id="addEch" class="small" title="Même machine et mêmes réglages, lettre suivante">＋ Échantillon suivant</button><button id="addSter" class="small" title="Même machine, série après stérilisation (A, B, C…)">＋ Après stérilisation</button>';
    add.closest('.row').after(row);
    row.querySelector('#addEch').onclick=()=>ajouter(!!G().sterilise);
    row.querySelector('#addSter').onclick=()=>ajouter(true);
    add.textContent='＋ Machine';add.title='Ajouter une autre machine (échantillon A)';
    if(locked())row.querySelectorAll('button').forEach(b=>b.disabled=true);}
};
// Dossiers commencés avant cette fonction : lettre donnée dans l'ordre, par machine et par état.
function lettresManquantes(){let chg=false;D.groups.forEach(g=>{if(g.echantillon===undefined){g.echantillon='';g.echantillon=lettreSuivante(g,g.sterilise);chg=true}});if(chg)saveState()}
lettresManquantes();
// Dossier ouvert depuis un fichier ou la GMAO : même mise à niveau au prochain affichage.
const renderOrig=render;render=function(){lettresManquantes();renderOrig()};
render();
})();
