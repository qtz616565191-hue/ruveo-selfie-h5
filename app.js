'use strict';
const screen = document.getElementById('screen');
const counter = document.getElementById('counter');
const shell = document.querySelector('.shell');
const progress = document.querySelector('.progress i');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const descriptions = [
 ['若维便携蓝牙自拍杆','拍合照，把你也拍进去','把手机架好，走进镜头。三种机位，三张有点不一样的聚会照。'],
 ['02 / 拍摄委托','今天拍哪张？','三张照片，三种机位。挑一张开拍，拍歪了也可以留下。'],
 ['03 / 伸缩取景','把朋友装进杯子','拖动画面上的杯子，试着把杯口移到朋友腰线。你也可以把她留在杯边，拍一张不一样的。'],
 ['04 / 三脚支撑','最后一口归谁？','把手机架在桌子这一头，或换到另一头。一个机位看得到蛋糕，另一个看得到偷吃的人。'],
 ['05 / 蓝牙遥控','拍照的人也进来','点「把遥控带进画面」，等朋友走进镜头。任何时候都能按快门。'],
 ['06 / 选片','今晚的封面是哪张？','挑一张你拍的照片，给它写一句话。'],
 ['07 / 产品','若维便携蓝牙自拍杆','切换收纳与展开形态，回看刚才三个拍摄动作分别用到了什么。'],
 ['08 / 留念','下次聚会，再拍一张','把你选的构图和标题印成一张照片卡。']
];
const assignments = ['装杯里','偷一口','全员上镜'];
const shots = [null,null,null];
let page = 0, selected = 0, caption = '今天这张，值得留下。';
let frameHandle, scene, context, badge, feedback;
let cue;
const cupPosition = {x:.24,y:.82,size:.44};
let cakeAngle = 0, cakeFixed = false;
const width = 900, height = 600;

