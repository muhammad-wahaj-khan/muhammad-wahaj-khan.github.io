(function(){
'use strict';
var $=function(i){return document.getElementById(i)};
var map=$('map'),cv=$('gl'),labels=$('labels');
var still=matchMedia('(prefers-reduced-motion: reduce)'),small=matchMedia('(max-width: 860px)');
var steps=[].slice.call(document.querySelectorAll('.step'));

/* ---------- places and stops ---------- */
var N9=512*256,UPP=5.19/2048,VE=3.4/1e5;
function merc(la,lo){return[(lo+180)/360*N9,(1-Math.asinh(Math.tan(la*Math.PI/180))/Math.PI)/2*N9]}
function ytile(la){return Math.floor(merc(la,0)[1]/256)}
var B={
 pk:{x0:356*256,y0:ytile(37)*256,w:2048,h:2816,c:513,r:705,ox:0,oz:0},
 sa:{x0:316*256,y0:ytile(27.2)*256,w:1024,h:1280,c:257,r:321,ox:-9.5,oz:4.2}
};
function world(b,la,lo){var m=merc(la,lo),k=B[b];return[(m[0]-k.x0-k.w/2)*UPP+k.ox,(m[1]-k.y0-k.h/2)*UPP+k.oz]}
var P=[
 ['Islamabad','pk',33.69,73.05],['Hunza Valley','pk',36.32,74.65],['Lahore','pk',31.55,74.34],['Mianwali','pk',32.585,71.54],
 ['Al Bukayriyah','sa',26.14,43.66],['Buraydah','sa',26.33,43.97],['Peshawar','pk',34.01,71.58],['Gilgit','pk',35.92,74.31],
 ['Mangla Reservoir','pk',33.2,73.68],['Tarbela Reservoir','pk',34.2,72.75],['Rakaposhi','pk',36.142,74.49],['Nanga Parbat','pk',35.237,74.589],
 ['Karakoram','pk',36.55,75.1,1],['Potohar Plateau','pk',33.05,72.7,1],['Salt Range','pk',32.62,72.75,1],['Punjab','pk',31.6,73.2,1],['Indus','pk',33.35,71.95,1],['Qassim','sa',25.85,43.35,1],['Sand dunes','sa',26.75,44.55,1]
];
/* t: target, d: distance, a: turn, p: tilt, sw: half swath, sl: half length */
var S=[
 {b:'pk',t:[35.1,73.75],d:8.3,a:-.42,p:.62,L:'true',c:[35.55,74.35],sw:.72,sl:1.9,ci:500,show:['Islamabad','Hunza Valley','Lahore','Karakoram','Indus','Potohar Plateau']},
 {b:'pk',t:[32.9,72.85],d:4.0,a:-.3,p:.72,L:'slope',c:[33.0,72.75],sw:.95,sl:.8,ci:100,key:'Islamabad',show:['Potohar Plateau','Salt Range','Islamabad']},
 {b:'pk',t:[34.05,73.3],d:9.6,a:0,p:.98,L:'true',c:[34.0,73.12],sw:3.6,sl:4,hold:1.5,ci:500,show:['Islamabad','Lahore','Peshawar','Gilgit']},
 {b:'pk',t:[36.1,74.7],d:4.3,a:-.3,p:.86,L:'721',c:[36.35,74.7],sw:1.05,sl:1.0,ci:500,line:'hunza',key:'Hunza Valley',show:['Karakoram','Rakaposhi','Gilgit','Nanga Parbat']},
 {b:'pk',t:[33.6,73.15],d:3.5,a:-.22,p:.7,L:'true',c:[33.72,73.05],sw:.55,sl:.6,ci:200,key:'Islamabad',show:['Tarbela Reservoir','Mangla Reservoir']},
 {b:'sa',t:[26.0,43.75],d:4.1,a:-.3,p:.76,L:'721',c:[26.14,43.7],sw:.85,sl:.95,ci:100,key:'Al Bukayriyah',show:['Buraydah','Sand dunes']},
 {b:'pk',t:[31.6,74.05],d:3.7,a:-.25,p:.7,L:'721',c:[31.7,74.2],sw:.75,sl:.62,ci:100,key:'Lahore',show:['Punjab']},
 {b:'pk',t:[32.5,72.0],d:3.8,a:-.22,p:.72,L:'721',c:[32.62,71.75],sw:.7,sl:.72,ci:200,key:'Mianwali',show:['Salt Range','Indus']},
 {b:'pk',t:[36.2,74.8],d:3.7,a:-.6,p:.8,L:'true',c:[36.4,74.8],sw:.95,sl:.95,hold:.5,ci:500,line:'hunza',key:'Hunza Valley',show:['Rakaposhi','Karakoram','Gilgit']},
 {b:'pk',t:[33.7,74.2],d:5.2,a:-.25,p:.76,L:'721',c:[33.3,73.72],sw:.5,sl:.6,ci:500,line:'mangla',key:'Mangla Reservoir',show:['Islamabad']}
];
var YEARS=['2016','2020','2020','2021','2022','2025','2025','2026','2026'];
var NAMES=['Potohar','Remote','Hunza','Islamabad','Al Bukayriyah','Lahore','Mianwali','Hunza','Mangla'];
var DATE={pk:'12 Oct 2025',sa:'5 Mar 2024'};

/* ---------- elevation profile navigation ---------- */
(function(){
 var pr=window.GEO.profile,W=1000,H=122,n=9,pad=W/n/2,mx=6000,pts=[];
 var y=function(e){return 80-e/mx*68};
 pr.forEach(function(s,i){s.forEach(function(e,j){if(i&&!j)return;pts.push((pad+(i+j/(s.length-1))*W/n).toFixed(1)+' '+y(e).toFixed(1))})});
 var f=pr[0][0],l=pr[7][pr[7].length-1],line='M0 '+y(f).toFixed(1)+'L'+pts.join('L')+'L'+W+' '+y(l).toFixed(1);
 var h='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true"><path d="'+line+'L1000 122L0 122Z" fill="#d3dcd9"/><path d="'+line+'" fill="none" stroke="#40565d" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>';
 for(var i=0;i<n;i++){
  var e=i<8?pr[i][0]:l,s=steps[i+1];
  h+='<a href="#stop-'+(i+1)+'" style="left:'+((i+.5)/n*100)+'%" title="'+NAMES[i]+', '+e.toLocaleString('en-GB')+' m" aria-label="'+YEARS[i]+', '+NAMES[i]+'"><b style="top:'+(y(e)/H*100).toFixed(1)+'%"></b><span><em>'+NAMES[i]+'</em>'+YEARS[i]+'</span></a>';
 }
 $('track').innerHTML=h+'<small>Ground height along the route, 0 to 6,000 m</small>';$('profile').hidden=false;
})();
var dots=[].slice.call($('track').querySelectorAll('a'));

/* ---------- which step is in view ---------- */
var cur=-1;
function pick(){
 var y=small.matches?innerHeight*.72:innerHeight*.5,best=0;
 steps.forEach(function(s,i){if(s.getBoundingClientRect().top<=y)best=i});
 if(best!==cur){cur=best;dots.forEach(function(d,i){i===cur-1?d.setAttribute('aria-current','step'):d.removeAttribute('aria-current')});if(api)api.go(cur)}
}
var tick=0;addEventListener('scroll',function(){if(!tick)tick=requestAnimationFrame(function(){tick=0;pick()})},{passive:true});addEventListener('resize',pick);

/* ---------- play ---------- */
var play=$('play'),timer=0;
function stop(){clearTimeout(timer);timer=0;play.setAttribute('aria-pressed','false');play.firstChild.textContent=small.matches?'Play':'Play the journey'}
function next(i){if(i>9){stop();return}steps[i].scrollIntoView({behavior:still.matches?'auto':'smooth'});timer=setTimeout(function(){next(i+1)},9000)}
play.onclick=function(){if(timer){stop();return}play.setAttribute('aria-pressed','true');play.firstChild.textContent='Pause';next(cur>0&&cur<9?cur+1:1)};
['wheel','touchmove','keydown'].forEach(function(e){addEventListener(e,function(ev){if(timer&&ev.target!==play)stop()},{passive:true})});
small.addEventListener('change',stop);stop();

var api=null;
/* ---------- WebGL ---------- */
function start(){
var gl=/[?&]flat/.test(location.search)?null:cv.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power'});
if(!gl||!window.DecompressionStream)return;
function prog(v,f){
 var p=gl.createProgram();[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(function(a){var s=gl.createShader(a[0]);gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+a[1]);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s)});
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 var u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(var i=0;i<n;i++){var a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}return{p:p,u:u};
}
var T=prog('layout(location=0)in vec3 a;uniform mat4 M;uniform vec4 R;out vec3 w;out vec2 t;void main(){w=a;t=(a.xz-R.xy)/R.zw;gl_Position=M*vec4(a,1.);}',
 'in vec3 w;in vec2 t;uniform sampler2D A,L;uniform vec4 C;uniform vec4 D;uniform float mode,ve,ci;out vec4 o;'+
 'void main(){vec3 b=texture(A,t).rgb;vec2 q=w.xz-C.xy;float v=dot(q,D.xy),u=dot(q,vec2(-D.y,D.x));'+
 'float e=min(C.z-abs(u),min(v+C.w,-C.w+2.*C.w*D.z-v));float aa=max(fwidth(e),.0005);'+
 'vec3 s=b;if(mode>2.5){float h=w.y/ve/ci;float g=abs(fract(h-.5)-.5)/fwidth(h);float h5=h/5.;float g5=abs(fract(h5-.5)-.5)/fwidth(h5);float k=max((1.-smoothstep(.4,1.3,g))*.45,(1.-smoothstep(.8,1.8,g5))*.95);k*=smoothstep(1.2,.3,fwidth(h5)*3.);s=mix(mix(b,vec3(1.),.35),vec3(.47,.22,.08),k);}'+
 'else{s=texture(L,t).rgb;if(mode>1.5)s=mix(s,vec3(dot(s,vec3(.3,.59,.11))),.22);else if(mode<.5)s=pow(s,vec3(.8));if(mode<.5||mode>1.5)s*=mix(1.,min(1.15,dot(b,vec3(.36))*1.35),.5);}'+
 'float m=D.w*smoothstep(-aa,aa,e);vec3 c=mix(b,s,m);c=mix(c,vec3(.80,.24,.03),D.w*(1.-smoothstep(1.1,2.2,abs(e)/aa)));o=vec4(c,1.);}');
var F=prog('layout(location=0)in vec4 a;uniform mat4 M;out float d;out float y;void main(){d=a.w;y=a.y;gl_Position=M*vec4(a.xyz,1.);}',
 'in float d;in float y;uniform vec4 K;uniform float kind;out vec4 o;void main(){if(kind<.5){float s=.5+.5*sin(y*95.);vec3 c=mix(vec3(.42,.36,.30),vec3(.60,.53,.44),smoothstep(.25,.75,s));o=vec4(c*mix(.72,1.,d),1.);}else if(kind<1.5)o=vec4(K.rgb*d,K.a);else o=vec4(K.rgb*K.a*d,K.a*d);}');
var Q=prog('layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in vec2 s;uniform mat4 M;uniform vec3 V;out float l;void main(){vec4 p=M*vec4(a,1.),q=M*vec4(b,1.);vec2 d=normalize((q.xy/q.w-p.xy/p.w)*V.xy+1e-6);p.xy+=vec2(-d.y,d.x)*s.x*V.z/V.xy*p.w*2.;p.z-=.0012*p.w;l=s.y;gl_Position=p;}',
 'in float l;uniform vec4 K;uniform vec2 G;out vec4 o;void main(){if(l>G.x||(G.y>0.&&fract(l*G.y)>.58))discard;o=vec4(K.rgb*K.a,K.a);}');
var Z=prog('layout(location=0)in vec3 a;uniform mat4 M;uniform vec4 R;out vec2 t;void main(){t=a.xy;gl_Position=M*vec4(R.x+a.x*(R.z+1.3)*.5,-.5,R.y+a.y*(R.w+1.3)*.5,1.);}',
 'in vec2 t;uniform vec4 R;out vec4 o;void main(){vec2 d=max(abs(t)*(R.zw+1.3)*.5-(R.zw*.5-.1),0.);float a=.34*pow(clamp(1.-length(d)/.72,0.,1.),2.);o=vec4(vec3(.05,.13,.16)*a,a);}');

var J=prog('layout(location=0)in vec4 a;uniform mat4 M,N;out vec3 w,m;flat out int k;void main(){m=a.xyz;w=(N*vec4(m,1.)).xyz;k=int(a.w+.5);gl_Position=M*vec4(w,1.);}',
 'in vec3 w,m;flat in int k;uniform vec3 E;out vec4 o;float hs(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}'+
 'void main(){vec3 n=normalize(cross(dFdx(w),dFdy(w))),e=normalize(E-w);if(dot(n,e)<0.)n=-n;vec3 c=vec3(.80,.63,.33);float sh=22.,sp=.6;'+
 'if(k==0){vec3 q=floor(m/210.);n=normalize(n+(vec3(hs(q),hs(q+7.),hs(q+13.))-.5)*.2);}else if(k==1){c=vec3(.075,.13,.36);vec2 g=abs(fract(m.xz/vec2(1000.,1300.))-.5),d=fwidth(m.xz/vec2(1000.,1300.));float l=max(smoothstep(.5-.05-d.x,.5,g.x),smoothstep(.5-.04-d.y,.5,g.y))*(1.-smoothstep(.25,.7,max(d.x,d.y)));c=mix(c,vec3(.55,.62,.75),l*.7);sh=60.;sp=.9;}'+
 'else if(k==2){c=vec3(.62,.64,.66);sp=.3;}else if(k==3){c=vec3(.96);sp=.2;}else if(k==4){c=vec3(.82,.84,.86);sp=.7;}else if(k==5){c=vec3(.12);}else c=vec3(.16,.20,.34);'+
 'vec3 s=normalize(vec3(.62,.66,.42));float f=max(dot(n,s),0.),b=.5+.5*n.y,p=pow(max(dot(n,normalize(s+e)),0.),sh)*sp;vec3 r=c*(.34+.26*b+.78*f)+p*mix(vec3(1.),c,k==0?.45:0.);o=vec4(min(r,1.),1.);}');

function buf(vao,loc,data,size,stride,off){var b=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);if(loc!==null){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,stride||0,off||0)}return b}
function heights(name,k){
 return fetch(''+name+'.bin.gz').then(unzip).then(function(ab){
  var u=new Uint8Array(ab),n=k.c*k.r,h=new Float32Array(n),i,r,c,first=0,v;
  function g(i){var x=u[i]|u[i+n]<<8;return x>32767?x-65536:x}
  for(r=0;r<k.r;r++){first+=g(r*k.c);v=first;h[r*k.c]=v*4;for(c=1;c<k.c;c++){v+=g(r*k.c+c);h[r*k.c+c]=v*4}}
  k.H=h;
 });
}
function mesh(k){
 var st=small.matches?2:1,C=(k.c-1)/st+1,R=(k.r-1)/st+1,v=new Float32Array(C*R*3),ix=new Uint32Array((C-1)*(R-1)*6),i=0,j=0,r,c;
 k.W=k.w*UPP;k.D=k.h*UPP;k.X=k.ox-k.W/2;k.Z=k.oz-k.D/2;
 for(r=0;r<R;r++)for(c=0;c<C;c++){v[i++]=k.X+c/(C-1)*k.W;v[i++]=k.H[r*st*k.c+c*st]*VE;v[i++]=k.Z+r/(R-1)*k.D}
 for(r=0;r<R-1;r++)for(c=0;c<C-1;c++){var a=r*C+c;ix[j++]=a;ix[j++]=a+C;ix[j++]=a+1;ix[j++]=a+1;ix[j++]=a+C;ix[j++]=a+C+1}
 k.vao=gl.createVertexArray();buf(k.vao,0,v,3);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);k.n=ix.length;
 var s=[];function wall(a,b,sh){var p=a*3,q=b*3,y=-.42;s.push(v[p],v[p+1],v[p+2],sh,v[p],y,v[p+2],sh,v[q],v[q+1],v[q+2],sh,v[q],v[q+1],v[q+2],sh,v[p],y,v[p+2],sh,v[q],y,v[q+2],sh)}
 for(c=0;c<C-1;c++){wall((R-1)*C+c,(R-1)*C+c+1,1);wall(c,c+1,.3)}
 for(r=0;r<R-1;r++){wall(r*C,(r+1)*C,.45);wall(r*C+C-1,(r+1)*C+C-1,.25)}
 k.side=gl.createVertexArray();buf(k.side,0,new Float32Array(s),4);k.sn=s.length/4;
}
function elev(x,z){for(var n in B){var k=B[n];if(!k.H)continue;var u=(x-k.ox)/(k.w*UPP)+.5,v=(z-k.oz)/(k.h*UPP)+.5;if(u>=0&&u<=1&&v>=0&&v<=1)return k.H[Math.round(v*(k.r-1))*k.c+Math.round(u*(k.c-1))]}return null}
var ani=gl.getExtension('EXT_texture_filter_anisotropic'),texs={};
function tex(name){
 if(texs[name])return texs[name];var o=texs[name]={ok:false};
 o.done=new Promise(function(res,rej){var im=new Image();im.onload=function(){
  o.t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,o.t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,gl.RGB,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  if(ani)gl.texParameterf(gl.TEXTURE_2D,ani.TEXTURE_MAX_ANISOTROPY_EXT,8);o.ok=true;res(o);wake();
 };im.onerror=rej;im.src=''+name+'.webp'});
 o.done.catch(function(){});return o;
}
function file(b,l){return b+'-'+l+(small.matches&&b==='pk'&&l!=='slope'?'-m':'')}
function strip(pts){
 var a=[],b=[],s=[],n=pts.length,len=0,i,L=[0];
 for(i=1;i<n;i++){len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1],pts[i][2]-pts[i-1][2]);L.push(len)}
 for(i=0;i<n-1;i++){var p=pts[i],q=pts[i+1],r=[2*q[0]-p[0],2*q[1]-p[1],2*q[2]-p[2]];
  [[p,q,-1,L[i]],[p,q,1,L[i]],[q,r,-1,L[i+1]],[q,r,-1,L[i+1]],[p,q,1,L[i]],[q,r,1,L[i+1]]].forEach(function(e){a.push.apply(a,e[0]);b.push.apply(b,e[1]);s.push(e[2],e[3]/len)})}
 var v=gl.createVertexArray();buf(v,0,new Float32Array(a),3);buf(v,1,new Float32Array(b),3);buf(v,2,new Float32Array(s),2);return{v:v,n:a.length/3,len:len};
}
var basin={},arcs={};
function drape(b,ll){var k=B[b];return ll.map(function(p){var x=k.X+p[0]*k.W,z=k.Z+p[1]*k.D,h=0,i,j;for(i=-1;i<2;i++)for(j=-1;j<2;j++)h=Math.max(h,elev(x+i*.012,z+j*.012)||0);return[x,h*VE+.006,z]})}
/* satellite: NASA's own 3D model of Terra, the spacecraft that took the MODIS imagery */
var satV=null;
function unzip(r){if(!r.ok)throw Error(r.status);return r.arrayBuffer().then(function(ab){var u=new Uint8Array(ab);return u[0]===31&&u[1]===139?new Response(new Blob([ab]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():ab})}
function loadSat(){return fetch('terra.bin.gz').then(unzip).then(function(ab){
 var h=new Uint32Array(ab,0,2),v=gl.createVertexArray();gl.bindVertexArray(v);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Int16Array(ab,8,h[0]*4),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.SHORT,false,0,0);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ab,8+h[0]*8,h[1]),gl.STATIC_DRAW);satV={v:v,n:h[1]};wake()})}
