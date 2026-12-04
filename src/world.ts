export const kinds = ['spawn','wall','tree','rock','bridge','ruin','house','cave','coin','key','door','chest','clue'] as const;
export type Kind = typeof kinds[number];
export type Vec = [number,number,number];
export type Item = {id:string; kind:Kind; position:Vec; rotation:Vec; scale:Vec; link:string};
export type Level = {version:1; coins:number; seconds:number; items:Item[]};
export type Game = {x:number; y:number; z:number; vy:number; speed:number; left:number; coins:number; keys:Set<string>; taken:Set<string>; opened:Set<string>; log:string[]; status:'ready'|'playing'|'won'|'lost'};
export const labels:Record<Kind,string>={spawn:'Départ',wall:'Mur',tree:'Arbre',rock:'Rocher',bridge:'Pont',ruin:'Ruine',house:'Maison',cave:'Grotte',coin:'Pièce',key:'Clé',door:'Porte',chest:'Coffre',clue:'Indice'};
export function item(kind:Kind,x=0,z=0,id=crypto.randomUUID() as string):Item {
  return {id,kind,position:[x,0,z],rotation:[0,0,0],scale:[1,1,1],link:'ambre'};
}
export const initial:Level={version:1,coins:3,seconds:90,items:[
  item('spawn',0,9,'depart'),item('coin',0,6,'piece-1'),item('coin',-3,3,'piece-2'),item('coin',4,0,'piece-3'),
  item('key',-5,0,'cle'),item('clue',1,3,'indice'),item('door',0,-4,'porte'),item('chest',0,-7,'tresor'),
  ...[-6,-4,-2,2,4,6].map((x,i)=>item('wall',x,-4,'mur-'+i)),
  ...[-9,9].flatMap((x,i)=>[-8,-2,4,8].map((z,j)=>item('tree',x,z,'arbre-'+i+'-'+j))),
  item('bridge',0,11,'pont'),item('ruin',-7,-7,'ruine'),item('house',7,4,'maison'),item('cave',7,-8,'grotte'),item('rock',-7,5,'rocher')
]};
const finite=(v:unknown)=>typeof v==='number'&&Number.isFinite(v);
function vector(v:unknown, min:number,max:number):v is Vec {
  return Array.isArray(v)&&v.length===3&&v.every(n=>finite(n)&&n>=min&&n<=max);
}
export function parseLevel(text:string):Level {
  const level=JSON.parse(text) as Level;
  if (!level || level.version!==1 || !Number.isInteger(level.coins)||level.coins<0||level.coins>200||
      !Number.isInteger(level.seconds)||level.seconds<10||level.seconds>3600||!Array.isArray(level.items)||level.items.length>200)
    throw Error('Format ou objectifs invalides.');
  const ids=new Set<string>();
  for (const o of level.items) {
    if (!o||typeof o.id!=='string'||!o.id||ids.has(o.id)||!kinds.includes(o.kind)||!vector(o.position,-25,25)||
      !vector(o.rotation,-3600,3600)||!vector(o.scale,.1,10)||typeof o.link!=='string'||o.link.length>60)
      throw Error('Objet invalide ou identifiant en double.');
    ids.add(o.id);
  }
  if(level.items.filter(o=>o.kind==='spawn').length!==1||level.items.filter(o=>o.kind==='chest').length!==1)
    throw Error('Place exactement un départ et un coffre.');
  return level;
}
export function newGame(level:Level):Game {
  const [x,y,z]=level.items.find(o=>o.kind==='spawn')?.position??[0,0,0];
  return {x,y,z,vy:0,speed:0,left:level.seconds,coins:0,keys:new Set(),taken:new Set(),opened:new Set(),log:[],status:'ready'};
}
function event(g:Game,message:string) {
  if(g.log[0]!==message) g.log=[message,...g.log].slice(0,12);
}
export function step(g:Game,l:Level,dt:number,dx:number,dz:number,jump=false) {
  if(g.status!=='playing')return;
  g.left=Math.max(0,g.left-dt);
  if(g.left===0){g.status='lost';event(g,'Temps écoulé');return;}
  if(jump&&g.y===0)g.vy=5;
  g.vy-=12*dt;
  g.y=Math.max(0,g.y+g.vy*dt);
  if(g.y===0)g.vy=0;
  const length=Math.hypot(dx,dz)||1;
  const blocked=(x:number,z:number)=>l.items.some(o=>{
    if(!['wall','door','rock','house'].includes(o.kind)||g.opened.has(o.id)||g.y>o.position[1]+1.5*o.scale[1]||g.y+.6<o.position[1])return false;
    const px=x-o.position[0],pz=z-o.position[2],r=o.rotation[1]*Math.PI/180;
    const hit=Math.abs(Math.cos(r)*px-Math.sin(r)*pz)<.95*o.scale[0]+.23&&Math.abs(Math.sin(r)*px+Math.cos(r)*pz)<.55*o.scale[2]+.23;
    if(hit)event(g,'Collision · '+labels[o.kind]);
    return hit;
  });
  const x=Math.max(-11,Math.min(11,g.x+dx/length*5*dt));
  const z=Math.max(-11,Math.min(11,g.z+dz/length*5*dt));
  const oldX=g.x,oldZ=g.z;
  if(!blocked(x,g.z))g.x=x;
  if(!blocked(g.x,z))g.z=z;
  g.speed=dt?Math.hypot(g.x-oldX,g.z-oldZ)/dt:0;
  for(const o of l.items){
    if(g.taken.has(o.id)||Math.hypot(g.x-o.position[0],g.y-o.position[1],g.z-o.position[2])>1.3)continue;
    if(o.kind==='coin'){g.coins++;g.taken.add(o.id);event(g,'Trigger · pièce collectée');}
    if(o.kind==='key'){g.keys.add(o.link);g.taken.add(o.id);event(g,'Trigger · clé '+o.link);}
    if(o.kind==='door'&&!g.opened.has(o.id)){
      if(g.keys.has(o.link)){g.opened.add(o.id);event(g,'Porte ouverte · '+o.link);}
      else event(g,'Porte verrouillée · clé '+o.link);
    }
    if(o.kind==='clue')event(g,'Indice · cherche la clé et rassemble les pièces.');
    if(o.kind==='chest'){
      const ready=g.coins>=l.coins&&l.items.filter(v=>v.kind==='door').every(v=>g.opened.has(v.id));
      if(ready){g.status='won';event(g,'Victoire · trésor découvert');}
      else event(g,'Coffre fermé · pièces ou portes manquantes');
    }
  }
}