function element(tag, text, parent, className) {
 const item = document.createElement(tag);
 if(text) item.textContent = text;
 if(className) item.className = className;
 if(parent) parent.append(item);
 return item;
}
function button(parent,text,action,primary=false,id=''){
 const item=element('button',text,parent,primary?'btn primary':'btn');
 item.type='button'; item.onclick=action; if(id)item.id=id; return item;
}
function image(name){
 return new Promise((resolve,reject)=>{
  const asset=new Image();asset.onload=()=>resolve(asset);asset.onerror=()=>reject(new Error(name));asset.src=name+'.png';
 });
}
let assets;
function frame(label,draggable=false){
 const isCamera = page >= 2 && page <= 4;
 const box=element('figure','',screen,'shot'+(draggable?' drag':'')+(isCamera?' camera':''));
 if(page===0)box.setAttribute('data-enter','');
 scene=element('canvas','',box);scene.width=width;scene.height=height;
 scene.setAttribute('aria-label',label);
 context=scene.getContext('2d');badge=element('span',label,box,'badge');
 if(isCamera){
  const guide=element('span','',box,'viewfinder');guide.setAttribute('aria-hidden','true');
  cue=element('span','',box,'cue');cue.hidden=true;
 }
 return box;
}
function cover(img,sx=0,sy=0,sw=img.width,sh=img.height) {
 const ratio=Math.max(width/sw,height/sh);
 const w=width/ratio,h=height/ratio;
 context.drawImage(img,sx+(sw-w)/2,sy+(sh-h)/2,w,h,0,0,width,height);
}
function party(index){
 const {party: img}=assets,w=img.width/3,h=img.height/2;
 cover(img,(index%3)*w,Math.floor(index/3)*h,w,h);
}
function cupScene(x,y,size,original=false){
 const yard=assets.yard;
 const inset=yard.width*.025;
 cover(yard,inset+(x-.5)*inset,inset,yard.width-2*inset,yard.height-2*inset);
 const cup=assets.cup;
 const w=width*size,h=w*cup.height/cup.width;
 context.drawImage(cup,x*width-w/2,y*height-h*.28,w,h);
 badge.textContent=original?'原景 · 杯子在桌沿':'低机位 · 错位取景';
}
function flash(){
 scene.classList.remove('flash');
 void scene.offsetWidth;
 scene.classList.add('flash');
}
function record(index){
 try{
  const url=scene.toDataURL('image/jpeg',.91);
  shots[index]={url,label:assignments[index],canvas:copyCanvas(scene)};
  selected=index;flash();
  refreshNavigation();
  feedback.textContent='已拍下「'+assignments[index]+'」。可以留片，也可以继续重拍。';
  document.getElementById('next').disabled=false;
 }catch{feedback.textContent='当前浏览器无法保存照片，请用支持本地图片的浏览器打开。';}
}
function copyCanvas(source){
 const copy=document.createElement('canvas');copy.width=source.width;copy.height=source.height;
 copy.getContext('2d').drawImage(source,0,0);return copy;
}
function nav(back,next,nextText='继续 →',disabled=false){
 const bar=element('nav','',screen,'nav');
 if(back!==null)button(bar,back===1?'← 拍摄桌':'← 返回',()=>render(back),false,'desk');
 const nextButton=button(bar,nextText,()=>render(next,true),true,'next');
 nextButton.disabled=disabled;return nextButton;
}
const navigation = ['封面','拍摄桌','错位照','蛋糕照','合照','选片','产品','照片卡'];
function refreshNavigation(){
 const nav=document.getElementById('chapter-nav');
 nav.replaceChildren();
 navigation.forEach((name,index)=>{
  const item=button(nav,'',()=>render(index,true));
  element('span',String(index+1).padStart(2,'0'),item,'chapter-index');
  element('span',name,item);
  item.setAttribute('aria-current',index===page?'page':'false');
  if(index>=2&&index<=4&&shots[index-2])item.dataset.captured='true';
  item.disabled=(index===5||index===7)&&!shots.some(Boolean);
 });
}
function render(index,moveFocus=false){
 cancelAnimationFrame(frameHandle);page=index;screen.replaceChildren();
 shell.dataset.page=String(index);
 progress.style.width=((index+1)/8*100)+'%';
 window.scrollTo(0,0);
 counter.textContent=String(index+1).padStart(2,'0')+' / 08';
 const [chapter,title,copy]=descriptions[index];
 const heading=element('div','',screen,'stage-heading');
 element('p',chapter,heading,'kicker');
 const titleNode=element('h1',title,heading);titleNode.tabIndex=-1;
 element('p',copy,heading);
 if(index===0)opening();
 if(index===1)desk();
 if(index===2)cupGame();
 if(index===3)cakeGame();
 if(index===4)remoteGame();
 if(index===5)album();
 if(index===6)product();
 if(index===7)ending();
 refreshNavigation();
 if(moveFocus)titleNode.focus({preventScroll:true});
}
function opening(){
 const box=frame('若维自拍杆 · 概念外观');
 const actions=element('div','',screen,'actions launch-actions');
 button(actions,'开始拍照挑战 →',()=>render(1,true),true,'start');
 const switcher=button(actions,'看错位样片',()=>toggle());
 button(actions,'查看产品细节',()=>render(6,true));
 const features=element('ul','',screen,'launch-features');
 ['伸缩取景','三脚支撑','蓝牙遥控'].forEach(name=>element('li',name,features));
 let sample=false;
 function draw(){
  box.classList.toggle('hardware',!sample);
  if(sample)cupScene(.50,.81,.42);
  else drawHardware(1);
  switcher.setAttribute('aria-pressed',sample);
  switcher.textContent=sample?'返回产品大图':'看错位样片';
 }
 function toggle(){sample=!sample;draw();}
 scene.onpointerdown=e=>{
  if(!sample)return;
  scene.setPointerCapture(e.pointerId);
  cupScene(.80,.88,.35,true);
 };
 scene.onpointerup=scene.onpointercancel=scene.onlostpointercapture=()=>{if(sample)draw();};
 draw();
}
function desk(){
 const count=shots.filter(Boolean).length;
 element('p','已拍摄 '+count+' / 3 张',screen,'photo-count');
 const stack=element('div','',screen,'contact');
 const details=['伸缩杆身 · 错位透视','三脚支架 · 双机位选景','蓝牙快门 · 表情抓拍'];
 assignments.forEach((name,i)=>{
  const tile=element('button','',stack,'tile');tile.type='button';tile.id='mission-'+i;
  tile.onclick=()=>render(i+2,true);
  if(shots[i]){const preview=element('img','',tile);preview.src=shots[i].url;preview.alt='';}
  else {
   const thumbnail=element('canvas','',tile);thumbnail.width=240;thumbnail.height=160;thumbnail.setAttribute('aria-hidden','true');
   const art=i===0?assets.yard:assets.party;
   if(i===0)thumbnail.getContext('2d').drawImage(art,0,0,240,160);
   else thumbnail.getContext('2d').drawImage(art,(i===1?0:2)*art.width/3,0,art.width/3,art.height/2,0,0,240,160);
  }
  const label=element('span',name,tile);
  element('small',details[i]+(shots[i]?' · 已拍摄':''),label);
 });
 const bar=element('div','',screen,'actions');
 button(bar,'看我的照片 →',()=>render(5),true,'next').disabled=!shots.some(Boolean);
 button(bar,'直接看产品',()=>render(6));
}
function cupGame(){
 frame('错位取景',true);
 let {x,y,size}=cupPosition,grab;
 function draw(){
  Object.assign(cupPosition,{x,y,size});
  cupScene(x,y,size);
  const aligned=Math.abs(x-.5)<.10&&Math.abs(y-.81)<.13;
  cue.hidden=false;cue.textContent=aligned?'杯口对上了':'拖动杯子找角度';
  cue.dataset.ready=String(aligned);
 }
 function clamp(value,min,max){return Math.min(max,Math.max(min,value));}
 function move(dx,dy){x=clamp(x+dx,.12,.88);y=clamp(y+dy,.43,.91);draw();}
 scene.tabIndex=0;
 scene.onpointerdown=e=>{grab={x:e.clientX,y:e.clientY};scene.setPointerCapture(e.pointerId);};
 scene.onpointermove=e=>{
  if(!grab)return;
  const rect=scene.getBoundingClientRect();
  move((e.clientX-grab.x)/rect.width,(e.clientY-grab.y)/rect.height);
  grab={x:e.clientX,y:e.clientY};
 };
 scene.onpointerup=scene.onpointercancel=scene.onlostpointercapture=()=>{grab=null;};
 scene.onkeydown=e=>{
  const deltas={ArrowLeft:[-.035,0],ArrowRight:[.035,0],ArrowUp:[0,-.035],ArrowDown:[0,.035]};
  if(deltas[e.key]){e.preventDefault();move(...deltas[e.key]);}
 };
 const actions=element('div','',screen,'actions modes');
 const close=button(actions,'短杆 · 近景',()=>zoom(.59));
 const long=button(actions,'长杆 · 远景',()=>zoom(.38));
 function zoom(value){
  size=value;close.setAttribute('aria-pressed',size===.59);
  long.setAttribute('aria-pressed',size===.38);draw();
 }
 close.setAttribute('aria-pressed',size===.59);long.setAttribute('aria-pressed',size===.38);
 button(actions,'复位杯子',()=>{x=.24;y=.82;zoom(.44);});
 shutter(actions,'拍下错位照',()=>record(0));
 feedback=element('p','也可以用方向键挪杯子。',screen,'feedback');feedback.setAttribute('role','status');
 nav(1,1,'带着这张回拍摄桌 →',!shots[0]);draw();
}
function cakeGame(){
 frame('桌边机位');party(0);
 const actions=element('div','',screen,'actions');
 let mode=cakeAngle,fixed=cakeFixed;
 const near=button(actions,'拍盘子',()=>change(0));
 const far=button(actions,'拍表情',()=>change(1));
 const support=button(actions,'展开三脚支架',()=>{
  fixed=cakeFixed=!fixed;change(mode);
  if(!fixed){feedback.textContent='已切回手持机位。';return;}badge.textContent='三脚支架 · 机位已固定';feedback.textContent='现在可以松手，用固定机位拍下来。';scene.classList.remove('handheld');
 });
 shutter(actions,'拍下这一口',()=>record(1));
 function change(value){
  mode=cakeAngle=value;party(mode);support.textContent=fixed?'收起三脚支架':'展开三脚支架';support.setAttribute('aria-pressed',fixed);near.setAttribute('aria-pressed',mode===0);far.setAttribute('aria-pressed',mode===1);
  scene.classList.toggle('handheld',!fixed);
  badge.textContent=(fixed?'固定机位 · ':'手持预览 · ')+(mode?'表情':'盘子');
 }
 feedback=element('p','挑一个角度，支架可以让手机留在这个位置。',screen,'feedback');feedback.setAttribute('role','status');
 nav(1,1,'带着这张回拍摄桌 →',!shots[1]);change(mode);
}
function shutter(parent,label,action){
 const control=button(parent,label,action,true,'shoot');control.classList.add('shutter');return control;
}
function remoteGame(){
 frame('等第三位朋友');party(2);
 const actions=element('div','',screen,'actions modes');
 const moments=element('div','',screen,'actions remote-moments');
 let joined=false,phase=0,running=false;
 const names=['认真摆拍','互相偷瞄','集体笑场'];
 function set(next){
  phase=next;party(3+phase);badge.textContent=names[phase];
  moments.querySelectorAll('button').forEach((item,i)=>item.setAttribute('aria-pressed',i===phase));
 }
 function pause(){
  cancelAnimationFrame(frameHandle);running=false;
  runner.textContent='播放表情';
 }
 function play(){
  if(!joined||running)return;
  running=true;runner.textContent='暂停表情';
  let deadline=performance.now()+1450;
  function tick(now){
   if(now>=deadline){set((phase+1)%3);deadline=now+1450;}
   frameHandle=requestAnimationFrame(tick);
  }
  frameHandle=requestAnimationFrame(tick);
 }
 const launch=button(actions,'把遥控带进画面',()=>{
  joined=true;launch.hidden=true;runner.hidden=motion.matches;moments.hidden=false;
  set(0);if(!motion.matches)play();
  feedback.textContent='三个人到齐了。可以播放表情，也可以点选一个瞬间再拍。';
 });
 const runner=button(actions,'播放表情',()=>running?pause():play());runner.hidden=true;
 moments.hidden=true;
 names.forEach((name,index)=>button(moments,name,()=>{pause();set(index);}));
 shutter(actions,'按遥控快门',()=>{pause();record(2);});
 feedback=element('p','也可以先拍一张，看看少了谁。',screen,'feedback');feedback.setAttribute('role','status');
 nav(1,1,'带着这张回拍摄桌 →',!shots[2]);
}
function album(){
 if(!shots.some(Boolean)){nav(1,1,'去拍第一张');return;}
 const stack=element('div','',screen,'contact');
 shots.forEach((shot,i)=>{
  if(!shot)return;
  const tile=element('button','',stack,'tile');tile.type='button';
  tile.setAttribute('aria-pressed',i===selected);
  const preview=element('img','',tile);preview.src=shot.url;preview.alt='';
  element('span',shot.label,tile);
  tile.onclick=()=>{
   selected=i;for(const item of stack.children)item.setAttribute('aria-pressed',item===tile);
  };
 });
 const label=element('label','给这张照片写一句话',screen,'caption');
 const field=element('input','',label);field.type='text';field.maxLength=22;field.value=caption;
 const length=element('small',field.value.length+' / 22',label,'caption-count');
 field.oninput=()=>{caption=field.value;length.textContent=caption.length+' / 22';};
 nav(1,6,'看拍摄用的自拍杆 →');
}
function drawHardware(index, detail){
 const img=assets.product,w=img.width/2,h=img.height;
 context.fillStyle='#efd0b8';context.fillRect(0,0,width,height);
 const scale=Math.min(width/w,height/h);
 if(detail){
  const cropW=w*.67,cropH=cropW*height/width;
  const centerY=detail==='pole'?.39:detail==='feet'?.83:.62;
  const top=Math.max(0,Math.min(h-cropH,h*centerY-cropH/2));
  context.drawImage(img,w+(w-cropW)/2,top,cropW,cropH,0,0,width,height);
 }else {
  context.drawImage(img,index*w,0,w,h,(width-w*scale)/2,(height-h*scale)/2,w*scale,h*scale);
 }
 badge.textContent=detail?'部件细节 · 概念示意':index?'展开形态 · 概念示意':'收纳形态 · 概念示意';
 scene.setAttribute('aria-label',badge.textContent);
}
function product(){
 frame('若维便携蓝牙自拍杆').classList.add('hardware');
 const controls=element('div','',screen,'actions');
 const folded=button(controls,'收纳',()=>shape(0),false,'product-folded');
 const open=button(controls,'展开',()=>shape(1),false,'product-open');
 const spec=element('div','',screen,'feature-detail');
 spec.setAttribute('aria-live','polite');
 const details=element('div','',screen,'actions product-features');
 const sections=[
  ['伸缩杆','镜头够到桌沿','改变手机与前景的距离，找一找杯口和人物刚好对齐的角度。','试拍错位照','pole'],
  ['三脚支架','把机位留在桌边','展开支脚后腾出双手，选定拍盘子或拍表情的角度。','体验桌边机位','feet'],
  ['蓝牙遥控','拍照的人也进来','手机架好后，拍摄者走进画面，再用遥控触发快门。','试拍全员合照','remote']
 ];
 const tabs=sections.map(([label],i)=>button(details,label,()=>feature(i)));
 function state(index, selected){
  folded.setAttribute('aria-pressed',index===0);
  open.setAttribute('aria-pressed',index===1);
  tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',i===selected));
 }
 function shape(index){
  state(index,-1);drawHardware(index);spec.replaceChildren();
  element('h2',index?'架起来拍':'收起来带走',spec);
  element('p',index?'伸缩取景、三脚支撑和遥控拍摄，适合朋友聚会。':'收起杆身和支脚，下一次出门带上它。',spec);
 }
 function feature(i){
  const [,title,copy,cta,key]=sections[i];
  state(-1,i);drawHardware(1,key);spec.replaceChildren();
  element('h2',title,spec);element('p',copy,spec);
  button(spec,cta+' →',()=>render(i+2,true));
 }
 shape(1);
 element('p','概念设计。尺寸、续航、兼容性及性能待实物验证。',screen,'muted');
 const hasShot=shots.some(Boolean);
 nav(hasShot?5:1,hasShot?7:1,hasShot?'查看我的照片卡 →':'去拍一张 →');
}
function ending(){
 if(!shots.some(Boolean)){
  element('p','照片卡还空着。先到拍摄桌留下你的第一张。',screen);
  nav(6,1,'去拍一张 →');return;
 }
 const chosen=shots[selected]||shots.find(Boolean);
 frame(chosen.label);
 context.drawImage(chosen.canvas,0,0);
 element('p',caption.trim()||'下次聚会，再拍一张。',screen,'product-label');
 const actions=element('div','',screen,'actions');
 button(actions,'下载照片卡',()=>download(chosen),true,'save');
 button(actions,'再拍一张',()=>render(1));
 button(actions,'查看产品设计',()=>render(6));
 feedback=element('p','',screen,'feedback');feedback.setAttribute('role','status');
}
function download(chosen){
 const card=document.createElement('canvas');card.width=980;card.height=768;
 const ink=card.getContext('2d');ink.fillStyle='#fcf1dc';ink.fillRect(0,0,980,768);
 ink.drawImage(chosen.canvas,40,32);
 ink.fillStyle='#142e2a';ink.font='32px SimSun, serif';
 ink.fillText(caption.trim()||'下次聚会，再拍一张。',40,683,900);
 ink.font='18px sans-serif';ink.fillText('RUVEO 若维  /  同框计划',40,727);
 try{
  const url=card.toDataURL('image/png');
  let preview=document.getElementById('export-preview');
  if(!preview){preview=element('img','',screen,'export-preview');preview.id='export-preview';preview.alt='可长按保存的同框纪念卡';}
  preview.src=url;
  const link=document.createElement('a');link.href=url;link.download='若维-同框照片卡.png';link.click();
  feedback.textContent='照片卡已生成。也可以长按下方图片保存。';
  preview.scrollIntoView({behavior:motion.matches?'auto':'smooth',block:'nearest'});
 }catch{feedback.textContent='当前浏览器没有完成下载，请尝试使用系统浏览器。';}
}
Promise.all(['cup','yard','party','product'].map(image)).then(([cup,yard,party,product])=>{
 assets={cup,yard,party,product};render(0);
}).catch(error=>{screen.textContent='画面加载失败：'+error.message+'。请保留完整项目文件夹。';});
