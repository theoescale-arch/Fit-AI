/* FIT AI — base d'aliments de référence, recettes modèles et moteur de dimensionnement (déterministe) */
const CATS={fl:'Fruits et légumes',vp:'Viandes et poissons',pl:'Produits laitiers',fe:'Féculents',ep:'Épicerie',su:'Surgelés',au:'Autres'};
const SRC_REF='Base de référence FIT AI (valeurs moyennes génériques, à vérifier)';
// id, nom, catégorie, kcal, prot, gluc, lip, fibres, prix indicatif €/kg, alternative moins chère
const _F=[
['poulet','Blanc de poulet (cru)','vp',120,22.5,0,2.6,0,9,'dinde'],['dinde','Escalope de dinde (crue)','vp',105,23.5,0,1.2,0,10],
['boeuf5','Bœuf haché 5% MG (cru)','vp',125,21.5,0,4.5,0,11,'poulet'],['saumon','Pavé de saumon (cru)','vp',200,20,0,13,0,20,'cabillaud'],
['thon','Thon au naturel (égoutté)','vp',110,25,0,1,0,12],['cabillaud','Cabillaud (cru)','vp',80,18,0,0.7,0,16,'thon'],
['crevettes','Crevettes (cuites)','vp',100,21,0,1.5,0,14,'thon'],['jambon','Jambon blanc','vp',110,18,1,4,0,12,'dinde'],
['oeuf','Œuf entier','pl',143,12.6,0.7,9.5,0,4],['blanc','Blanc d’œuf','pl',48,10.5,0.7,0.2,0,5,'oeuf'],
['skyr','Skyr nature','pl',63,11,4,0.2,0,4,'fb0'],['fb0','Fromage blanc 0%','pl',46,8,4,0.2,0,2.5],
['yaourt','Yaourt nature','pl',55,4.2,6,1.5,0,2],['lait','Lait demi-écrémé','pl',46,3.3,4.8,1.6,0,1],
['whey','Whey protéine (poudre)','ep',380,80,8,6,0,25,'fb0'],['emmental','Emmental râpé','pl',380,28,1,29,0,10],
['mozza','Mozzarella','pl',250,18,1,19,0,8],['riz','Riz basmati (cru)','fe',350,8,77,1,1.5,2.5],
['pates','Pâtes (crues)','fe',355,12.5,72,1.5,3,1.6],['avoine','Flocons d’avoine','fe',372,13,60,7,10,2.5],
['pdt','Pomme de terre (crue)','fe',77,2,17,0.1,2,1.5],['patate','Patate douce (crue)','fe',86,1.6,20,0.1,3,3,'pdt'],
['pain','Pain complet','fe',250,9,45,3,6,4],['tortilla','Tortilla de blé','fe',310,8,50,8,3,5,'pain'],
['lentilles','Lentilles (crues)','fe',330,24,50,1.5,11,3],['poischiches','Pois chiches (cuits)','fe',135,8,20,3,6,3],
['quinoa','Quinoa (cru)','fe',368,14,64,6,7,7,'riz'],['brocoli','Brocoli (cru)','fl',34,2.8,4,0.4,2.6,3],
['hverts','Haricots verts (surgelés)','su',31,1.8,4.5,0.2,3,3],['courgette','Courgette','fl',17,1.2,2.5,0.3,1,3],
['tomate','Tomate','fl',18,0.9,3.5,0.2,1.2,3.5],['epinards','Épinards (surgelés)','su',23,2.9,1.4,0.4,2,3],
['carotte','Carotte','fl',36,0.8,7,0.2,3,1.5],['poivron','Poivron','fl',28,1,5,0.3,2,4],
['champi','Champignons','fl',22,3,1,0.3,1.5,6],['oignon','Oignon','fl',40,1.1,8,0.1,1.7,1.8],
['salade','Salade verte','fl',15,1.3,1.5,0.2,1.5,5],['banane','Banane','fl',90,1,20,0.3,2,2],
['pomme','Pomme','fl',52,0.3,12,0.2,2,2.5],['fruitsrouges','Fruits rouges (surgelés)','su',45,1,8,0.3,3,8],
['orange','Orange','fl',47,0.9,9,0.1,2,2],['avocat','Avocat','fl',160,2,2,15,7,6],
['huile','Huile d’olive','ep',900,0,0,100,0,8],['pbeurre','Beurre de cacahuète','ep',600,25,14,50,6,8],
['amandes','Amandes','ep',600,21,7,53,12,14,'pbeurre'],['noix','Noix','ep',650,15,7,65,7,14,'pbeurre'],
['sauceT','Sauce tomate nature','ep',35,1.5,6,0.5,1.5,3],['miel','Miel','ep',320,0.3,80,0,0,12],
['choco','Chocolat noir 70%','ep',560,8,35,40,10,12],['tofu','Tofu ferme','au',120,13,2,7,1,8]
];
const FOODS=_F.map(a=>({id:a[0],name:a[1],cat:a[2],unit:'g',source:SRC_REF,per100:{kcal:a[3],p:a[4],c:a[5],f:a[6],fi:a[7],su:0,salt:0},price:a[8],alt:a[9]}));
const FD=Object.fromEntries(FOODS.map(f=>[f.id,f]));

