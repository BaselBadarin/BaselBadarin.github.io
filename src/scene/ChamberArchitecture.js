import * as THREE from 'three';
import { ACADEMIC_CONTENT as A } from '../data/academicContent.js';
const themes={about:['#4df0ff','PERSONAL MUSEUM'],education:['#ffd37a','TIME CORRIDOR'],research:['#c18aff','RESEARCH STATION'],openmathlab:['#62ffbf','COMPUTING CENTER'],teaching:['#ff91cb','LEARNING THEATRE'],contact:['#ffaa66','COMMUNICATION BRIDGE'],mathlab:['#55aaff','SIMULATION CENTER']};
export function createArchitecture(id){
 const [color,title]=themes[id],group=new THREE.Group(), animated=[];
 const metal=new THREE.MeshStandardMaterial({color:0x142337,metalness:.65,roughness:.3,emissive:0x101d30,emissiveIntensity:.65});
 const trim=new THREE.MeshBasicMaterial({color,toneMapped:false});
 const floor=new THREE.MeshStandardMaterial({color:0x12233b,metalness:.65,roughness:.24,emissive:0x132039,emissiveIntensity:.65});
 function mesh(geo,mat,x,y,z){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);group.add(m);return m;}
 function box(w,h,d,x,y,z,mat=metal){return mesh(new THREE.BoxGeometry(w,h,d),mat,x,y,z);}
 function screen(heading,lines,x,y,z,w=3,h=1.7){const c=document.createElement('canvas');c.width=1024;c.height=512;const q=c.getContext('2d');const g=q.createLinearGradient(0,0,1024,512);g.addColorStop(0,'#102d43');g.addColorStop(1,'#050d20');q.fillStyle=g;q.fillRect(0,0,1024,512);q.strokeStyle=color;q.lineWidth=5;q.strokeRect(12,12,1000,488);q.fillStyle=color;q.font='bold 48px sans-serif';q.fillText(heading,48,82,928);q.font='34px monospace';q.fillStyle='#e0f4ff';lines.forEach((s,i)=>q.fillText(s,48,155+i*62,928));const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex}),x,y,z);}
 function photo(file,x,y,z,w,h){new THREE.TextureLoader().load(import.meta.env.BASE_URL+file,t=>{t.colorSpace=THREE.SRGBColorSpace;const ratio=t.image.width/t.image.height;const width=Math.min(w,h*ratio);mesh(new THREE.PlaneGeometry(width,width/ratio),new THREE.MeshBasicMaterial({map:t}),x,y,z);},undefined,()=>{});}
 group.add(new THREE.HemisphereLight(0xcce9ff,0x263047,1.4));const light=new THREE.PointLight(color,35,22);light.position.set(-3,1.8,2);group.add(light);
 box(15,.18,15,0,-2.55,0,floor);if(id!=='mathlab')box(15,.18,15,0,2.7,0);box(15,.65,.25,0,-2.1,-5.8);box(15,.6,.25,0,2.35,-5.8);
 // Panoramic animated starfield, bounded behind the window frames.
 const sky=new THREE.ShaderMaterial({uniforms:{time:{value:0}},vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 v; uniform float time; float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} void main(){vec2 p=v+vec2(time*.003,0.);float n=sin(p.x*8.+sin(p.y*7.))*sin(p.y*10.-p.x*4.);vec3 c=vec3(.008,.014,.045)+vec3(.14,.055,.24)*pow(max(0.,n),2.);vec2 s=p*vec2(260.,95.);float r=hash(floor(s));float star=1.-smoothstep(.015,.13,length(fract(s)-.5));c+=vec3(.65,.85,1.)*star*step(.965,r)*(.65+.35*sin(time*1.4+r*90.));gl_FragColor=vec4(c,1.);}`});
 mesh(new THREE.PlaneGeometry(14.7,4.1),sky,0,.05,-5.95);for(const side of [-1,1]){const m=mesh(new THREE.PlaneGeometry(12,4.1),sky,side*7.45,.05,0);m.rotation.y=-side*Math.PI/2;box(.25,.6,12,side*7.3,-2.1,0);box(.25,.6,12,side*7.3,2.35,0);}
 for(let i=0;i<5;i++){const x=-7+i*3.5;box(.16,4.7,.3,x,0,-5.7);box(.045,4.2,.04,x,0,-5.5,trim);}
 for(let i=0;i<(id==='mathlab'?0:6);i++){const z=-5+i*2;box(13,.14,.22,0,2.52,z);box(12,.025,.035,0,2.43,z,trim);}
 const grid=new THREE.GridHelper(14,28,color,0x294761);grid.position.y=-2.44;grid.material.transparent=true;grid.material.opacity=.22;group.add(grid);
 screen(title,[],0,2,-5.4,5,.55);
 function desk(x,z,w=2){box(w,.18,1,x,-1.35,z);box(.25,1.1,.6,x,-1.95,z);box(w,.035,.05,x,-1.23,z+.5,trim);}
 function ring(r,x,y,z){const m=mesh(new THREE.TorusGeometry(r,.025,8,64),trim,x,y,z);animated.push(m);return m;}
 if(id==='about'){photo(A.profile.portrait,-3.8,.15,-4.8,3.4,3.4);screen('HUSAMEDDIN BADARIN',['PhD student | Mathematics','KFUPM','Scientific computing'],.3,.3,-4.7,4,2.2);screen('ACADEMIC INTERESTS',['Numerical analysis','Optimization','Mathematical modeling'],4.5,.2,-4.7,3.5,2);}
 if(id==='education'){[...A.education].reverse().forEach((e,i)=>{const z=-3.8+i*2.5,x=-4.5+i*2.5;desk(x,z,2.5);screen(e.degree,[e.institution,e.period,e.detail],x,.2,z,3.1,1.8);box(.05,.04,2.4,x,-2.39,z,trim);});}
 if(id==='research'){photo('research-poster.jpg',-4.4,.2,-4.7,3.2,3);screen('RESEARCH TOPICS',['Galerkin approximations','DC optimization','Stochastic calculus'],.1,.4,-4.8,3.8,2);screen('ENERGY DECAY',['E(t) <= C/(1+t)','Swelling soil dynamics','Poster presentation'],4.3,.4,-4.8,3.5,2);desk(-3,-2);desk(3,-2);}
 if(id==='openmathlab'){for(let i=0;i<4;i++){const x=-5.6+i*1.15;box(.9,3.3,.8,x,-.7,-4.6);for(let j=0;j<7;j++)box(.65,.055,.05,x,-1.9+j*.39,-4.15,trim);}screen('PYTHON TOOLKIT',['from openmathlab import numerics','Newton | DCA | Galerkin','MIT license | v0.1.0'],2,.4,-4.6,5,2.4);desk(2,-2.5,4);}
 if(id==='teaching'){screen('LEARNING THEATRE',['Newton: x(n+1)=x(n)-f(x(n))/f\'(x(n))','Explore / Compute / Understand','Interactive demonstrations'],0,.6,-4.8,8,2.8);for(let i=0;i<2;i++)for(let j=0;j<3;j++){const x=-4+j*2.7,z=-2+i*2;desk(x,z,1.5);box(1.1,.55,.12,x,-1.6,z+.65);}}
 if(id==='mathlab'){screen('SIMULATION CONTROL',['14 interactive models','Select a model in the control panel','Adjust parameters and observe'],0,.5,-5.1,7,2.4);for(const x of [-5,5]){desk(x,-4,2.2);screen('MODEL STATION',['Numerical experiments','Live visualization'],x,-.2,-4,2.1,1.1);}}
 if(id==='contact'){const globe=mesh(new THREE.SphereGeometry(.9,32,20),new THREE.MeshBasicMaterial({color:0x63dfff,wireframe:true}),-3,.1,-3);animated.push(globe);ring(1.2,-3,.1,-3);screen('CONTACT',['Academic collaboration','Open-source inquiries','Use the contact panel'],1,.5,-4.6,5,2.2);desk(1,-2,4);}
 return {group,update(t){sky.uniforms.time.value=t;animated.forEach((m,i)=>{m.rotation.y=t*(.2+i*.1);});}};
}
