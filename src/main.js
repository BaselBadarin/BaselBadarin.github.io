import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import gsap from 'gsap';
import 'katex/dist/katex.min.css';
import './styles/main.css';

import { POST_FX_SHADER } from './shaders/mathShaders.js';
import { buildMathematicalRoom } from './scene/RoomBuilder.js';
import { createPortalSystem } from './scene/PortalSystem.js';
import { createChambersStage } from './scene/Chambers.js';
import { createSimulationLab } from './simulations/SimulationLab.js';
import { createNavigationHUD } from './ui/NavigationHUD.js';
import { createOverlayManager } from './ui/OverlayManager.js';

const graphics = new URLSearchParams(window.location.search).get('graphics') || 'cinematic';
const useBloom = ['cinematic', 'enhanced', 'postfx'].includes(graphics);
const useReflections = ['reflection', 'enhanced'].includes(graphics);
const usePostFX = graphics === 'postfx';
console.info('[Graphics v18]', { graphics, useBloom, useReflections, usePostFX });
const canvas = document.getElementById('universe-canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1, graphics === 'standard' ? 1 : 1.5), 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.94;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#020714');
scene.fog = new THREE.FogExp2('#030a1b', 0.022);

const DEFAULT_CAM_POS = new THREE.Vector3(0, 2.25, 15.2);
const DEFAULT_TARGET = new THREE.Vector3(0, 0.2, -0.6);

const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.1, 90);
camera.position.copy(DEFAULT_CAM_POS);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.enablePan = false;
controls.dampingFactor = 0.06;
controls.target.copy(DEFAULT_TARGET);
controls.minDistance = 3.2;
controls.maxDistance = 21.0;
controls.maxPolarAngle = Math.PI * 0.55;
controls.minPolarAngle = Math.PI * 0.16;
controls.autoRotate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
controls.autoRotateSpeed = 0.28;

// Keep the hub camera inside the viewing aperture of the three-wall room.
function constrainHubOrbit() {
  controls.minAzimuthAngle = -0.62;
  controls.maxAzimuthAngle = 0.62;
  controls.minPolarAngle = Math.PI * 0.32;
  controls.maxPolarAngle = Math.PI * 0.52;
}
constrainHubOrbit();

// Post-processing pipeline (RenderPass -> Controlled UnrealBloomPass -> Custom Chromatic/Vignette ShaderPass)
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
// Keep composer targets single-sampled; reflection target is also single-sampled.

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.48,
  0.18,
  0.85
);
bloomPass.enabled = useBloom;
composer.addPass(bloomPass);

const postFxPass = new ShaderPass(POST_FX_SHADER);
postFxPass.enabled = usePostFX;
composer.addPass(postFxPass);
composer.addPass(new OutputPass());

// Atmospheric room lighting matching reference images
scene.add(new THREE.AmbientLight('#4488cc', 0.7));
const coreLight = new THREE.PointLight('#4df0ff', 2.8, 26);
coreLight.position.set(0, 0.5, -0.2);
scene.add(coreLight);

const warmFloorLight = new THREE.PointLight('#ff9345', 1.8, 18);
warmFloorLight.position.set(-7.5, -2.5, 2.5);
scene.add(warmFloorLight);

const violetRoomLight = new THREE.PointLight('#a85cff', 1.9, 20);
violetRoomLight.position.set(7.5, -1.8, 2.0);
scene.add(violetRoomLight);

// Build core 3D subsystems
const room = buildMathematicalRoom(scene, { reflections: useReflections });
const chambersStage = createChambersStage(scene);
const simLab = createSimulationLab(scene);

let activeMode = 'hub'; // 'hub' | 'mathlab' | chamberId
let isPlaying = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let speedMultiplier = 1.0;

