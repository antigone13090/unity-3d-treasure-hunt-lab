import {useEffect,useRef} from 'react';
import * as T from 'three';
import {type Item,type Game,type Level,type Vec,step} from './world';

type Props={level:Level;game:Game;rate:number;paused:boolean;quality:boolean;guides:boolean;camera:Vec; input:React.RefObject<Set<string>>;onTick:()=>void;onSelect:(id:string)=>void};
const colors={grass:0x709a64, sand:0xe6bf79, wood:0x795141, rock:0x879291, leaf:0x326954, gold:0xffc957};
function mesh(geometry:T.BufferGeometry,color:number,x=0,y=0,z=0){
  const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,flatShading:true}));
  m.position.set(x,y,z);
  return m;
}
function box(w:number,h:number,d:number,color:number,x=0,y=0,z=0){
  return mesh(new T.BoxGeometry(w,h,d),color,x,y,z);
}
function object(o:Item){
  const g=new T.Group();
  const add=(...parts:T.Object3D[])=>g.add(...parts);
  switch(o.kind){
    case 'spawn':add(mesh(new T.CylinderGeometry(.65,.75,.1,8),0x51d4c0,0,.05));break;
    case 'tree':
      add(box(.3,1.8,.3,colors.wood,0,.9),mesh(new T.ConeGeometry(1.05,2.1,5),colors.leaf,0,2),mesh(new T.ConeGeometry(.8,1.5,5),0x49845a,0,2.9));break;
    case 'rock':add(mesh(new T.DodecahedronGeometry(.95),colors.rock,0,.55));break;
    case 'bridge':
      for(let i=0;i<8;i++)add(box(2.2,.15,.38,colors.wood,0,.05,i*.4));
      break;
    case 'wall':add(box(1.9,1.5,1.1,colors.rock,0,.75),box(1.98,.12,1.15,0xadb5a0,0,1.52));break;
    case 'door':add(box(1.8,2,1.1,colors.wood,0,1),box(.18,.18,.18,colors.gold,.5,1,.6));break;
    case 'ruin':
    case 'cave':
      add(box(.45,2,.75,colors.rock,-.8,1),box(.45,2,.75,colors.rock,.8,1),box(2.1,.55,.9,colors.rock,0,2));break;
    case 'house':
      add(box(1.8,1.6,1.1,0xedd3a0,0,.8));
      {const roof=mesh(new T.ConeGeometry(1.5,1,4),0xa65a45,0,2);roof.rotation.y=Math.PI/4;add(roof);}
      break;
    case 'coin':{
      const coin=mesh(new T.CylinderGeometry(.3,.3,.1,12),colors.gold,0,.65);
      coin.rotation.x=Math.PI/2;add(coin);break;}
    case 'key':add(mesh(new T.TorusGeometry(.23,.075,6,12),colors.gold,-.2,.8),box(.5,.12,.1,colors.gold,.13,.8),box(.1,.2,.1,colors.gold,.32,.72));break;
    case 'chest':add(box(1.3,.57,.8,colors.wood,0,.29),box(1.42,.19,.86,colors.gold,0,.65),box(.18,.4,.06,colors.gold,0,.5,.44));break;
    case 'clue':add(box(.12,.95,.12,colors.wood,0,.45),box(.88,.42,.12,0xffe6ad,0,.98));break;
  }
  if (['wall','door','rock','house','coin','key','clue','chest'].includes(o.kind)) {
    const solid=['wall','door','rock','house'].includes(o.kind);
    const geometry=new T.BoxGeometry(solid?1.9:2.6,1.5,solid?1.1:2.6);
    const wire=new T.LineSegments(new T.EdgesGeometry(geometry),new T.LineBasicMaterial({color:solid?0xf66c45:0xffeb83}));
    geometry.dispose();wire.position.y=.75;wire.userData.guide=true;g.add(wire);
  }
  g.position.set(...o.position);
  g.rotation.set(...o.rotation.map(T.MathUtils.degToRad) as Vec);
  g.scale.set(...o.scale);
  g.userData.id=o.id;
  return g;
}
function dispose(root:T.Object3D){
  root.traverse(o=>{
    if(o instanceof T.Mesh||o instanceof T.Line){o.geometry.dispose();for(const m of [o.material].flat())m.dispose();}
  });
}
export default function Island(props:Props){
  const host=useRef<HTMLDivElement>(null);
  const latest=useRef(props);
  latest.current=props;
  useEffect(()=>{
    const el=host.current!;
    let renderer:T.WebGLRenderer;
    try{renderer=new T.WebGLRenderer({antialias:true});}catch{el.textContent='WebGL est indisponible sur ce poste.';return;}
    renderer.domElement.tabIndex=0;
    renderer.domElement.setAttribute('aria-label','Scène 3D interactive');
    el.replaceChildren(renderer.domElement);
    const scene=new T.Scene();
    scene.background=new T.Color(0x9bc7ce);
    scene.fog=new T.Fog(0x9bc7ce,32,75);
    scene.add(new T.HemisphereLight(0xfff1de,0x557268,2));
    const sun=new T.DirectionalLight(0xffe8bc,2.2);sun.position.set(-12,19,8);scene.add(sun);
    const ocean=mesh(new T.PlaneGeometry(200,200),0x387e91,0,-.8);ocean.rotation.x=-Math.PI/2;scene.add(ocean);
    scene.add(mesh(new T.CylinderGeometry(17,18,.85,12),colors.sand,0,-.5));
    const land=mesh(new T.CylinderGeometry(15.8,16,.22,12),colors.grass,0,-.12);
    scene.add(land);
    for(let i=0;i<10;i++){
      const angle=i*Math.PI/5;
      const hill=mesh(new T.IcosahedronGeometry(1.8,0),i%2?0x65895c:0x829e64,13*Math.cos(angle),-.4,13*Math.sin(angle));
      hill.scale.set(1.4,.74,1.4);scene.add(hill);
    }
    const grid=new T.GridHelper(22,22,0xe9f9e3,0x6a9372);grid.position.y=.006;scene.add(grid);
    const axes=new T.AxesHelper(3);scene.add(axes);
    const player=new T.Group();
    player.add(mesh(new T.CapsuleGeometry(.29,.55,4,8),0x245d70,0,.56),mesh(new T.SphereGeometry(.24,8,6),0xf5c79a,0,1.19),box(.56,.13,.55,0xd66d49,0,1.36));
    scene.add(player);
    const arrow=new T.ArrowHelper(new T.Vector3(1,0,0),new T.Vector3(),1,0xff7453);scene.add(arrow);
    const objects=new T.Group();scene.add(objects);
    const camera=new T.PerspectiveCamera(42,1,.1,160);
    let shown:Level|undefined;
    let frame=0,last=0,report=0,width=0,height=0,pixelRatio=0;
    const cast=new T.Raycaster();
    function pick(e:PointerEvent){
      const bounds=renderer.domElement.getBoundingClientRect();
      cast.setFromCamera(new T.Vector2((e.clientX-bounds.left)/bounds.width*2-1,-(e.clientY-bounds.top)/bounds.height*2+1),camera);
      const hit=cast.intersectObject(objects,true).find(result=>!result.object.userData.guide&&result.object.visible&&result.object.parent?.visible);
      if(hit?.object.parent?.userData.id)latest.current.onSelect(hit.object.parent.userData.id);
    }
    renderer.domElement.addEventListener('pointerdown',pick);
    function animate(now:number){
      const p=latest.current,g=p.game;
      if(shown!==p.level){
        dispose(objects);objects.clear();
        p.level.items.forEach(o=>objects.add(object(o)));shown=p.level;
      }
      const dt=last?Math.min(.04,(now-last)/1000):0;last=now;
      const pressed=(...keys:string[])=>keys.some(k=>p.input.current.has(k));
      const dx=Number(pressed('d','arrowright'))-Number(pressed('a','q','arrowleft'));
      const dz=Number(pressed('s','arrowdown'))-Number(pressed('w','z','arrowup'));
      if(!p.paused)step(g,p.level,dt*p.rate,dx,dz,pressed(' '));
      player.position.set(g.x,g.y,g.z);
      objects.children.forEach(o=>{
        o.visible=!g.taken.has(o.userData.id)&&!g.opened.has(o.userData.id);
        o.children.forEach(part=>{if(part.userData.guide)part.visible=p.guides;});
      });
      arrow.visible=p.guides&&g.speed>0;
      arrow.position.set(g.x,g.y+.2,g.z);
      if(dx||dz)arrow.setDirection(new T.Vector3(dx,0,dz).normalize());
      grid.visible=axes.visible=p.guides;
      if(g.status==='ready'){camera.position.set(17,21,24);camera.lookAt(0,0,0);}
      else{
        const target=new T.Vector3(g.x+p.camera[0],g.y+p.camera[1],g.z+p.camera[2]);
        camera.position.lerp(target,1-Math.exp(-7*dt));
        camera.lookAt(g.x,g.y+.4,g.z);
      }
      const w=el.clientWidth,h=el.clientHeight,pix=p.quality?Math.min(1.6,devicePixelRatio):1;
      if(w>0&&h>0&&(width!==w||height!==h||pixelRatio!==pix)){
        width=w;height=h;pixelRatio=pix;renderer.setPixelRatio(pix);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
      }
      renderer.render(scene,camera);
      if(now-report>150){report=now;p.onTick();}
      frame=requestAnimationFrame(animate);
    }
    frame=requestAnimationFrame(animate);
    return()=>{cancelAnimationFrame(frame);renderer.domElement.removeEventListener('pointerdown',pick);dispose(scene);renderer.dispose();el.replaceChildren();};
  },[]);
  return <div ref={host} className="island"/>;
}
