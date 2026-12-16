const $=s=>document.querySelector(s),K='fitai_v1';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const r0=n=>Math.round(n||0),r1=n=>Math.round((n||0)*10)/10;
const fresh=()=>({profile:null,log:{},water:{},steps:{},weights:{},fav:[],recent:[],goals:[],theme:null,program:null,workouts:{},body:{},rec:{},menu:null,shop:{},notif:{on:false,items:{}},nf:{},aiConsent:false,ai:[],proposal:null,adjLog:[],token:''});
let S;try{S=Object.assign(fresh(),JSON.parse(localStorage.getItem(K)||'{}'))}catch(e){S=fresh()}
const save=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}};
const ds=d=>{const z=new Date(d.getTime()-d.getTimezoneOffset()*6e4);return z.toISOString().slice(0,10)};
const addDays=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return ds(d)};
const TODAY=()=>ds(new Date());
let tab='home',day=TODAY(),range=30,sheet=null,editing=false,nutSub='log';
const MEALS={b:'Petit-déjeuner',l:'Déjeuner',d:'Dîner',s:'Collations',dr:'Boissons',su:'Compléments'};
const GOALS={mass:['Prise de masse',.10],clean:['Prise de masse propre',.06],cut:['Sèche',-.15],maint:['Maintien',0],recomp:['Recomposition corporelle',-.05]};
const ACT={sed:['Sédentaire',1.2],light:['Légère',1.375],mod:['Modérée',1.55],high:['Élevée',1.725]};
const LVL={beg:'Débutant',int:'Intermédiaire',adv:'Avancé'};

/* ---------- Moteur métabolique déterministe ---------- */
function calc(p){
  const w=+p.weight,h=+p.height,a=+p.age,m=p.sex==='m';
  const bmr=10*w+6.25*h-5*a+(m?5:-161);
  let mult=ACT[p.activity][1];const notes=[`Activité « ${ACT[p.activity][0].toLowerCase()} » : facteur ×${mult}`];
  if(+p.steps>=12000&&mult<1.725){mult=Math.min(1.725,mult+.05);notes.push('Pas quotidiens élevés : +0,05 au facteur')}
  const tdee=bmr*mult,pct=GOALS[p.goal][1];
  let target=tdee*(1+pct)+(+p.calAdjust||0);if(+p.calAdjust)notes.push(`Ajustement validé par vous : ${p.calAdjust>0?'+':''}${p.calAdjust} kcal`);const floor=Math.max(bmr,m?1500:1200);
  if(target<floor){target=floor;notes.push(`Plancher de sécurité appliqué (${r0(floor)} kcal) : jamais de restriction excessive`)}
  const pr=(p.goal==='cut'||p.goal==='recomp'?2.2:2.0)*w,fat=Math.max(.8*w,.25*target/9),carb=Math.max(0,(target-pr*4-fat*9)/4);
  return{bmr,tdee,target,pr,fat,carb,fiber:14*target/1000,water:(35*w+(+p.sessions>=3?500:0))/1000,mult,pct,notes};
}
const sumDay=d=>{const t={kcal:0,p:0,c:0,f:0,fi:0,su:0,salt:0};(S.log[d]||[]).forEach(e=>{for(const k in t)t[k]+=(e.per100[k]||0)*e.qty/100});return t};
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
function wAvg(endDay,n=7){const v=[];for(let i=0;i<n;i++){const x=S.weights[addDays(endDay,-i)];if(x)v.push(x)}return{v:avg(v),n:v.length}}
function curW(){const k=Object.keys(S.weights).sort();return k.length?S.weights[k[k.length-1]]:+S.profile.weight}
function consistency(c){let ok=0;for(let i=0;i<7;i++){const t=sumDay(addDays(TODAY(),-i)).kcal;if(t>0&&Math.abs(t-c.target)/c.target<=.1)ok++}return Math.round(ok/7*100)}