const overlay = createOverlayManager(simLab, {
  onReturnHome: () => returnToHub(),
  onOpenSimulation: (modelId) => {
    simLab.selectModel(modelId);
    navigateToDestination('mathlab');
  },
  onResetView: () => resetCameraForActiveMode(),
  onFocus: () => { const on = document.body.classList.toggle("lab-focus"); if(on) document.documentElement.requestFullscreen?.().catch(()=>{}); else if(document.fullscreenElement) document.exitFullscreen?.().catch(()=>{}); return on; },
  onTogglePlay: () => togglePlayPause(),
  onStep: () => {
    if (activeMode !== "mathlab") return;
    if (isPlaying) togglePlayPause();
    overlay.updateSimReadout(simLab.update(1/30));
  }
});

const portalSystem = createPortalSystem(scene, camera, controls, postFxPass, {
  onHover: (cfg, x, y) => overlay.showPortalTooltip(cfg, x, y),
  onSelect: (portalId) => navigateToDestination(portalId)
});

function setChamberCamera() {
  gsap.to(camera.position, {
    x: -0.5,
    y: 0.65,
    z: 6.7,
    duration: 0.75,
    ease: 'power2.out',
    onUpdate: () => controls.update()
  });
  gsap.to(controls.target, {
    x: 0.6,
    y: 0.15,
    z: 0,
    duration: 0.75,
    ease: 'power2.out'
  });
}

function resetCameraForActiveMode() {
  if (activeMode === 'hub') {
    gsap.to(camera.position, {
      x: DEFAULT_CAM_POS.x,
      y: DEFAULT_CAM_POS.y,
      z: DEFAULT_CAM_POS.z,
      duration: 0.75,
      ease: 'power2.out',
      onUpdate: () => controls.update()
    });
    gsap.to(controls.target, {
      x: DEFAULT_TARGET.x,
      y: DEFAULT_TARGET.y,
      z: DEFAULT_TARGET.z,
      duration: 0.75,
      ease: 'power2.out'
    });
  } else {
    setChamberCamera();
  }
}

// Each section has its own address (#research, #openmathlab, ...), so links and Back/Forward work.
const ROUTE_TITLES = { about: 'About', education: 'Education', research: 'Research', openmathlab: 'OpenMathLab', teaching: 'Teaching', mathlab: 'Math Lab', contact: 'Contact' };
const HUB_TITLE = document.title;
let routePending = false;

function routeFromHash() {
  const id = location.hash.slice(1).toLowerCase();
  return Object.hasOwn(ROUTE_TITLES, id) ? id : 'hub';
}

function recordRoute(destId, fromHistory) {
  if (!fromHistory && routeFromHash() !== destId) {
    history.pushState(null, '', destId === 'hub' ? location.pathname + location.search : `#${destId}`);
  }
  document.title = ROUTE_TITLES[destId] ? `${ROUTE_TITLES[destId]} | Husameddin Badarin` : HUB_TITLE;
}

// Browser history can change mid-flight; apply the latest address once travel has finished.
function applyPendingRoute() {
  if (!routePending || travel.active || portalSystem.isTransitioning()) return;
  routePending = false;
  const destId = routeFromHash();
  if (destId !== activeMode) navigateToDestination(destId, true);
}
window.addEventListener('popstate', () => { routePending = true; });

function navigateToDestination(destId, fromHistory = false) {
  if (travel.active) return;
  stopWalk();
  finishIntro();
  if (destId === 'hub') {
    returnToHub(fromHistory);
    return;
  }
  if (activeMode === destId || portalSystem.isTransitioning()) return;
  recordRoute(destId, fromHistory);

  const activateTarget = () => {
    activeMode = destId;
    document.body.classList.add("inside-chamber");
    document.body.classList.toggle("in-mathlab", destId === "mathlab");
    room.setVisible(false);
    portalSystem.setVisible(false);

    if (destId === 'mathlab') {
      chambersStage.hide();
      simLab.setVisible(true);
    } else {
      simLab.setVisible(false);
      chambersStage.showChamber(destId);
    }

    controls.minAzimuthAngle = -0.38;
    controls.maxAzimuthAngle = 0.38;
    controls.maxDistance = 7.0;
    controls.minDistance = 3.8;
    controls.minPolarAngle = Math.PI * 0.45;
    controls.maxPolarAngle = Math.PI * 0.54;
    if (portalSystem.isTransitioning()) {
      camera.position.set(-0.5, 0.65, 6.7);
      controls.target.set(0.6, 0.15, 0);
    } else setChamberCamera();
    overlay.setActiveDestination(destId);
  };

  if (activeMode === 'hub') {
    overlay.showPortalTooltip(null, 0, 0);
    startTravel(destId, 2.7);
    portalSystem.enterPortal(destId, activateTarget);
  } else {
    startTravel(destId, 1.5, activateTarget);
  }
}