var beam=gl.createVertexArray(),beamB=buf(beam,0,new Float32Array(12),4);
var quad=gl.createVertexArray();buf(quad,0,new Float32Array([-1,-1,0,1,-1,0,-1,1,0,-1,1,0,1,-1,0,1,1,0]),3);

/* matrices */
function mul(a,b){var o=new Float32Array(16);for(var i=0;i<4;i++)for(var j=0;j<4;j++){var s=0;for(var k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o}
var cam={x:0,y:0,z:0,d:9,a:-.4,p:.6},from=null,to=null,t0=0,dur=1,user={a:0,p:0,z:1},M,eye,TR=[-.19,.982];
function camOf(i){var s=S[i],w=world(s.b,s.t[0],s.t[1]),h=(elev(w[0],w[1])||0)*VE*.6;var asp=cv.clientWidth/cv.clientHeight,f=small.matches?Math.max(1,1.28/asp):Math.max(1,1.5/asp);return{x:w[0],y:h,z:w[1],d:s.d*f,a:s.a,p:s.p}}
var satBox=[],lay='true',swath={x:0,z:0,sw:1,sl:1,t:0,b:'pk',o:0},scan0=0,scanOn=false,lineT=0,leg=null,idx=0,raf=0;
function wake(){if(!raf&&api)raf=requestAnimationFrame(frame)}
function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
function legend(){var b=swath.b,c=S[idx].ci,n=function(v){return v.toLocaleString('en-GB')};
 $('key').innerHTML=lay==='true'?'MODIS true colour, '+DATE[b]:lay==='721'?'MODIS bands 7-2-1, '+DATE[b]+'<br>Plants green, water dark'+(b==='pk'?', snow and ice cyan':', sand pale'):lay==='slope'?'Flat <i></i> '+(b==='pk'?'45':'8')+'\u00b0 or steeper':'Contours every '+n(c)+' m, bold every '+n(c*5)+' m'}
function setLayer(l,now){lay=l;legend();swath.t=still.matches?1:0;scanOn=true;scan0=now;var b=swath.b;if(l!=='contour')tex(file(b,l));document.querySelectorAll('input[name=layer]').forEach(function(r){r.checked=r.value===l});wake()}
function go(i,instant){
 var s=S[i],now=performance.now();idx=i;user={a:0,p:0,z:1};
 from={x:cam.x,y:cam.y,z:cam.z,d:cam.d,a:cam.a,p:cam.p};to=camOf(i);t0=now;
 var far=Math.hypot(to.x-from.x,to.z-from.z);dur=instant||still.matches?1:Math.min(3400,1500+far*230);to.hop=far>2.5?Math.min(5,far*.45):0;
 var c=world(s.b,s.c[0],s.c[1]);swath={x:c[0],z:c[1],sw:s.sw,sl:s.sl,t:0,b:s.b,o:1};
 setLayer(s.L,now+(instant||still.matches?0:dur*.62));lineT=now+dur*.7;
 var a=P.find(function(p){return p[0]===(S[Math.max(0,i-1)].key||'Islamabad')}),b=P.find(function(p){return p[0]===(s.key||'Islamabad')});
 leg=null;if(i>0&&s.key&&a&&b&&a!==b){var id=a[0]+b[0];if(!arcs[id]){var w1=world(a[1],a[2],a[3]),w2=world(b[1],b[2],b[3]),h1=(elev(w1[0],w1[1])||0)*VE,h2=(elev(w2[0],w2[1])||0)*VE,L=Math.hypot(w1[0]-w2[0],w1[1]-w2[1]),pt=[];for(var k=0;k<=64;k++){var q=k/64;pt.push([w1[0]+(w2[0]-w1[0])*q,h1+(h2-h1)*q+.02+Math.sin(q*Math.PI)*Math.min(2,.2+L*.2),w1[1]+(w2[1]-w1[1])*q])}arcs[id]=strip(pt)}leg=arcs[id]}
 lab.forEach(function(l){l.vis=l.b===s.b&&(l.n===s.key||s.show.indexOf(l.n)>=0)&&!(small.matches&&l.area&&s.show.length>4);l.el.className=(l.n===s.key?'key ':'')+(l.area?'area ':'')+(l.vis?'on':'')});
 wake();
}
var lab=P.map(function(p){var e=document.createElement('span');e.innerHTML='<i>'+p[0]+'</i>';labels.appendChild(e);return{n:p[0],b:p[1],p:p,el:e,area:!!p[4]}});

function size(){var d=Math.min(devicePixelRatio||1,small.matches?2:1.75),w=Math.round(cv.clientWidth*d),h=Math.round(cv.clientHeight*d);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}}
function frame(now){
 raf=0;if(gl.isContextLost())return;var busy=false,k=Math.min(1,Math.max(0,(now-t0)/dur));
 if(to){var e=ease(k);['x','y','z','d','p'].forEach(function(n){cam[n]=from[n]+(to[n]-from[n])*e});cam.a=from.a+(to.a-from.a)*e;cam.d+=Math.sin(e*Math.PI)*(to.hop||0);if(k<1)busy=true}
 var ly=lay==='contour'?null:tex(file(swath.b,lay));
 if(scanOn){if(ly&&!ly.ok){scan0=Math.max(scan0,now);busy=true}else{var st=Math.max(0,(now-scan0)/2300);swath.t=still.matches?1:Math.min(1,st);if(st>=1||still.matches){scanOn=false}else busy=true}}
 size();var W=cv.width,H=cv.height,asp=W/H,a=cam.a+user.a,p=Math.min(1.45,Math.max(.22,cam.p+user.p)),d=cam.d*user.z;
 var cp=Math.cos(p),sp=Math.sin(p),ca=Math.cos(a),sa=Math.sin(a);eye=[cam.x+d*cp*sa,cam.y+d*sp,cam.z+d*cp*ca];
 var fl=1/Math.tan(.33),n=.05,f=60,sx=small.matches?0:.36,sy=small.matches?.03:.08;
 var Pm=[fl/asp,0,0,0,0,fl,0,0,-sx,-sy,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0];
 var zx=cp*sa,zy=sp,zz=cp*ca,xx=ca,xz=-sa,yx=zy*xz,yy=zz*xx-zx*xz,yz=-zy*xx;
 var V=[xx,yx,zx,0,0,yy,zy,0,xz,yz,zz,0,-(xx*eye[0]+xz*eye[2]),-(yx*eye[0]+yy*eye[1]+yz*eye[2]),-(zx*eye[0]+zy*eye[1]+zz*eye[2]),1];M=mul(Pm,V);
 gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(16640);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 gl.depthMask(false);gl.useProgram(Z.p);gl.uniformMatrix4fv(Z.u.M,false,M);gl.bindVertexArray(quad);
 for(var b in B){var K=B[b];if(!K.vao)continue;gl.uniform4f(Z.u.R,K.ox,K.oz,K.W,K.D);gl.drawArrays(gl.TRIANGLES,0,6)}gl.depthMask(true);
 for(b in B){K=B[b];var base=tex(file(b,'relief'));if(!K.vao||!base.ok)continue;
  gl.useProgram(T.p);gl.uniformMatrix4fv(T.u.M,false,M);gl.uniform4f(T.u.R,K.X,K.Z,K.W,K.D);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,base.t);gl.uniform1i(T.u.A,0);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,ly&&ly.ok?ly.t:base.t);gl.uniform1i(T.u.L,1);
  gl.uniform4f(T.u.C,swath.x,swath.z,swath.sw,swath.sl);gl.uniform4f(T.u.D,TR[0],TR[1],swath.t,b===swath.b&&swath.t>0?1:0);gl.uniform1f(T.u.mode,lay==='true'?0:lay==='slope'?1:lay==='721'?2:3);gl.uniform1f(T.u.ve,VE);gl.uniform1f(T.u.ci,S[idx].ci);
  gl.bindVertexArray(K.vao);gl.drawElements(gl.TRIANGLES,K.n,gl.UNSIGNED_INT,0);
  gl.useProgram(F.p);gl.uniformMatrix4fv(F.u.M,false,M);gl.uniform1f(F.u.kind,0);gl.bindVertexArray(K.side);gl.drawArrays(gl.TRIANGLES,0,K.sn)}
 gl.useProgram(Q.p);gl.uniformMatrix4fv(Q.u.M,false,M);var dpr=W/cv.clientWidth;
 function line(s,w,c,g,ds){gl.uniform3f(Q.u.V,W,H,w*dpr*.5);gl.uniform4fv(Q.u.K,c);gl.uniform2f(Q.u.G,g,ds);gl.bindVertexArray(s.v);gl.drawArrays(gl.TRIANGLES,0,s.n)}
 gl.depthMask(false);var nm=S[idx].line;if(nm&&basin[nm]){var g=still.matches?1:Math.min(1,Math.max(0,(now-lineT)/2200));if(g<1)busy=true;line(basin[nm],6,[1,1,1,.75],g,0);line(basin[nm],3,[.08,.16,.19,1],g,0)}
 if(leg){var lg=still.matches?1:Math.min(1,(now-t0)/dur*1.15);line(leg,3.2,[.76,.23,.03,1],lg,leg.len*7)}
 gl.depthMask(true);
 /* satellite rides above the scan line, then waits at the end of its strip */
 var out=still.matches||scanOn||!swath.t?(still.matches?1:0):Math.min(1,(now-scan0-2300)/1600);if(out<1&&swath.t>=1)busy=true;var v=-swath.sl+2*swath.sl*swath.t,hv=Math.min(v,S[idx].hold||9),ex=Math.min(small.matches?1:.62,cam.d*.16)*(1-Math.pow(1-Math.max(0,out),2)),gx=swath.x+TR[0]*v,gz=swath.z+TR[1]*v,hgt=Math.min(1.15,cam.d*.11)+(elev(gx,gz)||0)*VE*.7+.12,scl=Math.min(1.15,Math.max(.5,cam.d*.13))*(small.matches?.95:1),sX=swath.x+TR[0]*(hv+ex),sY=hgt,sZ=swath.z+TR[1]*(hv+ex);satBox=[];
 var showSat=satV&&!(to&&k<.5&&from&&Math.hypot(to.x-from.x,to.z-from.z)>4);
 if(showSat){
  var q=scl*4.2e-5;gl.useProgram(J.p);gl.uniformMatrix4fv(J.u.M,false,M);gl.uniform3fv(J.u.E,eye);
  gl.uniformMatrix4fv(J.u.N,false,[-TR[0]*q,0,-TR[1]*q,0,0,q,0,0,TR[1]*q,0,-TR[0]*q,0,sX,sY,sZ,1]);gl.bindVertexArray(satV.v);gl.drawElements(gl.TRIANGLES,satV.n,gl.UNSIGNED_SHORT,0);
  gl.useProgram(F.p);
  [[-6300,6300,-3600,3500],[-5400,4700,3500,21000]].forEach(function(r){var x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(var i=0;i<8;i++){var mx=r[i&1],mz=r[i&4?3:2],c=proj(sX+(-TR[0]*mx+TR[1]*mz)*q,sY+((i&2)?4500:-3500)*q*(r[2]>0?.4:1),sZ+(-TR[1]*mx-TR[0]*mz)*q),px=(c[0]*.5+.5)*cv.clientWidth,py=(.5-c[1]*.5)*cv.clientHeight;x0=Math.min(x0,px);x1=Math.max(x1,px);y0=Math.min(y0,py);y1=Math.max(y1,py)}satBox.push([x0,x1,y0,y1])});
  var hw=Math.min(swath.sw,2.4),px=-TR[1]*hw,pz=TR[0]*hw,gy=(elev(gx,gz)||0)*VE;
  gl.bindVertexArray(beam);gl.bindBuffer(gl.ARRAY_BUFFER,beamB);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([sX,sY,sZ,1,gx+px,gy,gz+pz,.45,gx-px,gy,gz-pz,.45]),gl.DYNAMIC_DRAW);
  gl.uniformMatrix4fv(F.u.M,false,M);gl.uniform1f(F.u.kind,2);gl.uniform4f(F.u.K,.88,.32,.05,scanOn?.42:.42*Math.max(0,1-out*1.4));gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true)}
 var cw=cv.clientWidth,ch=cv.clientHeight,used=satBox.slice();
 lab.slice().sort(function(a,b){return(b.n===S[idx].key)-(a.n===S[idx].key)}).forEach(function(l){if(!l.vis)return;var w=l.w||(l.w=world(l.b,l.p[2],l.p[3])),q=proj(w[0],((elev(w[0],w[1])||0)*VE)+.01,w[1]);
  var x=(q[0]*.5+.5)*cw,y=(.5-q[1]*.5)*ch,ww=l.ww||(l.ww=l.el.firstChild.offsetWidth),x0=l.area?x-ww/2:x-6,hit=used.some(function(r,i){return!(i<satBox.length&&l.n===S[idx].key)&& x0<r[1]&&x0+ww+16>r[0]&&y+10>r[2]&&y-10<r[3]});
  var ok=x0>(small.matches?2:cw*.36)&&x0+ww+12<cw&&y>(small.matches?104:120)&&y<ch-(small.matches?132:135)&&!hit;l.el.style.opacity=ok&&k>.6?'':'0';if(ok){used.push([x0,x0+ww+16,y-10,y+10]);l.el.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)'}});
 /* north arrow and scale, both true at the middle of the map */
 var c0=proj(cam.x,cam.y,cam.z),c1=proj(cam.x,cam.y,cam.z-.05),na=Math.atan2((c1[0]-c0[0])*asp,c1[1]-c0[1])*180/Math.PI;$('north').style.transform='rotate('+na.toFixed(1)+'deg)';
 var bb=B[S[idx].b],ky=(cam.z-bb.oz)/UPP+bb.y0+bb.h/2,km=156.543/512*Math.cos(Math.atan(Math.sinh(Math.PI*(1-2*ky/N9))))/UPP,pk1=ch*fl/2/d/km,nice=[5,10,20,50,100,200].filter(function(v){return v*pk1<=(small.matches?80:120)}).pop()||5;
 $('bar').style.width=(nice*pk1).toFixed(0)+'px';if($('barkm').textContent!==nice+' km')$('barkm').textContent=nice+' km';
 if(!map.classList.contains('live')){map.classList.add('live');document.documentElement.classList.add('live3d');$('tools').hidden=$('scale').hidden=false}
 if(busy)wake();
}
function proj(x,y,z){var w=M[3]*x+M[7]*y+M[11]*z+M[15];return[(M[0]*x+M[4]*y+M[8]*z+M[12])/w,(M[1]*x+M[5]*y+M[9]*z+M[13])/w]}

/* ---------- hands on the map ---------- */
var drag=null;
cv.addEventListener('pointerdown',function(e){drag=[e.clientX,e.clientY,e.pointerType];if(e.pointerType==='mouse')cv.setPointerCapture(e.pointerId)});
addEventListener('pointerup',function(){drag=null});addEventListener('pointercancel',function(){drag=null});
cv.addEventListener('pointermove',function(e){
 if(drag){user.a-=(e.clientX-drag[0])*.006;if(drag[2]==='mouse')user.p+=(e.clientY-drag[1])*.004;user.p=Math.max(-.6,Math.min(.8,user.p));drag[0]=e.clientX;drag[1]=e.clientY;wake();return}
 if(e.pointerType!=='mouse'||!M)return;
 /* walk along the view ray until it meets the ground */
 var r=cv.getBoundingClientRect(),nx=(e.clientX-r.left)/r.width*2-1,ny=1-(e.clientY-r.top)/r.height*2,p=null;
 var a=cam.a+user.a,pt=Math.min(1.45,Math.max(.22,cam.p+user.p)),asp=r.width/r.height,fl=1/Math.tan(.33),dx=(nx-.36)*asp/fl,dy=(ny-.08)/fl;
 var cp=Math.cos(pt),sp=Math.sin(pt),ca=Math.cos(a),sa=Math.sin(a),D=[ca*dx-sp*sa*dy-cp*sa,cp*dy-sp,-sa*dx-sp*ca*dy-cp*ca];
 if(D[1]<0)for(var s=Math.max(0,(.42-eye[1])/D[1]),i=0;i<500;i++,s+=.02){var x=eye[0]+D[0]*s,y=eye[1]+D[1]*s,z=eye[2]+D[2]*s,h=elev(x,z);if(y<-.1)break;if(h!==null&&y<=h*VE){p=[x,z,h];break}}
 if(!p){$('coords').textContent='';return}
 var b=p[0]<-5?B.sa:B.pk,X=(p[0]-b.ox)/UPP+b.x0+b.w/2,Y=(p[1]-b.oz)/UPP+b.y0+b.h/2;
 $('coords').textContent=(Math.atan(Math.sinh(Math.PI*(1-2*Y/N9)))*180/Math.PI).toFixed(2)+'\u00b0 N, '+(X/N9*360-180).toFixed(2)+'\u00b0 E, '+Math.round(p[2]).toLocaleString('en-GB')+' m';
});
cv.addEventListener('pointerleave',function(){$('coords').textContent=''});
function zoom(f){user.z=Math.max(.45,Math.min(1.7,user.z*f));wake()}
$('zin').onclick=function(){zoom(.8)};$('zout').onclick=function(){zoom(1.25)};
cv.addEventListener('keydown',function(e){var k=e.key;if(k==='ArrowLeft')user.a-=.12;else if(k==='ArrowRight')user.a+=.12;else if(k==='ArrowUp')user.p=Math.min(.8,user.p+.08);else if(k==='ArrowDown')user.p=Math.max(-.6,user.p-.08);else if(k==='+'||k==='=')zoom(.85);else if(k==='-')zoom(1.18);else return;e.preventDefault();wake()});
document.querySelectorAll('input[name=layer]').forEach(function(r){r.addEventListener('change',function(){setLayer(r.value,performance.now())})});
addEventListener('resize',function(){if(to){to=Object.assign(camOf(idx),{hop:0});from=to;t0=0}wake()});
cv.addEventListener('webglcontextlost',function(e){e.preventDefault();map.classList.remove('live');document.documentElement.classList.remove('live3d');$('tools').hidden=$('scale').hidden=true;api=null;labels.hidden=true});

Promise.all([heights('pk',B.pk),tex(file('pk','relief')).done]).then(function(){
 mesh(B.pk);['hunza','mangla'].forEach(function(n){var d=drape('pk',window.GEO.basins[n]);d.push(d[0]);basin[n]=strip(d)});
 cam=camOf(Math.max(0,cur));api={go:go};loadSat().catch(function(){});
 (document.fonts?document.fonts.ready:Promise.resolve()).then(function(){lab.forEach(function(l){l.ww=0});go(Math.max(0,cur),true)});
 return Promise.all([heights('sa',B.sa),tex('sa-relief').done]).then(function(){mesh(B.sa);if(S[idx].b==='sa')go(idx,true);else wake()});
}).catch(function(e){console.warn('Map stays as a picture:',e.message)});
}
pick();
try{start()}catch(e){console.warn('Map stays as a picture:',e.message)}
})();