/* ---------- Rendu ---------- */
const ICON={home:'<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',nut:'<path d="M12 7c-3-3-8-1-8 4 0 5 4 10 8 10s8-5 8-10c0-5-5-7-8-4zM12 7c0-2 1-4 3-5"/>',tr:'<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>',pr:'<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',ai:'<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>'};
const TABS=[['home','Accueil'],['nut','Nutrition'],['tr','Entraînement'],['pr','Progression'],['ai','Coach IA']];
function render(){
  document.documentElement.dataset.theme=S.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
  if(!S.profile||editing){$('#nav').style.display='none';$('#app').innerHTML=onboarding();return}
  $('#nav').style.display='flex';
  $('#nav').innerHTML=TABS.map(([k,l])=>`<button class="${tab===k?'on':''}" data-a="tab" data-v="${k}"><svg viewBox="0 0 24 24">${ICON[k]}</svg>${l}</button>`).join('');
  const c=calc(S.profile);
  $('#app').innerHTML={home:()=>home(c),nut:()=>nutrition(c),tr:train,pr:progress,ai:coach}[tab]();
  $('#modal').innerHTML=sheet?sheetHtml():wk?wkHtml():'';
}
const soon=(t,m)=>`<h1>${t}</h1><div class="card"><h3>Pas encore développé</h3><p class="mu">${m}</p><p class="mu">Je préfère ne pas afficher de boutons factices : cette section sera activée à l’étape correspondante.</p></div>`;

function ring(v,max){const R=54,C=2*Math.PI*R,p=Math.min(1,v/max);return`<svg viewBox="0 0 130 130" width="130" height="130"><circle cx="65" cy="65" r="${R}" fill="none" stroke="var(--bd)" stroke-width="12"/><circle cx="65" cy="65" r="${R}" fill="none" stroke="${v>max*1.05?'#e5484d':'var(--ac)'}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C*p} ${C}" transform="rotate(-90 65 65)"/></svg>`}
const mbar=(l,v,m,col,u='g')=>`<div class="row sp"><span>${l}</span><span class="mu">${r0(v)} / ${r0(m)} ${u}</span></div><div class="bar"><i style="width:${Math.min(100,v/m*100)}%;background:${col}"></i></div>`;

function home(c){
  const p=S.profile,t=sumDay(TODAY()),td=TODAY(),w=curW(),tw=+p.targetWeight,w0=+p.weight;
  const prog=tw===w0?100:Math.max(0,Math.min(100,(w-w0)/(tw-w0)*100));
  const water=S.water[td]||0,steps=S.steps[td]||0,now=new Date(),dayPct=Math.round((now.getHours()*60+now.getMinutes())/14.4);
  return`<div class="row sp"><h1>Salut ${esc(p.name)} 👋</h1><button class="g s" data-a="settings">⚙︎ Profil</button></div>
  <div class="card"><div class="row"><div style="position:relative;width:130px;height:130px">${ring(t.kcal,c.target)}<div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center"><div><div class="big">${r0(c.target-t.kcal)}</div><div class="mu">kcal restantes</div></div></div></div>
  <div class="grow"><div class="mu">Consommées</div><b>${r0(t.kcal)} kcal</b><div class="mu" style="margin-top:6px">Objectif ${GOALS[p.goal][0]}</div><b>${r0(c.target)} kcal</b><div class="mu" style="margin-top:6px">Journée : ${dayPct}% écoulée · ${r0(t.kcal/c.target*100)}% mangé</div></div></div></div>
  <div class="card"><h2>Macros</h2>${mbar('Protéines',t.p,c.pr,'var(--p)')}${mbar('Glucides',t.c,c.carb,'var(--c)')}${mbar('Lipides',t.f,c.fat,'var(--f)')}${mbar('Fibres',t.fi,c.fiber,'var(--ok)')}</div>
  <div class="grid2"><div class="card"><h3>Hydratation</h3><div class="big">${r1(water/1000)} L</div><div class="mu">objectif ${r1(c.water)} L</div><div class="bar"><i style="width:${Math.min(100,water/10/c.water)}%;background:var(--p)"></i></div><button class="s" data-a="water" data-v="250">+250 ml</button> <button class="s g" data-a="water" data-v="-250">−</button></div>
  <div class="card"><h3>Pas</h3><div class="big">${steps.toLocaleString('fr-FR')}</div><div class="mu">saisie manuelle</div><input type="number" id="stepsIn" placeholder="Pas du jour" style="margin:8px 0"><button class="s" data-a="steps">Enregistrer</button></div></div>
  <div class="grid2"><div class="card"><h3>Poids</h3><div class="big">${r1(w)} kg</div><div class="mu">objectif ${tw} kg</div><div class="bar"><i style="width:${prog}%;background:var(--ok)"></i></div><div class="mu">${r0(prog)}% du chemin</div></div>
  <div class="card"><h3>Régularité</h3><div class="big">${consistency(c)}%</div><div class="mu">jours des 7 derniers à ±10% de l’objectif</div><h3 style="margin-top:10px">Entraînement du jour</h3><div class="mu">${todayWorkoutText()}</div></div></div>
  <div class="card"><h2>Comment c’est calculé</h2><p class="mu" style="margin:0">BMR ${r0(c.bmr)} kcal × ${c.mult} = dépense ${r0(c.tdee)} kcal/jour ${c.pct?`· ${c.pct>0?'+':''}${r0(c.pct*100)}% pour « ${GOALS[p.goal][0]} »`:''}.</p>
  <details><summary>Détail</summary><p class="mu">Formule Mifflin-St Jeor : 10×poids + 6,25×taille − 5×âge ${p.sex==='m'?'+ 5':'− 161'}. ${c.notes.join('. ')}. Protéines ${r1(c.pr/p.weight)} g/kg, lipides ≥ 0,8 g/kg, glucides = le reste, fibres 14 g/1000 kcal, eau 35 ml/kg. Ces chiffres sont des estimations de départ, à ajuster d’après l’évolution réelle de votre poids moyen, jamais d’après une seule pesée.</p></details></div>`;
}