function returnToHub(fromHistory = false) {
  if (travel.active) return;
  stopWalk();
  finishIntro();
  if (portalSystem.isTransitioning()) return;
  if (activeMode === 'hub') {
    resetCameraForActiveMode();
    return;
  }
  recordRoute('hub', fromHistory);
  startTravel('hub', 1.5);
  overlay.setActiveDestination('hub');
  portalSystem.returnToHub(DEFAULT_CAM_POS, DEFAULT_TARGET, () => {
    activeMode = 'hub';
    document.body.classList.remove('inside-chamber','in-mathlab','lab-focus');
    chambersStage.hide();
    simLab.setVisible(false);
    room.setVisible(true);
    portalSystem.setVisible(true);
    controls.maxDistance = 21.0;
    controls.minDistance = 3.2;
    constrainHubOrbit();
  });
}

// Wire top navigation pills & brand button
document.getElementById('btn-home').onclick = () => returnToHub();
document.querySelectorAll('.nav-pill[data-chamber]').forEach((pill) => {
  pill.onclick = () => navigateToDestination(pill.dataset.chamber);
});

// Cinematic Fullscreen HUD Toggle
const btnCinematic = document.getElementById('ctrl-cinematic');
const btnExitCinematic = document.getElementById('exit-cinematic');
let isCinematic = false;

function setCinematicMode(enabled) {
  isCinematic = enabled;
  document.body.classList.toggle('cinematic-mode', enabled);
  btnExitCinematic.classList.toggle('hidden', !enabled);
  if (enabled) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else if (document.fullscreenElement) {
    document.exitFullscreen?.().catch(() => {});
  }
}

btnCinematic.onclick = () => setCinematicMode(!isCinematic);
btnExitCinematic.onclick = () => setCinematicMode(false);
window.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey && !e.altKey && !['INPUT', 'SELECT'].includes(document.activeElement?.tagName)) {
    setCinematicMode(!isCinematic);
  }
});

// Wire bottom control bar
const ctrlPlay = document.getElementById('ctrl-play');
const ctrlReset = document.getElementById('ctrl-reset');
const ctrlAutoRotate = document.getElementById('ctrl-autorotate');
const ctrlZoomIn = document.getElementById('ctrl-zoom-in');
const ctrlZoomOut = document.getElementById('ctrl-zoom-out');
const ctrlSpeed = document.getElementById('ctrl-speed');
const ctrlSpeedVal = document.getElementById('ctrl-speed-val');

function togglePlayPause() {
  isPlaying = !isPlaying;
  ctrlPlay.textContent = isPlaying ? 'Pause' : 'Play';
  overlay.syncPlayState(isPlaying);
}

// Reduced-motion visitors start paused, so the labels must say so.
ctrlPlay.textContent = isPlaying ? 'Pause' : 'Play';
overlay.syncPlayState(isPlaying);
ctrlAutoRotate.textContent = `Orbit: ${controls.autoRotate ? 'On' : 'Off'}`;
ctrlAutoRotate.classList.toggle('active', controls.autoRotate);

