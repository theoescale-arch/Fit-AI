/* FIT AI — coach sportif : bibliothèque d'exercices, génération de programmes, séances, progression */
// id, nom, groupe, équipements possibles (g=salle, h=haltères, p=poids du corps), composé ?, consigne technique
const _E=[
['squat','Squat barre','jambes','g',1,'Dos neutre, descendre cuisses parallèles au sol, genoux dans l’axe des pieds, pousser par les talons.'],
['presse','Presse à cuisses','jambes','g',1,'Bas du dos plaqué, amplitude contrôlée sans verrouiller les genoux.'],
['gobelet','Squat gobelet haltère','jambes','hg',1,'Haltère contre la poitrine, buste droit, descendre profondément.'],
['bulgare','Squat bulgare','jambes','hp',1,'Pied arrière surélevé, buste légèrement penché, descente verticale.'],
['fentes','Fentes marchées','jambes','hp',1,'Grands pas, genou avant au-dessus de la cheville, buste droit.'],
['legcurl','Leg curl','jambes','g',0,'Contrôler la phase de retour, ne pas décoller le bassin.'],
['mollets','Mollets debout','jambes','ghp',0,'Montée complète sur la pointe, pause en haut, descente lente.'],
['rdl','Soulevé de terre roumain','fessiers','g',1,'Dos plat, bassin vers l’arrière, barre près des jambes, sentir l’étirement des ischios.'],
['rdlh','Soulevé de terre jambes tendues haltères','fessiers','h',1,'Même mouvement avec haltères, genoux légèrement fléchis.'],
['hipthrust','Hip thrust','fessiers','gh',1,'Haut du dos sur un banc, menton rentré, serrer les fessiers en haut.'],
['pont','Pont fessier','fessiers','p',0,'Pieds à plat, monter le bassin, pause d’une seconde en haut.'],
['dc','Développé couché','pecs','g',1,'Omoplates serrées, barre à hauteur du bas des pectoraux, pieds ancrés.'],
['dih','Développé incliné haltères','pecs','hg',1,'Banc à 30°, coudes à environ 45° du corps, descente contrôlée.'],
['pompes','Pompes','pecs','p',1,'Corps gainé de la tête aux talons, poitrine proche du sol.'],
['tractions','Tractions','dos','gp',1,'Départ bras tendus, tirer les coudes vers les hanches, menton au-dessus de la barre.'],
['tirage','Tirage vertical','dos','g',1,'Poitrine sortie, tirer vers le haut de la poitrine sans balancer le buste.'],
['rowbarre','Rowing barre','dos','g',1,'Buste incliné à 45°, dos plat, tirer vers le nombril.'],
['rowh','Rowing haltère un bras','dos','h',1,'Dos plat, coude près du corps, tirer vers la hanche.'],
['rowinv','Rowing inversé (table ou barre basse)','dos','p',1,'Corps gainé, tirer la poitrine vers la barre.'],
['militaire','Développé militaire','épaules','gh',1,'Abdos serrés, ne pas cambrer, pousser au-dessus de la tête.'],
['pike','Pompes pike','épaules','p',1,'Hanches hautes, tête qui descend entre les mains.'],
['lateral','Élévations latérales','épaules','gh',0,'Coudes légèrement fléchis, monter jusqu’à l’horizontale, sans élan.'],
['facepull','Face pull','épaules','g',0,'Tirer vers le visage, coudes hauts, rotation externe en fin de mouvement.'],
['oiseau','Oiseau haltères','épaules','h',0,'Buste penché, ouvrir les bras en serrant les omoplates.'],
['curl','Curl biceps','biceps','gh',0,'Coudes fixes le long du corps, pas d’élan.'],
['marteau','Curl marteau','biceps','h',0,'Prise neutre, mouvement lent et contrôlé.'],
['triceps','Extension triceps à la poulie','triceps','g',0,'Coudes collés, extension complète.'],
['tricepsh','Extension triceps haltère','triceps','h',0,'Coude vers le plafond, descendre derrière la tête, remonter sans bouger le coude.'],
['dips','Dips','triceps','gp',1,'Buste légèrement penché pour les pectoraux, droit pour les triceps, épaules basses.'],
['gainage','Gainage planche','abdos','ghp',0,'Corps aligné, fessiers et abdos serrés, respiration continue (séries en secondes).'],
['crunch','Crunch','abdos','ghp',0,'Enrouler le buste, bas du dos au sol, expirer en montant.'],
['releve','Relevé de jambes suspendu','abdos','g',0,'Bassin basculé, éviter le balancement.']
];
const EXOS=_E.map(a=>({id:a[0],name:a[1],group:a[2],eq:a[3],comp:!!a[4],cue:a[5]}));const ED=Object.fromEntries(EXOS.map(x=>[x.id,x]));
const TGOALS={muscle:['Prise de muscle',3,'8-12',90],force:['Force',4,'3-6',180],endu:['Endurance',3,'15-20',45],fat:['Perte de graisse',3,'10-15',60],fit:['Remise en forme',3,'10-12',75]};
const EQUIP={g:'Salle de sport complète',h:'Haltères à la maison',p:'Poids du corps uniquement'};
const SESS={
 fb:{n:'Full body',slots:[['jambes'],['pecs'],['dos'],['épaules'],['fessiers'],['abdos']]},
 up:{n:'Haut du corps',slots:[['pecs'],['pecs'],['dos'],['dos'],['épaules'],['biceps'],['triceps']]},
 lo:{n:'Bas du corps',slots:[['jambes'],['jambes'],['jambes'],['fessiers'],['fessiers'],['abdos']]},
 push:{n:'Push (pousser)',slots:[['pecs'],['pecs'],['épaules'],['épaules'],['triceps']]},
 pull:{n:'Pull (tirer)',slots:[['dos'],['dos'],['dos'],['biceps'],['biceps'],['abdos']]},
 legs:{n:'Jambes',slots:[['jambes'],['jambes'],['jambes'],['fessiers'],['jambes'],['abdos']]}
};
const SPLIT={1:['fb'],2:['fb','fb'],3:['fb','fb','fb'],4:['up','lo','up','lo'],5:['push','pull','legs','up','lo'],6:['push','pull','legs','push','pull','legs']};
const DAYMAP={1:[1],2:[1,4],3:[1,3,5],4:[1,2,4,5],5:[1,2,3,5,6],6:[1,2,3,4,5,6]};
const DOW=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
function usable(x,eq){return eq==='g'?true:eq==='h'?/[hp]/.test(x.eq):/p/.test(x.eq)}
function genProgram(goal,days,eq,level){
  days=Math.max(1,Math.min(6,+days||3));const G=TGOALS[goal],seen={};
  const sessions=SPLIT[days].map((k,si)=>{const used=new Set(),rep=(seen[k]=(seen[k]||0)),cnt=rep;seen[k]++;
    const exs=SESS[k].slots.map(([grp],i)=>{
      let L=EXOS.filter(x=>x.group===grp&&usable(x,eq)&&!used.has(x.id));
      L.sort((a,b)=>(b.comp-a.comp)||0);if(!L.length)return null;
      const pool=i===0?L:L;const x=pool[(cnt+(i%2?1:0))%pool.length]||pool[0];used.add(x.id);
      const isGain=x.comp;let sets=G[1];if(level==='beg')sets=Math.min(sets,3);if(level==='adv'&&i===0&&goal!=='endu')sets+=1;if(!isGain&&goal==='force')sets=3;
      const plank=x.id==='gainage';
      return{id:x.id,sets,reps:plank?'30-60 s':(x.comp||goal!=='muscle'?G[2]:'10-15'),rest:isGain?G[3]:Math.min(G[3],75)};
    }).filter(Boolean);
    return{name:`${SESS[k].n}${seen[k]>1||SPLIT[days].filter(z=>z===k).length>1?' '+String.fromCharCode(64+seen[k]):''}`,exs};
  });
  return{goal,days,eq,level,created:TODAY(),sessions,note:goal==='fat'?'Ajoutez 2 à 3 séances de cardio léger (marche rapide, vélo) de 30 min par semaine.':goal==='endu'?'Ajoutez 1 à 2 séances de cardio continu (course, vélo) selon votre forme.':''};
}
function lastPerf(exId,before){const ks=Object.keys(S.workouts).sort().reverse();for(const k of ks){if(before&&k>=before)continue;const w=S.workouts[k].exs.find(e=>e.id===exId);if(w&&w.sets.some(s=>+s.reps>0))return{date:k,sets:w.sets.filter(s=>+s.reps>0)}}return null}
function topReps(r){const m=String(r).match(/(\d+)\D+(\d+)/);return m?+m[2]:8}
function suggest(ex,def){ // double progression
  const lp=lastPerf(ex);if(!lp)return'Première fois : choisissez une charge permettant d’atteindre le bas de la fourchette avec 2 répétitions en réserve.';
  const top=topReps(def.reps),kg=Math.max(...lp.sets.map(s=>+s.kg||0)),all=lp.sets.length>=def.sets&&lp.sets.every(s=>+s.reps>=top);
  if(!kg)return'Dernière fois sans charge : visez +1 répétition par série.';
  const inc=ED[ex].group==='jambes'||ED[ex].group==='fessiers'?5:2.5;
  return all?`Toutes les séries à ${top} répétitions : passez à ${kg+inc} kg.`:`Gardez ${kg} kg et visez +1 répétition par série (objectif ${top}).`;
}
function sessionToday(){const p=S.program;if(!p)return null;const dow=new Date().getDay(),m=DAYMAP[p.days],i=m.indexOf(dow);return i<0?null:{idx:i,s:p.sessions[i]}}
function todayWorkoutText(){
  if(!S.program)return'Aucun programme : créez-le dans l’onglet Entraînement';
  const st=sessionToday();if(!st)return'Jour de repos';
  return (S.workouts[TODAY()]?'✓ Terminé : ':'Prévu : ')+st.s.name;
}
function weekProgress(){let n=0;for(let i=0;i<7;i++)if(S.workouts[addDays(TODAY(),-i)])n++;return n}
let wk=null,libOpen=false,tf={goal:'muscle',days:3,eq:'g'};
function train(){
  const p=S.program,lib=EXOS.map(x=>`<div class="item"><div><b>${x.name}</b> <span class="tag">${x.group}</span><div class="mu">${x.cue}</div></div></div>`).join('');
  const hist=Object.keys(S.workouts).sort().reverse().slice(0,8).map(d=>{const w=S.workouts[d],vol=w.exs.reduce((a,e)=>a+e.sets.reduce((b,s)=>b+(+s.kg||0)*(+s.reps||0),0),0);return`<div class="item"><div><b>${new Date(d+'T12:00').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'})}</b> · ${esc(w.name)}<div class="mu">${w.exs.length} exercices · volume ${r0(vol)} kg</div></div></div>`}).join('');
  return`<h1>Entraînement</h1>
  <div class="card"><h2>${p?'Mon programme':'Créer mon programme'}</h2>
  <label>Objectif</label><select id="tg">${Object.entries(TGOALS).map(([k,v])=>`<option value="${k}" ${tf.goal===k?'selected':''}>${v[0]}</option>`).join('')}</select>
  <div class="grid2"><div><label>Jours par semaine</label><select id="td">${[1,2,3,4,5,6].map(n=>`<option ${tf.days==n?'selected':''}>${n}</option>`).join('')}</select></div><div><label>Matériel</label><select id="te">${Object.entries(EQUIP).map(([k,v])=>`<option value="${k}" ${tf.eq===k?'selected':''}>${v}</option>`).join('')}</select></div></div>
  <p><button data-a="genprog">${p?'Régénérer':'Générer mon programme'}</button></p><p class="mu">Programme construit par règles (niveau : ${LVL[S.profile.level]}). La charge de départ est à choisir vous-même ; l’application suggère ensuite la progression d’après vos séries enregistrées.</p></div>
  ${p?`<div class="card"><div class="row sp"><h2 style="margin:0">${TGOALS[p.goal][0]} · ${p.days} j/sem</h2><span class="tag">${weekProgress()} séance(s) sur 7 jours</span></div>${p.note?`<p class="mu">${p.note}</p>`:''}</div>`+p.sessions.map((s,i)=>`<div class="card"><div class="row sp"><h2 style="margin:0">${esc(s.name)} <span class="mu">${DOW[DAYMAP[p.days][i]]}</span></h2><button class="s" data-a="startwk" data-v="${i}">Démarrer</button></div>${s.exs.map(e=>`<div class="item"><div><b>${ED[e.id].name}</b> <span class="tag">${ED[e.id].group}</span><div class="mu">${e.sets} × ${e.reps} · repos ${e.rest} s</div></div></div>`).join('')}</div>`).join(''):''}
  ${hist?`<div class="card"><h2>Historique</h2>${hist}</div>`:''}
  <div class="card"><div class="row sp"><h2 style="margin:0">Bibliothèque d’exercices</h2><button class="g s" data-a="lib">${libOpen?'Masquer':'Afficher'}</button></div>${libOpen?`<p class="mu">Consignes techniques écrites. Pas d’illustrations ni de vidéos intégrées pour l’instant.</p>${lib}`:''}</div>`;
}
function wkHtml(){
  const s=S.program.sessions[wk.idx];
  return`<div class="sheet"><div><div class="row sp"><h2 style="margin:0">${esc(s.name)}</h2><button class="x" data-a="wkclose">✕</button></div><p class="mu">Saisissez charge (kg) et répétitions pour chaque série réalisée.</p>
  ${s.exs.map((e,xi)=>{const x=ED[e.id],lp=lastPerf(e.id,TODAY());return`<div class="card"><b>${x.name}</b> <span class="tag">${e.sets} × ${e.reps} · repos ${e.rest} s</span><div class="mu">${x.cue}</div><div class="mu" style="margin:6px 0">${lp?'Dernière fois ('+lp.date+') : '+lp.sets.map(z=>(z.kg||0)+'×'+z.reps).join(', ')+'. ':''}${suggest(e.id,e)}</div>
  ${Array.from({length:e.sets},(_,si)=>{const v=(wk.data[xi]||[])[si]||{};return`<div class="row" style="margin-bottom:6px"><span class="mu" style="width:46px">Série ${si+1}</span><input type="number" step="any" placeholder="kg" value="${v.kg??''}" data-wx="${xi}" data-ws="${si}" data-wf="kg"><input type="number" placeholder="rép." value="${v.reps??''}" data-wx="${xi}" data-ws="${si}" data-wf="reps"></div>`}).join('')}</div>`}).join('')}
  <div class="row"><button class="grow" data-a="wksave">Enregistrer la séance</button><button class="g" data-a="wkclose">Annuler</button></div></div></div>`;
}
const X_TRAIN={
  genprog(){tf={goal:$('#tg').value,days:+$('#td').value,eq:$('#te').value};S.program=genProgram(tf.goal,tf.days,tf.eq,S.profile.level);save();render()},
  lib(){libOpen=!libOpen;render()},
  startwk(v){wk={idx:+v,data:{}};render()},wkclose(){wk=null;render()},
  wksave(){const s=S.program.sessions[wk.idx];const exs=s.exs.map((e,xi)=>({id:e.id,sets:(wk.data[xi]||[]).filter(z=>z&&+z.reps>0)})).filter(e=>e.sets.length);
    if(!exs.length){return}S.workouts[TODAY()]={name:s.name,exs};save();wk=null;render()}
};
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.wx!==undefined&&wk){const x=+t.dataset.wx,s=+t.dataset.ws;(wk.data[x]=wk.data[x]||[])[s]=Object.assign((wk.data[x]||[])[s]||{},{[t.dataset.wf]:t.value})}});
