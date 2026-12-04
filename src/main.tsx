import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import Island from './Island';
import {initial,item,kinds,labels,newGame,parseLevel,step,type Level,type Kind,type Vec} from './world';
import {missions} from './missions';
import './style.css';

const base=import.meta.env.BASE_URL;
function read<T,>(key:string,fallback:T):T{
  try{return JSON.parse(localStorage.getItem('island-'+key)??'null')??fallback;}catch{return fallback;}
}
function save(key:string,value:unknown){localStorage.setItem('island-'+key,JSON.stringify(value));}
function download(name:string,value:unknown){
  const href=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=href;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
}
function getMission(){const n=Number(location.hash.replace('#mission-',''));return Number.isInteger(n)&&n>=0&&n<missions.length?n:0;}
function App(){
  const [level,setLevel]=useState<Level>(()=>{try{return parseLevel(JSON.stringify(read('level',initial)));}catch{return structuredClone(initial);}});
  const [game,setGame]=useState(()=>newGame(level));
  const [,tick]=useState(0);
  const [index,setIndex]=useState(getMission);
  const [done,setDone]=useState<number[]>(()=>read('progress',[]));
  const [codes,setCodes]=useState<Record<number,string>>(()=>read('codes',{}));
  const [choice,setChoice]=useState(-1);
  const [difficulty,setDifficulty]=useState('Guidé');
  const [hint,setHint]=useState(0);
  const [notice,setNotice]=useState('');
  const [selected,setSelected]=useState('depart');
  const [tab,setTab]=useState('Mission');
  const [kind,setKind]=useState<Kind>('tree');
  const [paused,setPaused]=useState(false);
  const [quality,setQuality]=useState(false);
  const [guides,setGuides]=useState(false);
  const [rate,setRate]=useState(1);
  const [camera,setCamera]=useState<Vec>([0,8,10]);
  const [showNav,setShowNav]=useState(true);
  const [showTools,setShowTools]=useState(true);
  const [sidebarWidth,setSidebarWidth]=useState(340);
  const [observed,setObserved]=useState<string[]>([]);
  const input=useRef(new Set<string>());
  const upload=useRef<HTMLInputElement>(null);
  const mission=missions[index];
  const target=level.items.find(o=>o.id===selected);
  const draft=codes[index]??mission.code.replace(mission.answer,'/* à compléter */');
  const mark=(action:string)=>setObserved(previous=>previous.includes(action)?previous:[...previous,action]);
  const refresh=()=>tick(n=>n+1);
  useEffect(()=>{
    const keys=['z','q','s','d','w','a','arrowup','arrowleft','arrowdown','arrowright',' '];
    const down=(e:KeyboardEvent)=>{
      if(e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,button'))return;
      const key=e.key.toLowerCase();if(keys.includes(key)){input.current.add(key);e.preventDefault();}
    };
    const up=(e:KeyboardEvent)=>input.current.delete(e.key.toLowerCase());
    const clear=()=>input.current.clear();
    const hash=()=>{setIndex(getMission());setChoice(-1);setHint(0);setNotice('');};
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);window.addEventListener('hashchange',hash);
    return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);window.removeEventListener('hashchange',hash);};
  },[]);
  const change=(next:Level)=>{setLevel(next);setGame(newGame(next));setPaused(false);};
  function play(){
    if(game.status==='playing'){setPaused(false);document.querySelector<HTMLCanvasElement>('canvas')?.focus();return;}
    const next=newGame(level);next.status='playing';setGame(next);setPaused(false);setNotice('');document.querySelector<HTMLCanvasElement>('canvas')?.focus();
  }
  function select(id:string){setSelected(id);if(level.items.find(o=>o.id===id)?.kind==='tree')mark('select');}
  function transform(field:'position'|'rotation'|'scale',axis:number,value:number){
    if(!Number.isFinite(value)||!target)return;
    const min=field==='scale'?.1:field==='position'?-25:-3600,max=field==='scale'?10:field==='position'?25:3600;
    const vector=[...target[field]] as Vec;vector[axis]=Math.min(max,Math.max(min,value));
    change({...level,items:level.items.map(o=>o.id===selected?{...o,[field]:vector}:o)});mark('transform');
  }
  function check(){
    const normalized=(s:string)=>s.replace(/\s/g,'');
    if(!normalized(draft).includes(normalized(mission.answer))||draft.includes('/* à compléter */')){setNotice('Complète la ligne de C# avant de valider.');return;}
    if(choice!==mission.correct){setNotice('Relis la notion et vérifie ta réponse au QCM.');return;}
    const actions=[observed.includes('select'),observed.includes('transform'),observed.includes('move'),observed.includes('camera'),observed.includes('collision'),game.coins>0,game.opened.size>0,game.status==='won',game.status==='lost',observed.includes('add')&&observed.includes('export')];
    if(!actions[index]){setNotice('Réalise la manipulation demandée dans le simulateur.');return;}
    const next=[...new Set([...done,index])];setDone(next);save('progress',next);setNotice('Mission validée dans le simulateur.');
  }
  function add(){if(level.items.length>=200){setNotice('Limite de 200 objets.');return;}const o=item(kind,2,2);change({...level,items:[...level.items,o]});setSelected(o.id);mark('add');}
  return <div className="app">
    <header className="top"><div className="brand"><span className="logo" aria-hidden="true">◆</span><div><strong>L’île du trésor</strong><small>Atelier Unity 3D · Club codage</small></div></div><div className="progress"><span>{done.length} / 10 missions</span><progress max={10} value={done.length}/></div><div className="header-actions"><button onClick={()=>setShowNav(!showNav)} aria-pressed={showNav}>Parcours</button><button onClick={()=>setShowTools(!showTools)} aria-pressed={showTools}>Panneau</button></div></header>
    <div className="work" style={{gridTemplateColumns:[showNav?'205px':'','minmax(0, 1fr)',showTools?sidebarWidth+'px':''].filter(Boolean).join(' ')}}>
      {showNav&&<aside className="nav"><h2>Parcours</h2>{missions.map((m,i)=><a key={m.title} href={'#mission-'+i} aria-current={index===i?'step':undefined}><span>{done.includes(i)?'✓':String(i).padStart(2,'0')}</span>{m.title}</a>)}
      <h2>Objets de la scène</h2><div className="hierarchy">{level.items.map(o=><button key={o.id} aria-pressed={o.id===selected} onClick={()=>select(o.id)}>{labels[o.kind]} <small>{o.id.length<20?o.id:''}</small></button>)}</div></aside>}
      <main>
        <div className="scene-bar"><div><strong>Scène 3D</strong><small>Simulation pédagogique dans le navigateur</small></div><div className="play"><button className="primary" onClick={play}>▶ Jouer</button><button onClick={()=>setPaused(true)} disabled={game.status!=='playing'||paused}>Pause</button><button onClick={()=>{setGame(newGame(level));setPaused(false);}}>Réinitialiser</button></div></div>
        <div className="viewport"><Island level={level} game={game} rate={rate} paused={paused} quality={quality} guides={guides} input={input} camera={camera} onTick={()=>{refresh();if(game.speed>0)mark('move');if(game.log.some(s=>s.startsWith('Collision')))mark('collision');}} onSelect={select}/>
          <div className="hud"><span>◆ {game.coins}/{level.coins} pièces</span><span>{Math.ceil(game.left)} s</span><span>{game.keys.size} clé(s)</span><span>{game.opened.size}/{level.items.filter(o=>o.kind==='door').length} portes</span></div>
          {['won','lost'].includes(game.status)&&<div className="result"><strong>{game.status==='won'?'Trésor découvert !':'Temps écoulé'}</strong><button className="primary" onClick={play}>Recommencer</button></div>}
          <div className="keys">ZQSD · WASD · Flèches · Espace pour sauter</div>
        </div>
        <div className="scene-bar controls"><label><input type="checkbox" checked={guides} onChange={e=>setGuides(e.target.checked)}/> Axes, vecteur et colliders</label><label>Qualité <select value={quality?'fine':'low'} onChange={e=>setQuality(e.target.value==='fine')}><option value="low">Éco</option><option value="fine">Fine</option></select></label><label>Vitesse <select value={rate} onChange={e=>setRate(+e.target.value)}><option value={1}>×1</option><option value={.25}>×0,25</option></select></label><button disabled={!paused||game.status!=='playing'} onClick={()=>{step(game,level,1/30,0,-1);refresh();}}>Un pas vers l’avant</button></div>
        <section className="console"><h2>Console</h2>{game.log.length?game.log.slice(0,4).map((s,i)=><div key={i}>{s}</div>):<div>Les événements de la partie s’afficheront ici.</div>}</section>
      </main>
      {showTools&&<aside className="tools">
        <div className="tabs" aria-label="Panneaux">{['Mission','Inspecteur','Construction','Débogage'].map(t=><button key={t} aria-pressed={tab===t} onClick={()=>{setTab(t);setNotice('');}}>{t}</button>)}</div>
        {tab==='Mission'&&<section className="lesson">
          <div className="eyebrow">Mission {index} · {mission.concept}</div><h1>{mission.title}</h1><p>{mission.lesson}</p><p><strong>À toi de jouer.</strong> {mission.task}</p>
          <label>Niveau <select value={difficulty} onChange={e=>{setDifficulty(e.target.value);setHint(0);}}><option>Guidé</option><option>Autonome</option><option>Défi</option></select></label>
          <label className="code-label">Exercice C# <textarea spellCheck={false} value={draft} onChange={e=>{const next={...codes,[index]:e.target.value};setCodes(next);save('codes',next);}}/></label><small>Vérification de la réponse par motif. La scène web utilise JavaScript.</small>
          {difficulty!=='Défi'&&<button onClick={()=>setHint(Math.min(2,hint+1))}>Afficher un indice</button>}
          {hint>0&&<p>{hint===1?mission.concept+' · relis la règle ci-dessus.':'Le mot ou symbole attendu commence par « '+mission.answer.slice(0,Math.max(1,Math.floor(mission.answer.length/2)))+' ».'}</p>}
          <fieldset><legend>{mission.question}</legend>{mission.choices.map((s,i)=><label key={s}><input type="radio" name="quiz" checked={choice===i} onChange={()=>setChoice(i)}/>{s}</label>)}</fieldset>
          <button className="primary" onClick={check}>Valider la mission</button>
          <div className="downloads">{[mission.script,index===6?'Door':null,index===8?'UIManager':null,'Mission'+index].filter(Boolean).map(s=><a key={s} href={base+'scripts/'+s+'.cs'} download>{s}.cs</a>)}
          <a href={base+'Unity-Treasure-Hunt.zip'} download>Projet Unity</a><button onClick={()=>print()}>Imprimer la fiche</button><button onClick={()=>download('bilan-ile.json',{missions:done,score:done.length*10,sur:100})}>Exporter le bilan</button></div>
        </section>}
        {tab==='Inspecteur'&&<section><h1>{target?labels[target.kind]:'Sélectionne un objet'}</h1>{target&&(['position','rotation','scale'] as const).map(f=><fieldset key={f}><legend>{f==='scale'?'Échelle':f==='rotation'?'Rotation (°)':'Position'}</legend><div className="xyz">{target[f].map((v,a)=><label key={a}>{'XYZ'[a]} <input aria-label={f+' '+'XYZ'[a]} type="number" step={.1} value={v} onChange={e=>transform(f,a,e.target.valueAsNumber)}/></label>)}</div></fieldset>)}
        {target&&<p>Composants · Transform{['wall','door','rock','house'].includes(target.kind)?', Collider solide':['coin','key','chest','clue'].includes(target.kind)?', Collider trigger':''}</p>}
        {target&&(target.kind==='key'||target.kind==='door')&&<label>Identifiant de clé <input value={target.link} maxLength={60} onChange={e=>change({...level,items:level.items.map(o=>o.id===selected?{...o,link:e.target.value}:o)})}/></label>}
        <label>Recul caméra <input type="range" min={5} max={20} value={camera[2]} onChange={e=>{setCamera([0,8,+e.target.value]);mark('camera');}}/></label></section>}
        {tab==='Construction'&&<section><h1>Construire un niveau</h1><label>Objet <select value={kind} onChange={e=>setKind(e.target.value as Kind)}>{kinds.filter(k=>k!=='spawn'&&k!=='chest').map(k=><option key={k} value={k}>{labels[k]}</option>)}</select></label><button onClick={add}>Ajouter</button>
        <div className="downloads"><button disabled={!target||['spawn','chest'].includes(target.kind)||level.items.length>=200} onClick={()=>{if(!target)return;const copy={...target,id:crypto.randomUUID(),position:[Math.min(25,target.position[0]+1),target.position[1],target.position[2]] as Vec};change({...level,items:[...level.items,copy]});setSelected(copy.id);mark('add');}}>Dupliquer</button><button disabled={!target||['spawn','chest'].includes(target.kind)} onClick={()=>change({...level,items:level.items.filter(o=>o.id!==selected)})}>Supprimer</button></div>
        <p>Pour déplacer le départ, le coffre ou un objet, sélectionne-le puis ouvre l’inspecteur.</p>
        <label>Pièces requises <input type="number" min={0} max={200} value={level.coins} onChange={e=>change({...level,coins:Math.min(200,Math.max(0,Math.trunc(+e.target.value)))})}/></label>
        <label>Temps (s) <input type="number" min={10} max={3600} value={level.seconds} onChange={e=>change({...level,seconds:Math.min(3600,Math.max(10,Math.trunc(+e.target.value)))})}/></label>
        <div className="downloads"><button onClick={()=>{save('level',level);setNotice('Niveau sauvegardé sur ce navigateur.');}}>Sauvegarder</button><button onClick={()=>{try{change(parseLevel(JSON.stringify(read('level',initial))));setNotice('Niveau chargé.');}catch(e){setNotice(String(e));}}}>Charger</button>
        <button onClick={()=>{download('niveau-ile.json',level);mark('export');}}>Exporter JSON</button><button onClick={()=>upload.current?.click()}>Importer JSON</button><input ref={upload} type="file" accept=".json,application/json" hidden onChange={async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;try{if(file.size>300000)throw Error('Fichier trop volumineux.');change(parseLevel(await file.text()));setNotice('Niveau importé.');}catch(err){setNotice(String(err));}}}/></div></section>}
        {tab==='Débogage'&&<section><h1>Observer la partie</h1><dl>{Object.entries({'Position X, Y, Z':[game.x,game.y,game.z].map(n=>n.toFixed(2)).join(' / '),'Vitesse':game.speed.toFixed(2),'Pièces':game.coins,'Clés':[...game.keys].join(', ')||'—','Portes ouvertes':game.opened.size,'Temps':Math.ceil(game.left)+' s','Objectif pièces':game.coins>=level.coins?'atteint':'en cours','Victoire':game.status==='won'?'oui':'non'}).map(([k,v])=><React.Fragment key={k}><dt>{k}</dt><dd>{v}</dd></React.Fragment>)}</dl><p>Défi · une porte refuse de s’ouvrir après la collecte. Vérifie que le nom de clé correspond dans les deux inspecteurs.</p></section>}
        {notice&&<p className="notice" role="status">{notice}</p>}
        <label className="resize">Largeur du panneau <input type="range" min={280} max={510} value={sidebarWidth} onChange={e=>setSidebarWidth(+e.target.value)}/></label>
      </aside>}
    </div>
  </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
