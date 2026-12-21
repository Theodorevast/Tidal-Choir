import * as T from 'three'
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js'
const $=s=>document.querySelector(s), body=document.body
const stops=[0,.85,2.1,3.3,4.15,4.95]
let still=matchMedia('(prefers-reduced-motion: reduce)').matches, act=0, p=0, inspect=false, time=0, yaw=0
function motion(){
 body.classList.toggle('still',still)
 $('#motion').textContent=still?'Resume motion':'Pause motion'
}
$('#motion').onclick=()=>{still=!still;motion();draw()}
motion()
const dialog=$('dialog'),video=$('video')
document.querySelectorAll('[data-film]').forEach(b=>b.onclick=()=>{
 video.src='assets/'+b.dataset.film+'-web.mp4'
 $('dialog p').textContent=b.dataset.caption || (b.dataset.film==='duel'?'Scripted combat prototype / 20.6 s':'Tidal Choir')
 dialog.showModal()
 video.play().catch(()=>{})
})
dialog.onclose=()=>{if(dialog.open)return;video.pause();video.removeAttribute('src');video.load()}
const buttons=[...document.querySelectorAll('[data-target]')]
buttons.forEach((b,i)=>b.onclick=()=>scrollTo(0,i?Math.ceil((stops[i]+.02)*($('#top').offsetHeight-innerHeight)/stops[5]):0))
const canvas=$('#world'), veil=$('#veil'),ctx=veil.getContext('2d')
let start=-2000
function scroll(){
 const height=($('#top').offsetHeight-innerHeight)/stops[5], offset=scrollY/height
 const next=stops.slice(1,4).filter(v=>offset>=v).length
 if(next!==act){inspect=false; yaw=0; start=performance.now();act=next}
 body.dataset.scene=act+1
 body.classList.toggle('reading',offset>5.0)
 buttons.forEach((b,i)=>b.setAttribute('aria-current',act===i))
 p=T.MathUtils.clamp((offset-stops[act])/(stops[act+1]-stops[act]),0,1)
 $('#inspect').textContent=inspect?'Return to close-up':'Inspect the swordfish'
 canvas.style.cursor=inspect?'grab':'auto'
 canvas.style.touchAction=inspect?'pan-y':'auto'
 draw()
}
$('#inspect').onclick=()=>{inspect=!inspect;scroll()}
canvas.onpointerdown=e=>{if(inspect)canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(inspect&&canvas.hasPointerCapture(e.pointerId)){yaw+=e.movementX*.012;draw()}}
const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.01,80)
camera.position.z=15
let renderer,fish,crab,bell,mixer
function light(color,intensity,x,y,z){
 const l=new T.DirectionalLight(color,intensity);l.position.set(x,y,z);scene.add(l)
}
// Narrow cold light along the dorsal plates, warm bounce only near the face.
scene.add(new T.HemisphereLight(0xb4e2ff,0x0e243e,.56))
light(0x88dcff,4.2,-.45,3,.45)
light(0x62ecff,10.5,-1,1,-1.85)
light(0x4aa5e4,3.5,1,-1,-1.6)
light(0xc8ecff,.68,2,.3,3)
const amber=new T.PointLight(0xffaa55,.7,1.1)
scene.add(amber)
const portrait=new T.PerspectiveCamera(38,1,.01,80)
const loader=new GLTFLoader()
async function load(name){
 const {scene:model,animations}=await loader.loadAsync('assets/'+name+'.glb')
 const box=new T.Box3().setFromObject(model,true),group=new T.Group()
 model.position.sub(box.getCenter(new T.Vector3()))
 group.add(model)
 group.userData.width=box.max.x-box.min.x
 if(name==='fish/fish'){
  mixer=new T.AnimationMixer(model)
  const clip=animations.find(c=>c.name==='Hero_Tide')||animations.find(c=>c.name==='Swim_Idle')
  if(clip)mixer.clipAction(clip).setDuration(5).play()
 }
 scene.add(group)
 return group
}
function draw(){
 if(!renderer)return
 const a=canvas.clientWidth/canvas.clientHeight,mobile=a<1,q=still?.4:p
 camera.top=1/a;camera.bottom=-1/a;camera.updateProjectionMatrix()
 if(fish){
  fish.visible=act<3
  const breath=Math.sin(time*Math.PI*.4)
  let size=mobile?1.97:Math.min(1.31,2.6/a), x=mobile?-.08:.095, y=(mobile?.05:.053)/a
  let angle=(mobile?-.50:-.25)-q*.11+.032*breath, roll=(mobile?.29:.115)+q*.055,bank=-.18+.055*breath
  if(act===1){
   size=inspect?1.65:mobile?4.45:Math.min(2.76,5.2/a)
   x=inspect?0:mobile?-.36:-.015+q*.05
   y=(mobile?.145:.17)/a
   angle=inspect?yaw:-1.14+q*.34+.03*breath
   roll=inspect?0:-.13+.12*q
   bank=inspect?.08:.09-q*.15
  }
  if(act===2){size=1.02;x=.51-q*.095;angle=Math.PI+.23;roll=-.045;y=.19/a;bank=.08}
  fish.scale.setScalar(size/fish.userData.width)
  fish.position.set(x,y,0)
  fish.rotation.set(bank,angle,roll,'ZXY')
  amber.position.set(x+size*.19,y+size*.06,size*.31)
  amber.intensity=size*size*.27
  amber.distance=size*.56
  mixer.setTime(time)
 }
 if(act>=2){
  amber.position.set(act===2?-.03:0,.12/a,.48)
  amber.intensity=.75
  amber.distance=1.2
 }
 if(crab){
  crab.visible=act===2;crab.scale.setScalar(1.04/crab.userData.width)
  crab.position.set(-.44+q*.12,.22/a,0);crab.rotation.y=1.11+q*.22
 }
 if(bell){
  bell.visible=act===3
  const scale=Math.min(.36,.58/a)*(1+q*.3)
  bell.scale.setScalar(scale);bell.position.set(0,.24/a+scale*3,0);bell.rotation.y=-.34
 }
 if(act<2){
  // Match horizontal framing at the origin while letting the bill project toward the lens.
  portrait.aspect=a
  portrait.position.z=act===1&&!inspect?(mobile?3.55:2.1):4.6
  portrait.fov=T.MathUtils.radToDeg(2*Math.atan(1/(a*portrait.position.z)))
  portrait.updateProjectionMatrix()
 }
 renderer.render(scene,act<2?portrait:camera)
}
function resize(){
 renderer?.setSize(canvas.clientWidth,canvas.clientHeight,false)
 scroll()
}
addEventListener('resize',resize)
addEventListener('scroll',scroll,{passive:true})
scroll()
const mask=ctx.createImageData(96,54),noise=Array.from({length:5184},(_,i)=>Math.sin(i%96*.31+Math.cos(i/96))*.07+Math.random()*.1)
let last=performance.now()
function loop(now){
 const t=(now-start)/360
 veil.hidden=still||t>=1
 if(!veil.hidden){
  for(let i=0;i<5184;i++){
   const d=Math.hypot(i%96/96-(act===1?.6:.5),Math.floor(i/96)/54-.42)
   mask.data[4*i+3]=(d+noise[i]-t+.1)*1280
  }
  ctx.putImageData(mask,0,0)
 }
 if(!still&&!dialog.open&&scrollY<document.querySelector("main").offsetHeight){time+=Math.min(.06,(now-last)/1000);draw()}
 last=now;requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
try{
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 resize()
 fish=await load('fish/fish');draw()
 await Promise.all([load('crab').then(v=>{crab=v;draw()}),load('bell').then(v=>{bell=v;draw()})])
}catch(e){
 console.error(e)
 if(!fish){canvas.style.background='url(assets/sculpt.jpg) center / contain no-repeat';$('#inspect').hidden=true}
}