function nutrition(c){
  const sub=`<div style="margin-bottom:10px">${[['log','Journal'],['rec','Recettes'],['menu','Menus'],['shop','Courses']].map(([k,l])=>`<span class="chip ${nutSub===k?'on':''}" data-a="subtab" data-v="${k}">${l}</span>`).join('')}</div>`;
  if(nutSub==='rec')return'<h1>Nutrition</h1>'+sub+recipesView(c);if(nutSub==='menu')return'<h1>Nutrition</h1>'+sub+menuView(c);if(nutSub==='shop')return'<h1>Nutrition</h1>'+sub+shopView();
  const t=sumDay(day),list=S.log[day]||[],isT=day===TODAY();
  const meals=Object.entries(MEALS).map(([k,l])=>{const es=list.filter(e=>e.meal===k),kc=es.reduce((a,e)=>a+e.per100.kcal*e.qty/100,0);
    return`<div class="card"><div class="row sp"><h2 style="margin:0">${l} <span class="mu">${r0(kc)} kcal</span></h2><div><button class="s g" data-a="copy" data-v="${k}">Copier hier</button> <button class="s" data-a="add" data-v="${k}">+ Ajouter</button></div></div>
    ${es.map(e=>`<div class="item"><div class="grow"><b>${esc(e.name)}</b> ${e.brand?`<span class="mu">${esc(e.brand)}</span>`:''}<div class="mu">${e.qty} ${e.unit} · ${e.state==='cuit'?'cuit':e.state==='cru'?'cru':''} P${r0(e.per100.p*e.qty/100)} G${r0(e.per100.c*e.qty/100)} L${r0(e.per100.f*e.qty/100)} <span class="tag">${esc(e.source)}</span></div></div><b>${r0(e.per100.kcal*e.qty/100)}</b><button class="x" data-a="fav" data-v="${e.id}" title="Favori">☆</button><button class="x" data-a="del" data-v="${e.id}">✕</button></div>`).join('')}</div>`}).join('');
  return`<h1>Nutrition</h1>${sub}<div class="card row sp"><button class="g s" data-a="day" data-v="-1">‹</button><div style="text-align:center"><b>${isT?'Aujourd’hui':new Date(day+'T12:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})}</b><div class="mu">${r0(t.kcal)} / ${r0(c.target)} kcal · P ${r0(t.p)} · G ${r0(t.c)} · L ${r0(t.f)}</div></div><button class="g s" data-a="day" data-v="1">›</button></div>${meals}
  <div class="card mu">Fibres ${r0(t.fi)} g · Sucres ${r0(t.su)} g · Sel ${r1(t.salt)} g. Valeurs issues d’Open Food Facts (données collaboratives) ou saisies par vous : à vérifier sur l’emballage en cas de doute.</div>`;
}

