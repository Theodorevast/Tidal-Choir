const article=document.querySelector('article'),track=document.querySelector('.track'),port=track.parentElement
const plates=[...document.querySelectorAll('.plate')],zoom=document.querySelector('#zoom'),strip=zoom.querySelector('.strip')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let page=0,move,range,active=false
const clamp=gsap.utils.clamp(0,7)
function layout(){
 active=!reduced.matches&&innerHeight>=650&&innerWidth>=355
 article.classList.toggle('wide',active)
 range=article.offsetHeight-port.offsetHeight
 paint()
}
function paint(){
 if(!active){track.style.transform='';return}
 page=clamp((scrollY-article.offsetTop)*7/range)
 track.style.transform='translate3d('+(-page*100)+'%,0,0)'
 port.querySelector('output').value='0'+(Math.round(page)+1)+' / 08'
}
function go(n){
 if(!active)return
 move?.kill()
 const pos={y:scrollY}
 move=gsap.to(pos,{y:article.offsetTop+range*clamp(n)/7,duration:.8,ease:'power2.out',onUpdate:()=>scrollTo(0,pos.y)})
}
function drag(el,read,update,end,step){
 let state
 el.addEventListener('pointerdown',e=>{
  if(e.button||e.target.closest('button'))return
  move?.kill()
  state={x:e.clientX,y:e.clientY,from:read()}
 })
 el.onpointermove=e=>{
  if(!state)return
  const dx=e.clientX-state.x
  if(!state.drag&&Math.abs(dx)>6&&Math.abs(dx)>Math.abs(e.clientY-state.y)){
   state.drag=true;el.setPointerCapture(e.pointerId)
  }
  if(state.drag)update(state.from-dx/step())
 }
 el.onpointerup=e=>{
  if(state?.drag)end(Math.round(read()))
  else if(state&&el===strip)end(Math.round(read())+(e.clientX<innerWidth/2?-1:1))
  state=null
 }
 el.onpointercancel=()=>{if(state?.drag)end(Math.round(read()));state=null}
 el.ondragstart=()=>false
}
drag(track,()=>page,n=>{if(active)scrollTo(0,article.offsetTop+clamp(n)*range/7)},go,()=>innerWidth)
port.querySelectorAll('.steps button').forEach((b,i)=>b.onclick=()=>go(Math.round(page)+(i?1:-1)))
window.addEventListener('scroll',paint,{passive:true})
window.addEventListener('resize',layout)
window.addEventListener('wheel',()=>move?.kill(),{passive:true})
window.addEventListener('touchstart',()=>move?.kill(),{passive:true})
reduced.addEventListener('change',layout)
layout()
let offset={x:0},target=0
const gallery=plates.flatMap(a=>{
 const img=a.firstElementChild
 if(!a.dataset.still)return [img]
 const still=new Image()
 still.src=a.dataset.still
 still.alt=a.dataset.label
 return [img,still]
})
const mod=n=>((n%gallery.length)+gallery.length)%gallery.length
function render(){
 Array.from(strip.children).forEach((img,i)=>{
  const d=mod(i-offset.x+gallery.length/2)-gallery.length/2
  img.style.transform='translate3d('+d*108+'%,0,0)'
  img.style.opacity=Math.max(.34,1-Math.abs(d)*.66)
 })
 const i=mod(Math.round(offset.x))
 zoom.querySelector('output').value=gallery[i].alt
 zoom.querySelector('a').href=gallery[i].src
}
function slide(n){
 target=n
 gsap.to(offset,{x:n,ease:'power2.out',duration:reduced.matches?0:.8,onUpdate:render,overwrite:true})
}
plates.forEach((a,i)=>a.onclick=e=>{
 if(e.ctrlKey||e.metaKey)return
 e.preventDefault()

 strip.replaceChildren(...gallery.map(img=>img.cloneNode()))
 gsap.killTweensOf(offset);offset.x=target=gallery.indexOf(a.firstElementChild)
 zoom.showModal();render()
})
drag(strip,()=>offset.x,n=>{gsap.killTweensOf(offset);offset.x=n;render()},slide,()=>strip.clientWidth*.78)
zoom.querySelectorAll('.legend button').forEach((b,i)=>b.onclick=()=>slide(target+(i?1:-1)))
addEventListener('keydown',e=>{
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return
 const dir=e.key==='ArrowLeft'?-1:1
 if(zoom.open)slide(target+dir)
 else if(scrollY>=article.offsetTop-1&&!document.querySelector('dialog').open)go(Math.round(page)+dir)
})
let settle
window.addEventListener('scroll',()=>{
 clearTimeout(settle)
 settle=setTimeout(()=>{
  if(active&&!move?.isActive()&&scrollY>=article.offsetTop&&Math.abs(page-Math.round(page))>.003)go(Math.round(page))
 },440)
},{passive:true})


