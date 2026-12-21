/* Signature des tests dynamométriques (demande de VAL, 21/12/2026).
   - Emplacement de signature visible dans l'onglet « 4. Rapport » (à l'écran seulement, rien n'est ajouté au rapport imprimé) :
     bouton « ✍ Signer » qui ouvre la fenêtre de signature (signer dans le cadre, coller ou importer une image).
   - Une seule signature vaut pour tous les rapports du dossier (toutes les soudeuses / tous les échantillons).
   - Connecté à la GMAO : la fenêtre de signature propose aussi les autres tests en attente de signature ; ceux qui restent cochés
     reçoivent la même signature (même nom, même date) et sont validés dans la GMAO, avec leurs PDF rangés dans le Drive. */
(() => {
  const G_ = () => window.DYN_GMAO || {};
  const connecte = () => !!(G_().connecte && G_().connecte());
  /* ---------- Emplacement de signature dans l'onglet Rapport ---------- */
  const viewRepAvant = viewRep;
  viewRep = function (g) {
    const h = viewRepAvant(g);
    const n = D.groups.length;
    const zone = D.status === 'valide' && D.sign
      ? `<div class="card" id="zoneSign" style="padding:12px;display:flex;gap:14px;align-items:center;flex-wrap:wrap">
           <b>✍ Signature</b>${D.sign.img ? `<img src="${D.sign.img}" alt="signature" style="max-height:48px;background:#fff;border:1px solid var(--line);border-radius:6px;padding:2px 6px">` : ''}
           <span class="small">Signé par <b>${esc(D.sign.name)}</b> le ${esc(D.sign.date)}${n > 1 ? ` · apposée sur les ${n} rapports de ce dossier` : ''}</span></div>`
      : `<div class="card" id="zoneSign" style="padding:12px;display:flex;gap:14px;align-items:center;flex-wrap:wrap;border:2px dashed #b7c0cf">
           <b>✍ Signature</b><span class="small muted" style="flex:1;min-width:220px">Signez dans le cadre ou collez une image de signature. Elle sera mise sur ${n > 1 ? `les <b>${n} rapports</b> de ce dossier` : 'ce rapport'}${connecte() ? ', et vous pourrez l\'apposer aussi sur les autres tests en attente de signature' : ''}.</span>
           <button class="primary" id="zoneSignBtn">✍ Signer le rapport</button></div>`;
    const exp = connecte() && D.client
      ? `<div class="card" style="padding:12px;display:flex;gap:14px;align-items:center;flex-wrap:wrap"><b>📤 Envoyer</b><span class="small muted" style="flex:1;min-width:220px">Tous les tests validés de <b>${esc(D.client)}</b> dans un seul PDF (choix des documents possible), à enregistrer ou à envoyer au client ou aux commerciaux.</span><button id="exportClient">📤 Enregistrer sous / envoyer (PDF)</button></div>`
      : '';
    return h.replace('<div class="stack">', '<div class="stack">' + zone + exp);
  };
  const bindRepAvant = bindRep;
  bindRep = function (g) {
    const r = bindRepAvant.apply(this, arguments);
    const b = document.getElementById('zoneSignBtn'); if (b) b.onclick = () => openSign();
    const e = document.getElementById('exportClient'); if (e) e.onclick = () => G_().exporterClient(D.client);
    return r;
  };

  /* ---------- Signer aussi les autres tests en attente (GMAO) ---------- */
  const openSignAvant = openSign;
  openSign = function () {
    openSignAvant.apply(this, arguments);
    const dlg = document.getElementById('dlgSign'); if (!dlg.open) return; // refus (compte non habilité)
    const zone = document.getElementById('sgAutres'); if (!zone) return;
    if (!connecte() || G_().peutSigner() === false || D.status === 'valide') return;
    const { api, enregistrer, rangerDansDrive, saveLocal } = G_();
    let lignes = [];
    zone.innerHTML = '<p class="small muted" style="margin:0">Recherche des autres tests en attente de signature…</p>';
    api('tests_dynamometriques?select=id,numero,client,machines,updated_at&statut=eq.attente_signature&order=client.asc,updated_at.desc&limit=200')
      .then(rows => {
        lignes = (rows || []).filter(r => !(D.gmao && D.gmao.id === r.id));
        if (!lignes.length) { zone.innerHTML = ''; return; }
        zone.innerHTML = `<div class="info" style="margin:0"><b>Signer aussi les autres tests en attente</b> (même signature, même date) :
          <div class="small" style="margin:6px 0"><a href="#" id="sgTous">tout cocher</a> · <a href="#" id="sgAucun">tout décocher</a></div>
          ${lignes.map((r, i) => `<label class="chk small"><input type="checkbox" data-autre="${i}" checked> ${esc(r.numero || '')} — <b>${esc(r.client || '')}</b> — ${(r.machines || []).map(m => esc([m.modele, m.numero_serie && 'SN ' + m.numero_serie].filter(Boolean).join(' '))).join(', ')}</label>`).join('')}</div>`;
        const tout = v => e => { e.preventDefault(); zone.querySelectorAll('[data-autre]').forEach(c => c.checked = v); };
        zone.querySelector('#sgTous').onclick = tout(true); zone.querySelector('#sgAucun').onclick = tout(false);
      })
      .catch(e => { console.warn('sgAutres', e); zone.innerHTML = ''; });
    const b = document.getElementById('signOk'), h = b.onclick;
    b.onclick = async () => {
      const choisis = [...zone.querySelectorAll('[data-autre]:checked')].map(c => lignes[+c.dataset.autre]).filter(Boolean);
      await h();
      if (D.status !== 'valide' || !D.sign || !choisis.length) return;
      const sign = { ...D.sign }, courant = D, ok = [], ko = [];
      for (const r of choisis) {
        try {
          const rows = await api('tests_dynamometriques?id=eq.' + encodeURIComponent(r.id) + '&select=id,numero,statut,donnees,updated_at');
          const x = rows && rows[0];
          if (!x || !x.donnees || !x.donnees.groups) throw new Error('test illisible');
          if (x.statut !== 'attente_signature') throw new Error('n\'est plus en attente');
          D = x.donnees; D.id = D.id || uid(); D.history = D.history || [];
          D.gmao = { id: x.id, numero: x.numero, maj: x.updated_at, statut: 'attente' };
          D.status = 'valide'; D.sign = { ...sign };
          D.history.push({ act: 'vérifié, signé et validé (signature commune)', by: sign.name, at: new Date().toLocaleString('fr-FR') });
          const res = await enregistrer();
          if (res !== true) throw res;
          await rangerDansDrive();
          ok.push(x.numero || r.numero);
        } catch (e) { ko.push((r.numero || '') + ' : ' + (e.message || e)); }
      }
      D = courant; saveLocal(); render();
      alert(`Signature apposée sur ${ok.length} autre(s) test(s)${ok.length ? ' : ' + ok.join(', ') : ''}.` + (ko.length ? `\n\nNon signés :\n${ko.join('\n')}` : ''));
    };
  };
})();