ctrlPlay.onclick = togglePlayPause;
ctrlReset.onclick = () => {
  if (activeMode === 'mathlab') simLab.resetSimulation();
  resetCameraForActiveMode();
};
ctrlAutoRotate.onclick = () => {
  controls.autoRotate = !controls.autoRotate;
  ctrlAutoRotate.textContent = `Orbit: ${controls.autoRotate ? 'On' : 'Off'}`;
  ctrlAutoRotate.classList.toggle('active', controls.autoRotate);
};
ctrlZoomIn.onclick = () => {
  const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
  dir.multiplyScalar(0.82);
  if (dir.length() >= controls.minDistance) {
    camera.position.copy(controls.target).add(dir);
  }
};
ctrlZoomOut.onclick = () => {
  const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
  dir.multiplyScalar(1.2);
  if (dir.length() <= controls.maxDistance) {
    camera.position.copy(controls.target).add(dir);
  }
};
ctrlSpeed.oninput = () => {
  speedMultiplier = Number(ctrlSpeed.value);
  ctrlSpeedVal.textContent = `${speedMultiplier.toFixed(1)}×`;
};

// Pointer interaction for 3D portals
let pointerDownPos = { x: 0, y: 0 };
canvas.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});
canvas.addEventListener('pointermove', (e) => {
  if(walking)return;
  portalSystem.handlePointerMove(e.clientX, e.clientY, canvas);
});
canvas.addEventListener('pointerup', (e) => {
  if(walking)return;
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (dist < 6) {
    portalSystem.handlePointerClick(e.clientX, e.clientY, canvas);
  }
});

// Resize handler
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);

});

// Animation Loop
let prevTime = performance.now();
let elapsed = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, (now - prevTime) / 1000);
  prevTime = now;

  const dt = isPlaying ? rawDt * speedMultiplier : 0;
  elapsed += dt;
  postFxPass.uniforms.uTime.value = elapsed;

  if (walking) updateWalk(rawDt);
  else if (introActive) camera.lookAt(controls.target);
  else if (!portalSystem.isTransitioning()) controls.update(rawDt);
  else camera.lookAt(controls.target);
  camera.updateMatrixWorld();
  if (activeMode === 'hub') {
    room.update(elapsed, dt, camera);
    portalSystem.update(elapsed, rawDt);
    if (introActive) portalSystem.setIntroProgress(introState.portals);
  } else if (activeMode === 'mathlab') {
    const readout = simLab.update(dt);
    if (readout) overlay.updateSimReadout(readout);
  } else {
    chambersStage.update(elapsed, dt);
  }

  updateTravel(rawDt);
  applyPendingRoute();
  navigationHUD.update(activeMode, travel.active || portalSystem.isTransitioning(), introActive, walking, elapsed);
  postFxPass.enabled = usePostFX || postFxPass.uniforms.uWarp.value > 0.001;
  if (useBloom || postFxPass.enabled) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
}

// One-time cinematic introduction; no changes to the rendering pipeline.

