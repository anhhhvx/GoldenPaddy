import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Models are created from geometric primitives, no external assets required.
const mat=(color,roughness=1)=>new THREE.MeshStandardMaterial({color,roughness,flatShading:true});
const M={
 earth:mat(0x9d7750),grass:mat(0x8bab67),bank:mat(0xc3ad7e),path:mat(0xd9bd90),
 soil:mat(0x9b8158),greenSoil:mat(0x829a55),goldSoil:mat(0xc7ad53),
 trunk:mat(0x78563e),leaf:mat(0x4e783f),leaf2:mat(0x88a84c),roof:mat(0xb65e3d),
 wall:mat(0xf0d8a1),wood:mat(0x936749),dark:mat(0x34382d),white:mat(0xfff5dd),
 buffalo:mat(0x737875),horn:mat(0xd5c5a6),beak:mat(0xf2ad48),water:mat(0x72b8bd,.28)
};
const geom={cube:new THREE.BoxGeometry(1,1,1),ball:new THREE.IcosahedronGeometry(1,1),cone:new THREE.ConeGeometry(1,1,8),cylinder:new THREE.CylinderGeometry(1,1,1,8)};
function mesh(parent,g,m,x,y,z,sx=1,sy=1,sz=1,shadow=true){
  const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);
  o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o;
}
const box=(p,m,x,y,z,w,h,d,shadow=true)=>mesh(p,geom.cube,m,x,y,z,w,h,d,shadow);
const ball=(p,m,x,y,z,w,h,d)=>mesh(p,geom.ball,m,x,y,z,w,h,d);
const cyl=(p,m,x,y,z,r,h)=>mesh(p,geom.cylinder,m,x,y,z,r,h,r);
function group(parent,x=0,y=0,z=0){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;}
function tree(p,x,z,s=1){
  const g=group(p,x,0,z);g.scale.setScalar(s);
  cyl(g,M.trunk,0,1.15,0,.21,2.3);
  ball(g,M.leaf,0,2.6,0,1.15,1.15,1.12);
  ball(g,M.leaf2,-.63,2.25,.12,.7,.75,.72);
  ball(g,M.leaf,.55,2.35,-.2,.82,.8,.75);
}
function house(p,x,z,scale,rotation,windows){
  const g=group(p,x,0,z);g.rotation.y=rotation;g.scale.setScalar(scale);
  box(g,M.earth,0,.18,0,3.95,.35,3);
  box(g,M.wall,0,1.16,0,3.5,1.8,2.6);
  // Gable roof: triangular prism from an extruded cross section.
  const shape=new THREE.Shape();shape.moveTo(-2.02,0);shape.lineTo(0,1.15);shape.lineTo(2.02,0);shape.closePath();
  const roof=new THREE.ExtrudeGeometry(shape,{depth:3.05,bevelEnabled:false});
  mesh(g,roof,M.roof,0,2.06,-1.525);
  box(g,M.wood,0,.82,1.31,.68,1.25,.05);
  for(const x of [-1.12,1.12]){
    box(g,M.wood,x,1.45,1.32,.76,.65,.06);
    const win=new THREE.MeshStandardMaterial({color:0x425b5b,emissive:0xffb456,emissiveIntensity:0});
    box(g,win,x,1.45,1.36,.58,.47,.03);windows.push(win);
  }
  box(g,M.wood,0,.22,1.6,1.2,.16,.45);
}
function buffalo(p,x,z){
  const g=group(p,x,.18,z);g.rotation.y=-.7;
  ball(g,M.buffalo,0,.96,0,1.22,.61,.61);ball(g,M.buffalo,1.02,1.13,0,.53,.49,.4);
  for(const xx of [-.72,.72]) for(const zz of [-.35,.35]) cyl(g,M.buffalo,xx,.38,zz,.105,.75);
  ball(g,M.dark,1.35,1.02,0,.27,.22,.33);
  for(const s of [-1,1]){
    const horn=mesh(g,geom.cone,M.horn,1.03,1.58,s*.43,.15,.51,.15);horn.rotation.x=s*.75;
    ball(g,M.dark,1.23,1.27,s*.35,.055,.055,.055);
  }
  const tail=box(g,M.buffalo,-1.25,.84,0,.08,.6,.08);tail.rotation.z=-.55;
  return g;
}
function riceGeometry(grain){
  const arr=[];
  if(!grain){
    arr.push(new THREE.CylinderGeometry(.022,.033,.88,4).translate(0,.44,0));
    for(let j=0;j<5;j++){
      // Each leaf is two triangles bending outward from the stem.
      const angle=j*2.399, h=.18+j*.102, r=.20+j*.013;
      const c=Math.cos(angle),s=Math.sin(angle);
      const v=new Float32Array([0,h,0, c*r*.5-s*.035,h+.22,s*r*.5+c*.035,c*r,h+.36,s*r, 0,h,0,c*r,h+.36,s*r,c*r*.5+s*.035,h+.22,s*r*.5-c*.035]);
      const leaf=new THREE.BufferGeometry();leaf.setAttribute('position',new THREE.BufferAttribute(v,3));
      leaf.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(12),2));leaf.computeVertexNormals();arr.push(leaf);
    }
  }else{
    for(let i=0;i<6;i++){
      const a=i*2.3,r=.052+i*.012;
      arr.push(new THREE.IcosahedronGeometry(.071,0).scale(.77,1.40,.77).translate(Math.cos(a)*r,.84+i*.043,Math.sin(a)*r));
    }
  }
  return mergeGeometries(arr.map(g=>g.index?g.toNonIndexed():g));
}
function riceField(p,cx,cz,gold,seed){
  const w=8.1,d=7.1;
  box(p,gold?M.goldSoil:M.greenSoil,cx,.10,cz,w,.20,d,false);
  // Reuse one geometry per component for hundreds of plants.
  const coords=[];
  for(let i=0;i<16;i++) for(let j=0;j<14;j++){
    const h=Math.sin((i*174+j*43+seed)*.123)*.5+.5;
    coords.push({x:cx-w/2+.35+i*.49+(h-.5)*.14,z:cz-d/2+.37+j*.49,scale:.77+h*.32,rot:h*6.28});
  }
  const leafMat=mat(gold?0xb3a449:0x779d3b);leafMat.side=THREE.DoubleSide;
  const grainMat=mat(gold?0xf0cf64:0x9fb958);
  const leaves=new THREE.InstancedMesh(riceGeometry(false),leafMat,coords.length), heads=new THREE.InstancedMesh(riceGeometry(true),grainMat,coords.length);
  for(const m of [leaves,heads]){m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.receiveShadow=true;m.frustumCulled=false;p.add(m);}
  const dummy=new THREE.Object3D();
  return (t,wind)=>{
    for(let i=0;i<coords.length;i++){
      const v=coords[i],a=Math.sin(t*2.1+v.x*.68+v.z*.38)*.14*wind;
      dummy.position.set(v.x,.20,v.z);dummy.scale.setScalar(v.scale);
      dummy.rotation.set(a*.45,v.rot,a);dummy.updateMatrix();
      leaves.setMatrixAt(i,dummy.matrix);heads.setMatrixAt(i,dummy.matrix);
    }
    leaves.instanceMatrix.needsUpdate=heads.instanceMatrix.needsUpdate=true;
  };
}
function bird(p,i){
  const g=group(p);ball(g,M.white,0,0,0,.28,.12,.40);
  const head=ball(g,M.white,0,.09,.36,.1,.1,.1);
  const beak=mesh(g,geom.cone,M.beak,0,.06,.52,.055,.24,.055);beak.rotation.x=Math.PI/2;
  const wings=[];
  for(const s of [-1,1]){
    const hinge=group(g,s*.16,0,0);
    const wing=ball(hinge,M.white,s*.33,0,-.03,.43,.045,.18);wings.push(hinge);
  }
  return {g,wings,phase:i*1.07};
}