function progress(){
  const keys=Object.keys(S.weights).sort(),td=TODAY(),from=addDays(td,-range),pts=keys.filter(k=>k>=from).map(k=>[k,S.weights[k]]);
  const g=GOALS[S.profile.goal];let chart='<p class="mu">Ajoutez au moins deux pesées pour voir la courbe.</p>';
  if(pts.length>=2){const W=320,H=140,xs=pts.map(p=>(new Date(p[0])-new Date(from))/864e5),ys=pts.map(p=>p[1]),mn=Math.min(...ys)-.5,mx=Math.max(...ys)+.5,X=x=>10+x/range*(W-20),Y=y=>H-10-(y-mn)/(mx-mn)*(H-20);
    const ma=pts.map(p=>[p[0],wAvg(p[0]).v]);
    chart=`<svg viewBox="0 0 ${W} ${H}" width="100%"><polyline fill="none" stroke="var(--mu)" stroke-width="1.5" points="${pts.map((p,i)=>X(xs[i])+','+Y(p[1])).join(' ')}"/>${pts.map((p,i)=>`<circle cx="${X(xs[i])}" cy="${Y(p[1])}" r="2.5" fill="var(--mu)"/>`).join('')}<polyline fill="none" stroke="var(--ac)" stroke-width="3" points="${ma.map((p,i)=>X(xs[i])+','+Y(p[1])).join(' ')}"/></svg><div class="mu">Gris : pesées · Orange : moyenne sur 7 jours · ${r1(mn+.5)}–${r1(mx-.5)} kg</div>`}
  const trend=trendInfo().text;
  return`<h1>Progression</h1><div class="card"><h2>Poids du jour</h2><div class="row"><input type="number" step="0.1" id="wIn" placeholder="kg" value="${S.weights[td]||''}"><button data-a="weight">Enregistrer</button></div></div>
  <div class="card"><div class="row sp"><h2 style="margin:0">Courbe</h2><div>${[[7,'7 j'],[30,'30 j'],[90,'3 m'],[180,'6 m'],[365,'1 an']].map(([n,l])=>`<span class="chip ${range===n?'on':''}" data-a="range" data-v="${n}">${l}</span>`).join('')}</div></div>${chart}<p>${trend}</p></div>
  <div class="card"><h2>Objectif</h2><p class="mu" style="margin:0 0 8px">Actuel : ${g[0]}. Changer d’objectif conserve tout l’historique.</p>${Object.entries(GOALS).map(([k,v])=>`<span class="chip ${S.profile.goal===k?'on':''}" data-a="goal" data-v="${k}">${v[0]}</span>`).join('')}</div>
  <div class="card"><h2>Données</h2><div class="row"><button class="g s" data-a="export">Exporter (JSON)</button><button class="g s" data-a="theme">Mode clair/sombre</button><button class="g s" data-a="wipe" style="color:#e5484d">Supprimer mon compte</button></div><p class="mu">Toutes les données restent sur votre appareil.</p></div>`+weeklyView(calc(S.profile))+statsView(calc(S.profile))+bodyView()+recView()+notifView();
}

