/* ===== Saisie d'un test : repérage visuel de ce qui est à remplir =====
   Onglet « 1. Paramètres » : chaque champ est classé
   - à remplir (orange) : nécessaire au rapport réglementaire ou au résultat ;
   - rempli (vert) ;
   - facultatif (gris, pointillés) ;
   - pré-rempli à vérifier (bleu) : valeur par défaut du contrôle visuel.
   Bandeau de progression en haut, compteur par encadré, liste cliquable des champs manquants.
   Couleurs reprises de la charte des rapports (bleu #1f5fbf, vert conforme, orange). Le contenu des rapports n'est pas touché. */
(function () {
  'use strict';
  const css = document.createElement('style');
  css.textContent = `
  #tabBody .sz-head{background:#fff;border:1px solid var(--line);border-radius:var(--radius);padding:14px 16px;display:flex;flex-direction:column;gap:10px;position:sticky;top:-18px;z-index:5;box-shadow:0 2px 6px rgba(20,40,80,.06)}
  #tabBody .sz-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
  #tabBody .sz-top b{font-size:15px;color:#1f5fbf}
  #tabBody .sz-bar{flex:1;min-width:160px;height:10px;border-radius:6px;background:#eef1f5;overflow:hidden}
  #tabBody .sz-bar i{display:block;height:100%;background:linear-gradient(90deg,#1f5fbf,#3b7ddd);border-radius:6px;transition:width .25s}
  #tabBody .sz-head.done .sz-bar i{background:var(--ok)}
  #tabBody .sz-count{font-weight:700;font-variant-numeric:tabular-nums}
  #tabBody .sz-miss{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
  #tabBody .sz-miss button{font-size:12px;padding:3px 10px;border-radius:20px;background:#fff4e0;border:1px solid #f0b54a;color:#7a4500}
  #tabBody .sz-miss button:hover{background:#ffe9c2}
  #tabBody .sz-leg{display:flex;flex-wrap:wrap;gap:14px;font-size:12px;color:var(--muted)}
  #tabBody .sz-leg span::before{content:"";display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:5px;vertical-align:-2px;border:2px solid}
  #tabBody .sz-leg .l-req::before{background:#fff4e0;border-color:#e8a33a}
  #tabBody .sz-leg .l-ok::before{background:#e7f6ec;border-color:#17803d}
  #tabBody .sz-leg .l-pre::before{background:#e8f0fc;border-color:#7aa4e6}
  #tabBody .sz-leg .l-opt::before{background:#fff;border-color:#c5ccd8;border-style:dashed}
  #tabBody .card.sz-card{border-left:5px solid #c5ccd8;position:relative}
  #tabBody .card.sz-card.c-req{border-left-color:#e8a33a}
  #tabBody .card.sz-card.c-ok{border-left-color:var(--ok)}
  #tabBody .card.sz-card h3{color:#1f5fbf;display:flex;align-items:center;gap:8px}
  #tabBody .card.sz-card h3 .sz-n{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#1f5fbf;color:#fff;font-size:12px}
  #tabBody .card.sz-card.c-ok h3 .sz-n{background:var(--ok)}
  #tabBody .card.sz-card.c-req h3 .sz-n{background:#e8a33a}
  #tabBody .card.sz-card h3 .sz-cnt{margin-left:auto;font-size:11px;font-weight:600;padding:2px 9px;border-radius:20px;background:#eef1f5;color:var(--muted)}
  #tabBody .card.sz-card.c-req h3 .sz-cnt{background:#fff4e0;color:#7a4500}
  #tabBody .card.sz-card.c-ok h3 .sz-cnt{background:var(--ok-bg);color:var(--ok)}
  .sz-req{background:#fff8ec!important;border:2px solid #e8a33a!important}
  .sz-ok{background:#f2fbf5!important;border:2px solid #5cb27a!important}
  .sz-pre{background:#f1f6fe!important;border:2px solid #9dbcec!important}
  .sz-opt{background:#fff!important;border:1.5px dashed #c5ccd8!important}
  .sz-req:focus,.sz-ok:focus,.sz-pre:focus,.sz-opt:focus{outline:3px solid #cddcf5}
  #tabBody label.f > span .sz-t{margin-left:6px;font-size:10px;font-weight:700;padding:0 6px;border-radius:10px;text-transform:uppercase;letter-spacing:.3px}
  #tabBody .sz-t.t-req{background:#e8a33a;color:#fff}
  #tabBody .sz-t.t-ok{background:var(--ok);color:#fff}
  #tabBody .sz-t.t-pre{background:#7aa4e6;color:#fff}
  #tabBody .sz-t.t-opt{background:#eef1f5;color:var(--muted)}
  #tabBody label.f.f-req > span{color:#7a4500}
  #tabBody label.f.f-ok > span{color:var(--ok)}
  #tabBody .sz-na{padding:3px 8px;font-size:11px;font-weight:700;color:var(--muted)}
  #tabBody .sz-flash{animation:szf 1.2s}
  @keyframes szf{0%,60%{box-shadow:0 0 0 5px rgba(232,163,58,.55)}100%{box-shadow:none}}
  @media (max-width:760px){#tabBody .sz-head{top:0}#tabBody .grid.g4,#tabBody .grid.g3{grid-template-columns:repeat(2,1fr)}}
  `;
  document.head.appendChild(css);

  const vide = v => v === undefined || v === null || String(v).trim() === '';
  const MESURES = ['tempMes', 'forceMes', 'vitMes', 'largMes'];
  /* Règles : 'req' à remplir, 'opt' facultatif, 'pre' pré-rempli à vérifier. */
  const LIB = {
    appareil: 'Appareil', serie: 'N° de série', verificateur: 'Vérificateur', date: 'Date du test',
    tempSet: 'Température prescrite', largTheo: 'Largeur de bande',
    fabricant: 'Fabricant du matériau', materiau: 'Désignation du matériau', interRef: 'N° du rapport d\'intervention',
    'eq:force': 'Dynamomètre', 'eq:temp': 'Thermocouple'
  };
  function regle(g, k) {
    if (['appareil', 'serie', 'verificateur', 'date', 'tempSet', 'fabricant', 'materiau'].includes(k)) return 'req';
    /* mesures externes : facultatives (parfois seules les valeurs données par le client sont connues) ; vide ou NA */
    if (MESURES.includes(k)) return 'opt';
    if (k === 'largTheo') return vide(g.largMes) || String(g.largMes).trim().toUpperCase() === 'NA' ? 'req' : 'opt';
    if (k === 'largMes') return 'opt';
    if (k === 'interRef') return g.interLinked ? 'req' : 'opt';
    if (k === 'eq:force') return 'req';
    /* thermocouple : seulement si la température a été mesurée (pas vide ni NA) */
    if (k === 'eq:temp') return vide(g.tempMes) || String(g.tempMes).trim().toUpperCase() === 'NA' ? 'opt' : 'req';
    if (['fibres', 'irreg', 'dommages'].includes(k)) return 'pre';
    return 'opt';
  }
  const valeur = (g, k) => k.startsWith('eq:') ? (g.eq && g.eq[k.slice(3)] && g.eq[k.slice(3)].serial) : g[k];

  function champs(b) {
    return [...b.querySelectorAll('input[data-k]:not([type=checkbox]),select[data-k],select[data-eq]')]
      .map(el => ({ el, k: el.dataset.eq ? 'eq:' + el.dataset.eq : el.dataset.k }))
      .filter(x => x.k !== 'type' && x.k !== 'interType');
  }

  function maj() {
    const b = document.getElementById('tabBody');
    const g = typeof G === 'function' ? G() : null;
    if (!b || !g || tab !== 'param' || !b.querySelector('.sz-head')) return;
    const manque = [];
    let nReq = 1, nOk = 0;
    /* client (barre latérale) : à remplir */
    const cli = document.getElementById('cli');
    if (cli) {
      cli.classList.remove('sz-req', 'sz-ok');
      cli.classList.add(vide(cli.value) ? 'sz-req' : 'sz-ok');
    }
    if (vide(cli ? cli.value : D.client)) { if (cli) manque.push({ el: cli, lib: 'Client' }); } else nOk++;
    for (const { el, k } of champs(b)) {
      const r = regle(g, k);
      const v = el.value;
      const etat = r === 'req' ? (vide(v) ? 'req' : 'ok') : r === 'pre' ? (vide(v) ? 'opt' : (String(v).trim() === '0' ? 'pre' : 'ok')) : (vide(v) ? 'opt' : 'ok');
      el.classList.remove('sz-req', 'sz-ok', 'sz-pre', 'sz-opt');
      el.classList.add('sz-' + etat);
      if (r === 'req') { nReq++; if (etat === 'ok') nOk++; else manque.push({ el, lib: LIB[k] || k }); }
      const lab = el.closest('label.f');
      if (lab) {
        lab.classList.remove('f-req', 'f-ok');
        if (etat === 'req' || etat === 'ok') lab.classList.add('f-' + etat);
        const sp = lab.querySelector(':scope > span');
        let t = sp && sp.querySelector('.sz-t');
        if (sp && !t) { t = document.createElement('i'); t.className = 'sz-t'; t.style.fontStyle = 'normal'; sp.appendChild(t); }
        if (t) {
          const txt = etat === 'opt' && k.startsWith('eq:') ? 'non utilisé' : { req: 'à remplir', ok: r === 'opt' ? '✓' : '✓ rempli', pre: 'à vérifier', opt: 'facultatif' }[etat];
          t.textContent = txt; t.className = 'sz-t t-' + etat;
        }
      }
    }
    /* encadrés */
    b.querySelectorAll('.card.sz-card').forEach(c => {
      const cs = champs(c).filter(x => regle(g, x.k) === 'req');
      const ok = cs.filter(x => !vide(x.el.value)).length;
      c.classList.remove('c-req', 'c-ok');
      const cnt = c.querySelector('.sz-cnt');
      if (cs.length) {
        c.classList.add(ok === cs.length ? 'c-ok' : 'c-req');
        if (cnt) cnt.textContent = ok === cs.length ? '✓ complet' : (cs.length - ok) + ' à remplir';
      } else if (cnt) cnt.textContent = 'facultatif';
    });
    /* bandeau */
    const h = b.querySelector('.sz-head');
    h.classList.toggle('done', !manque.length);
    h.querySelector('.sz-bar i').style.width = (nReq ? Math.round(nOk / nReq * 100) : 100) + '%';
    h.querySelector('.sz-count').textContent = nOk + ' / ' + nReq;
    h.querySelector('.sz-msg').textContent = manque.length ? 'Il reste ' + manque.length + ' champ' + (manque.length > 1 ? 's' : '') + ' à remplir :' : '✓ Tout ce qui est nécessaire au rapport est rempli. Vous pouvez passer aux tests.';
    const ml = h.querySelector('.sz-miss-list');
    ml.innerHTML = '';
    manque.forEach(m => {
      const bt = document.createElement('button'); bt.type = 'button'; bt.textContent = m.lib;
      bt.onclick = () => { m.el.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => { m.el.focus(); m.el.classList.add('sz-flash'); setTimeout(() => m.el.classList.remove('sz-flash'), 1300); }, 250); };
      ml.appendChild(bt);
    });
    const go = b.querySelector('[data-go="acq"]');
    if (go) go.title = manque.length ? 'Champs encore à remplir : ' + manque.map(m => m.lib).join(', ') : '';
  }

  function decorer() {
    const b = document.getElementById('tabBody');
    if (!b || tab !== 'param' || b.querySelector('.sz-head')) return;
    const st = b.querySelector('.stack');
    if (!st) return;
    let n = 0;
    st.querySelectorAll(':scope > .card').forEach(c => {
      const h3 = c.querySelector('h3');
      if (!h3) return;
      c.classList.add('sz-card');
      h3.insertAdjacentHTML('afterbegin', `<span class="sz-n">${++n}</span>`);
      h3.insertAdjacentHTML('beforeend', '<span class="sz-cnt"></span>');
    });
    /* bouton « NA » à côté de chaque mesure externe : non mesurée / non applicable */
    MESURES.forEach(k => {
      const el = b.querySelector(`input[data-k="${k}"]`);
      if (!el || el.parentNode.querySelector('.sz-na')) return;
      el.parentNode.style.cssText += ';display:flex;gap:4px;align-items:center';
      const bt = document.createElement('button');
      bt.type = 'button'; bt.className = 'small sz-na'; bt.textContent = 'NA';
      bt.title = 'Non mesuré / non applicable (seules les valeurs du client sont connues)';
      bt.onclick = () => { el.value = el.value.trim().toUpperCase() === 'NA' ? '' : 'NA'; el.dispatchEvent(new Event('input', { bubbles: true })); };
      el.after(bt);
      if (locked && locked()) bt.disabled = true;
    });
    const tbl = b.querySelector('input[data-k="tempMes"]')?.closest('.card');
    if (tbl && !tbl.querySelector('.sz-na-aide')) {
      const p = document.createElement('p'); p.className = 'small muted sz-na-aide'; p.style.margin = '6px 0 0';
      p.innerHTML = 'Mesures externes facultatives : laissez vide ou cliquez sur <b>NA</b> (non mesuré / non applicable) quand seules les valeurs données par le client sont connues.';
      tbl.appendChild(p);
    }
    st.insertAdjacentHTML('afterbegin', `<div class="sz-head">
      <div class="sz-top"><b>Saisie du test</b><div class="sz-bar"><i></i></div><span class="sz-count"></span></div>
      <div class="sz-miss"><span class="small sz-msg"></span><span class="sz-miss sz-miss-list"></span></div>
      <div class="sz-leg"><span class="l-req">à remplir</span><span class="l-ok">rempli</span><span class="l-pre">pré-rempli, à vérifier</span><span class="l-opt">facultatif</span></div>
    </div>`);
    maj();
  }

  const bindAvant = bindParam;
  bindParam = function (g) {
    const r = bindAvant.apply(this, arguments);
    try { decorer(); } catch (e) { console.warn('saisie', e); }
    return r;
  };
  const sideAvant = renderSide;
  renderSide = function () { const r = sideAvant.apply(this, arguments); try { maj(); } catch (e) { /* */ } return r; };
  /* mise à jour en direct pendant la frappe (après les gestionnaires de l'appli) */
  const surSaisie = e => { if (e.target && e.target.closest && (e.target.closest('#tabBody') || e.target.id === 'cli')) setTimeout(maj, 0); };
  document.addEventListener('input', surSaisie);
  document.addEventListener('change', surSaisie);
  try { if (tab === 'param') renderMain(); } catch (e) { /* rendu initial pas encore prêt */ }
})();
