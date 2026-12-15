/* Homepage behavior: tab navigation, the valley figure, scroll reveals, and the river illustration. */
(function(){
var r=document.documentElement,q=location.search,doc=document;
function $(s,c){return Array.prototype.slice.call((c||doc).querySelectorAll(s))}
function one(s,c){return (c||doc).querySelector(s)}
var RM=matchMedia("(prefers-reduced-motion:reduce)").matches,ST=/static/.test(q);
r.classList.add("js","scripted"); /* .scripted is normally set by the inline script in the head; see the static layout in site.css */

/* tabs with sliding pill */
function placeInd(tb){var b=one('[aria-selected="true"]',tb),i=one(".ind",tb);if(!b||!i||!b.offsetWidth)return;i.style.width=b.offsetWidth+"px";i.style.transform="translateX("+b.offsetLeft+"px)"}
$(".tabs[data-tabs]").forEach(function(tb){var id=tb.dataset.tabs,bs=$("button",tb);
function pick(b,user){bs.forEach(function(x){x.setAttribute("aria-selected",x===b?"true":"false");x.tabIndex=x===b?0:-1});placeInd(tb);
$('[data-panel^="'+id+':"]').forEach(function(p){p.classList.toggle("on",p.dataset.panel===id+":"+b.dataset.k)});
tb.dispatchEvent(new CustomEvent("pick",{detail:{k:b.dataset.k,user:!!user}}));setTimeout(relayout,60)}
bs.forEach(function(b){b.addEventListener("click",function(){pick(b,true)})});
tb.addEventListener("keydown",function(e){var i=bs.indexOf(doc.activeElement);if(i<0||(e.key!=="ArrowRight"&&e.key!=="ArrowLeft"))return;e.preventDefault();var n=bs[(i+(e.key==="ArrowRight"?1:-1)+bs.length)%bs.length];n.focus();pick(n,true)});
tb.pick=function(k,user){var b=bs.filter(function(x){return x.dataset.k===String(k)})[0];if(b)pick(b,user)}});

/* Keep the selected research panel available in both languages. */
var researchTabs=one('.tabs[data-tabs="rs"]');
var researchBookmarks={"#research":"papers","#research-conferences":"conferences","#side-projects":"side"};
var otherLocale=one("#lang"),otherHomepage=otherLocale.getAttribute("href");
var sectionBookmarks=new Set(["#cv","#projects","#activity","#contact"]);
function syncBookmark(){
  var hash=location.hash,target=doc.getElementById(hash.slice(1));
  var panel=target?.closest('[data-panel^="rs:"]');
  var key=researchBookmarks[hash]||panel?.dataset.panel.slice(3);
  otherLocale.setAttribute("href",otherHomepage+(key||sectionBookmarks.has(hash)?hash:""));
  if(!key||!target)return;
  researchTabs.pick(key);
  requestAnimationFrame(function(){
    if(!target.getClientRects().length)return;
    target.classList.remove("rv","in");
    target.scrollIntoView({behavior:"instant"});
  })
}
researchTabs.addEventListener("pick",function(event){
  if(!event.detail.user)return;
  var hash=Object.keys(researchBookmarks).find(function(hash){return researchBookmarks[hash]===event.detail.k});
  history.replaceState(history.state,"",hash);
  otherLocale.setAttribute("href",otherHomepage+hash);
});
syncBookmark();
addEventListener("hashchange",syncBookmark);

var homeMenu=one(".home-menu");
doc.addEventListener("keydown",function(event){
  if(event.key!=="Escape"||!homeMenu.open||!homeMenu.contains(event.target))return;
  homeMenu.open=false;
  one("summary",homeMenu).focus();
});
doc.addEventListener("pointerdown",function(event){
  if(homeMenu.open&&!homeMenu.contains(event.target))homeMenu.open=false;
});

/* valley: phases, river level, adaptation switch */
var V=one("#valley"),rng=one("#lv"),sw=one("#adapt"),ring=one(".fig .ring .r1"),ftabs=one('.tabs[data-tabs="ph"]'),ph=0,adapt=false,vt,wt;
function lvl(){V.style.setProperty("--lv",rng.value);rng.style.setProperty("--lvp",rng.value+"%")}
function wet(){var Ly=440-rng.value*1.4;$(".hs",V).forEach(function(h){var g=+h.dataset.g,up=adapt&&h.classList.contains("up"),w=Ly<g-3&&!(up&&Ly>g-58);h.classList.toggle("wet",w);h.classList.toggle("cov",w&&adapt&&h.classList.contains("ins"))})}
function setAdapt(a){adapt=a;V.classList.toggle("adapt",a);sw.setAttribute("aria-pressed",a?"true":"false")}
function phase(p){ph=p;V.classList.remove("p0","p1","p2","p3");V.classList.add("p"+p);ring.style.strokeDasharray=(p+1)+" 4";
rng.value=[8,8,91,24][p];setAdapt(p>0);V.classList.toggle("wetsky",p===2);lvl();clearTimeout(wt);wt=setTimeout(wet,ST?0:850)}
function stopV(){clearInterval(vt)}
ftabs.addEventListener("pick",function(e){phase(+e.detail.k);if(e.detail.user)stopV()});
rng.addEventListener("input",function(){stopV();V.classList.add("drag");V.classList.toggle("wetsky",+rng.value>70);lvl();wet()});
rng.addEventListener("change",function(){V.classList.remove("drag")});
sw.addEventListener("click",function(){stopV();setAdapt(!adapt);wet()});
["pointerenter","focusin"].forEach(function(ev){one(".fig").addEventListener(ev,stopV)});
phase(0);
if(ST)ftabs.pick(2);else if(!RM)vt=setInterval(function(){ftabs.pick((ph+1)%4)},4600);

/* reveal: blur-in once, then hand the element back to its own transitions */
var rvs=$(".hero .intro>*,.fig,.mq,section .eb,section h2,.sub,section .tabs[data-tabs],section .blk,.cvd");
rvs.forEach(function(el){el.classList.add("rv")});
function show(el,i){el.style.transitionDelay=(i*80)+"ms";el.classList.add("in");setTimeout(function(){el.style.transitionDelay="";el.classList.remove("rv","in")},1500+i*80)}
/* swept on scroll and layout instead of an observer, so nothing stays hidden if the tab loaded in the background */
function sweep(){if(!rvs.length)return;var k=0;rvs=rvs.filter(function(el){var b=el.getBoundingClientRect();if(b.width&&b.top<innerHeight*.94&&b.bottom>0){show(el,k++);return false}return true})}
if(RM||ST){rvs.forEach(function(el){el.classList.remove("rv")});rvs=[]}
setTimeout(sweep,60);setTimeout(sweep,900);

/* pointer light on blocks */
$(".blk").forEach(function(el){el.addEventListener("pointermove",function(e){var b=el.getBoundingClientRect();el.style.setProperty("--mx",(e.clientX-b.left)+"px");el.style.setProperty("--my",(e.clientY-b.top)+"px")})});

var secs=$("main section[id]");
/* underlay: one river down the page, drawn as you scroll */
var U=one("#under"),rv1,drop,rlen=0,rp=0,rt=0,ry0=0,rH=1,raf=0;
function under(){var W=r.clientWidth,H=r.scrollHeight,gut=Math.max(16,(W-Math.min(1240,W-48))/2),gx=gut/2,wig=Math.min(34,gut*.45),side=1;U.setAttribute("width",W);U.setAttribute("height",H);U.setAttribute("viewBox","0 0 "+W+" "+H);
/* the river keeps to one gutter beside each section and crosses over in the empty band between sections */
var hero=one(".hero"),px=W*.5,py=hero.offsetTop+hero.offsetHeight,d="M"+px+" "+py,rings="";ry0=py;
secs.forEach(function(s,j){var T=s.offsetTop,P=parseFloat(getComputedStyle(s).paddingTop)||100,B=T+s.offsetHeight,x=side>0?W-gx:gx,y1=T+P*.85,my=(py+y1)/2,h=B-y1;
d+="C"+px+" "+my+" "+x+" "+my+" "+x+" "+y1+"C"+(x-wig*side)+" "+(y1+h/3)+" "+(x+wig*side)+" "+(y1+2*h/3)+" "+x+" "+B;
for(var k=0;k<5;k++)rings+='<ellipse class="cn" cx="'+x+'" cy="'+(y1+h/2)+'" rx="'+(110+k*80)+'" ry="'+(60+k*46)+'" transform="rotate('+(j%2?16:-16)+" "+x+" "+(y1+h/2)+')"/>';
px=x;py=B;side=-side});
d+="C"+px+" "+(py+70)+" "+W*.5+" "+(H-110)+" "+W*.5+" "+(H-24);
U.innerHTML=rings+'<path class="bank" d="'+d+'"/><path class="rv0" d="'+d+'"/><path class="rv1" d="'+d+'"/><circle class="drop" r="5"/>';
rv1=one(".rv1",U);drop=one(".drop",U);rlen=rv1.getTotalLength();rv1.style.strokeDasharray=rlen+" "+rlen;rH=H-24-ry0;if(ST||RM)rp=1;draw()}
function lenAtY(y){var lo=0,hi=rlen;for(var i=0;i<18;i++){var m=(lo+hi)/2;if(rv1.getPointAtLength(m).y<y)lo=m;else hi=m}return lo}
function draw(){var l=rp>=1?rlen:lenAtY(ry0+rH*rp),p=rv1.getPointAtLength(l);rv1.style.strokeDashoffset=rlen-l;drop.setAttribute("cx",p.x);drop.setAttribute("cy",p.y)}
function loop(){rp+=(rt-rp)*.09;draw();raf=Math.abs(rt-rp)>.0004?requestAnimationFrame(loop):0}
function onScroll(){sweep();
if(ST||RM||!rlen)return;rt=Math.max(0,Math.min(1,(scrollY+innerHeight*.72-ry0)/rH));if(!raf)raf=requestAnimationFrame(loop)}
function relayout(){$(".tabs").forEach(placeInd);under();onScroll()}
addEventListener("scroll",onScroll,{passive:true});addEventListener("resize",relayout);addEventListener("load",relayout);
if(doc.fonts&&doc.fonts.ready)doc.fonts.ready.then(relayout);
relayout();
})();
