"use strict";
document.documentElement.classList.add("js");
const toggle = document.querySelector(".menu-toggle");
const nav = document.querySelector("#nav-links");
toggle.hidden = false;
function setMenu(open) {
  toggle.setAttribute("aria-expanded", String(open));
  toggle.querySelector("span").textContent = open ? "×" : "＋";
  nav.classList.toggle("open", open);
}
toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
    setMenu(false); toggle.focus();
  }
});
const sections = [...document.querySelectorAll("main section[id]")];
const links = [...nav.querySelectorAll('a[href^="#"]')];
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(entries => {
    const shown = entries.find(entry => entry.isIntersecting);
    if (shown) links.forEach(a => {
      if (a.hash === "#" + shown.target.id) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
  }, { rootMargin: "-22% 0px -65% 0px" });
  sections.forEach(s => io.observe(s));
}
// The decorative visual is a procedural point cloud, not a data plot.
const canvas = document.getElementById("signal-canvas");
const parent = canvas.parentElement;
const ctx = canvas.getContext("2d");
if (ctx) {
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const points = [];
  const TAU = Math.PI * 2;
  for (let u=0;u<48;u++) for(let v=0;v<18;v++) {
    const a=u/48*TAU, b=v/18*TAU;
    const radius = 1 + .42*Math.cos(b);
    points.push({x:radius*Math.cos(a),y:radius*Math.sin(a),z:.42*Math.sin(b)});
  }
  let width=0,height=0,dpr=1, visible=true, frame=0, running=false;
  let angle=.22, last=0;
  function resize() {
    const rect=canvas.getBoundingClientRect(); width=rect.width;height=rect.height;
    dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);draw(angle);
  }
  function draw(t) {
    ctx.clearRect(0,0,width,height);
    if(!width||!height)return;
    const scale=Math.min(width*.30,height*.28), cx=width/2, cy=height*.42;
    const c=Math.cos(t),s=Math.sin(t);const tilt=.96;
    const ps=points.map(p=>{
      const x=p.x*c-p.y*s,y=p.x*s+p.y*c;
      const y2=y*Math.cos(tilt)-p.z*Math.sin(tilt), z2=y*Math.sin(tilt)+p.z*Math.cos(tilt);
      const depth=3.4/(3.4+z2);
      return {x:cx+x*scale*depth,y:cy+y2*scale*depth,z:z2,depth};
    }).sort((a,b)=>b.z-a.z);
    ps.forEach(p=>{
      const alpha=Math.max(.18,Math.min(.94,.65-p.z*.23));
      ctx.fillStyle = p.z<-.25 ? `rgba(185,246,210,${alpha})` : `rgba(151,171,230,${alpha*.74})`;
      ctx.beginPath();ctx.arc(p.x,p.y,Math.max(.7,p.depth*1.18),0,TAU);ctx.fill();
    });
    ctx.strokeStyle="#b5f4d122";ctx.lineWidth=.7;
    ctx.beginPath();ctx.ellipse(cx,cy,scale*1.5,scale*.46,-.25,0,TAU);ctx.stroke();
    ctx.strokeStyle="#b5f4d112";ctx.beginPath();ctx.ellipse(cx,cy,scale*1.65,scale*.52,.30,0,TAU);ctx.stroke();
  }
  function tick(time){
    if(!running)return;
    if(last)angle+=Math.min(time-last,40)*.00013;last=time;draw(angle);frame=requestAnimationFrame(tick);
  }
  function sync(){
    const should=visible&&!document.hidden&&!media.matches;
    if(should&&!running){running=true;last=0;frame=requestAnimationFrame(tick);}
    else if(!should&&running){running=false;cancelAnimationFrame(frame);draw(angle);}
  }
  parent.classList.add("canvas-ready");
  resize();
  if("ResizeObserver" in window)new ResizeObserver(resize).observe(parent);
  else window.addEventListener("resize",resize);
  if("IntersectionObserver" in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();}).observe(parent);
  media.addEventListener("change",sync);document.addEventListener("visibilitychange",sync);sync();
}