/* ---------- Onboarding / profil ---------- */
function onboarding(){
  const p=S.profile||{name:'',age:'',sex:'m',height:'',weight:'',targetWeight:'',bf:'',level:'beg',sessions:3,activity:'mod',job:'',steps:8000,sleep:7,allergies:'',intol:'',prefs:'',hate:'',diet:'',budget:'',cook:'',equip:'',goal:'mass'};
  const o=(m,v)=>Object.entries(m).map(([k,x])=>`<option value="${k}" ${v===k?'selected':''}>${Array.isArray(x)?x[0]:x}</option>`).join('');
  const f=(id,l,t='text',ph='')=>`<label>${l}</label><input name="${id}" type="${t}" step="any" value="${esc(p[id])}" placeholder="${ph}">`;
  return`<h1>${S.profile?'Mon profil':'Bienvenue sur FIT AI'}</h1><p class="mu">${S.profile?'Modifiez vos informations : tout est recalculé.':'Quelques questions pour calculer vos objectifs. Les champs * sont nécessaires.'}</p>
  <form id="pf" class="card">${f('name','Prénom ou pseudo *')}<div class="grid2"><div>${f('age','Âge *','number')}</div><div><label>Sexe (équations métaboliques) *</label><select name="sex">${o({m:'Homme',f:'Femme'},p.sex)}</select></div><div>${f('height','Taille (cm) *','number')}</div><div>${f('weight','Poids actuel (kg) *','number')}</div><div>${f('targetWeight','Poids objectif (kg) *','number')}</div><div>${f('bf','Masse grasse % (si connue)','number')}</div></div>
  <label>Niveau sportif</label><select name="level">${o(LVL,p.level)}</select>${f('sessions','Entraînements par semaine','number')}
  <label>Activité quotidienne</label><select name="activity">${o(ACT,p.activity)}</select>${f('job','Métier et activité physique')}${f('steps','Pas moyens par jour','number')}${f('sleep','Heures de sommeil','number')}
  ${f('allergies','Allergies alimentaires')}${f('intol','Intolérances')}${f('prefs','Préférences alimentaires')}${f('hate','Aliments détestés')}${f('diet','Régime éventuel')}${f('budget','Budget alimentaire hebdomadaire (€)','number')}${f('cook','Temps pour cuisiner (min/jour)','number')}${f('equip','Matériel d’entraînement')}
  <label>Objectif *</label><select name="goal">${o(GOALS,p.goal)}</select><p class="mu" id="err" style="color:#e5484d"></p><div class="row"><button type="submit" class="grow">${S.profile?'Enregistrer':'Calculer mes objectifs'}</button>${S.profile?'<button type="button" class="g" data-a="cancel">Annuler</button>':''}</div></form>`;
}
document.addEventListener('submit',e=>{if(e.target.id!=='pf')return;e.preventDefault();
  const d=Object.fromEntries(new FormData(e.target));const n=k=>+d[k];
  if(!d.name.trim()||!(n('age')>=14&&n('age')<=100)||!(n('height')>=120&&n('height')<=230)||!(n('weight')>=30&&n('weight')<=300)||!(n('targetWeight')>=30&&n('targetWeight')<=300)){$('#err').textContent='Vérifiez nom, âge (14-100), taille (120-230), poids et poids objectif.';return}
  const first=!S.profile;if(!first&&S.profile.goal!==d.goal)S.goals.push({date:TODAY(),goal:d.goal});if(first){S.goals.push({date:TODAY(),goal:d.goal});S.weights[TODAY()]=n('weight')}
  S.profile=d;editing=false;save();render()});

/* ---------- Ajout d’aliment ---------- */
const NUT=['kcal','p','c','f','fi','su','salt'];
function fromOFF(x){const n=x.nutriments||{};if(!x.product_name)return null;
  const kcal=n['energy-kcal_100g']??(n.energy_100g?n.energy_100g/4.184:null);if(kcal==null)return null;
  return{name:x.product_name,brand:(x.brands||'').split(',')[0],code:x.code,per100:{kcal,p:n.proteins_100g||0,c:n.carbohydrates_100g||0,f:n.fat_100g||0,fi:n.fiber_100g||0,su:n.sugars_100g||0,salt:n.salt_100g||0},ingredients:x.ingredients_text,allergens:x.allergens_tags,source:SRC.off,unit:'g'}}
