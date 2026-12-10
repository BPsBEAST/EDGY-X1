'use strict';
const $=id=>document.getElementById(id);
let T,renderer,scene,camera,enemyModel,gun,muzzle,mini=$('mini').getContext('2d'),snap,token='',room='',active=false,busy=false,session=0,keys={},fire=false,yaw=0,pitch=0,oldState='',oldShot=0,oldHit=0,oldHP=100,kick=0,hit=0,damage=0,viewPos,enemyPos,ac,shotTime=0,previousFrame=0;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), EYE=.92, HEIGHT={'1':1.85,'2':1.48,'3':.94};
$('name').value=localStorage.getItem('edgyx1-name')||'';
$('endpoint').value=localStorage.getItem('edgyx1-endpoint')||'';
let endpoint=$('endpoint').value;
$('save').onclick=()=>{try{let v=$('endpoint').value.trim();if(v&&!/^https?:\/\//i.test(v))throw Error('Indica um URL HTTP ou HTTPS.');endpoint=v.replace(/\/+$/,'');localStorage.setItem('edgyx1-endpoint',endpoint);list();}catch(e){$('error').textContent=e.message;}};
async function api(route,body){let r=await fetch(endpoint+'/api/'+route,body===undefined?{signal:AbortSignal.timeout(6000)}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(6000)});let d=await r.json();if(!r.ok)throw Error(d.error||'Erro de ligação');return d;}
async function list(){try{const rooms=await api('rooms');$('rooms').replaceChildren();if(!rooms.length){$('rooms').textContent='Nenhuma sala aberta. Cria o primeiro duelo.';return;}for(const r of rooms){const div=document.createElement('div'),info=document.createElement('div'),b=document.createElement('b'),s=document.createElement('small'),btn=document.createElement('button');div.className='room';b.textContent=r.host+' · Rooftop';s.textContent=r.id+' / 1 de 2 jogadores';btn.textContent='ENTRAR';btn.onclick=()=>enter('join',r.id);info.append(b,s);div.append(info,btn);$('rooms').append(div);}}catch{$('rooms').textContent='Servidor indisponível. Confirma o endereço de ligação.';}}
function sound(){try{ac=ac||new AudioContext();if(ac.state==='suspended')ac.resume();let len=Math.floor(ac.sampleRate*.11),buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,4);let src=ac.createBufferSource(),g=ac.createGain(),f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=2400;src.buffer=buf;g.gain.value=.28;src.connect(f).connect(g).connect(ac.destination);src.start();}catch{}}
async function enter(type,id){$('error').textContent='';let name=$('name').value.trim();if(!name){$('error').textContent='Escolhe um nickname.';return;}if(busy)return;busy=true;let joined=false;try{T=T||await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');let d=await api(type,{name,room:id,private:$('private').checked});joined=true;token=d.me;room=d.id;snap=d;let p=d.players.find(p=>p.id===token);localStorage.setItem('edgyx1-name',name);yaw=p.a;pitch=0;oldState='';oldShot=oldHit=0;oldHP=100;keys={};fire=false;build(d.map);viewPos=new T.Vector3(p.x,EYE,p.y);enemyPos=null;active=true;session++;$('lobby').hidden=true;$('game').hidden=false;resize();poll(session);}catch(e){if(joined)api('leave',{room,token}).catch(()=>{});$('error').textContent=e.message;}finally{busy=false;}}
$('create').onclick=()=>enter('create');$('join').onclick=()=>enter('join',$('code').value.trim().toUpperCase());$('refresh').onclick=list;list();setInterval(()=>{if(!active&&!busy)list();},5000);
function stop(message=''){active=false;session++;fire=false;keys={};document.exitPointerLock?.();$('game').hidden=true;$('lobby').hidden=false;$('error').textContent=message;list();}
$('exit').onclick=()=>{api('leave',{room,token}).catch(()=>{});stop();};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(room);$('copy').textContent='COPIADO';setTimeout(()=>$('copy').textContent='COPIAR ID',1200);}catch{window.prompt('ID da sala',room);}};
function lock(){renderer?.domElement.requestPointerLock?.();try{ac=ac||new AudioContext();ac.resume();}catch{}}
$('lock').onclick=lock;$('rematch').onclick=async()=>{try{let d=await api('rematch',{room,token});if(active)snap=d;}catch(e){$('sub').textContent=e.message;}};
function locked(){return renderer&&document.pointerLockElement===renderer.domElement;}
document.addEventListener('pointerlockchange',()=>{if(!locked()){keys={};fire=false;}});
window.addEventListener('keydown',e=>{if(active&&locked()){keys[e.key.toLowerCase()]=true;if(['w','a','s','d','r',' '].includes(e.key.toLowerCase()))e.preventDefault();}});
window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);window.addEventListener('blur',()=>{keys={};fire=false;});
document.addEventListener('mousemove',e=>{if(active&&locked()){yaw+=e.movementX*.0022;pitch=clamp(pitch-e.movementY*.0022,-1.05,1.05);}});
document.addEventListener('mousedown',e=>{if(e.button===0&&locked())fire=true;});document.addEventListener('mouseup',()=>fire=false);
async function poll(s){if(!active||s!==session)return;let begin=performance.now();try{let d=await api('input',{room,token,input:{w:keys.w,s:keys.s,a:keys.a,d:keys.d,shift:keys.shift,reload:keys.r,fire,angle:yaw,pitch}});if(!active||s!==session)return;let p=d.players.find(p=>p.id===token);if(!p)throw Error('Sessão terminada.');if(d.state==='countdown'&&oldState!==d.state||d.state==='waiting'&&oldState!=='waiting'){yaw=p.a;pitch=0;viewPos.set(p.x,EYE,p.y);enemyPos=null;oldShot=oldHit=0;oldHP=100;}
if(d.state==='finished'&&oldState!=='finished')document.exitPointerLock?.();
if(p.lastShot>oldShot){oldShot=p.lastShot;kick=1;shotTime=performance.now();pitch=clamp(pitch+.010,-1.05,1.05);sound();}
if(p.lastHit>oldHit){oldHit=p.lastHit;hit=1;}if(p.hp<oldHP)damage=1;oldHP=p.hp;oldState=d.state;snap=d;}catch(e){if(s===session)stop(e.message);return;}setTimeout(()=>poll(s),Math.max(0,50-(performance.now()-begin)));}
function build(map){
 if(renderer){scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){m.map?.dispose();m.dispose();}}});renderer.dispose();renderer.domElement.remove();}
 scene=new T.Scene();scene.background=new T.Color(0x26374d);scene.fog=new T.FogExp2(0x26374d,.016);
 camera=new T.PerspectiveCamera(60,innerWidth/innerHeight,.025,180);scene.add(camera);
 renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;$('scene').append(renderer.domElement);
 renderer.domElement.addEventListener('click',()=>{if(!locked()&&active)lock();});
 const mat=(color,rough=.8,metal=.08)=>new T.MeshStandardMaterial({color,roughness:rough,metalness:metal});
 const concrete=mat(0x68727b),cap=mat(0x9ca5a9),dark=mat(0x28333e),metal=mat(0x4c5c6b,.52,.45),orange=mat(0xc16e39,.65,.25),black=mat(0x1b2129,.65,.3),white=mat(0xc1cad0),floorMat=mat(0x515d68);
 function box(x,y,z,w,h,d,m,parent=scene,shadow=true){let o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o;}
 const hemi=new T.HemisphereLight(0xa6c9ff,0x354151,2.1);scene.add(hemi);
 const moon=new T.DirectionalLight(0xc1ddff,2.5);moon.position.set(-7,17,5);moon.castShadow=true;moon.shadow.mapSize.set(2048,2048);Object.assign(moon.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.1,far:45});moon.target.position.set(7.5,0,7.5);moon.shadow.bias=-.00015;scene.add(moon,moon.target);
 box(7.5,-.17,7.5,15,.34,15,floorMat);
 const grid=new T.GridHelper(15,30,0x707d87,0x46525b);grid.position.set(7.5,.005,7.5);grid.material.transparent=true;grid.material.opacity=.35;scene.add(grid);
 // Painted spawn and center markings, flush with the roof.
 for(let i=0;i<2;i++){let x=i?12.5:2.5,z=i?12.5:2.5;for(const dx of [-.65,.65])box(x+dx,.009,z,.035,.01,1.3,orange,scene,false);for(const dz of [-.65,.65])box(x,.009,z+dz,1.3,.01,.035,orange,scene,false);}
 for(let z=1.6;z<13.7;z+=.7){if(map[Math.floor(z)][7]==='0')box(7.5,.008,z,.025,.01,.31,white,scene,false);}
 // Geometry follows the authoritative server collision map.
 for(let z=0;z<map.length;z++)for(let x=0;x<map[z].length;x++){let c=map[z][x];if(c==='0')continue;let h=HEIGHT[c];if(c==='3'){box(x+.5,h/2,z+.5,1,h,1,concrete);box(x+.5,h-.02,z+.5,1,.08,1,cap);}
 else if(c==='1'){box(x+.5,h/2,z+.5,1,h,1,metal);box(x+.5,h-.065,z+.5,.98,.12,.98,dark);for(let k=0;k<4;k++){box(x+.5,.26+k*.31,z+.005,.84,.026,.008,black);box(x+.5,.26+k*.31,z+.995,.84,.026,.008,black);box(x+.005,.26+k*.31,z+.5,.008,.026,.84,black);box(x+.995,.26+k*.31,z+.5,.008,.026,.84,black);}}
 else{box(x+.5,h/2,z+.5,1,h,1,orange);for(let k=0;k<4;k++){box(x+.5,.18+k*.36,z+.008,.96,.04,.016,dark);box(x+.5,.18+k*.36,z+.992,.96,.04,.016,dark);}box(x+.5,h-.03,z+.5,.98,.06,.98,dark);}}
 // Roof edge lighting mounted on top of existing parapets, outside walkable space.
 const emiss=new T.MeshStandardMaterial({color:0xffc897,emissive:0xff8a40,emissiveIntensity:2});
 for(const [x,z] of [[.5,3.5],[.5,11.5],[14.5,3.5],[14.5,11.5],[3.5,.5],[11.5,.5],[3.5,14.5],[11.5,14.5]]){box(x,1.08,z,.12,.28,.12,dark);box(x,1.24,z,.20,.10,.20,emiss);const l=new T.PointLight(0xff9b58,1.8,4,2);l.position.set(x,1.3,z);scene.add(l);}
 // Procedural window texture and skyline below the rooftop plane.
 let seed=714;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const facade=document.createElement('canvas');facade.width=128;facade.height=256;let fc=facade.getContext('2d');fc.fillStyle='#263544';fc.fillRect(0,0,128,256);for(let y=8;y<256;y+=16)for(let x=5;x<128;x+=16){fc.fillStyle=rand()<.26?(rand()<.5?'#b08c64':'#8fa6b6'):'#18232d';fc.fillRect(x,y,10,9);}const tex=new T.CanvasTexture(facade);tex.colorSpace=T.SRGBColorSpace;let facadeMat=new T.MeshStandardMaterial({map:tex,color:0x8e9ba8,emissive:0x303d50,emissiveMap:tex,emissiveIntensity:.75,roughness:1});
 for(let i=0;i<48;i++){let a=i/48*Math.PI*2+(rand()-.5)*.11,r=21+rand()*39,w=2+rand()*5,d=2+rand()*5,top=-5+rand()*12,h=14+rand()*25,x=7.5+Math.cos(a)*r,z=7.5+Math.sin(a)*r;box(x,top-h/2,z,w,h,d,facadeMat,scene,false);box(x,top+.06,z,w+.2,.12,d+.2,dark,scene,false);if(i%7===0){box(x,top+.65,z,.07,1.3,.07,dark,scene,false);box(x,top+1.35,z,.12,.12,.12,emiss,scene,false);}}
 const moonMesh=new T.Mesh(new T.SphereGeometry(3,24,16),new T.MeshBasicMaterial({color:0xd9e8ff,fog:false}));moonMesh.position.set(-44,28,-65);scene.add(moonMesh);
 // Original stylized opponent with body, head, helmet, arms and rifle.
 enemyModel=new T.Group();scene.add(enemyModel);let vest=mat(0x8e704f),cloth=mat(0x46515c),skin=mat(0xb19376),helmet=mat(0x373f47);
 box(0,.26,-.10,.14,.49,.16,cloth,enemyModel);box(0,.26,.10,.14,.49,.16,cloth,enemyModel);
 box(0,.67,0,.24,.34,.37,vest,enemyModel);box(-.13,.70,0,.07,.29,.32,black,enemyModel);
 box(0,.99,0,.20,.22,.21,skin,enemyModel);box(0,1.08,0,.23,.08,.24,helmet,enemyModel);
 box(.11,.69,-.22,.28,.12,.13,cloth,enemyModel);box(.12,.70,.22,.28,.12,.13,cloth,enemyModel);box(.30,.73,0,.48,.10,.09,black,enemyModel);enemyModel.visible=false;
 // First-person weapon is rendered in camera space, independent of world occlusion.
 gun=new T.Group();camera.add(gun);const vm=new T.MeshStandardMaterial({color:0x394550,roughness:.48,metalness:.6,depthTest:false,depthWrite:false}),vblack=new T.MeshStandardMaterial({color:0x181e24,roughness:.7,depthTest:false,depthWrite:false}),vhand=new T.MeshStandardMaterial({color:0x9b8067,roughness:.9,depthTest:false,depthWrite:false});
 function part(x,y,z,w,h,d,m){let o=box(x,y,z,w,h,d,m,gun,false);o.renderOrder=10;return o;}
 part(0,0,-.12,.105,.10,.36,vm);part(0,.035,-.33,.075,.075,.21,vblack);part(0,.045,-.48,.027,.027,.15,vm);part(0,.075,-.12,.027,.035,.045,vblack);part(0,-.095,-.08,.055,.14,.09,vblack).rotation.x=.20;part(-.057,-.09,.025,.10,.09,.16,vhand);part(-.05,-.055,-.27,.09,.085,.12,vhand);part(0,0,.11,.08,.08,.17,vblack);
 muzzle=new T.Mesh(new T.SphereGeometry(.055,8,6),new T.MeshBasicMaterial({color:0xffb343,depthTest:false,depthWrite:false}));muzzle.position.set(0,.045,-.57);muzzle.renderOrder=11;gun.add(muzzle);muzzle.visible=false;
}
function resize(){if(!renderer)return;renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}window.addEventListener('resize',resize);
function frame(t){requestAnimationFrame(frame);let dt=Math.min(.05,(t-(previousFrame||t))/1000);previousFrame=t;if(!active||!snap||!renderer)return;const p=snap.players.find(v=>v.id===token),e=snap.players.find(v=>v.id!==token);if(!p)return;
 let blend=1-Math.exp(-dt*23);viewPos.lerp(new T.Vector3(p.x,EYE,p.y),blend);camera.position.copy(viewPos);camera.lookAt(viewPos.x+Math.cos(yaw),viewPos.y+Math.tan(pitch),viewPos.z+Math.sin(yaw));
 if(e&&e.hp>0){if(!enemyPos)enemyPos=new T.Vector3(e.x,0,e.y);enemyPos.lerp(new T.Vector3(e.x,0,e.y),blend);enemyModel.position.copy(enemyPos);enemyModel.rotation.y=-e.a;enemyModel.visible=true;}else enemyModel.visible=false;
 let moving=keys.w||keys.a||keys.s||keys.d, bob=moving&&locked()?Math.sin(t*.012)*.008:0;
 gun.position.set(.19+bob,-.19+Math.abs(bob)*.5-kick*.012,-.30+kick*.035);gun.rotation.set(kick*.09,0,0);if(p.reload){let progress=clamp((p.reload-snap.serverTime)/1800,0,1);gun.rotation.z=Math.sin(progress*Math.PI)*.9;gun.position.y-=Math.sin(progress*Math.PI)*.10;}else gun.rotation.z=0;
 muzzle.visible=t-shotTime<65&&oldShot>0;kick*=Math.exp(-dt*13);hit*=Math.exp(-dt*7);damage*=Math.exp(-dt*4);$('hit').style.opacity=hit;$('damage').style.opacity=damage*.55;
 renderer.render(scene,camera);hud(p,e);
}
function hud(p,e){let size=160,scale=size/snap.map.length;mini.clearRect(0,0,size,size);mini.fillStyle='#0c1520';mini.fillRect(0,0,size,size);snap.map.forEach((row,z)=>[...row].forEach((c,x)=>{if(c!=='0'){mini.fillStyle=c==='2'?'#9c5e3d':c==='3'?'#677782':'#3e5365';mini.fillRect(x*scale+.5,z*scale+.5,scale-1,scale-1);}}));mini.save();mini.translate(p.x*scale,p.y*scale);mini.rotate(yaw);mini.fillStyle='#fb8056';mini.beginPath();mini.moveTo(6,0);mini.lineTo(-4,-4);mini.lineTo(-4,4);mini.closePath();mini.fill();mini.restore();
 $('score').textContent=p.name+'  '+p.score+' : '+(e?.score||0)+'  '+(e?.name||'À espera');let seconds=Math.max(0,Math.ceil((snap.until-snap.serverTime)/1000));$('clock').textContent=snap.state==='live'?Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):snap.state==='waiting'?'WARMUP':'R '+snap.round;
 $('stats').textContent='HP '+p.hp+'     |     '+(p.reload?'RELOAD…':p.ammo+' / 30');$('roomlabel').textContent='ROOFTOP · '+room;
 let ready=locked(),show=!ready||!['live','waiting'].includes(snap.state);$('overlay').hidden=!show;$('lock').hidden=ready||snap.state==='finished'||snap.state==='roundover';$('rematch').hidden=snap.state!=='finished';$('rematch').disabled=!!p.ready;$('rematch').textContent=p.ready?'À ESPERA DO RIVAL':'REVANCHE';
 let titles={waiting:'À ESPERA DO RIVAL',countdown:'PREPARA-TE',roundover:snap.winnerSlot===null?'EMPATE':snap.winnerSlot===p.slot?'RONDA GANHA':'RONDA PERDIDA',finished:snap.winnerSlot===p.slot?'VITÓRIA':'DERROTA',live:'PAUSA'};$('status').textContent=titles[snap.state];$('lock').textContent=snap.state==='waiting'?'EXPLORAR ROOFTOP':'ENTRAR NA ARENA';$('sub').textContent=snap.state==='waiting'?'Partilha o ID '+room+' ou explora a arena enquanto esperas.':snap.state==='countdown'?'Ronda '+snap.round+' começa em '+Math.max(1,seconds)+'s':snap.state==='live'?'Clica para voltar à arena.':snap.state==='finished'?'Primeiro a 7 · pede revanche.':'A próxima ronda começa automaticamente.';
}
requestAnimationFrame(frame);
