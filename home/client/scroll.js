/* The menu and the guide button step aside while the page moves down, and come back on the way up.
   The guide also stays clear of the contact block, whose links sit in the same corner. Shared by every page. */
(function(){
var d=document,r=d.documentElement,last=scrollY,queued=false,OPEN=".home-menu[open],.primary-nav.is-open";
function update(){queued=false;
var contact=d.getElementById("contact"),box=contact&&contact.getBoundingClientRect();
r.classList.toggle("guide-away",!!box&&box.top<innerHeight-20&&box.bottom>innerHeight-80);
var y=Math.max(0,Math.min(scrollY,r.scrollHeight-innerHeight)),step=y-last;
if(Math.abs(step)<6&&y>0)return;
/* a jump of more than one screen is a link, not reading on: the menu stays */
last=y;r.classList.toggle("scroll-down",step>0&&step<innerHeight&&y>80&&!d.querySelector(OPEN))}
function queue(){if(!queued){queued=true;requestAnimationFrame(update)}}
addEventListener("scroll",queue,{passive:true});addEventListener("resize",queue);
/* a page opened at a bookmark starts with its menu */
addEventListener("load",function(){last=scrollY;r.classList.remove("scroll-down")});
/* a keyboard user who reaches either one always sees it */
d.addEventListener("focusin",function(e){if(e.target.closest("header"))r.classList.remove("scroll-down")});
})();
