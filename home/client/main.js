/* Homepage behavior: tab navigation, the valley figure and scroll reveals. */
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
var V=one("#valley"),rng=one("#lv"),sw=one("#adapt"),ring=one(".fig .ring .r1"),ftabs=one('.tabs[data-tabs="ph"]'),adapt=false,wt;
function lvl(){V.style.setProperty("--lv",rng.value);rng.style.setProperty("--lvp",rng.value+"%")}
function wet(){var Ly=440-rng.value*1.4;$(".hs",V).forEach(function(h){var g=+h.dataset.g,up=adapt&&h.classList.contains("up"),w=Ly<g-3&&!(up&&Ly>g-58);h.classList.toggle("wet",w);h.classList.toggle("cov",w&&adapt&&h.classList.contains("ins"))})}
function setAdapt(a){adapt=a;V.classList.toggle("adapt",a);sw.setAttribute("aria-pressed",a?"true":"false")}
function phase(p){V.classList.remove("p0","p1","p2","p3");V.classList.add("p"+p);ring.style.strokeDasharray=(p+1)+" 4";
rng.value=[8,8,91,24][p];setAdapt(p>0);V.classList.toggle("wetsky",p===2);lvl();clearTimeout(wt);wt=setTimeout(wet,ST?0:850)}
ftabs.addEventListener("pick",function(e){phase(+e.detail.k)});
rng.addEventListener("input",function(){V.classList.add("drag");V.classList.toggle("wetsky",+rng.value>70);lvl();wet()});
rng.addEventListener("change",function(){V.classList.remove("drag")});
sw.addEventListener("click",function(){setAdapt(!adapt);wet()});
phase(0);
if(ST)ftabs.pick(2);

/* reveal: fade in once, then hand the element back to its own transitions */
var rvs=$(".hero .intro>*,.hero-photo,.mq,section .eb,section h2,.sub,section .tabs[data-tabs],section .blk,.cvd");
rvs.forEach(function(el){el.classList.add("rv")});
function show(el,i){el.style.transitionDelay=(i*80)+"ms";el.classList.add("in");setTimeout(function(){el.style.transitionDelay="";el.classList.remove("rv","in")},1500+i*80)}
/* swept on scroll and layout instead of an observer, so nothing stays hidden if the tab loaded in the background */
function sweep(){if(!rvs.length)return;var k=0;rvs=rvs.filter(function(el){var b=el.getBoundingClientRect();if(b.width&&b.top<innerHeight*.94&&b.bottom>0){show(el,k++);return false}return true})}
if(RM||ST){rvs.forEach(function(el){el.classList.remove("rv")});rvs=[]}
setTimeout(sweep,60);setTimeout(sweep,900);

function relayout(){$(".tabs").forEach(placeInd);sweep()}
addEventListener("scroll",sweep,{passive:true});addEventListener("resize",relayout);addEventListener("load",relayout);
if(doc.fonts&&doc.fonts.ready)doc.fonts.ready.then(relayout);
relayout();
})();
