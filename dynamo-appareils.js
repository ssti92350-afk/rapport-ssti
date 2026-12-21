/* Appareils de mesure saisis à la main (demande de VAL, 21/12/2026).
   Dans « 1. Paramètres › Appareils de mesure utilisés » :
   - « Prochaine calibration » modifiable sous chaque appareil choisi (dynamomètre compris) ;
   - « ＋ Saisir à la main » pour ajouter un appareil absent des listes (désignation, n° de série, certificat, prochaine calibration).
   Tout est enregistré sur ce poste dans le parc d'appareils (Paramètres › Parc d'appareils de mesure), repris pour les tests suivants
   et prioritaire sur les dates venues de la GMAO ou des rapports d'intervention. */
(() => {
  const dateOk = v => !v || /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(v.trim());
  const memoriser = (k, x) => {
    S.park[k] = S.park[k] || [];
    const i = S.park[k].findIndex(y => String(y.serial || '').trim().toUpperCase() === String(x.serial).trim().toUpperCase());
    if (i >= 0) S.park[k][i] = { ...S.park[k][i], ...x }; else S.park[k].push(x);
    saveSettings();
  };

  function fenetre(k, lib, g) {
    let d = document.getElementById('dlgEqMain');
    if (!d) { d = document.createElement('dialog'); d.id = 'dlgEqMain'; d.style.maxWidth = '520px'; document.body.appendChild(d); }
    d.innerHTML = `<div class="dh"><h2 style="font-size:18px">Saisir un appareil à la main</h2></div>
      <p class="small muted" style="margin:0 0 10px">${esc(lib)} — enregistré sur ce poste et proposé pour les prochains tests.</p>
      <div class="grid g2">
        <label class="f"><span>Désignation</span><input id="emN" placeholder="ex. Dynamomètre FGV-100XY"></label>
        <label class="f"><span>N° de série *</span><input id="emS"></label>
        <label class="f"><span>N° de certificat</span><input id="emC"></label>
        <label class="f"><span>Prochaine calibration</span><input id="emD" placeholder="jj/mm/aaaa"></label></div>
      <div class="row" style="justify-content:flex-end;margin-top:12px"><button id="emNo">Annuler</button><button id="emOk" class="primary">Enregistrer et choisir</button></div>`;
    d.querySelector('#emNo').onclick = () => d.close();
    d.querySelector('#emOk').onclick = () => {
      const x = { name: d.querySelector('#emN').value.trim(), serial: d.querySelector('#emS').value.trim(), cert: d.querySelector('#emC').value.trim(), cal: d.querySelector('#emD').value.trim() };
      if (!x.serial) return alert('Indiquez le n° de série.');
      if (!dateOk(x.cal)) return alert('Date de calibration au format jj/mm/aaaa.');
      memoriser(k, x);
      g.eq = g.eq || {}; g.eq[k] = { ...x }; S.lastEq[k] = g.eq[k]; saveSettings(); saveState();
      d.close(); renderMain();
    };
    d.showModal(); d.querySelector(k === 'force' ? '#emN' : '#emS').focus();
  }

  const bindParamAvant = bindParam;
  bindParam = function (g) {
    const r = bindParamAvant.apply(this, arguments);
    try {
      const bloque = typeof locked === 'function' && locked();
      document.querySelectorAll('#tabBody select[data-eq]').forEach(sel => {
        const k = sel.dataset.eq, lab = sel.closest('label');
        if (!lab || lab.parentNode.querySelector(`[data-eqplus="${k}"]`)) return;
        const lib = (EQK.find(e => e[0] === k) || [k, k])[1];
        const box = document.createElement('div'); box.dataset.eqplus = k; box.className = 'stack'; box.style.gap = '4px';
        const cal = () => (g.eq && g.eq[k] && g.eq[k].serial) ? eqOf(g, k).cal || '' : '';
        box.innerHTML = `<label class="f" style="margin:0"><span class="small">Prochaine calibration</span>
            <input data-eqcal="${k}" placeholder="jj/mm/aaaa" value="${esc(cal())}" ${bloque || !(g.eq && g.eq[k] && g.eq[k].serial) ? 'disabled' : ''}></label>
          ${bloque ? '' : `<button type="button" class="small" data-eqadd="${k}">＋ Saisir à la main</button>`}`;
        lab.after(box);
        const wrap = document.createElement('div'); wrap.className = 'stack'; wrap.style.gap = '6px';
        lab.before(wrap); wrap.append(lab, box);
        const inp = box.querySelector('[data-eqcal]');
        inp.onchange = () => {
          const v = inp.value.trim(); if (!dateOk(v)) { alert('Date de calibration au format jj/mm/aaaa.'); inp.value = cal(); return; }
          const e = g.eq[k]; e.cal = v; memoriser(k, { name: e.name || '', serial: e.serial, cert: e.cert || '', cal: v });
          S.lastEq[k] = e; saveSettings(); saveState();
        };
        sel.addEventListener('change', () => { setTimeout(() => { const on = !!(g.eq && g.eq[k] && g.eq[k].serial); inp.disabled = bloque || !on; inp.value = cal(); }, 0); });
        const add = box.querySelector('[data-eqadd]'); if (add) add.onclick = () => fenetre(k, lib, g);
      });
    } catch (e) { console.warn(e); }
    return r;
  };
})();
