(function(){
'use strict';
var svg=document.getElementById('parcels'),info=document.getElementById('qa-info'),list=document.getElementById('findings');
var run=document.getElementById('run'),fix=document.getElementById('fix'),again=document.getElementById('again');
var still=matchMedia('(prefers-reduced-motion: reduce)');
var USE={Wheat:'#e8d9a2',Orchard:'#b7cd9d',Fodder:'#cfdcb4',Built:'#d9b9a6'},NC=8,NR=6;
document.getElementById('legend').innerHTML=Object.keys(USE).map(function(k){return'<li><i style="background:'+USE[k]+'"></i>'+k+'</li>'}).join('');
function area(p){for(var a=0,i=0;i<p.length;i++){var q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1]}return Math.abs(a)/2}
var good,data,sel=0,marks={},state='look',found=[],touched=false;

function make(){
 var s=11;function rnd(){s=(s*16807)%2147483647;return s/2147483647}
 var xs=[0,92,205,300,398,512,604,712,800],ys=[0,78,170,250,338,425,500],V=[],r,c;
 for(r=0;r<=NR;r++)for(c=0;c<=NC;c++)V.push([xs[c]+(c&&c<NC?(rnd()-.5)*26:0),ys[r]+(r&&r<NR?(rnd()-.5)*22:0)]);
 var u=Object.keys(USE),out=[];
 for(r=0;r<NR;r++)for(c=0;c<NC;c++){var i=r*(NC+1)+c,p=[V[i],V[i+1],V[i+NC+2],V[i+NC+1]].map(function(q){return q.slice()});out.push({no:101+r*NC+c,use:u[Math.floor(rnd()*rnd()*4)],p:p,rec:Math.round(area(p))})}
 return out;
}
function seed(){
 good=make();data=good.map(function(d){return{no:d.no,use:d.use,p:d.p.map(function(q){return q.slice()}),rec:d.rec}});
 var g=data[10].p,o=data[29].p,n=good[37].p,to=function(a,b,k){return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]};
 g[1]=to(g[1],g[0],.08);g[2]=to(g[2],g[3],.07);                 /* gap */
 o[2]=to(n[1],n[2],.09);o[3]=to(n[0],n[3],.11);                 /* overlap */
 [10,29].forEach(function(i){data[i].rec=Math.round(area(data[i].p))});
 data[39].no=data[36].no;                                      /* duplicate number */
 data[19].use='';                                              /* empty attribute */
 data[6].rec=Math.round(data[6].rec*1.4);                      /* recorded area is off */
}

/* ---------- the checks ---------- */
function clip(a,b){ /* overlap of two convex parcels */
 var out=a;for(var i=0;i<b.length&&out.length;i++){var p=b[i],q=b[(i+1)%b.length],inp=out;out=[];
  var side=function(m){return(q[0]-p[0])*(m[1]-p[1])-(q[1]-p[1])*(m[0]-p[0])};
  for(var j=0;j<inp.length;j++){var m=inp[j],n=inp[(j+1)%inp.length],s=side(m),t=side(n);if(s>=0)out.push(m);if(s*t<0){var k=s/(s-t);out.push([m[0]+(n[0]-m[0])*k,m[1]+(n[1]-m[1])*k])}}}
 return out.length>2?area(out):0;
}
function inside(p,x,y){for(var i=0;i<p.length;i++){var a=p[i],b=p[(i+1)%p.length];if((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0])<-1e-6)return false}return true}
function check(d){
 var f=[],i,j,no={},gaps=[];
 for(i=0;i<d.length;i++){
  for(j=i+1;j<d.length;j++){var o=clip(d[i].p,d[j].p);if(o>100)f.push({k:'Overlap',ids:[i,j],t:'Parcels '+d[i].no+' and '+d[j].no+' share '+Math.round(o)+' m\u00b2.'})}
  for(j=0;j<4;j++){var a=d[i].p[j],b=d[i].p[(j+1)%4],L=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(a[0]+b[0])/2+(b[1]-a[1])/L*2.5,y=(a[1]+b[1])/2-(b[0]-a[0])/L*2.5;
   if(x<0||y<0||x>800||y>500)continue;if(!d.some(function(q){return inside(q.p,x,y)}))gaps.push([i,x,y])}
  if(!d[i].use)f.push({k:'Empty field',ids:[i],t:'Parcel '+d[i].no+' has no land use.'});
  if(no[d[i].no]!==undefined)f.push({k:'Duplicate number',ids:[no[d[i].no],i],t:'Number '+d[i].no+' is used twice.'});else no[d[i].no]=i;
  var A=area(d[i].p);if(Math.abs(A-d[i].rec)/A>.05)f.push({k:'Wrong area',ids:[i],t:'Parcel '+d[i].no+' is recorded as '+d[i].rec.toLocaleString('en-GB')+' m\u00b2 but measures '+Math.round(A).toLocaleString('en-GB')+' m\u00b2.'});
 }
 while(gaps.length){var g=gaps.shift(),m=gaps.findIndex(function(h){return Math.hypot(h[1]-g[1],h[2]-g[2])<14}),ids=[g[0]];if(m>=0)ids.push(gaps.splice(m,1)[0][0]);f.push({k:'Gap',ids:ids,t:'Open space between parcels '+ids.map(function(i){return d[i].no}).join(' and ')+'.'})}
 return f;
}

