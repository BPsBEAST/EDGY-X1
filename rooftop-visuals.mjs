// Rooftop visual assets. Original procedural materials, geometry and textures.
export const PROFILES={low:{ratio:.85,shadow:0,city:24,lights:2},medium:{ratio:1.25,shadow:1024,city:38,lights:4},high:{ratio:2,shadow:2048,city:58,lights:8},ultra:{ratio:2.5,shadow:4096,city:78,lights:8}};
export function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export function surfaces(T,renderer,profile){
 const random=rng(1827), size=512, maxAniso=Math.min(renderer.capabilities.getMaxAnisotropy(),profile.shadow>=2048?12:4);
 const canvas=(w=size,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
 const texture=(c,color=true,rx=1,ry=1)=>{const t=new T.CanvasTexture(c);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=maxAniso;return t;};
 function grain(base,amount,kind){const c=canvas(),g=c.getContext('2d'),im=g.createImageData(size,size);for(let y=0;y<size;y++)for(let x=0;x<size;x++){let i=(x+y*size)*4,n=(random()-.5)*amount+Math.sin(x*.073+y*.061)*5+Math.sin(y*.025-x*.04)*4;for(let j=0;j<3;j++)im.data[i+j]=base[j]+n;im.data[i+3]=255;}g.putImageData(im,0,0);
 if(kind==='concrete'||kind==='floor'){for(let i=0;i<180;i++){let x=random()*size,y=random()*size,r=2+random()*28;let grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,'rgba(24,25,26,.12)');grad.addColorStop(1,'rgba(24,25,26,0)');g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r);}for(let i=0;i<25;i++){let x=random()*size,y=random()*size;g.strokeStyle='rgba(25,27,30,.20)';g.lineWidth=.5+random();g.beginPath();g.moveTo(x,y);for(let k=0;k<4;k++){x+=random()*12-6;y+=random()*10;g.lineTo(x,y);}g.stroke();}}
 if(kind==='floor'){g.strokeStyle='#454b50';g.lineWidth=2;g.strokeRect(0,0,size,size);g.strokeStyle='rgba(180,185,185,.24)';g.lineWidth=1;g.strokeRect(3,3,size-6,size-6);}
 if(kind==='metal'){for(let i=0;i<25;i++){let x=i*size/25;let grad=g.createLinearGradient(x,0,x+size/25,0);grad.addColorStop(0,'rgba(0,0,0,.28)');grad.addColorStop(.35,'rgba(255,255,255,.15)');grad.addColorStop(.65,'rgba(255,255,255,.04)');grad.addColorStop(1,'rgba(0,0,0,.22)');g.fillStyle=grad;g.fillRect(x,0,size/25,size);}for(let i=0;i<90;i++){g.fillStyle='rgba(86,42,19,.14)';g.fillRect(random()*size,random()*size,random()*2+1,random()*25+1);}}
 if(kind==='fabric'){g.strokeStyle='rgba(240,240,240,.10)';g.lineWidth=.6;for(let i=0;i<size;i+=4){g.beginPath();g.moveTo(i,0);g.lineTo(i,size);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(size,i);g.stroke();}}
 return c;}
 function material(base,amount,kind,{rough=.85,metal=0,repeat=1,bump=.018,color=0xffffff}={}){const c=grain(base,amount,kind),gray=canvas();const g=gray.getContext('2d');g.drawImage(c,0,0);const im=g.getImageData(0,0,size,size);for(let i=0;i<im.data.length;i+=4){let a=(im.data[i]+im.data[i+1]+im.data[i+2])/3;im.data[i]=im.data[i+1]=im.data[i+2]=a;}g.putImageData(im,0,0);return new T.MeshStandardMaterial({color,map:texture(c,true,repeat,repeat),bumpMap:texture(gray,false,repeat,repeat),bumpScale:bump,roughness:rough,metalness:metal});}
 const floor=material([118,122,126],28,'floor',{repeat:10,rough:.93,bump:.03});
 const concrete=material([132,137,139],34,'concrete',{rough:.96,bump:.024});
 const metal=material([83,101,109],22,'metal',{rough:.65,metal:.38,bump:.025});
 const orange=material([151,90,54],32,'metal',{rough:.74,metal:.26,bump:.025});
 const cloth=material([68,77,76],22,'fabric',{rough:1,bump:.012});
 const vest=material([106,98,76],25,'fabric',{rough:.98,bump:.015});
 return {floor,concrete,metal,orange,cloth,vest};
}
export function sky(T,scene,renderer){
 const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d'),r=rng(92),grad=g.createLinearGradient(0,0,0,512);
 grad.addColorStop(0,'#101d37');grad.addColorStop(.32,'#243b58');grad.addColorStop(.49,'#647786');grad.addColorStop(.56,'#384653');grad.addColorStop(1,'#141b25');g.fillStyle=grad;g.fillRect(0,0,1024,512);
 for(let i=0;i<650;i++){let x=r()*1024,y=r()*210;g.fillStyle='rgba(200,218,237,'+(r()*.4)+')';g.fillRect(x,y,r()>.97?2:1,1);}
 for(let i=0;i<44;i++){let x=r()*1024,y=95+r()*150,w=45+r()*140;g.save();g.translate(x,y);g.scale(1,.17);const d=g.createRadialGradient(0,0,0,0,0,w);d.addColorStop(0,'rgba(152,165,182,.10)');d.addColorStop(1,'rgba(152,165,182,0)');g.fillStyle=d;g.fillRect(-w,-w,w*2,w*2);g.restore();}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.mapping=T.EquirectangularReflectionMapping;scene.background=tex;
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
 const root=new T.Group();scene.add(root);const mat=(c,r=.85,m=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});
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
export function viewWeapon(T,camera){
 const root=new T.Group();camera.add(root);
 const make=(color,roughness,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness,depthTest:false,depthWrite:false});
 const steel=make(0x42494d,.43,.65),poly=make(0x20272c,.76,.1),dark=make(0x11171b,.66,.28),glove=make(0x47483e,.98),sleeve=make(0x3a4143,.98);
 function mesh(g,m,x,y,z,parent=root){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.renderOrder=10;parent.add(o);return o;}
 const box=(x,y,z,w,h,d,m,p=root)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,p);
 const tube=(x,y,z,r,len,m,p=root)=>{const o=mesh(new T.CylinderGeometry(r,r,len,18),m,x,y,z,p);o.rotation.x=Math.PI/2;return o;};
 const ell=(x,y,z,w,h,d,m,p=root)=>{let o=mesh(new T.SphereGeometry(1,16,12),m,x,y,z,p);o.scale.set(w,h,d);return o;};
 // Layered fictional game weapon silhouette, grip and gloved arms.
 box(0,0,-.10,.089,.092,.29,steel);box(0,.049,-.10,.095,.016,.28,poly);box(0,-.045,-.06,.082,.022,.18,dark);
 box(0,.006,-.30,.079,.086,.20,poly);tube(0,.03,-.44,.015,.19,steel);tube(0,.03,-.54,.022,.048,dark);
 box(0,0,.10,.06,.062,.17,poly);box(0,-.008,.19,.08,.105,.025,dark);
 for(let i=0;i<10;i++){let z=-.205-i*.018;box(0,.053,z,.081,.013,.008,steel);for(const x of [-.041,.041])box(x,.006,z,.005,.033,.009,dark);}
 box(0,.08,-.095,.046,.039,.055,poly);box(0,.077,-.37,.024,.038,.025,steel);box(0,.095,-.37,.009,.014,.009,dark);
 let grip=box(0,-.091,.015,.052,.12,.058,poly);grip.rotation.x=.25;
 let mag=new T.Group();root.add(mag);mag.position.set(0,-.06,-.12);box(0,-.055,0,.057,.12,.089,poly,mag).rotation.x=.15;box(0,-.117,.009,.063,.018,.09,steel,mag);
 for(const x of [-.046,.046]){box(x,.006,-.05,.006,.026,.072,dark);for(let k=0;k<3;k++)ell(x,.022,-.14+k*.046,.004,.006,.006,steel);}
 ell(-.053,-.094,.04,.05,.052,.077,glove);ell(-.059,-.06,-.255,.047,.045,.083,glove);
 for(let i=0;i<4;i++){ell(-.028,-.084,-.293+i*.023,.025,.023,.013,glove);}
 let a=ell(-.102,-.135,.17,.061,.064,.18,sleeve);a.rotation.y=-.23;let b=ell(-.12,-.107,-.10,.06,.064,.18,sleeve);b.rotation.y=.35;
 const flash=new T.Group();flash.position.set(0,.03,-.58);root.add(flash);
 const fm=new T.MeshBasicMaterial({color:0xffcb80,transparent:true,opacity:.9,depthTest:false,depthWrite:false});
 const core=mesh(new T.SphereGeometry(.027,10,8),new T.MeshBasicMaterial({color:0xffffde,depthTest:false,depthWrite:false}),0,0,0,flash);core.scale.z=1.8;
 for(let i=0;i<4;i++){let o=mesh(new T.ConeGeometry(.035,.12,4),fm,0,0,-.04,flash);o.rotation.x=-Math.PI/2;o.rotation.z=i*Math.PI/4;}
 flash.traverse(o=>{if(o.isMesh)o.renderOrder=11;});flash.visible=false;root.userData.mag=mag;return {gun:root,muzzle:flash};
}
