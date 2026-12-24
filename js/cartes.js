// Les montagnes du jeu : fichiers, ambiance, obstacles et passages à découvrir.
export const CARTES={
 1:{nom:'Les Trois Canyons',depart:2000,texte:'2 000 m de vide sous tes pieds',fichiers:['terrain2','relief2.jpg','masques2.jpg'],dz:0,alt:0,neigeVallee:1,sombre:0,hautNuages:0,
  sol:[3.95,3.28,2.50],brume:[.42,.60,.88],brumeSoleil:[1.25,1.02,.74],roche:[1,1,1],herbe:[1,1,1],arbre:[1,1,1],ciel:[1,1,1],
  // aiguilles : [z, décalage, hauteur, rayon, axe suivi]
  aiguilles:[[660,-34,165,17],[1010,26,140,14],[1235,-30,120,13],[1735,24,150,15],[2330,-16,120,11],[2620,-36,130,14],[1290,30,140,13,'axeB'],[1690,-26,130,12,'axeB'],[2010,34,110,12,'axeB']],
  arche:1985,blocs:[['axe',230,3050,520],['axeB',900,2350,300],['axeF',1650,2680,150]],nuages:[10,230],voile:2750,passages:[]},
 2:{nom:'Les Dents du Diable',depart:4000,texte:'4 000 m de vide sous tes pieds',fichiers:['gorge','gorge-relief.jpg','gorge-masques.jpg'],dz:3200,alt:900,neigeVallee:0,sombre:1,hautNuages:2000,
  sol:[4.5,3.05,1.85],brume:[.46,.51,.74],brumeSoleil:[1.7,1.05,.56],roche:[1.24,.90,.72],herbe:[1.45,1.02,.60],arbre:[3.6,1.75,.45],ciel:[1.10,.95,.86],
  aiguilles:[[700,30,170,16],[1480,-22,150,13],[1760,26,140,12],[2450,20,150,13],[2900,-20,130,12],
   [3640,-30,190,15],[3725,26,210,16],[3810,-12,175,13],[3890,-46,200,16],[3895,36,180,14],[3975,8,215,15],[4055,-32,190,14],[4060,44,200,16],[4140,4,210,15],[4225,-36,180,14],[4230,36,190,15],
   [4820,-22,130,12],[5350,20,140,13]],
  arche:0,blocs:[['axe',230,6200,900],['axeF',900,1780,130],['axeG',2480,3140,90],['axeD',4920,5590,90]],nuages:[18,320],voile:5950,
  // passages : axe suivi, de z0 à z1, demi-largeur, hauteur maximale au-dessus du sol, points
  passages:[{id:'F',nom:'La Fissure',axe:'axeF',z0:1080,z1:1600,r:45,h:230,pts:800,vu:[430,1000]},{id:'G',nom:'La Grotte aux cristaux',axe:'axeG',voute:0,pts:1500,vu:[1950,2600]},
   {id:'C',nom:'Le Chas de l’aiguille',axe:'axe',voute:1,pts:1000,vu:[2980,3440]},{id:'P',nom:'Les Crocs',axe:'axe',z0:3630,z1:4260,r:75,h:125,pts:1000,vu:[3480,3640]},
   {id:'D',nom:'La Gueule du Diable',axe:'axeD',voute:2,pts:2000,vu:[4440,5040]},{id:'S',nom:'Sous la passerelle',axe:'axe',z0:5792,z1:5812,r:120,h:88,pts:400,vu:[5600,5800]}],
  passerelle:5800}};