export function createWorld(scene){
  const p=group(scene);
  // A rectangular diorama with exposed soil edge, village at north, canal at east.
  box(p,M.earth,0,-.85,0,36,1.7,26);
  box(p,M.grass,0,-.08,0,36,.16,26);
  box(p,M.path,-5,.055,-6.0,26,.10,1.8,false);
  box(p,M.path,-6.3,.055,3.2,1.3,.10,17,false);
  box(p,M.path,-5,.055,3.2,22,.10,1.2,false);
  const fields=[
    riceField(p,-11,-.95,false,1),riceField(p,-1.6,-.95,true,2),
    riceField(p,-11,7.35,false,3),riceField(p,-1.6,7.35,true,4)
  ];
  // Irrigation canal, embankments and narrow wooden bridge.
  box(p,M.bank,9.4,.045,0,5,.10,25.8,false);
  const water=box(p,M.water,9.4,.10,0,3.65,.09,25.8,false);
  box(p,M.wood,9.4,.32,-5.95,5.1,.24,1.65);
  for(let i=0;i<13;i++)box(p,M.earth,7.14+i*.36,.47,-5.95,.33,.09,1.74);
  for(const z of [-6.77,-5.14]){
    box(p,M.wood,9.4,.91,z,5.1,.12,.12);
    for(const x of [7,9.4,11.8])box(p,M.wood,x,.70,z,.13,.72,.13);
  }
  const rippleMat=new THREE.MeshBasicMaterial({color:0xd2e8de,transparent:true,opacity:.40});
  const ripples=[];
  for(let i=0;i<24;i++){
    const r=box(p,rippleMat,8.3+(i%3)*1.05,.163,-12+i*1.03,.76,.014,.045,false);
    ripples.push(r);
  }
  const windows=[];
  house(p,-12,-9.6,1.02,.08,windows);house(p,-6.8,-10.0,.9,-.06,windows);house(p,-1.8,-9.3,.86,.12,windows);
  for(const [x,z,s] of [[-16,-11,1.2],[-16.4,-5,1],[-.5,-11.6,1.05],[3,-10,1.4],[5.6,-7,1.05],[14,-10,1.1],[16,-5,1.15],[16.1,5,1.15],[13.5,10,1.12],[-16.4,10,.86]])tree(p,x,z,s);
  for(let i=0;i<7;i++){box(p,M.wood,12.4+i*.76,.35,1.15,.10,.7,.10); if(i<6)box(p,M.wood,12.78+i*.76,.49,1.15,.76,.11,.10);}
  const buffaloModel=buffalo(p,16.1,8.0);
  // Scarecrow at far edge of the rice field.
  const sc=group(p,3.8,.15,9.8);cyl(sc,M.wood,0,.95,0,.06,1.9);box(sc,M.wood,0,1.35,0,1.25,.07,.07);
  box(sc,mat(0x648f96),0,1.25,0,.51,.65,.25);ball(sc,M.wall,0,1.86,0,.2,.22,.20);
  mesh(sc,geom.cone,M.path,0,2.08,0,.48,.26,.48);
  const birds=[bird(scene,0),bird(scene,1),bird(scene,2)];
  const skyOrbMaterial=new THREE.MeshBasicMaterial({color:0xffdbc0});
  const skyOrb=mesh(scene,new THREE.SphereGeometry(1,20,12),skyOrbMaterial,-11,9.5,-16,1,1,1,false);
  const cloudMaterial=new THREE.MeshStandardMaterial({color:0xfff9e8,roughness:1});
  const clouds=[];
  for(let i=0;i<3;i++){
    const c=group(scene,-13+i*13,7.3+i*.5,-14+i*2.5);
    ball(c,cloudMaterial,0,0,0,1.8,.55,.8);ball(c,cloudMaterial,-1,.2,0,.95,.66,.8);ball(c,cloudMaterial,.8,.15,0,1.08,.65,.8);clouds.push(c);
  }
  function update(t,wind){
    fields.forEach(f=>f(t,wind));
    ripples.forEach((r,i)=>{r.position.z=-12+((i*1.03+t*.7)%24.5);r.scale.x=.62+.25*Math.sin(t*1.6+i);});
    birds.forEach(({g,wings,phase},i)=>{const a=t*.22+phase;g.position.set(Math.cos(a)*11,6.2+i*.24+Math.sin(t*.9+i)*.23,Math.sin(a)*8);g.rotation.y=Math.atan2(-Math.sin(a)*11,Math.cos(a)*8);wings[0].rotation.z=Math.sin(t*8+phase)*.65;wings[1].rotation.z=-Math.sin(t*8+phase)*.65;});
    clouds.forEach((c,i)=>c.position.x=-17+((i*13+t*.38)%36));
    buffaloModel.rotation.y=-.65+Math.sin(t*.46)*.06;
  }
  update(0,1);
  return {update,setTime(mode,waterColor){M.water.color.setHex(waterColor);skyOrbMaterial.color.setHex(mode==='night'?0xe6edff:mode==='sunset'?0xffaa5b:0xffe6ac);skyOrb.position.y=mode==='day'?8.6:mode==='night'?8.2:6.4; windows.forEach(m=>m.emissiveIntensity=mode==='night'?1.2:0);cloudMaterial.color.setHex(mode==='night'?0x75849d:0xfff9e8);}};
}