// Independent decorative creation sequence; no change to stochastic data.
let burst;
function createBurst() {
  const n=1600, positions=new Float32Array(n*3), directions=new Float32Array(n*3), colors=new Float32Array(n*3);
  const palette=['#54eaff','#a47aff','#ffc276'];
  for(let i=0;i<n;i++){
    directions.set([Math.random(),Math.random(),Math.random()],i*3);
    colors.set(new THREE.Color(palette[i%3]).toArray(),i*3);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
  const mat=new THREE.PointsMaterial({size:0.075,vertexColors:true,transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending});
  const points=new THREE.Points(geo,mat); points.frustumCulled=false; scene.add(points);
  burst={points,geo,mat,directions,positions};
}
function updateBurst(p){
  if(!burst)return;
  for(let i=0;i<burst.positions.length;i+=3){
    const u=burst.directions[i],v=burst.directions[i+1],w=burst.directions[i+2]; let x,y,z;
    const r=0.5+7*u; const angle=6.283*v+2*p; x=r*Math.cos(angle); y=r*Math.sin(angle); z=-30+((w+p*2)%1)*43;
    burst.positions.set([x,y,z],i);
  }
  burst.geo.attributes.position.needsUpdate=true;
  burst.mat.opacity=Math.min(1,(1-p)*4);

}
function disposeBurst(){if(!burst)return;scene.remove(burst.points);burst.geo.dispose();burst.mat.dispose();burst=null;}

let introActive = false;
let introTimeline;
let skipButton;
let introTitle;
let savedOrbit = controls.autoRotate;
const introState = { portals: 0 };
const normalExposure = renderer.toneMappingExposure;
function finishIntro() {
  if (!introActive) return;
  introActive = false;
  introTimeline?.kill();
  disposeBurst();
  renderer.toneMappingExposure = normalExposure;
  room.setIntroProgress(1, 1, 1);
  portalSystem.setIntroProgress(1);
  camera.position.copy(DEFAULT_CAM_POS);
  controls.target.copy(DEFAULT_TARGET);
  controls.enabled = true;
  controls.autoRotate = savedOrbit;
  controls.update();
  skipButton?.remove();
  introTitle?.remove();
  window.removeEventListener('keydown', introKey);
}
function introKey(e) { if (e.key === 'Escape') finishIntro(); }
function startIntro() {
  const params = new URLSearchParams(location.search);
  if (routeFromHash() !== 'hub') return; // a direct section link goes straight there
  if (params.get('intro') === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try {
    if (sessionStorage.getItem('math-intro-v17') && params.get('intro') !== 'replay') return;
    sessionStorage.setItem('math-intro-v17', '1');
  } catch (_) {}
  introActive = true;
  createBurst();
  savedOrbit = controls.autoRotate;
  controls.enabled = false;
  controls.autoRotate = false;
  camera.position.set(0, 1.25, 8.2);
  renderer.toneMappingExposure = 0.65;
  room.setIntroProgress(0, 0, 0);
  portalSystem.setIntroProgress(0);
  skipButton = document.createElement('button');
  skipButton.textContent = 'Skip intro';
  skipButton.className = 'skip-intro';
  skipButton.style.cssText = 'position:fixed;right:20px;z-index:100;padding:12px 20px;border:1px solid #68dcff;border-radius:20px;background:#08182d;color:white;cursor:pointer;font:inherit';
  skipButton.onclick = finishIntro;
  document.body.append(skipButton);
  window.addEventListener('keydown', introKey);
  const state = { floor: 0, core: 0, particles: 0, burst: 0 };
  introTimeline = gsap.timeline({onComplete: finishIntro, onUpdate: () => {room.setIntroProgress(state.floor, state.core, state.particles);updateBurst(state.burst);}});
  const title=document.createElement('div'); title.textContent='INTERSTELLAR JOURNEY'; title.style.cssText='position:fixed;top:24%;left:0;width:100%;text-align:center;pointer-events:none;color:#c7f5ff;font:600 clamp(20px,4vw,54px) system-ui;letter-spacing:.18em;text-shadow:0 0 20px #52dfff;z-index:80'; document.body.append(title); introTitle=title;
  introTimeline.to(state,{burst:1,duration:4.2,ease:'none'},0)
    .to(renderer,{toneMappingExposure:normalExposure,duration:2},2.1)
    .to(state,{floor:1,particles:1,duration:1.6},2.5)
    .to(state,{core:1,duration:1.8},3)
    .to(introState,{portals:1,duration:1.5},4)
    .to(title,{opacity:0,duration:0.8},2.6)
    .to(camera.position,{x:0,y:2.25,z:15.2,duration:2.5,ease:'power2.inOut'},3);

}
// Any direct interaction skips the intro before normal controls take over.
canvas.addEventListener('pointerdown', finishIntro, true);
canvas.addEventListener('wheel', finishIntro, {capture:true, passive:true});
document.querySelectorAll('[id^="ctrl-"]').forEach(el => el.addEventListener('click', finishIntro, true));

// Optional first-person exploration within the existing room aperture.
let walking=false;
const keys=new Set();
let yaw=0,pitch=0, orbitBeforeWalk=false; const walkStart=new THREE.Vector3(), walkTarget=new THREE.Vector3();
const walkButton=document.createElement('button');
walkButton.textContent='Explore (WASD)';
walkButton.classList.add("exploration-toggle");
// Floating buttons share one dock: free-floating on desktop, a single row on small screens.
const dock=document.createElement('div');dock.className='float-dock';document.body.append(dock);
dock.append(document.querySelector('.lab-focus-toggle'),walkButton);
const panelButton=document.createElement('button');panelButton.className='panel-toggle';panelButton.textContent='Hide info';panelButton.onclick=()=>{const hidden=document.body.classList.toggle('hide-chamber-info');panelButton.textContent=hidden?'Show info':'Hide info';};dock.append(panelButton);
function stopWalk(){
 if(!walking)return; walking=false;keys.clear(); if(document.pointerLockElement===canvas)document.exitPointerLock();
 controls.enabled=true;controls.autoRotate=orbitBeforeWalk;camera.position.copy(walkStart);controls.target.copy(walkTarget);controls.update();walkButton.textContent='Explore (WASD)';
}
walkButton.onclick=()=>{
 if(walking){stopWalk();return;} if(travel.active||portalSystem.isTransitioning())return;
 finishIntro();orbitBeforeWalk=controls.autoRotate;controls.autoRotate=false;controls.enabled=false;
 walkStart.copy(camera.position);walkTarget.copy(controls.target);camera.position.set(0,0.2,activeMode==='hub'?8:4.8);yaw=0;pitch=0;walking=true;walkButton.textContent='Exit exploration (Esc)';
 try{const result=canvas.requestPointerLock?.();result?.catch(()=>stopWalk());if(!canvas.requestPointerLock)stopWalk();}catch(_){stopWalk();}
};
document.addEventListener('pointerlockchange',()=>{if(walking&&document.pointerLockElement!==canvas)stopWalk();});
document.addEventListener('mousemove',e=>{if(walking&&document.pointerLockElement===canvas){yaw-=e.movementX*0.002;pitch=THREE.MathUtils.clamp(pitch-e.movementY*0.002,-1.1,1.1);}});
window.addEventListener('keydown',e=>{if(walking&&['KeyW','KeyA','KeyS','KeyD'].includes(e.code)){keys.add(e.code);e.preventDefault();}if(e.key==='Escape')stopWalk();});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
function updateWalk(dt){
 const f=Number(keys.has('KeyW'))-Number(keys.has('KeyS')),s=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
 const d=new THREE.Vector3(s,0,-f);if(d.lengthSq())d.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),yaw).multiplyScalar(dt*3);
 camera.position.add(d);camera.position.x=THREE.MathUtils.clamp(camera.position.x,-7,7);camera.position.z=THREE.MathUtils.clamp(camera.position.z,-5,activeMode==='hub'?10:6);
 camera.rotation.set(pitch,yaw,0,'YXZ');
}