async function off(url){const r=await fetch(url);if(!r.ok)throw new Error('http '+r.status);return r.json()}
let stream=null,scanTimer=null;
function stopCam(){clearInterval(scanTimer);if(stream)stream.getTracks().forEach(t=>t.stop());stream=null}
function sheetHtml(){
  const s=sheet;let body='';
  if(s.sel){const f=s.sel,q=s.qty||100,k=x=>f.per100[x]*q/100;
    body=`<h2>${esc(f.name)}</h2><div class="mu">${esc(f.brand||'')} · ${esc(f.source)}</div><div class="mu">Pour 100 ${f.unit} : ${r0(f.per100.kcal)} kcal · P ${r1(f.per100.p)} · G ${r1(f.per100.c)} · L ${r1(f.per100.f)} · fibres ${r1(f.per100.fi)} · sucres ${r1(f.per100.su)} · sel ${r1(f.per100.salt)}</div>
    ${f.ingredients?`<details><summary>Ingrédients et allergènes</summary><p class="mu">${esc(f.ingredients)}</p>${f.allergens?.length?`<p class="mu">Allergènes : ${esc(f.allergens.map(a=>a.replace(/^..:/,'')).join(', '))}</p>`:''}</details>`:''}
    <label>Quantité (${f.unit})</label><input type="number" id="qIn" value="${q}"><label>État de pesée</label><select id="stIn"><option value="">Non précisé / produit</option><option value="cru">Pesé cru</option><option value="cuit">Pesé cuit</option></select><p class="mu">Les valeurs /100 g doivent correspondre à l’état choisi (cru ≠ cuit).</p>
    <div class="card" id="prev"><b>${r0(k('kcal'))} kcal</b> · P ${r1(k('p'))} g · G ${r1(k('c'))} g · L ${r1(k('f'))} g</div><div class="row"><button class="grow" data-a="confirm">Ajouter au ${MEALS[s.meal].toLowerCase()}</button><button class="g" data-a="back">Retour</button></div>`;
  }else{
    const tabs=[['search','Recherche'],['scan','Code-barres'],['manual','Manuel'],['photo','Photo'],['label','Étiquette'],['fav','Favoris / récents']];
    body=`<div class="row sp"><h2 style="margin:0">${MEALS[s.meal]}</h2><button class="x" data-a="close">✕</button></div><div style="margin:10px 0">${tabs.map(([k,l])=>`<span class="chip ${s.mode===k?'on':''}" data-a="mode" data-v="${k}">${l}</span>`).join('')}</div>`;
    if(s.mode==='search')body+=`<div class="row"><input id="qs" placeholder="Ex : skyr nature, riz basmati…" value="${esc(s.q||'')}"><button data-a="search">OK</button></div>${s.busy?'<p class="mu">Recherche…</p>':''}${s.err?`<p class="mu" style="color:#e5484d">${esc(s.err)}</p>`:''}${(s.res||[]).map((f,i)=>`<div class="item" data-a="pick" data-v="${i}" style="cursor:pointer"><div><b>${esc(f.name)}</b><div class="mu">${esc(f.brand)}</div></div><span>${r0(f.per100.kcal)} kcal/100</span></div>`).join('')}`;
    if(s.mode==='scan')body+=`<div class="row"><input id="ean" inputmode="numeric" placeholder="Code EAN-13" value="${esc(s.ean||'')}"><button data-a="ean">Chercher</button></div>${'BarcodeDetector' in window?'<p><button class="g s" data-a="cam">Scanner avec la caméra</button></p><video id="cam" playsinline muted style="width:100%;border-radius:12px;display:none"></video>':'<p class="mu">Scan caméra non pris en charge ici : saisissez le code sous le code-barres.</p>'}${s.busy?'<p class="mu">Recherche…</p>':''}${s.err?`<p class="mu" style="color:#e5484d">${esc(s.err)}</p>`:''}`;
    if(s.mode==='photo')body+=photoHtml(s);if(s.mode==='label')body+=labelHtml(s);
    if(s.mode==='manual'){const pr=s.pre||{per100:{}};body+=`${s.pre?'<p class="mu" style="color:var(--c)">Extrait de l’étiquette par IA : vérifiez chaque valeur avant de continuer.</p>':''}<label>Nom</label><input id="mn" value="${esc(pr.name||'')}"><label>Marque (optionnel)</label><input id="mb" value="${esc(pr.brand||'')}"><p class="mu">Valeurs pour 100 g (ou 100 ml), lues sur l’emballage :</p><div class="grid2">${[['kcal','Calories'],['p','Protéines'],['c','Glucides'],['f','Lipides'],['fi','Fibres'],['su','Sucres'],['salt','Sel (g)']].map(([k,l])=>`<div><label>${l}</label><input type="number" step="any" id="m_${k}" value="${pr.per100[k]??''}"></div>`).join('')}</div><label>Unité</label><select id="mu"><option value="g">g</option><option value="ml">ml</option></select><p><button data-a="manual">Continuer</button></p>${s.err?`<p style="color:#e5484d">${esc(s.err)}</p>`:''}`}
    if(s.mode==='fav'){const L=[...S.fav.map(f=>({...f,fv:1})),...S.recent.filter(r=>!S.fav.some(f=>f.name===r.name))];body+=L.length?L.map((f,i)=>`<div class="item" data-a="pickfav" data-v="${i}" style="cursor:pointer"><div><b>${f.fv?'★ ':''}${esc(f.name)}</b><div class="mu">${esc(f.brand||'')}</div></div><span>${r0(f.per100.kcal)} kcal/100</span></div>`).join(''):'<p class="mu">Aucun favori ni aliment récent pour l’instant.</p>';s.list=L}
  }
  return`<div class="sheet" data-a="shade"><div>${body}</div></div>`;
}