// recettes modèles : [aliment, grammes de base, rôle (P = source de protéines ajustable, C = féculent ajustable)]
const TPL=[
{id:'bowl',name:'Bowl poulet, riz et brocoli',e:'🍚',meal:['l','d'],tags:['prot','mass','cut','eco'],prep:10,cook:20,ing:[['poulet',150,'P'],['riz',80,'C'],['brocoli',150],['huile',8]],steps:['Cuire le riz dans l’eau salée.','Couper le poulet en dés et le saisir 8 à 10 min dans l’huile.','Cuire le brocoli 5 min à la vapeur ou à l’eau.','Assembler dans un bol et assaisonner.']},
{id:'thonpates',name:'Pâtes au thon et sauce tomate',e:'🍝',meal:['l','d'],tags:['fast','eco','prot'],prep:5,cook:12,ing:[['thon',120,'P'],['pates',90,'C'],['sauceT',100],['oignon',40],['huile',5]],steps:['Cuire les pâtes.','Faire revenir l’oignon émincé, ajouter la sauce tomate puis le thon.','Mélanger aux pâtes égouttées.']},
{id:'omelette',name:'Omelette aux champignons et pain complet',e:'🍳',meal:['b','l'],tags:['fast','eco','cut','prot'],prep:5,cook:8,ing:[['oeuf',165,'P'],['pain',80,'C'],['champi',80],['huile',4]],steps:['Faire sauter les champignons.','Battre les œufs, verser et cuire l’omelette.','Servir avec le pain.']},
{id:'porridge',name:'Porridge protéiné à la banane',e:'🥣',meal:['b'],tags:['mass','fast','prot'],prep:3,cook:4,ing:[['avoine',60,'C'],['whey',30,'P'],['lait',200],['banane',100]],steps:['Chauffer les flocons avec le lait 3 à 4 min.','Hors du feu, ajouter la whey en mélangeant.','Garnir de banane.']},
{id:'skyrbowl',name:'Skyr, flocons d’avoine et fruits rouges',e:'🥛',meal:['b','s'],tags:['fast','cut','prot'],prep:3,cook:0,ing:[['skyr',200,'P'],['avoine',40,'C'],['fruitsrouges',100],['miel',10]],steps:['Verser le skyr dans un bol.','Ajouter flocons, fruits rouges décongelés et miel.']},
{id:'saumon',name:'Saumon, patate douce et haricots verts',e:'🐟',meal:['d','l'],tags:['mass','prot'],prep:10,cook:25,ing:[['saumon',140,'P'],['patate',200,'C'],['hverts',150],['huile',5]],steps:['Cuire la patate douce en cubes au four 25 min à 200 °C.','Cuire le saumon 10 min au four ou à la poêle.','Cuire les haricots verts 8 min et assembler.']},
{id:'boeufpates',name:'Pâtes bolognaise au bœuf 5%',e:'🍝',meal:['l','d'],tags:['mass','prot'],prep:10,cook:20,ing:[['boeuf5',150,'P'],['pates',100,'C'],['sauceT',120],['oignon',40]],steps:['Saisir l’oignon puis le bœuf haché.','Ajouter la sauce tomate, mijoter 10 min.','Servir sur les pâtes cuites.']},
{id:'tofuquinoa',name:'Tofu sauté, quinoa et légumes',e:'🥗',meal:['l','d'],tags:['light','cut','veg'],prep:10,cook:15,ing:[['tofu',150,'P'],['quinoa',70,'C'],['poivron',100],['courgette',100],['huile',8]],steps:['Cuire le quinoa 12 min.','Saisir le tofu en cubes puis les légumes.','Mélanger et assaisonner.']},
{id:'lentilles',name:'Lentilles, œufs durs et épinards',e:'🥘',meal:['l','d'],tags:['eco','veg','prot'],prep:5,cook:25,ing:[['lentilles',80,'C'],['oeuf',110,'P'],['epinards',100],['oignon',40],['huile',5]],steps:['Cuire les lentilles 20 min.','Cuire les œufs 9 min.','Faire fondre les épinards avec l’oignon, assembler.']},
{id:'wrap',name:'Wrap à la dinde',e:'🌯',meal:['l'],tags:['fast','light','prot'],prep:8,cook:6,ing:[['dinde',130,'P'],['tortilla',62,'C'],['salade',40],['tomate',60],['emmental',15]],steps:['Saisir la dinde en lamelles.','Garnir la tortilla, rouler.']},
{id:'cabillaud',name:'Cabillaud, pommes de terre et brocoli',e:'🐠',meal:['d'],tags:['cut','light','prot'],prep:10,cook:25,ing:[['cabillaud',180,'P'],['pdt',250,'C'],['brocoli',150],['huile',6]],steps:['Cuire les pommes de terre 20 min.','Cuire le cabillaud 10 min au four.','Cuire le brocoli et servir.']},
{id:'fbamandes',name:'Fromage blanc, pomme et amandes',e:'🍎',meal:['s'],tags:['fast','light','cut','prot'],prep:3,cook:0,ing:[['fb0',200,'P'],['pomme',150,'C'],['amandes',20]],steps:['Couper la pomme, mélanger avec le fromage blanc et les amandes.']},
{id:'tartine',name:'Tartines beurre de cacahuète et banane',e:'🥜',meal:['s','b'],tags:['mass','fast'],prep:3,cook:0,ing:[['pain',70,'C'],['pbeurre',25],['banane',100]],steps:['Tartiner le pain, ajouter la banane en rondelles.']},
{id:'crevettes',name:'Riz sauté aux crevettes et légumes',e:'🍤',meal:['l','d'],tags:['fast','cut','prot'],prep:10,cook:12,ing:[['crevettes',150,'P'],['riz',80,'C'],['poivron',80],['carotte',60],['huile',8]],steps:['Cuire le riz.','Sauter les légumes puis les crevettes.','Ajouter le riz, mélanger.']}
];