// Camera-local star tunnel: independent of the room and reflection pipeline.
const travel = {active:false, time:0, duration:1, switched:false, callback:null};
const travelPalette = {about:0x62e9ff,education:0xffd17a,research:0xb18aff,openmathlab:0x62ffbf,mathlab:0x55aaff,teaching:0xff91cb,contact:0xffaa66,hub:0x75eaff};
const travelCount=420;
const travelSeeds=Array.from({length:travelCount},()=>[Math.random(),Math.random(),Math.random()]);
const travelPositions=new Float32Array(travelCount*6);
const travelGeo=new THREE.BufferGeometry();
travelGeo.setAttribute('position',new THREE.BufferAttribute(travelPositions,3).setUsage(THREE.DynamicDrawUsage));
const travelMat=new THREE.LineBasicMaterial({color:0x75eaff,transparent:true,opacity:0,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
const travelLines=new THREE.LineSegments(travelGeo,travelMat);
travelLines.frustumCulled=false;travelLines.renderOrder=1000;travelLines.visible=false;
scene.add(travelLines);
let voiceEnabled=false;
try { voiceEnabled=localStorage.getItem('math-voice')==='on'; } catch {}
const narration=new Audio(); narration.preload='metadata';
const soundButton=document.createElement('button');
soundButton.classList.add('voice-toggle');
const travelCaption=document.createElement('div');travelCaption.setAttribute('role','status');
travelCaption.style.cssText='position:fixed;bottom:18%;left:50%;transform:translateX(-50%);max-width:90vw;text-align:center;color:#d7faff;font:600 clamp(16px,2vw,26px) system-ui;background:#071525b0;padding:12px 24px;border-radius:12px;z-index:95;pointer-events:none';
travelCaption.hidden=true;document.body.append(travelCaption);dock.append(soundButton);
const travelNames={intro:'Welcome to my mathematical universe',about:'About Me',education:'Education',research:'Research',openmathlab:'OpenMathLab',mathlab:'Mathematics Laboratory',teaching:'Teaching',contact:'Contact',hub:'Returning to the Mathematical Universe'};
let captionTimer;let currentNarration='intro';let narrationToken=0;
function stopNarration(){narrationToken++;narration.pause();clearTimeout(captionTimer);travelCaption.hidden=true;}
function announce(key,speak=true){stopNarration();currentNarration=key;const token=narrationToken;travelCaption.textContent=travelNames[key]||key;travelCaption.hidden=false;captionTimer=setTimeout(()=>{travelCaption.hidden=true;},4000);if(!speak||!voiceEnabled)return;narration.src=import.meta.env.BASE_URL+'voice/'+key+'.mp3';narration.onended=()=>{if(token===narrationToken)travelCaption.hidden=true;};narration.onloadedmetadata=()=>{if(token!==narrationToken)return;clearTimeout(captionTimer);captionTimer=setTimeout(()=>{travelCaption.hidden=true;},(narration.duration+0.2)*1000);};narration.play().catch(()=>{if(token===narrationToken){voiceEnabled=false;syncVoiceButton();}});}
function syncVoiceButton(){soundButton.textContent=voiceEnabled?'Voice: On':'Voice: Off';soundButton.setAttribute('aria-pressed',String(voiceEnabled));}
syncVoiceButton();soundButton.onclick=()=>{voiceEnabled=!voiceEnabled;try{localStorage.setItem('math-voice',voiceEnabled?'on':'off');}catch{}syncVoiceButton();if(voiceEnabled)announce(currentNarration);else stopNarration();};
function travelSound(dest){announce(dest);}
function startTravel(dest,duration,callback){travelSound(dest);if(matchMedia('(prefers-reduced-motion: reduce)').matches){callback?.();return;}Object.assign(travel,{active:true,time:0,duration,switched:false,callback});travelMat.color.setHex(travelPalette[dest]||0x75eaff);travelLines.visible=true;}
function updateTravel(dt){if(!travel.active)return;travel.time+=dt;const p=Math.min(1,travel.time/travel.duration);if(p>=.5&&!travel.switched){travel.switched=true;travel.callback?.();}travelLines.position.copy(camera.position);travelLines.quaternion.copy(camera.quaternion);const envelope=Math.sin(Math.PI*p);travelMat.opacity=.82*envelope;for(let i=0;i<travelCount;i++){const [u,v,w]=travelSeeds[i];const a=v*Math.PI*2+p*.65;const r=.35+u*5;const z=-.6-((w+travel.time*1.8)%1)*19;const j=i*6;travelPositions[j]=r*Math.cos(a);travelPositions[j+1]=r*Math.sin(a);travelPositions[j+2]=z;travelPositions[j+3]=travelPositions[j];travelPositions[j+4]=travelPositions[j+1];travelPositions[j+5]=z- (.25+1.9*envelope);}travelGeo.attributes.position.needsUpdate=true;if(p>=1){travel.active=false;travelLines.visible=false;travel.callback=null;}}

document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)document.body.classList.remove('lab-focus');});
const navigationHUD = createNavigationHUD(scene, camera, navigateToDestination, setCinematicMode, dock);
startIntro();
routePending = routeFromHash() !== 'hub';
if(introActive) announce('intro');
requestAnimationFrame(animate);

// Hide loader once initial frame renders
requestAnimationFrame(() => {
  const loader = document.getElementById('loader-screen');
  if (loader) {
    loader.classList.add('fade-out');
    setTimeout(() => loader.remove(), 500);
  }
});