/* ---------- drawing ---------- */
function pth(p){return'M'+p.map(function(q){return q[0].toFixed(1)+' '+q[1].toFixed(1)}).join('L')+'Z'}
function draw(hot){
 var h='';data.forEach(function(d,i){h+='<path data-i="'+i+'" d="'+pth(d.p)+'" fill="'+(USE[d.use]||'#fff')+'" fill-opacity=".92"/>'});
 if(touched)h+='<path class="sel" d="'+pth(data[sel].p)+'" fill="none" pointer-events="none"/>';
 Object.keys(marks).forEach(function(i){h+='<path class="mark" d="'+pth(data[i].p.map(function(q){var c=mid(data[i].p);return[c[0]+(q[0]-c[0])*.84,c[1]+(q[1]-c[1])*.84]}))+'"/>'});
 if(state==='run')found.forEach(function(f,k){f.ids.forEach(function(i){h+='<path class="err'+(k===hot?' hot':'')+'" d="'+pth(data[i].p)+'"/>'})});
 data.forEach(function(d){var c=mid(d.p);h+='<text x="'+c[0].toFixed(0)+'" y="'+(c[1]+5).toFixed(0)+'">'+d.no+'</text>'});
 svg.innerHTML=h;
}
function mid(p){return[(p[0][0]+p[1][0]+p[2][0]+p[3][0])/4,(p[0][1]+p[1][1]+p[2][1]+p[3][1])/4]}
function say(i){var d=data[i],n=Object.keys(marks).length;info.textContent='Parcel '+d.no+'. Land use: '+(d.use||'empty')+'. Recorded area: '+d.rec.toLocaleString('en-GB')+' m\u00b2.'+(state==='look'&&n?' You have marked '+n+'.':'')}
function choose(i,mark){sel=i;touched=true;if(mark&&state==='look'){if(marks[i])delete marks[i];else marks[i]=1}draw();say(i)}
svg.addEventListener('click',function(e){var i=e.target.getAttribute('data-i');if(i!==null&&state!=='busy')choose(+i,true)});
svg.addEventListener('keydown',function(e){if(state==='busy')return;var m={ArrowLeft:-1,ArrowRight:1,ArrowUp:-NC,ArrowDown:NC}[e.key];if(m){var n=sel+m;if(n>=0&&n<data.length&&(Math.abs(m)>1||Math.floor(n/NC)===Math.floor(sel/NC)))choose(n);e.preventDefault()}else if(e.key==='Enter'||e.key===' '){choose(sel,true);e.preventDefault()}});

function sweep(done){
 if(still.matches){done();return}
 state='busy';draw();var r=document.createElementNS('http://www.w3.org/2000/svg','rect');r.setAttribute('class','scan');r.setAttribute('y',-6);r.setAttribute('width',5);r.setAttribute('height',512);svg.appendChild(r);
 var t=performance.now();(function f(n){var k=Math.min(1,(n-t)/1100);r.setAttribute('x',k*800);k<1?requestAnimationFrame(f):done()})(t);
}
function report(){
 var t=performance.now();found=check(data);t=performance.now()-t;state='run';
 var n=found.length,eye=found.filter(function(f){return f.ids.some(function(i){return marks[i]})}).length,ms=t<1?'under 1 millisecond':Math.round(t)+' milliseconds';
 info.textContent=n?'The checks found '+n+' errors in 48 parcels in '+ms+'.'+(Object.keys(marks).length?' You found '+eye+' by eye.':'')+' Select one to see it.':'48 parcels checked again, 0 errors. Every correction holds.';
 list.innerHTML='';found.forEach(function(f,k){var li=document.createElement('li'),b=document.createElement('button');b.type='button';b.innerHTML='<b></b><span></span>';b.firstChild.textContent=f.k;b.lastChild.textContent=f.t;b.onclick=function(){sel=f.ids[0];touched=true;draw(k)};li.appendChild(b);list.appendChild(li)});
 run.hidden=true;fix.hidden=!n;again.hidden=!!n;draw();(n?fix:again).focus({preventScroll:true});
}
run.onclick=function(){run.disabled=true;sweep(function(){run.disabled=false;report()})};
fix.onclick=function(){fix.disabled=true;data=good.map(function(d){return{no:d.no,use:d.use,p:d.p,rec:d.rec}});marks={};list.innerHTML='';sweep(function(){fix.disabled=false;report()})};
again.onclick=function(){reset();run.focus({preventScroll:true})};
function reset(){seed();marks={};found=[];state='look';sel=0;touched=false;list.innerHTML='';run.hidden=false;fix.hidden=again.hidden=true;info.textContent='Select a parcel to see its record.';draw()}
reset();
})();
