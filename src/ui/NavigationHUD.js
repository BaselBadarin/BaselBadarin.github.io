import * as THREE from 'three';
export function createNavigationHUD(scene, camera, navigate, cinematic) {
 const names={hub:'Universe',about:'About',education:'Education',research:'Research',openmathlab:'OpenMathLab',teaching:'Teaching',mathlab:'Math Lab',contact:'Contact'};
 const root=document.createElement('aside');root.className='stellar-nav';root.setAttribute('aria-label','Universe navigation');
 const title=document.createElement('div');title.className='stellar-title';title.textContent='STAR MAP';root.append(title);
 const map=document.createElement('div');map.className='stellar-map';root.append(map);
 const buttons={};Object.keys(names).forEach((id,i)=>{const b=document.createElement('button');b.textContent=names[id];b.title='Travel to '+names[id];const a=(i-1)*Math.PI*2/7-Math.PI/2;b.style.left=(i?50+37*Math.cos(a):50)+'%';b.style.top=(i?50+39*Math.sin(a):50)+'%';b.onclick=()=>navigate(id);map.append(b);buttons[id]=b;});
 const status=document.createElement('div');status.className='stellar-status';status.setAttribute('aria-live','polite');root.append(status);
 const actions=document.createElement('div');actions.className='stellar-actions';root.append(actions);
 const guideButton=document.createElement('button');guideButton.textContent='Guide: On';actions.append(guideButton);
 const full=document.createElement('button');full.textContent='Immersive';full.onclick=()=>cinematic(true);actions.append(full);
 const collapse=document.createElement('button');collapse.textContent='Hide map';actions.append(collapse);collapse.onclick=()=>{const hidden=root.classList.toggle('stellar-collapsed');collapse.textContent=hidden?'Show map':'Hide map';};
 document.body.append(root);
 const guide=new THREE.Group();scene.add(guide);
 const core=new THREE.Mesh(new THREE.IcosahedronGeometry(.105,2),new THREE.MeshBasicMaterial({color:0x78efff}));guide.add(core);
 const shell=new THREE.Mesh(new THREE.IcosahedronGeometry(.19,1),new THREE.MeshBasicMaterial({color:0x9a83ff,wireframe:true,transparent:true,opacity:.65}));guide.add(shell);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.25,.009,8,48),new THREE.MeshBasicMaterial({color:0x66ddff}));guide.add(ring);
 let enabled=true,last='',lastTravel=false;guideButton.onclick=()=>{enabled=!enabled;guideButton.textContent='Guide: '+(enabled?'On':'Off');guideButton.setAttribute('aria-pressed',String(enabled));};
 const target=new THREE.Vector3(), offset=new THREE.Vector3();
 return {update(mode,travelling,intro,walking,t){if(mode!==last||travelling!==lastTravel){if(mode!==last&&mode==='mathlab'){root.classList.add('stellar-collapsed');collapse.textContent='Show map';}for(const [id,b] of Object.entries(buttons)){b.classList.toggle('current',id===mode);b.setAttribute('aria-current',id===mode?'location':'false');b.disabled=travelling;}status.textContent=travelling?'In transit…':'Location: '+names[mode];last=mode;lastTravel=travelling;}
 root.classList.toggle('stellar-hidden',intro||walking);guide.visible=enabled&&!travelling&&!intro&&!document.body.classList.contains('cinematic-mode');if(!guide.visible)return;
 offset.set(-.85,-.45+.08*Math.sin(t*2),-3.1).applyQuaternion(camera.quaternion);target.copy(camera.position).add(offset);guide.position.copy(target);shell.rotation.set(t*.6,t*.8,0);ring.rotation.set(t*.7,t*.4,0);core.scale.setScalar(1+.12*Math.sin(t*3));}};
}
