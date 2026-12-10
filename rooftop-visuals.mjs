// Rooftop visual assets. Original procedural materials, geometry and textures.
export const PROFILES={low:{ratio:.85,shadow:0,city:20,lights:0},medium:{ratio:1.25,shadow:1024,city:28,lights:0},high:{ratio:1.65,shadow:1536,city:40,lights:0},ultra:{ratio:2,shadow:2048,city:52,lights:0}};
export function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export function surfaces(T,renderer,profile){
 // Discrete RGBA tones without heavy surface shaders.
 const gradient=new T.DataTexture(new Uint8Array([105,105,105,255,185,185,185,255,255,255,255,255]),3,1,T.RGBAFormat);
 gradient.minFilter=gradient.magFilter=T.NearestFilter;gradient.generateMipmaps=false;gradient.needsUpdate=true;
 const toon=color=>new T.MeshToonMaterial({color,gradientMap:gradient});
 const floor=toon(0x768ca0),concrete=toon(0x98a9b5),metal=toon(0x346d89),orange=toon(0xd07f49),cloth=toon(0x536d78),vest=toon(0x947f61);
 // Lightweight hand-painted roof tile, one repeatable color texture.
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#c8c8c8';g.fillRect(0,0,128,128);g.strokeStyle='#a5a5a5';g.lineWidth=2;g.strokeRect(0,0,128,128);g.fillStyle='#d3d3d3';g.fillRect(3,3,122,2);g.fillRect(3,3,2,122);const r=rng(14);for(let i=0;i<8;i++){g.fillStyle='rgba(70,80,95,.055)';g.fillRect(r()*118,r()*118,4+r()*14,2+r()*5);}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(10,10);tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());floor.map=tex;
 return {floor,concrete,metal,orange,cloth,vest,toon};
}
export function sky(T,scene,renderer){
 const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d'),r=rng(92),grad=g.createLinearGradient(0,0,0,512);
 grad.addColorStop(0,'#172a51');grad.addColorStop(.24,'#354c7e');grad.addColorStop(.40,'#7784ac');grad.addColorStop(.49,'#c894a1');grad.addColorStop(.54,'#576d8a');grad.addColorStop(1,'#202d45');g.fillStyle=grad;g.fillRect(0,0,1024,512);
 for(let i=0;i<160;i++){g.fillStyle='rgba(246,236,215,'+(r()*.55)+')';g.fillRect(r()*1024,r()*160,1+r(),1);}
 for(let i=0;i<12;i++){let x=r()*1024,y=95+r()*132,w=35+r()*90;g.fillStyle='rgba(213,189,213,.14)';g.beginPath();g.ellipse(x,y,w,4+r()*7,0,0,Math.PI*2);g.fill();}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.mapping=T.EquirectangularReflectionMapping;scene.background=tex;
 // Keep the environment reflection for the realistic viewmodel only; toon surfaces ignore it.
 const pmrem=new T.PMREMGenerator(renderer);const env=pmrem.fromEquirectangular(tex);scene.environment=env.texture;pmrem.dispose();scene.userData.skyCleanup=()=>{tex.dispose();env.dispose();};
}
export function batchBoxes(T,scene){
 // Reduce static world draw calls without changing collision geometry or moving objects.
 const buckets=new Map();
 for(const o of [...scene.children]){if(!o.isMesh||o.geometry.type!=='BoxGeometry'||Array.isArray(o.material)||o.material.transparent)continue;const key=o.material.uuid+':'+o.castShadow+':'+o.receiveShadow;let b=buckets.get(key);if(!b)buckets.set(key,b=[]);b.push(o);}
 const tmp=new T.Object3D();
 for(const a of buckets.values()){if(a.length<3)continue;const geom=new T.BoxGeometry(1,1,1),mesh=new T.InstancedMesh(geom,a[0].material,a.length);mesh.castShadow=a[0].castShadow;mesh.receiveShadow=a[0].receiveShadow;
 a.forEach((o,i)=>{const p=o.geometry.parameters;tmp.position.copy(o.position);tmp.quaternion.copy(o.quaternion);tmp.scale.set(p.width*o.scale.x,p.height*o.scale.y,p.depth*o.scale.z);tmp.updateMatrix();mesh.setMatrixAt(i,tmp.matrix);scene.remove(o);o.geometry.dispose();});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();scene.add(mesh);}
}
export function soldier(T,scene,mats){
 const root=new T.Group();scene.add(root);const mat=(c)=>mats.toon(c);
 const fabric=mats.cloth,vest=mats.vest,rubber=mat(0x22292c),web=mat(0x343b37),skin=mat(0xa18570),helmet=mat(0x525b52,.68),glass=mat(0x242b2c,.3,.25),steel=mat(0x393e40,.55,.3);
 function shape(geo,m,x,y,z,parent=root){let o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 const box=(x,y,z,w,h,d,m,p=root)=>shape(new T.BoxGeometry(w,h,d),m,x,y,z,p);
 const ell=(x,y,z,w,h,d,m,p=root)=>{let o=shape(new T.SphereGeometry(1,18,12),m,x,y,z,p);o.scale.set(w,h,d);return o;};
 function limb(a,b,r,m,p=root){const v=new T.Vector3(...a),w=new T.Vector3(...b),d=w.clone().sub(v),mid=v.clone().add(w).multiplyScalar(.5);let o=shape(new T.CapsuleGeometry(r,Math.max(.001,d.length()-2*r),5,10),m,mid.x,mid.y,mid.z,p);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;}
 ell(0,.64,0,.14,.235,.178,fabric);ell(0,.48,0,.13,.115,.15,fabric);
 box(.075,.69,0,.14,.27,.32,vest);box(-.095,.69,0,.12,.27,.32,vest);
 for(const z of [-.11,0,.11]){box(.156,.66,z,.055,.14,.078,web);box(.187,.71,z,.018,.045,.080,vest);}
 box(0,.475,0,.26,.045,.29,web);box(.145,.475,0,.035,.04,.055,steel);
 for(const z of [-.12,.12]){box(-.03,.82,z,.22,.036,.055,web);box(-.17,.65,z,.04,.19,.075,web);}
 ell(-.015,.925,0,.073,.064,.073,fabric);ell(.005,1.005,0,.103,.111,.095,skin);
 const dome=shape(new T.SphereGeometry(1,24,16,0,Math.PI*2,0,Math.PI*.63),helmet,-.012,1.04,0);dome.scale.set(.115,.095,.108);
 ell(.084,1.007,0,.036,.039,.096,glass);box(.085,.97,0,.042,.05,.14,rubber);
 for(const z of [-.098,.098]){ell(-.018,1.005,z,.035,.052,.025,web);box(-.025,1.045,z,.07,.018,.019,steel);}
 const legs=[];for(const z of [-.10,.10]){let leg=new T.Group();root.add(leg);leg.position.set(0,.47,z);limb([0,0,0],[.018,-.22,0],.073,fabric,leg);limb([.018,-.22,0],[-.012,-.40,0],.059,fabric,leg);ell(.058,-.215,0,.037,.063,.065,rubber,leg);ell(.04,-.43,0,.104,.04,.067,rubber,leg);legs.push(leg);}
 limb([0,.79,-.19],[.15,.66,-.19],.062,fabric);limb([.15,.66,-.19],[.28,.72,-.06],.049,fabric);ell(.28,.72,-.06,.048,.045,.045,rubber);
 limb([0,.79,.19],[.14,.65,.19],.063,fabric);limb([.14,.65,.19],[.39,.72,.035],.048,fabric);ell(.39,.72,.035,.045,.04,.045,rubber);
 box(.27,.75,0,.38,.085,.075,steel);box(.47,.775,0,.13,.05,.055,rubber);box(.55,.775,0,.16,.022,.022,steel);box(.23,.66,0,.095,.12,.045,rubber);box(.08,.75,0,.11,.07,.055,rubber);
 root.userData.legs=legs;root.visible=false;return root;
}
// Artist-created AK-47-inspired cosmetic mesh, solely for the virtual FPS.
export function viewWeapon(T,camera){
 const root=new T.Group();camera.add(root);
 const make=(color,roughness,metalness=0,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
 const c=document.createElement('canvas');c.width=256;c.height=512;const g=c.getContext('2d'),r=rng(47);
 g.fillStyle='#a66b36';g.fillRect(0,0,256,512);
 for(let i=0;i<190;i++){let x=r()*256;g.strokeStyle=i%3?'rgba(54,22,10,.18)':'rgba(255,188,112,.18)';g.lineWidth=.5+r()*2;g.beginPath();g.moveTo(x,0);for(let y=0;y<=512;y+=12)g.lineTo(x+Math.sin(y*.018+i)*4+Math.sin(y*.005+i)*7,y);g.stroke();}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 const noise=document.createElement('canvas');noise.width=noise.height=256;const ng=noise.getContext('2d'),im=ng.createImageData(256,256);for(let i=0;i<im.data.length;i+=4){const k=105+Math.floor(r()*45);im.data[i]=im.data[i+1]=im.data[i+2]=k;im.data[i+3]=255;}ng.putImageData(im,0,0);const finish=new T.CanvasTexture(noise);finish.colorSpace=T.NoColorSpace;finish.anisotropy=4;
 const wood=make(0xffffff,.70,0,{map:tex}),steel=make(0x393735,.83,.30,{roughnessMap:finish}),dark=make(0x242322,.86,.22,{roughnessMap:finish}),edge=make(0x66635e,.78,.28),glove=make(0x282728,.98),skin=make(0xb98664,.93),stitch=make(0x5b5751,.98);
 function mesh(geo,mat,x,y,z,parent=root){let o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o;}
 const box=(x,y,z,w,h,d,m,p=root)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,p);
 const ell=(x,y,z,w,h,d,m,p=root)=>{let o=mesh(new T.SphereGeometry(1,20,12),m,x,y,z,p);o.scale.set(w,h,d);return o;};
 const tube=(x,y,z,r,len,m,p=root)=>{let o=mesh(new T.CylinderGeometry(r,r,len,20),m,x,y,z,p);o.rotation.x=Math.PI/2;return o;};
 // Extruded artistic silhouettes, with bevels for highlights and a recognizable curved magazine.
 function profile(points,width,mat,parent=root){let sh=new T.Shape();points.forEach(([z,y],i)=>i?sh.lineTo(z,y):sh.moveTo(z,y));sh.closePath();let geo=new T.ExtrudeGeometry(sh,{depth:width,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:2,steps:1});geo.computeBoundingBox();const bounds=geo.boundingBox,uv=geo.attributes.uv,pos=geo.attributes.position;const dx=Math.max(.001,bounds.max.x-bounds.min.x),dy=Math.max(.001,bounds.max.y-bounds.min.y);for(let i=0;i<uv.count;i++){uv.setXY(i,(pos.getY(i)-bounds.min.y)/dy,(pos.getX(i)-bounds.min.x)/dx);}uv.needsUpdate=true;geo.translate(0,0,-width/2);geo.rotateY(-Math.PI/2);return mesh(geo,mat,0,0,0,parent);}
 // silhouette coordinates are stylized visual units, not real-world dimensions.
 profile([[-.24,-.042],[.045,-.042],[.075,-.014],[.06,.044],[-.24,.044]],.075,steel);
 // Broad rounded cosmetic top, rather than a shiny elongated oval.
 profile([[-.235,.035],[-.225,.059],[-.19,.073],[-.03,.073],[.035,.059],[.06,.04]],.075,steel);
 for(const x of [-.043,.043]){let trim=box(x,.025,-.09,.006,.014,.235,dark);trim.rotation.x=.02;}
 profile([[.06,-.025],[.12,-.044],[.235,-.083],[.32,-.091],[.325,.026],[.235,.020],[.12,.018],[.06,.016]],.059,wood);
 box(0,-.031,.325,.064,.115,.014,dark);
 profile([[-.44,-.032],[-.42,-.052],[-.27,-.054],[-.23,-.038],[-.23,.022],[-.42,.027]],.074,wood);
 profile([[-.43,.026],[-.25,.025],[-.25,.058],[-.41,.061],[-.43,.052]],.063,wood);
 tube(0,.028,-.53,.014,.23,steel);tube(0,.028,-.65,.018,.04,dark);
 box(0,.063,-.56,.022,.052,.035,steel);box(-.016,.087,-.56,.008,.027,.028,dark);box(.016,.087,-.56,.008,.027,.028,dark);
 box(0,.073,-.25,.036,.018,.052,steel);
 profile([[.015,-.04],[.053,-.053],[.092,-.155],[.035,-.173],[-.003,-.077]],.043,wood);
 const mag=new T.Group();root.add(mag);mag.position.set(0,-.06,-.12);
 profile([[-.047,.015],[.047,.015],[.049,-.046],[.033,-.105],[-.005,-.169],[-.062,-.224],[-.133,-.182],[-.087,-.125],[-.052,-.063]],.055,dark,mag);
 for(const x of [-.031,.031])for(let i=0;i<3;i++){let points=[[-.03+i*.020,-.016],[-.028+i*.018,-.073],[-.046+i*.018,-.125],[-.084+i*.018,-.171]];const curve=new T.CatmullRomCurve3(points.map(([z,y])=>new T.Vector3(x,y,z)));mesh(new T.TubeGeometry(curve,14,.0025,5,false),edge,0,0,0,mag);}
 for(const x of [-.042,.042]){box(x,.003,-.075,.004,.028,.14,dark);for(let i=0;i<3;i++)ell(x,.013,-.18+i*.105,.005,.006,.006,edge);}
 // Two independently grouped cosmetic hands with visible fingers and forearms.
 function softLink(a,b,ra,rb,m,p=root){const A=new T.Vector3(...a),B=new T.Vector3(...b),D=B.clone().sub(A),C=A.clone().add(B).multiplyScalar(.5);const o=mesh(new T.CylinderGeometry(rb,ra,D.length(),16,1),m,C.x,C.y,C.z,p);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),D.normalize());return o;}
 function finger(points,rad,p){for(let k=0;k<points.length-1;k++){softLink(points[k],points[k+1],rad*(1-k*.10),rad*(.9-k*.10),k===0?glove:skin,p);const q=points[k+1];ell(q[0],q[1],q[2],rad*(.9-k*.1),rad*(.9-k*.1),rad*(.9-k*.1),skin,p);}}
 const right=new T.Group();root.add(right);right.position.set(.033,-.126,.04);
 let palm=ell(.012,-.014,.016,.046,.057,.033,glove,right);palm.rotation.x=.22;
 ell(.015,-.052,.049,.043,.027,.039,glove,right);
 softLink([.018,-.067,.056],[.16,-.30,.24],.042,.061,skin,right);
 for(let k=0;k<3;k++){const y=-.012-k*.025;finger([[.025,y,-.008],[.013,y,-.036],[-.022,y,-.041],[-.034,y,-.019]],.0105,right);}
 finger([[.029,.025,-.002],[.015,.043,-.043],[-.010,.041,-.052]],.010,right);
 finger([[-.016,.016,.034],[-.046,.011,.014],[-.042,-.005,-.009]],.013,right);
 for(let k=0;k<3;k++)ell(.043,-.015-k*.019,.015,.005,.009,.018,stitch,right);
 const left=new T.Group();root.add(left);left.position.set(-.046,-.057,-.335);
 let lp=ell(-.018,-.022,.025,.042,.044,.063,glove,left);lp.rotation.z=.30;
 softLink([-.023,-.053,.052],[-.16,-.29,.29],.042,.061,skin,left);
 ell(-.027,-.048,.052,.045,.032,.045,glove,left);
 for(let k=0;k<4;k++){const z=-.033+k*.022;finger([[-.026,-.013,z],[-.011,-.038,z],[.021,-.030,z],[.031,-.010,z]],.010,left);}
 finger([[-.036,.008,-.019],[-.027,.036,-.018],[-.006,.050,-.010]],.013,left);
 for(let k=0;k<3;k++)ell(-.051,-.017,.01+k*.017,.005,.018,.006,stitch,left);
 root.userData.rightHand=right;root.userData.leftHand=left;
 const flash=new T.Group();flash.position.set(0,.028,-.68);root.add(flash);
 const fm=new T.MeshBasicMaterial({color:0xffbd66,transparent:true,opacity:.85,depthWrite:false});
 const core=mesh(new T.SphereGeometry(.027,10,8),new T.MeshBasicMaterial({color:0xffffde}),0,0,0,flash);core.scale.z=1.8;
 for(let i=0;i<3;i++){let o=mesh(new T.ConeGeometry(.035,.12,4),fm,0,0,-.045,flash);o.rotation.x=-Math.PI/2;o.rotation.z=i*Math.PI/3;}
 flash.visible=false;root.userData.mag=mag;root.traverse(o=>o.layers.set(1));return {gun:root,muzzle:flash};
}
