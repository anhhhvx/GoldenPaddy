import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createWorld } from './world.js';
import './style.css';

const scene = new THREE.Scene();
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.13;
document.querySelector('#viewport').append(renderer.domElement);
const camera = new THREE.OrthographicCamera(-25,25,20,-20,.1,180);
const controls = new OrbitControls(camera,renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI*.49;
controls.minPolarAngle = .12;
controls.minZoom = .65;
controls.maxZoom = 2.8;
function resetCamera(){
  camera.position.set(39,35,42); camera.zoom=1;
  controls.target.set(0,1,0);
  camera.updateProjectionMatrix(); controls.update();
}
function resize(){
  const aspect=innerWidth/innerHeight, viewHeight=Math.max(37,50/aspect);
  camera.left=-viewHeight*aspect/2; camera.right=viewHeight*aspect/2;
  camera.top=viewHeight/2; camera.bottom=-viewHeight/2;
  camera.updateProjectionMatrix(); renderer.setSize(innerWidth,innerHeight);
}
window.addEventListener('resize',resize);
resize(); resetCamera();
const hemi = new THREE.HemisphereLight(0xfff4d2,0x65774e,2.25);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe8b7,3.2);
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-28,right:28,top:28,bottom:-28,near:1,far:90});
sun.shadow.normalBias=.045;
sun.shadow.bias=-.00015;
scene.add(sun,sun.target);
const world = createWorld(scene);
const palette={
  morning:{sky:0xeec9ad,light:0xffc78b,hemi:1.6,power:2.7,pos:[-27,13,-15],water:0x79b7ad},
  day:{sky:0xb8ded8,light:0xfff1d3,hemi:2.15,power:2.9,pos:[-18,30,13],water:0x72b8bd},
  sunset:{sky:0xf0ad88,light:0xffae68,hemi:1.3,power:2.6,pos:[-32,9,12],water:0xb5a9a4},
  night:{sky:0x23354d,light:0xa0c6ff,hemi:.55,power:.72,pos:[-14,25,-12],water:0x345a79}
};
let lastMode='day', automatic=false, nextChange=0;
const modes=['morning','day','sunset','night'];
const cycle=document.querySelector('#cycle');
function setAuto(value){automatic=value;cycle.classList.toggle('active',automatic);cycle.setAttribute('aria-pressed',String(automatic));}
function setTime(mode){
  const p=palette[mode]; lastMode=mode;
  scene.background=new THREE.Color(p.sky); hemi.intensity=p.hemi;
  sun.color.setHex(p.light); sun.intensity=p.power;sun.position.set(...p.pos);
  world.setTime(mode,p.water);
  document.body.classList.toggle('night',mode==='night');
  document.querySelectorAll('[data-time]').forEach(b=>b.classList.toggle('active',b.dataset.time===mode));
}
setTime('day');
document.querySelectorAll('[data-time]').forEach(b=>b.addEventListener('click',()=>{setAuto(false);setTime(b.dataset.time);}));
cycle.addEventListener('click',()=>{setAuto(!automatic);nextChange=time+8;});
let wind=1, paused=false, time=0;
const windInput=document.querySelector('#wind');
windInput.addEventListener('input',()=>{wind=Number(windInput.value);document.querySelector('#wind-value').textContent=wind.toFixed(1)+'×';});
document.querySelector('#pause').addEventListener('click',e=>{paused=!paused;e.currentTarget.textContent=paused?'Tiếp tục':'Tạm dừng';});
document.querySelector('#reset').addEventListener('click',resetCamera);
const clock=new THREE.Clock();
renderer.setAnimationLoop(()=>{
  const dt=Math.min(clock.getDelta(),.05);
  if(!paused){time+=dt;world.update(time,wind);if(automatic && time>=nextChange){setTime(modes[(modes.indexOf(lastMode)+1)%modes.length]);nextChange=time+8;}}
  controls.update();renderer.render(scene,camera);
});