/* ---------- Actions ---------- */
const uid=()=>Math.random().toString(36).slice(2,10);
const A={...X_TRAIN,...X_EXTRA,
  tab(v){tab=v;render();scrollTo(0,0)},
  settings(){editing=true;render()},cancel(){editing=false;render()},
  day(v){const n=addDays(day,+v);if(n<=TODAY()){day=n;render()}},
  water(v){const t=TODAY();S.water[t]=Math.max(0,(S.water[t]||0)+ +v);save();render()},
  steps(){const v=+$('#stepsIn').value;if(v>=0&&$('#stepsIn').value!==''){S.steps[TODAY()]=v;save();render()}},
  weight(){const v=+$('#wIn').value;if(v>=30&&v<=300){S.weights[TODAY()]=v;save();render()}},
  range(v){range=+v;render()},
  goal(v){if(S.profile.goal!==v){S.profile.goal=v;S.goals.push({date:TODAY(),goal:v});save();render()}},
  theme(){const dark=document.documentElement.dataset.theme==='dark';S.theme=dark?'light':'dark';save();render()},
  export(){const t=JSON.stringify(S,null,2);const csv='date,kcal,proteines_g,glucides_g,lipides_g,poids_kg\n'+Object.keys(S.log).sort().map(d=>{const x=sumDay(d);return [d,r0(x.kcal),r0(x.p),r0(x.c),r0(x.f),S.weights[d]??''].join(',')}).join('\n');dl('fitai-donnees.json',t,'application/json');dl('fitai-journal.csv',csv,'text/csv');sheet={meal:'b',mode:'export',exportText:t};$('#modal').innerHTML=`<div class="sheet"><div><h2>Export JSON</h2><p class="mu">Copiez ce texte pour sauvegarder vos données.</p><textarea rows="10" id="ex">${esc(t)}</textarea><p class="row"><button data-a="copyexp">Copier</button><button class="g" data-a="close">Fermer</button></p></div></div>`},
  copyexp(){const el=$('#ex');el.select();try{navigator.clipboard.writeText(el.value)}catch(e){}},
  wipe(){$('#modal').innerHTML=`<div class="sheet"><div><h2>Supprimer toutes mes données ?</h2><p class="mu">Profil, journal, poids : tout est effacé de cet appareil. Irréversible.</p><div class="row"><button style="background:#e5484d" data-a="wipe2">Tout supprimer</button><button class="g" data-a="close">Annuler</button></div></div></div>`},
  wipe2(){S=fresh();save();sheet=null;tab='home';render()},
  add(v){sheet={meal:v,mode:'search',res:[]};render()},
  close(){stopCam();sheet=null;render()},shade(v,el,e){if(e.target===el){A.close()}},
  mode(v){stopCam();sheet={meal:sheet.meal,mode:v};render()},
  back(){sheet={meal:sheet.meal,mode:sheet.mode||'search',res:sheet.res};render()},
  async search(){const q=$('#qs').value.trim();if(!q)return;sheet.q=q;sheet.busy=1;sheet.err='';render();
    try{const j=await off('https://world.openfoodfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=20&fields=code,product_name,brands,nutriments,ingredients_text,allergens_tags&search_terms='+encodeURIComponent(q));
      sheet.res=(j.products||[]).map(fromOFF).filter(Boolean);if(!sheet.res.length)sheet.err='Aucun résultat. Essayez un autre terme ou la saisie manuelle.'}
    catch(e){sheet.err='Open Food Facts est inaccessible depuis cet environnement. Utilisez la saisie manuelle ou réessayez plus tard.'}
    sheet.busy=0;render()},
  pick(v){sheet={...sheet,sel:sheet.res[+v],qty:100};render()},
  pickfav(v){const f=sheet.list[+v];sheet={...sheet,sel:{...f},qty:f.qty||100};render()},
  async ean(){const c=$('#ean').value.replace(/\D/g,'');await lookup(c)},
  async cam(){try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});const v=$('#cam');v.style.display='block';v.srcObject=stream;await v.play();const det=new BarcodeDetector();
    scanTimer=setInterval(async()=>{try{const r=await det.detect(v);if(r.length){const c=r[0].rawValue;stopCam();await lookup(c)}}catch(e){}},400)}catch(e){sheet.err='Caméra indisponible ici : saisissez le code manuellement.';render()}},
  manual(){const g=id=>+($('#m_'+id).value)||0,name=$('#mn').value.trim();if(!name||!$('#m_kcal').value){sheet.err='Nom et calories requis.';render();return}
    sheet={...sheet,sel:{name,brand:$('#mb').value.trim(),unit:$('#mu').value,source:sheet.pre?SRC.lb:SRC.man,per100:{kcal:g('kcal'),p:g('p'),c:g('c'),f:g('f'),fi:g('fi'),su:g('su'),salt:g('salt')}},qty:100,err:''};render()},
  confirm(){const f=sheet.sel,q=+$('#qIn').value;if(!(q>0))return;const e={id:uid(),meal:sheet.meal,name:f.name,brand:f.brand||'',qty:q,unit:f.unit,state:$('#stIn').value,per100:f.per100,source:f.source};
    (S.log[day]=S.log[day]||[]).push(e);S.recent=[{name:f.name,brand:f.brand,unit:f.unit,per100:f.per100,source:f.source,qty:q},...S.recent.filter(r=>r.name!==f.name)].slice(0,20);save();sheet=null;render()},
  del(v){S.log[day]=(S.log[day]||[]).filter(e=>e.id!==v);save();render()},
  fav(v){const e=(S.log[day]||[]).find(x=>x.id===v);if(e&&!S.fav.some(f=>f.name===e.name)){S.fav.push({name:e.name,brand:e.brand,unit:e.unit,per100:e.per100,source:e.source,qty:e.qty});save()}},
  copy(v){const p=(S.log[addDays(day,-1)]||[]).filter(e=>e.meal===v);if(!p.length){return}(S.log[day]=S.log[day]||[]).push(...p.map(e=>({...e,id:uid()})));save();render()}
};
async function lookup(c){if(c.length<8){sheet.err='Code invalide.';render();return}sheet.busy=1;sheet.err='';sheet.ean=c;render();
  try{const j=await off('https://world.openfoodfacts.org/api/v2/product/'+c+'.json?fields=code,product_name,brands,nutriments,ingredients_text,allergens_tags');const f=j.status===1&&fromOFF({...j.product,code:c});
    if(f){sheet={...sheet,sel:f,qty:100,busy:0}}else{sheet.busy=0;sheet.err='Produit introuvable ou sans données nutritionnelles. Utilisez la recherche ou la saisie manuelle.'}}
  catch(e){sheet.busy=0;sheet.err='Open Food Facts est inaccessible depuis cet environnement.'}render()}
document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(!t)return;const a=t.dataset.a;if(a==='shade'&&e.target!==t)return;if(A[a])A[a](t.dataset.v,t,e)});
document.addEventListener('input',e=>{if(e.target.id==='qIn'&&sheet?.sel){const q=+e.target.value||0,f=sheet.sel;sheet.qty=q;$('#prev').innerHTML=`<b>${r0(f.per100.kcal*q/100)} kcal</b> · P ${r1(f.per100.p*q/100)} g · G ${r1(f.per100.c*q/100)} g · L ${r1(f.per100.f*q/100)} g`}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='qs')A.search();if(e.key==='Enter'&&e.target.id==='ean')A.ean()});
render();
try{if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}
checkServer();
