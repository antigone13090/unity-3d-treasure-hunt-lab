import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,item,newGame,parseLevel,step} from '../src/world.ts';
const fresh=()=>{const g=newGame(initial);g.status='playing';return g;};
const go=(g,x,z)=>{g.x=x;g.z=z;step(g,initial,.02,0,0);};
test('déplacement diagonal normalisé, gravité et saut',()=>{
  const g=fresh();step(g,initial,.1,1,-1,true);
  assert.ok(Math.abs(g.speed-5)<1e-8);assert.ok(g.y>0);
  for(let i=0;i<80;i++)step(g,initial,.02,0,0);
  assert.equal(g.y,0);
});
test('un mur solide bloque le joueur',()=>{
  const g=fresh();go(g,2,-3);
  for(let i=0;i<20;i++)step(g,initial,.02,0,-1);
  assert.ok(g.z < -3 && g.z > -3.4);assert.match(g.log[0],/Collision/);
});
test('une pièce ne compte qu’une fois et le trigger ne bloque pas',()=>{
  const g=fresh();go(g,0,6);go(g,0,6);
  assert.equal(g.coins,1);step(g,initial,.1,1,0);assert.equal(g.x,.5);
});
test('porte verrouillée, clé correspondante et victoire conditionnelle',()=>{
  const g=fresh();
  go(g,0,-3);assert.equal(g.opened.size,0);
  go(g,0,-7);assert.equal(g.status,'playing');
  go(g,-5,0);go(g,0,-3);assert.equal(g.opened.size,1);
  go(g,0,6);go(g,-3,3);go(g,4,0);go(g,0,-7);assert.equal(g.status,'won');
});
test('défaite à zéro et arrêt du jeu terminé',()=>{
  const g=fresh();step(g,initial,100,0,0);go(g,0,6);
  assert.equal(g.status,'lost');assert.equal(g.coins,0);
});
test('aller-retour JSON et restauration du départ',()=>{
  const l=parseLevel(JSON.stringify(initial));assert.deepEqual(l,initial);assert.equal(newGame(l).z,9);
});
test('refuse les doublons, les fichiers hors format et les scènes sans départ',()=>{
  for(const l of [null,{...initial,version:2},{...initial,items:[]},{...initial,items:[...initial.items,item('tree',0,0,'depart')]}])
    assert.throws(()=>parseLevel(JSON.stringify(l)));
});