function recTotals(ings){const t={kcal:0,p:0,c:0,f:0,fi:0,cost:0};ings.forEach(i=>{const f=FD[i.id];if(!f)return;const k=i.g/100;t.kcal+=f.per100.kcal*k;t.p+=f.per100.p*k;t.c+=f.per100.c*k;t.f+=f.per100.f*k;t.fi+=f.per100.fi*k;t.cost+=(f.price||0)*i.g/1000});return t}
const r5=g=>Math.max(5,Math.round(g/5)*5);
// dimensionne une recette pour atteindre tk kcal et (si possible) tp g de protéines : résolution exacte 2x2 sur l'aliment P et l'aliment C
function scaleRecipe(t,tk,tp){
  const I=t.ing.map(([id,g,r])=>({id,g,r})),base=recTotals(I).kcal,u=Math.max(.4,Math.min(2.5,tk/base));
  const P=I.find(i=>i.r==='P'),C=I.find(i=>i.r==='C');let ok=false,note='';
  if(tp&&P&&C&&P!==C){
    const others=I.filter(i=>i!==P&&i!==C).map(i=>({id:i.id,g:i.g*u})),o=recTotals(others);
    const fp=FD[P.id].per100,fc=FD[C.id].per100,kp=fp.kcal/100,pp=fp.p/100,kc=fc.kcal/100,pc=fc.p/100;
    const det=kp*pc-kc*pp;
    if(Math.abs(det)>1e-6){const a=((tk-o.kcal)*pc-(tp-o.p)*kc)/det,b=(kp*(tp-o.p)-pp*(tk-o.kcal))/det;
      if(a>=20&&a<=700&&b>=10&&b<=700){ok=true;const res=[...others.map(x=>({id:x.id,g:r5(x.g)})),{id:P.id,g:r5(a)},{id:C.id,g:r5(b)}];
        const order=I.map(i=>i.id);res.sort((x,y)=>order.indexOf(x.id)-order.indexOf(y.id));return{ings:res,reached:true,note}}}
    note='Objectif protéines non atteignable avec cette recette : dimensionnée sur les calories uniquement.';
  }
  return{ings:I.map(i=>({id:i.id,g:r5(i.g*u)})),reached:false,note};
}
function excluded(t,p){
  const bad=((p.allergies||'')+','+(p.intol||'')+','+(p.hate||'')).toLowerCase().split(/[,;\n]+/).map(s=>s.trim()).filter(s=>s.length>2);
  const diet=(p.diet||'').toLowerCase(),names=t.ing.map(([id])=>(FD[id].name+' '+id).toLowerCase()).join(' ')+' '+t.name.toLowerCase();
  if(bad.some(w=>names.includes(w.replace(/s$/,''))))return true;
  const cats=t.ing.map(([id])=>FD[id].cat);
  if(/vegan|végétalien/.test(diet)&&(cats.includes('vp')||cats.includes('pl')||t.ing.some(([id])=>['whey'].includes(id))))return true;
  if(/végé|vege/.test(diet)&&cats.includes('vp'))return true;
  if(/sans gluten/.test(diet)&&t.ing.some(([id])=>['pates','pain','tortilla','avoine'].includes(id)))return true;
  if(/sans lactose/.test(diet)&&t.ing.some(([id])=>['lait','skyr','fb0','yaourt','emmental','mozza','whey'].includes(id)))return true;
  return false;
}
function pickRecipes(o,p){ // o:{meal,tags,avail}
  let L=TPL.filter(t=>!excluded(t,p||{}));
  if(o.meal)L=L.filter(t=>t.meal.includes(o.meal));
  (o.tags||[]).forEach(g=>{const m=L.filter(t=>t.tags.includes(g));if(m.length)L=m});
  const words=(o.avail||'').toLowerCase().split(/[,;\n ]+/).map(s=>s.trim().replace(/s$/,'')).filter(s=>s.length>2);
  if(words.length){const sc=t=>t.ing.filter(([id])=>words.some(w=>(FD[id].name+id).toLowerCase().includes(w))).length;L=L.map(t=>[t,sc(t)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0])}
  return L;
}
function buildRecipe(t,tk,tp){const s=scaleRecipe(t,tk,tp);return{name:t.name,e:t.e,prep:t.prep,cook:t.cook,steps:t.steps,servings:1,ings:s.ings,reached:s.reached,note:s.note,origin:'Calculé par le moteur FIT AI à partir des ingrédients'}}
