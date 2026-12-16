/* FIT AI — recettes, menus, courses, suivi corporel, récupération, statistiques, bilan hebdo, notifications, coach IA, scans IA */
const SRC={man:'Saisie manuelle (déclarée)',off:'Open Food Facts (base collaborative)',ref:SRC_REF,rec:'Recette (calculée à partir des ingrédients)',ph:'Estimation par photo (IA), à vérifier',lb:'Étiquette (extraction IA, vérifiée par vous)'};
const nf=n=>Math.round(n||0).toLocaleString('fr-FR');
function dl(name,text,mime){try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:mime}));a.download=name;document.body.appendChild(a);a.click();a.remove();return true}catch(e){return false}}
async function post(url,body){const h={'content-type':'application/json'};if(S.token)h['x-app-token']=S.token;
  const c=new AbortController(),t=setTimeout(()=>c.abort(),60000);
  try{const r=await fetch(url,{method:'POST',headers:h,body:JSON.stringify(body),signal:c.signal});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||('HTTP '+r.status));return j}finally{clearTimeout(t)}}
let serverOK=null;
async function checkServer(){try{const r=await fetch('/api/health');const j=await r.json();serverOK=!!j.ai;window.__needTok=!!j.token}catch(e){serverOK=false}if(typeof render==='function'&&S.profile&&tab==='ai')render()}
function resizeImg(file,max=1024,q=.8){return new Promise((res,rej)=>{const im=new Image(),u=URL.createObjectURL(file);im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',q))};im.onerror=()=>rej(new Error('image illisible'));im.src=u})}

/* ---------- Recettes ---------- */
let rq={tags:[],kcal:null,prot:null,avail:'',meal:'',idx:0,res:null,busy:0,err:''};
const RTAGS=[['prot','Riche en protéines'],['light','Faible en calories'],['mass','Prise de masse'],['cut','Sèche'],['fast','Rapide'],['eco','Économique']];
function recCard(r){const t=recTotals(r.ings);
  return`<div class="card"><div class="row"><div style="font-size:40px">${r.e||'🍽️'}</div><div><h2 style="margin:0">${esc(r.name)}</h2><div class="mu">Préparation ${r.prep||'?'} min · cuisson ${r.cook??'?'} min · ${r.servings||1} portion</div></div></div>
  <div id="rtot" style="margin:10px 0">${rtotHtml(r)}</div>
  ${r.note?`<p class="mu" style="color:var(--c)">${esc(r.note)}</p>`:''}
  <h3>Ingrédients (modifiables)</h3>${r.ings.map((i,n)=>`<div class="item"><span>${esc(FD[i.id]?.name||i.id)}</span><span class="row" style="width:110px"><input type="number" class="rq-g" data-i="${n}" value="${i.g}"> g</span></div>`).join('')}
  <h3 style="margin-top:12px">Préparation</h3><ol class="mu">${(r.steps||[]).map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
  <p class="mu">${esc(r.origin)}. Illustration indicative (pas de photo réelle).</p>
  <div class="row"><select id="rlm" style="width:auto">${Object.entries(MEALS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><button data-a="rqlog">Ajouter au journal</button></div></div>`}
function rtotHtml(r){const t=recTotals(r.ings);return`<b style="font-size:20px">${nf(t.kcal)} kcal</b> <span class="mu">par portion</span><div class="mu">Protéines ${r1(t.p)} g · Glucides ${r1(t.c)} g · Lipides ${r1(t.f)} g · Fibres ${r1(t.fi)} g · Coût ≈ ${r1(t.cost)} € <span class="tag">prix moyens indicatifs</span></div>`}
function recipesView(c){
  const k=rq.kcal??Math.round(c.target*.33/10)*10,p=rq.prot??Math.round(c.pr*.33);
  return`<div class="card"><h2>Générateur de recettes</h2>${RTAGS.map(([t,l])=>`<span class="chip ${rq.tags.includes(t)?'on':''}" data-a="rqtag" data-v="${t}">${l}</span>`).join('')}
  <div class="grid2"><div><label>Calories visées</label><input type="number" id="rqk" value="${k}"></div><div><label>Protéines visées (g)</label><input type="number" id="rqp" value="${p}"></div></div>
  <label>Repas</label><select id="rqm"><option value="">Peu importe</option>${Object.entries(MEALS).filter(([k])=>'blds'.includes(k)).map(([k,v])=>`<option value="${k}" ${rq.meal===k?'selected':''}>${v}</option>`).join('')}</select>
  <label>Ingrédients disponibles chez moi (optionnel)</label><input id="rqa" value="${esc(rq.avail)}" placeholder="riz, œufs, brocoli…">
  <div class="row" style="margin-top:12px"><button class="grow" data-a="rqgen">Générer</button><button class="g" data-a="rqai">Avec l’IA</button></div>
  <p class="mu">Les quantités sont dimensionnées par calcul pour atteindre vos cibles. Les valeurs nutritionnelles sont toujours calculées à partir des ingrédients, jamais écrites par l’IA.</p>${rq.busy?'<p class="mu">Génération…</p>':''}${rq.err?`<p style="color:#e5484d">${esc(rq.err)}</p>`:''}</div>${rq.res?recCard(rq.res)+'<p><button class="g s" data-a="rqother">Autre proposition</button></p>':''}`}
function rqRead(){const g=id=>$(id);if(g('#rqk'))rq.kcal=+g('#rqk').value||null;if(g('#rqp'))rq.prot=+g('#rqp').value||null;if(g('#rqm'))rq.meal=g('#rqm').value;if(g('#rqa'))rq.avail=g('#rqa').value}
function rqLocal(c){rqRead();const k=rq.kcal??Math.round(c.target*.33/10)*10,p=rq.prot??Math.round(c.pr*.33);
  const L=pickRecipes({meal:rq.meal,tags:rq.tags,avail:rq.avail},S.profile);if(!L.length){rq.err='Aucune recette ne correspond à vos restrictions et critères.';rq.res=null;return}
  rq.err='';rq.res=buildRecipe(L[rq.idx%L.length],k,p)}

/* ---------- Menus et courses ---------- */
function genMenu(c){const sh={b:.25,l:.33,d:.30,s:.12},gt=S.profile.goal==='cut'?['cut']:/mass|clean/.test(S.profile.goal)?['mass']:[],days=[],prev={};
  for(let d=0;d<7;d++){const day={};for(const m of['b','l','d','s']){let L=pickRecipes({meal:m,tags:gt},S.profile);if(!L.length)L=pickRecipes({meal:m},S.profile);if(!L.length)L=TPL.filter(t=>!excluded(t,S.profile));if(!L.length)continue;
      let t=L[(d+(m==='d'?2:m==='l'?1:0))%L.length];if(t.id===prev[m]&&L.length>1)t=L[(L.indexOf(t)+1)%L.length];prev[m]=t.id;
      day[m]={...buildRecipe(t,c.target*sh[m],c.pr*sh[m]),tid:t.id}}days.push(day)}
  S.menu={created:TODAY(),days};S.shop={};save()}
function menuView(c){
  const m=S.menu;
  return`<div class="card"><h2>Menu de la semaine</h2><p class="mu">Respecte vos calories et protéines cibles (${nf(c.target)} kcal, ${nf(c.pr)} g) ainsi que vos allergies, aliments détestés et régime.</p><button data-a="menugen">${m?'Régénérer le menu':'Générer le menu'}</button></div>`+
  (m?m.days.map((d,i)=>{const all=['b','l','d','s'].filter(k=>d[k]),tot=recTotals(all.flatMap(k=>d[k].ings));
    return`<div class="card"><div class="row sp"><h2 style="margin:0">${DOW[(i+1)%7][0].toUpperCase()+DOW[(i+1)%7].slice(1)} <span class="mu">J${i+1}</span></h2><span class="tag">${nf(tot.kcal)} kcal · P ${nf(tot.p)} g</span></div>${all.map(k=>`<div class="item"><div class="grow"><span class="mu">${MEALS[k]}</span><div><b>${d[k].e} ${esc(d[k].name)}</b></div><div class="mu">${nf(recTotals(d[k].ings).kcal)} kcal · ${d[k].ings.map(x=>FD[x.id].name.split(' (')[0].toLowerCase()+' '+x.g+' g').join(', ')}</div></div><button class="g s" data-a="mlog" data-v="${i}-${k}">Journal</button></div>`).join('')}</div>`}).join(''):'');
}
function shopList(){const a={};if(!S.menu)return a;S.menu.days.forEach(d=>['b','l','d','s'].forEach(k=>d[k]&&d[k].ings.forEach(i=>a[i.id]=(a[i.id]||0)+i.g)));return a}
function shopView(){
  const a=shopList(),ids=Object.keys(a);if(!ids.length)return`<div class="card"><h2>Liste de courses</h2><p class="mu">Générez d’abord le menu de la semaine : la liste est construite automatiquement à partir de ses recettes.</p></div>`;
  let cost=0;const by={};ids.forEach(id=>{(by[FD[id].cat]=by[FD[id].cat]||[]).push(id);cost+=FD[id].price*a[id]/1000});
  return`<div class="card row sp"><div><h2 style="margin:0">Liste de courses</h2><div class="mu">Budget estimé ≈ ${nf(cost)} € ${S.profile.budget?`(votre budget : ${esc(S.profile.budget)} €)`:''}<br>Prix moyens indicatifs, pas des prix en magasin.</div></div><button class="g s" data-a="shopclear">Décocher</button></div>`+
  Object.keys(CATS).filter(k=>by[k]).map(k=>`<div class="card"><h3>${CATS[k]}</h3>${by[k].sort().map(id=>{const f=FD[id],g=Math.ceil(a[id]/10)*10,alt=f.alt&&FD[f.alt]&&FD[f.alt].price<f.price?FD[f.alt]:null;
    return`<div class="item"><label style="margin:0;color:var(--tx);display:flex;gap:10px;align-items:center;flex:1"><input type="checkbox" style="width:auto" ${S.shop[id]?'checked':''} data-a="shopck" data-v="${id}"><span style="${S.shop[id]?'text-decoration:line-through;opacity:.5':''}">${esc(f.name)}</span></label><span>${g>=1000?r1(g/1000)+' kg':g+' g'}</span></div>${alt&&!S.shop[id]?`<div class="mu" style="margin:-4px 0 6px 30px">Moins cher : ${esc(alt.name)}</div>`:''}`}).join('')}</div>`).join('');
}

/* ---------- Suivi corporel, récupération ---------- */
const BF=[['waist','Tour de taille (cm)'],['arm','Tour de bras (cm)'],['chest','Tour de poitrine (cm)'],['thigh','Tour de cuisses (cm)'],['hips','Tour de hanches (cm)'],['bf','Masse grasse estimée (%)'],['muscle','Masse musculaire estimée (kg)']];
let bm='waist',PH=[];
function series(key){return Object.keys(S.body).sort().filter(d=>S.body[d][key]!=null).map(d=>[d,S.body[d][key]])}
function mini(pts,unit){if(pts.length<2)return'<p class="mu">Au moins deux mesures sont nécessaires pour la courbe.</p>';const W=320,H=110,v=pts.map(p=>p[1]),mn=Math.min(...v),mx=Math.max(...v),sp=(mx-mn)||1,X=i=>10+i/(pts.length-1)*(W-20),Y=y=>H-10-(y-mn)/sp*(H-20);
  return`<svg viewBox="0 0 ${W} ${H}" width="100%"><polyline fill="none" stroke="var(--ac)" stroke-width="3" points="${pts.map((p,i)=>X(i)+','+Y(p[1])).join(' ')}"/></svg><div class="mu">${pts[0][0]} → ${pts[pts.length-1][0]} · ${mn}–${mx} ${unit||''}</div>`}
function bodyView(){const t=S.body[TODAY()]||{};
  return`<div class="card"><h2>Mensurations</h2><div class="grid2">${BF.map(([k,l])=>`<div><label>${l}</label><input type="number" step="any" id="b_${k}" value="${t[k]??''}"></div>`).join('')}</div><p><button data-a="bsave">Enregistrer</button></p>
  <p class="mu">Les estimations de masse grasse ou musculaire (balance, plis cutanés, photo) ne sont pas des mesures médicales fiables.</p>
  <div>${BF.map(([k,l])=>`<span class="chip ${bm===k?'on':''}" data-a="bmetric" data-v="${k}">${l.split(' (')[0]}</span>`).join('')}</div>${mini(series(bm),'')}
  <details><summary>Évolution depuis la première mesure</summary>${BF.map(([k,l])=>{const s=series(k);return s.length?`<div class="item"><span>${l.split(' (')[0]}</span><span>${s[s.length-1][1]} <span class="mu">(${s.length>1?(s[s.length-1][1]-s[0][1]>=0?'+':'')+r1(s[s.length-1][1]-s[0][1]):'—'})</span></span></div>`:''}).join('')}</details></div>
  <div class="card"><h2>Photos de progression</h2><input type="file" accept="image/*" id="ph"><p class="mu">Stockées uniquement sur cet appareil.</p><div class="grid2">${PH.slice().sort((a,b)=>a.date<b.date?1:-1).map(p=>`<div><img src="${p.data}" style="width:100%;border-radius:12px"><div class="row sp mu"><span>${p.date}</span><button class="x" data-a="phdel" data-v="${p.id}">✕</button></div></div>`).join('')}</div></div>`}
function recView(){const t=S.rec[TODAY()]||{},sel=(id,v)=>`<select id="${id}">${[1,2,3,4,5].map(n=>`<option ${v==n?'selected':''}>${n}</option>`).join('')}</select>`;
  const last=[...Array(7)].map((_,i)=>S.rec[addDays(TODAY(),-i)]).filter(Boolean),av=k=>last.length?r1(avg(last.map(x=>+x[k]||0))):'—';
  return`<div class="card"><h2>Sommeil et récupération</h2><div class="grid2"><div><label>Sommeil (heures)</label><input type="number" step="0.25" id="r_sleep" value="${t.sleep??''}"></div><div><label>Fatigue (1 faible – 5 forte)</label>${sel('r_fat',t.fat??2)}</div><div><label>Courbatures (1 – 5)</label>${sel('r_sore',t.sore??2)}</div><div><label>Récupération (1 mauvaise – 5 excellente)</label>${sel('r_rec',t.rec??3)}</div></div><p><button data-a="rsave">Enregistrer</button></p>
  <div class="mu">Moyennes 7 jours : sommeil ${av('sleep')} h · fatigue ${av('fat')} · courbatures ${av('sore')} · récupération ${av('rec')} (${last.length} jour(s) renseigné(s))</div></div>`}

/* ---------- Statistiques, tendance, bilan hebdomadaire ---------- */
function trendInfo(){const td=TODAY(),a=wAvg(td,7),b=wAvg(addDays(td,-7),7);
  if(!(a.n>=3&&b.n>=3))return{ok:false,text:'Il faut au moins 3 pesées par semaine sur 2 semaines pour analyser une tendance fiable.'};
  const d=a.v-b.v,pc=d/b.v*100,gl=S.profile.goal;let t=`Moyenne 7 j : ${r1(a.v)} kg (${d>=0?'+':''}${r1(d)} kg vs semaine précédente, ${pc>=0?'+':''}${r1(pc)} %/sem). `;
  if(gl==='cut')t+=pc>-.2?'Perte lente ou nulle.':pc<-1?'Perte rapide : surveillez énergie et performances.':'Rythme de perte raisonnable (0,2 à 1 %/sem).';
  else if(gl==='mass'||gl==='clean')t+=pc<.1?'Prise faible.':pc>.5?'Prise rapide : davantage de gras probable.':'Rythme de prise cohérent (0,1 à 0,5 %/sem).';
  else t+=Math.abs(pc)<.3?'Poids stable.':'Le poids dérive par rapport à votre objectif.';
  return{ok:true,pc,d,text:t+' Les variations d’un jour (eau, sel, digestion) sont ignorées. Aucun changement n’est appliqué sans votre validation.'}}
function statsData(n,c){const kc=[],pr=[];let ok=0,fib=[];for(let i=0;i<n;i++){const d=addDays(TODAY(),-i),t=sumDay(d);if(t.kcal>0){kc.push(t.kcal);pr.push(t.p);fib.push(t.fi);if(Math.abs(t.kcal-c.target)/c.target<=.1)ok++}}
  let wo=0;for(let i=0;i<n;i++)if(S.workouts[addDays(TODAY(),-i)])wo++;
  const ws=Object.keys(S.weights).sort().filter(d=>d>=addDays(TODAY(),-n)),wc=ws.length>1?S.weights[ws[ws.length-1]]-S.weights[ws[0]]:null,wa=series('waist').filter(p=>p[0]>=addDays(TODAY(),-n));
  return{logged:kc.length,kc:avg(kc),pr:avg(pr),fi:avg(fib),ok,wo,wc,waist:wa.length>1?wa[wa.length-1][1]-wa[0][1]:null,plan:S.program?Math.round(S.program.days*n/7):null}}
let statP=7;
function statsView(c){const s=statsData(statP,c),tile=(l,v,u='')=>`<div class="card" style="margin:0"><div class="mu">${l}</div><div class="big" style="font-size:22px">${v}${u}</div></div>`;
  return`<div class="card"><div class="row sp"><h2 style="margin:0">Statistiques</h2><div>${[7,30,90].map(n=>`<span class="chip ${statP===n?'on':''}" data-a="statp" data-v="${n}">${n} j</span>`).join('')}</div></div><div class="grid2" style="margin-top:10px">
  ${tile('Calories moyennes',s.kc?nf(s.kc):'—',' kcal')}${tile('Protéines moyennes',s.pr?nf(s.pr):'—',' g')}${tile('Fibres moyennes',s.fi?nf(s.fi):'—',' g')}${tile('Respect des calories',s.logged?Math.round(s.ok/s.logged*100):'—',' %')}${tile('Jours renseignés',s.logged,' / '+statP)}${tile('Séances',s.wo,s.plan!=null?' / '+s.plan+' prévues':'')}${tile('Évolution du poids',s.wc==null?'—':(s.wc>=0?'+':'')+r1(s.wc),' kg')}${tile('Tour de taille',s.waist==null?'—':(s.waist>=0?'+':'')+r1(s.waist),' cm')}</div></div>`}
function weeklyReview(c){
  const td=TODAY(),days=[...Array(7)].map((_,i)=>addDays(td,-i)),s=statsData(7,c),tr=trendInfo(),reasons=[];
  if(s.logged<4)return{delta:0,reasons:['Journal trop incomplet cette semaine (moins de 4 jours renseignés) : impossible d’analyser sérieusement. Renseignez davantage de repas.']};
  const kcOff=Math.abs(s.kc-c.target)/c.target;if(kcOff>.1)reasons.push(`Calories réelles moyennes (${nf(s.kc)} kcal) éloignées de l’objectif (${nf(c.target)}) : l’adhésion passe avant tout ajustement.`);
  if(s.pr<c.pr*.85)reasons.push(`Protéines à ${Math.round(s.pr/c.pr*100)} % de l’objectif : priorité à les augmenter (répartition des repas, collation riche en protéines).`);
  const fat=[...Array(7)].map((_,i)=>S.rec[addDays(td,-i)]).filter(Boolean),fatAvg=fat.length?avg(fat.map(x=>+x.fat)):null;
  if(s.plan&&s.wo<s.plan)reasons.push(`${s.wo} séance(s) réalisée(s) sur ${s.plan} prévue(s).`);
  let delta=0;const g=S.profile.goal;
  if(!tr.ok)reasons.push(tr.text);
  else if(kcOff<=.1){const pc=tr.pc,R={cut:[-1,-.25],mass:[.1,.5],clean:[.05,.3],maint:[-.2,.2],recomp:[-.3,.1]}[g];
    if(pc<R[0])delta=g==='cut'?150:150;else if(pc>R[1])delta=-100;
    if(g==='cut'&&pc>R[1]){delta=-100}
    if(g==='cut'&&pc<R[0])delta=150;
    if(g==='cut'&&fatAvg>=4&&delta<=0){delta=100;reasons.push('Fatigue moyenne élevée pendant la sèche : un léger apport supplémentaire peut aider la récupération.')}
    reasons.push(tr.text)}
  const cur=+S.profile.calAdjust||0;if(Math.abs(cur+delta)>400)delta=0,reasons.push('Les ajustements cumulés dépassent ±400 kcal : consultez un professionnel de santé avant d’aller plus loin.');
  return{delta,reasons}}
function weeklyView(c){const w=S.proposal;
  return`<div class="card"><h2>Bilan hebdomadaire</h2><p class="mu">Analyse du poids moyen, des calories réelles, des protéines, des séances et de la récupération. Les changements sont proposés, jamais appliqués automatiquement.</p><button data-a="wreview">Lancer le bilan</button>
  ${w?`<div style="margin-top:12px"><b>${w.delta?`Proposition : ${w.delta>0?'+':''}${w.delta} kcal/jour`:'Aucun changement de calories recommandé'}</b><ul class="mu">${w.reasons.map(r=>`<li>${esc(r)}</li>`).join('')}</ul>${w.delta?`<div class="row"><button data-a="wapply">Appliquer</button><button class="g" data-a="wrefuse">Refuser</button></div>`:''}</div>`:''}
  ${(S.adjLog||[]).length?`<p class="mu">Ajustement actuel : ${+S.profile.calAdjust||0} kcal. Historique : ${S.adjLog.slice(-5).map(a=>a.date+' ('+(a.d>0?'+':'')+a.d+')').join(', ')}</p>`:''}</div>`}

/* ---------- Notifications ---------- */
const REM=[['meal1','Rappel déjeuner','12:15','Pensez à saisir votre déjeuner.'],['meal2','Rappel dîner','19:45','Pensez à saisir votre dîner.'],['water','Hydratation','15:00','Un verre d’eau ? Pensez à votre objectif.'],['train','Entraînement','17:30','Une séance est prévue aujourd’hui.'],['weigh','Pesée','07:30','Pesée du matin (à jeun, même conditions).'],['daily','Bilan quotidien','21:00','Votre bilan nutritionnel du jour est prêt.'],['weekly','Bilan hebdomadaire','19:00','Dimanche : lancez votre bilan hebdomadaire.'],['prep','Préparation des repas','17:00','Dimanche : préparez vos repas de la semaine.']];
function notifView(){const n=S.notif;return`<div class="card"><div class="row sp"><h2 style="margin:0">Notifications</h2><button class="s ${n.on?'':'g'}" data-a="notifon">${n.on?'Activées':'Activer'}</button></div>
  <p class="mu">Maximum 4 par jour. Elles s’affichent tant que l’application est ouverte ou installée ; les notifications en arrière-plan fiables nécessitent un serveur Web Push (étape de déploiement, voir README).</p>
  ${REM.map(([k,l,t])=>{const it=n.items[k]||{on:false,time:t};return`<div class="item"><label style="margin:0;color:var(--tx);display:flex;gap:8px;align-items:center"><input type="checkbox" style="width:auto" data-a="nitem" data-v="${k}" ${it.on?'checked':''}>${l}</label><input type="time" style="width:110px" data-nt="${k}" value="${it.time}"></div>`}).join('')}</div>`}
function notifTick(){
  if(!S.profile||!S.notif.on||typeof Notification==='undefined'||Notification.permission!=='granted')return;
  const now=new Date(),hm=now.toTimeString().slice(0,5),td=TODAY();S.nf=S.nf||{};
  const cnt=Object.values(S.nf).filter(v=>v===td).length;if(cnt>=4)return;
  const c=calc(S.profile);
  for(const [k,l,t,msg] of REM){const it=S.notif.items[k];if(!it||!it.on||it.time!==hm||S.nf[k]===td)continue;
    if((k==='weekly'||k==='prep')&&now.getDay()!==0)continue;
    if(k==='train'&&(!sessionToday()||S.workouts[td]))continue;
    if(k==='weigh'&&S.weights[td])continue;
    if((k==='meal1'&&(S.log[td]||[]).some(e=>e.meal==='l'))||(k==='meal2'&&(S.log[td]||[]).some(e=>e.meal==='d')))continue;
    let body=msg;if(k==='daily'){const t=sumDay(td);body=`${nf(t.kcal)} / ${nf(c.target)} kcal · protéines ${nf(t.p)} / ${nf(c.pr)} g`}
    S.nf[k]=td;save();try{new Notification('FIT AI',{body})}catch(e){}break}}
setInterval(notifTick,30000);

/* ---------- Coach IA ---------- */
let chat={busy:0};
function buildContext(c){const td=TODAY(),t=sumDay(td),p=S.profile,s7=statsData(7,c);
  return{profil:{prenom:p.name,age:+p.age,sexe:p.sex,taille_cm:+p.height,poids_depart_kg:+p.weight,poids_actuel_kg:curW(),poids_objectif_kg:+p.targetWeight,niveau:LVL[p.level],objectif:GOALS[p.goal][0],allergies:p.allergies,intolerances:p.intol,detestes:p.hate,regime:p.diet,materiel:p.equip},
  objectifs:{kcal:r0(c.target),proteines_g:r0(c.pr),glucides_g:r0(c.carb),lipides_g:r0(c.fat),fibres_g:r0(c.fiber),eau_l:r1(c.water),ajustement_valide_kcal:+p.calAdjust||0},
  aujourdhui:{total:{kcal:r0(t.kcal),p:r0(t.p),c:r0(t.c),f:r0(t.f)},aliments:(S.log[td]||[]).map(e=>({repas:MEALS[e.meal],nom:e.name,qte:e.qty+e.unit,type_donnee:/déclar/.test(e.source)?'déclarée':/photo/i.test(e.source)?'estimation':/Recette/.test(e.source)?'calculée':'base alimentaire'})),eau_ml:S.water[td]||0,pas:S.steps[td]||0},
  sept_jours:{kcal_moy:r0(s7.kc),prot_moy:r0(s7.pr),jours_renseignes:s7.logged,seances:s7.wo,tendance_poids:trendInfo().text,poids:Object.keys(S.weights).sort().slice(-14).map(d=>[d,S.weights[d]])},
  seances_recentes:Object.keys(S.workouts).sort().slice(-4).map(d=>({date:d,nom:S.workouts[d].name,exos:S.workouts[d].exs.map(e=>({exo:ED[e.id]?.name,series:e.sets.map(z=>(z.kg||0)+'x'+z.reps)}))})),
  recuperation_moy:(()=>{const l=[...Array(7)].map((_,i)=>S.rec[addDays(td,-i)]).filter(Boolean);return l.length?{sommeil_h:r1(avg(l.map(x=>+x.sleep||0))),fatigue:r1(avg(l.map(x=>+x.fat)))}:null})()}}
const NUMW={un:1,deux:2,trois:3,quatre:4,cinq:5,six:6};
function localAnswer(q,c){
  const ql=q.toLowerCase(),t=sumDay(TODAY()),restK=c.target-t.kcal,restP=c.pr-t.p;
  const num=ql.match(/(\d)\s*(jours|j\b)/)||ql.match(/\b(un|deux|trois|quatre|cinq|six)\b\s*(jours|j\b)/);
  if(/programme|musculation|séance|entra[iî]nement/.test(ql)&&(num||/fais|crée|cr[eé]e|génère/.test(ql))){
    const d=num?(+num[1]||NUMW[num[1]]):(S.program?.days||4),eq=S.program?.eq||'g',pg=genProgram('muscle',d,eq,S.profile.level);chat.pending={type:'prog',pg};
    return{t:`Programme de musculation sur ${d} jours (${EQUIP[eq].toLowerCase()}) :\n`+pg.sessions.map(s=>`• ${s.name} : ${s.exs.map(e=>ED[e.id].name+' '+e.sets+'×'+e.reps).join(', ')}`).join('\n'),act:'Adopter ce programme'}}
  const kq=ql.match(/(\d{3,4})\s*(kcal|calories|cal\b)/),pq=ql.match(/(\d{2,3})\s*g?\s*(de\s*)?prot/);
  if(kq||/repas|manger|ce soir|dîner|dîn/.test(ql)&&!/adapté/.test(ql)){
    const k=kq?+kq[1]:Math.max(350,Math.min(900,restK)),p=pq?+pq[1]:Math.max(20,Math.round(restP>0?Math.min(restP,k/600*45):k/600*40));
    const L=pickRecipes({meal:'d',tags:[]},S.profile);if(!L.length)return{t:'Aucune recette ne respecte vos restrictions alimentaires.'};
    const r=buildRecipe(L[Math.floor(Math.random()*L.length)],k,p),tt=recTotals(r.ings);chat.pending={type:'meal',r};
    return{t:`Proposition : ${r.name}\n${r.ings.map(i=>`• ${FD[i.id].name} ${i.g} g`).join('\n')}\n= ${nf(tt.kcal)} kcal, ${r1(tt.p)} g de protéines, ${r1(tt.c)} g de glucides, ${r1(tt.f)} g de lipides (calculé à partir des ingrédients). ${r.reached?'':r.note}`,act:'Ajouter au dîner'}}
  if(/reste|restant/.test(ql)&&/calor|kcal/.test(ql))return{t:`Il vous reste ${nf(restK)} kcal aujourd’hui (${nf(t.kcal)} consommées sur ${nf(c.target)}). Données déclarées dans votre journal.`};
  if(/protéin/.test(ql))return{t:restP<=0?`Objectif atteint : ${nf(t.p)} g sur ${nf(c.pr)} g.`:`Il vous manque ${nf(restP)} g de protéines. Pour les compléter : ${[['skyr',200],['thon',100],['poulet',120]].map(([id,g])=>`${g} g de ${FD[id].name.split(' (')[0].toLowerCase()} (${r0(FD[id].per100.p*g/100)} g)`).join(', ou ')}.`};
  if(/adapté/.test(ql)){const pr=t.kcal?t.p/t.kcal*400:0;return{t:`Bilan du jour pour « ${GOALS[S.profile.goal][0]} » : ${nf(t.kcal)} / ${nf(c.target)} kcal, protéines ${nf(t.p)} / ${nf(c.pr)} g (${r0(pr)} g pour 400 kcal), fibres ${nf(t.fi)} / ${nf(c.fiber)} g. ${restK<0?'Vous dépassez votre cible.':'Vous restez dans votre cible.'} ${t.p<c.pr*(t.kcal/c.target)?'Votre apport en protéines est un peu bas par rapport au reste de la journée.':'Le rythme de protéines est bon.'}`}}
  if(/modifier|ajuster|augmenter mes calories|baisser mes calories|dois-je/.test(ql)){const w=weeklyReview(c);return{t:(w.delta?`Proposition : ${w.delta>0?'+':''}${w.delta} kcal/jour.\n`:'Pas de changement recommandé pour le moment.\n')+w.reasons.join('\n')+'\nRien n’est appliqué sans votre validation (Progression > Bilan hebdomadaire).'}}
  if(/évolution|semaine|poids|progress|penses/.test(ql)){const s=statsData(7,c);return{t:`${trendInfo().text}\nCette semaine : ${s.logged} jour(s) renseigné(s), ${s.kc?nf(s.kc)+' kcal':'—'} en moyenne, ${s.wo} séance(s).`}}
  return{t:'Je peux (en mode local) : calculer vos calories restantes, vos protéines manquantes, proposer un repas (« repas de 600 kcal et 50 g de protéines »), un programme (« programme sur 4 jours »), analyser votre évolution ou dire s’il faut modifier vos calories. Pour des conversations libres, connectez le serveur IA (voir README).'}}
function coach(){
  const m=S.ai.length?S.ai:[],badge=serverOK?'<span class="tag" style="background:var(--ok);color:#fff">IA connectée</span>':'<span class="tag">Mode local (sans serveur IA)</span>';
  const Q=['Combien de calories me reste-t-il aujourd’hui ?','Comment atteindre mes protéines ?','Prépare-moi un repas avec 600 calories et 50 g de protéines','Que penses-tu de mon évolution cette semaine ?','Dois-je modifier mes calories ?','Fais-moi un programme de musculation sur quatre jours'];
  return`<div class="row sp"><h1>Coach IA</h1>${badge}</div>
  <div class="card"><label style="display:flex;gap:8px;align-items:center;margin:0;color:var(--tx)"><input type="checkbox" style="width:auto" data-a="consent" ${S.aiConsent?'checked':''}>Autoriser l’IA à lire mon profil, journal, séances et statistiques</label><p class="mu" style="margin:6px 0 0">Sans cette autorisation, aucune donnée n’est envoyée au serveur IA. Le mode local calcule tout sur votre appareil.${serverOK&&window.__needTok?`<br><input id="tokIn" placeholder="Code d’accès du serveur" value="${esc(S.token||'')}" style="margin-top:6px">`:''}</p></div>
  <div class="card" style="min-height:120px">${m.length?m.map((x,i)=>`<div style="margin:8px 0;${x.r==='u'?'text-align:right':''}"><span style="display:inline-block;max-width:92%;text-align:left;padding:8px 12px;border-radius:14px;background:${x.r==='u'?'var(--ac)':'var(--bg)'};color:${x.r==='u'?'#fff':'var(--tx)'}">${esc(x.t).replace(/\n/g,'<br>')}</span>${x.act&&i===m.length-1&&chat.pending?`<div><button class="s" style="margin-top:6px" data-a="coachact">${esc(x.act)}</button></div>`:''}</div>`).join(''):'<p class="mu">Posez une question sur vos données, vos repas ou vos entraînements.</p>'}${chat.busy?'<p class="mu">…</p>':''}</div>
  <div class="row"><input id="cin" placeholder="Votre question"><button data-a="send">Envoyer</button></div><div style="margin-top:10px">${Q.map((q,i)=>`<span class="chip" data-a="qq" data-v="${i}">${q}</span>`).join('')}</div><p class="mu">Le coach ne remplace pas un avis médical. Il distingue vos données déclarées, issues de bases alimentaires, calculées et estimées.</p>`}
const QS=['Combien de calories me reste-t-il aujourd’hui ?','Comment atteindre mes protéines ?','Prépare-moi un repas avec 600 calories et 50 g de protéines','Que penses-tu de mon évolution cette semaine ?','Dois-je modifier mes calories ?','Fais-moi un programme de musculation sur quatre jours'];
async function ask(q){
  const c=calc(S.profile);S.ai.push({r:'u',t:q});chat.busy=1;chat.pending=null;render();
  let out=null;
  if(S.aiConsent&&serverOK!==false){try{const j=await post('/api/chat',{messages:S.ai.slice(-10).map(x=>({role:x.r==='u'?'user':'assistant',content:x.t})),context:buildContext(c)});out={t:j.text}}catch(e){if(/Failed|fetch|HTTP 404|abort/i.test(e.message))serverOK=false;out=null;if(!/Failed|fetch|HTTP 404|abort/i.test(e.message))out={t:'Le serveur IA a répondu par une erreur ('+e.message+'). Réponse locale :\n'+localAnswer(q,c).t}}}
  if(!out)out=localAnswer(q,c);
  S.ai.push({r:'a',t:out.t,act:out.act});S.ai=S.ai.slice(-40);chat.busy=0;save();render()}

/* ---------- Scans IA (photo d'assiette, étiquette) ---------- */
function photoHtml(s){return`<p class="mu"><b>Estimation :</b> les portions et valeurs issues d’une photo sont approximatives. Vous pouvez corriger chaque aliment et chaque quantité avant validation. Nécessite le serveur IA.</p><input type="file" accept="image/*" capture="environment" id="vph">${s.busy?'<p class="mu">Analyse…</p>':''}${s.err?`<p style="color:#e5484d">${esc(s.err)}</p>`:''}
  ${(s.plate||[]).map((x,i)=>`<div class="item"><div class="grow"><b>${esc(x.name)}</b>${x.id?'':`<div class="mu">Absent de la base : <a href="#" data-a="platesearch" data-v="${i}">chercher</a></div>`}</div>${x.id?`<input type="number" style="width:90px" data-pi="${i}" value="${x.g}"> g`:''}<button class="x" data-a="platedel" data-v="${i}">✕</button></div>`).join('')}
  ${(s.plate||[]).some(x=>x.id)?'<div id="pltot" class="card" style="margin-top:8px"></div><button data-a="plateok">Valider ces aliments</button>':''}`}
function plateTot(){const el=$('#pltot');if(!el||!sheet.plate)return;const t=recTotals(sheet.plate.filter(x=>x.id).map(x=>({id:x.id,g:+x.g||0})));el.innerHTML=`<b>≈ ${nf(t.kcal)} kcal</b> (estimation) · P ${r0(t.p)} g · G ${r0(t.c)} g · L ${r0(t.f)} g`}
function labelHtml(s){return`<p class="mu">Photographiez le tableau de valeurs nutritionnelles. L’IA lit les chiffres (elle ne les invente pas) ; vous les vérifiez ensuite. Nécessite le serveur IA.</p><input type="file" accept="image/*" capture="environment" id="vlb">${s.busy?'<p class="mu">Lecture…</p>':''}${s.err?`<p style="color:#e5484d">${esc(s.err)}</p>`:''}`}
async function visionSend(kind,file){
  sheet.busy=1;sheet.err='';render();
  try{const d=await resizeImg(file,1280,.82);const j=await post('/api/vision',{kind,image:d.split(',')[1],foods:FOODS.map(f=>[f.id,f.name])});
    if(kind==='plate'){sheet.plate=(j.items||[]).map(i=>({id:FD[i.id]?i.id:null,name:FD[i.id]?FD[i.id].name:String(i.name||'Aliment'),g:Math.max(5,r5(+i.grams||100))}));if(!sheet.plate.length)sheet.err='Aucun aliment reconnu.'}
    else{const v=j.per100||{};if(v.kcal==null){sheet.err='Valeurs illisibles : réessayez avec une photo plus nette ou saisissez à la main.'}else{sheet.pre={name:j.name||'',brand:j.brand||'',unit:j.unit==='ml'?'ml':'g',per100:{kcal:+v.kcal||0,p:+v.p||0,c:+v.c||0,f:+v.f||0,fi:+v.fi||0,su:+v.su||0,salt:+v.salt||0}};sheet.mode='manual'}}
  }catch(e){sheet.err=/Failed|fetch|404|abort/i.test(e.message)?'Le serveur IA n’est pas accessible. Cette fonction nécessite de lancer le serveur FIT AI avec une clé API (voir README).':'Erreur : '+e.message}
  sheet.busy=0;render()}

/* ---------- Actions ---------- */
const X_EXTRA={
  subtab(v){nutSub=v;render()},
  rqtag(v){rqRead();rq.tags=rq.tags.includes(v)?rq.tags.filter(x=>x!==v):[...rq.tags,v];rq.idx=0;render()},
  rqgen(){rq.idx=0;rqLocal(calc(S.profile));render()},rqother(){rq.idx++;rqLocal(calc(S.profile));render()},
  async rqai(){rqRead();const c=calc(S.profile),k=rq.kcal??Math.round(c.target*.33/10)*10,p=rq.prot??Math.round(c.pr*.33);
    if(!S.aiConsent){rq.err='Activez d’abord l’autorisation dans l’onglet Coach IA (vos restrictions alimentaires sont envoyées au serveur IA).';render();return}rq.busy=1;rq.err='';render();
    try{const j=await post('/api/recipe',{request:{kcal:k,prot:p,tags:rq.tags,avail:rq.avail,meal:rq.meal,restrictions:{allergies:S.profile.allergies,intol:S.profile.intol,hate:S.profile.hate,diet:S.profile.diet,goal:GOALS[S.profile.goal][0]}},foods:FOODS.map(f=>[f.id,f.name])});
      const ings=(j.ingredients||[]).filter(i=>FD[i.id]&&+i.grams>0).map(i=>({id:i.id,g:r5(+i.grams)}));if(ings.length<2)throw new Error('recette invalide');
      rq.res={name:String(j.name||'Recette IA'),e:'🍽️',prep:+j.prep||null,cook:+j.cook??null,steps:(j.steps||[]).map(String),servings:1,ings,origin:'Texte proposé par l’IA ; valeurs nutritionnelles calculées par FIT AI à partir des ingrédients',note:''}}
    catch(e){rq.err=/Failed|fetch|404|abort/i.test(e.message)?'Le serveur IA n’est pas accessible. Utilisez « Générer » (moteur local) ou lancez le serveur (voir README).':'Erreur IA : '+e.message}
    rq.busy=0;render()},
  rqlog(){const m=$('#rlm').value;(S.log[day]=S.log[day]||[]).push(...rq.res.ings.map(i=>({id:uid(),meal:m,name:FD[i.id].name,brand:'',qty:i.g,unit:'g',state:'',per100:FD[i.id].per100,source:SRC.rec})));save();nutSub='log';render()},
  menugen(){genMenu(calc(S.profile));render()},
  mlog(v){const[i,k]=v.split('-'),r=S.menu.days[+i][k];(S.log[day]=S.log[day]||[]).push(...r.ings.map(x=>({id:uid(),meal:k==='s'?'s':k,name:FD[x.id].name,brand:'',qty:x.g,unit:'g',state:'',per100:FD[x.id].per100,source:SRC.rec})));save();nutSub='log';render()},
  shopck(v){S.shop[v]=!S.shop[v];save();render()},shopclear(){S.shop={};save();render()},
  bsave(){const o={};BF.forEach(([k])=>{const v=$('#b_'+k).value;if(v!=='')o[k]=+v});if(Object.keys(o).length){S.body[TODAY()]=Object.assign(S.body[TODAY()]||{},o);save()}render()},
  bmetric(v){bm=v;render()},
  async phdel(v){PH=PH.filter(p=>p.id!==v);try{const d=await idb();d.transaction('photos','readwrite').objectStore('photos').delete(v)}catch(e){}render()},
  rsave(){S.rec[TODAY()]={sleep:+$('#r_sleep').value||null,fat:+$('#r_fat').value,sore:+$('#r_sore').value,rec:+$('#r_rec').value};if(S.rec[TODAY()].sleep)S.profile.sleep=S.rec[TODAY()].sleep;save();render()},
  statp(v){statP=+v;render()},
  wreview(){S.proposal=weeklyReview(calc(S.profile));save();render()},
  wapply(){const d=S.proposal.delta;S.profile.calAdjust=(+S.profile.calAdjust||0)+d;(S.adjLog=S.adjLog||[]).push({date:TODAY(),d});S.proposal=null;save();render()},
  wrefuse(){S.proposal=null;save();render()},
  notifon(){if(S.notif.on){S.notif.on=false;save();render();return}
    try{Notification.requestPermission().then(p=>{S.notif.on=p==='granted';save();render()})}catch(e){}},
  nitem(v){const it=S.notif.items[v]||(S.notif.items[v]={on:false,time:REM.find(r=>r[0]===v)[2]});it.on=!it.on;save()},
  consent(){S.aiConsent=!S.aiConsent;save();render()},
  send(){const el=$('#cin'),q=el.value.trim();if(q&&!chat.busy)ask(q)},qq(v){if(!chat.busy)ask(QS[+v])},
  coachact(){const p=chat.pending;if(!p)return;if(p.type==='prog'){S.program=p.pg;tab='tr'}else if(p.type==='meal'){(S.log[TODAY()]=S.log[TODAY()]||[]).push(...p.r.ings.map(i=>({id:uid(),meal:'d',name:FD[i.id].name,brand:'',qty:i.g,unit:'g',state:'',per100:FD[i.id].per100,source:SRC.rec})));tab='nut';nutSub='log';day=TODAY()}chat.pending=null;save();render()},
  platedel(v){sheet.plate.splice(+v,1);render()},platesearch(v){const n=sheet.plate[+v].name;sheet={meal:sheet.meal,mode:'search',q:n,res:[]};render()},
  plateok(){(S.log[day]=S.log[day]||[]).push(...sheet.plate.filter(x=>x.id).map(x=>({id:uid(),meal:sheet.meal,name:FD[x.id].name,brand:'',qty:+x.g||0,unit:'g',state:'',per100:FD[x.id].per100,source:SRC.ph})));save();sheet=null;render()}
};
document.addEventListener('input',e=>{const t=e.target;
  if(t.classList&&t.classList.contains('rq-g')&&rq.res){rq.res.ings[+t.dataset.i].g=+t.value||0;$('#rtot').innerHTML=rtotHtml(rq.res)}
  if(t.dataset&&t.dataset.pi!==undefined&&sheet&&sheet.plate){sheet.plate[+t.dataset.pi].g=+t.value||0;plateTot()}
  if(t.id==='tokIn'){S.token=t.value;save()}});
document.addEventListener('change',async e=>{const t=e.target;
  if(t.dataset&&t.dataset.nt){const it=S.notif.items[t.dataset.nt]||(S.notif.items[t.dataset.nt]={on:false});it.time=t.value;save()}
  if(t.id==='ph'&&t.files[0]){try{const data=await resizeImg(t.files[0],800,.75),p={id:uid(),date:TODAY(),data};PH.push(p);try{const d=await idb();d.transaction('photos','readwrite').objectStore('photos').put(p)}catch(x){}render()}catch(x){}}
  if(t.id==='vph'&&t.files[0])visionSend('plate',t.files[0]);
  if(t.id==='vlb'&&t.files[0])visionSend('label',t.files[0])});
function idb(){return new Promise((res,rej)=>{if(!window.indexedDB)return rej();const r=indexedDB.open('fitai',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
(async()=>{try{const d=await idb();d.transaction('photos').objectStore('photos').getAll().onsuccess=ev=>{PH=ev.target.result||[];if(typeof render==='function'&&S&&S.profile)render()}}catch(e){}})();
