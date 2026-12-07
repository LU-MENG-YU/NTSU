export const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
export const fmt=(seconds)=>{let s=Math.max(0,Math.floor(seconds)),h=Math.floor(s/3600),m=Math.floor(s%3600/60);return (h?String(h).padStart(2,'0')+':':'')+String(m).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
export const defaults={countdown:'倒數計時',stopwatch:'正計時',repeat:'循環',wait:'等待確認',cue:'聲音提示'};
export function block(type='countdown',name=defaults[type],duration=10){return {id:uid(),type,name,duration,role:'normal',start:'auto',end:'none',count:3,bpm:0,accent:4,manual:false,reps:2,before:[],children:[],between:[],sound:'start',times:1}}
const rest=(name,duration,role)=>({...block('countdown',name,duration),role});
export function example(){return {id:uid(),name:'EIMD',profile:'inherit',blocks:[{...block('repeat','組別'),reps:5,before:[rest('準備',10,'prep')],children:[{...block('repeat','動作'),reps:20,children:[rest('離心收縮',10,'work')]}],between:[rest('組間休息',120,'rest')]}]}}
export function compile(p){const steps=[];let total=0,unknown=false;
 function visit(list,path=[],depth=0){if(!Array.isArray(list)||depth>24)throw Error('流程層級過深或格式錯誤');for(const b of list){if(!b||!Object.hasOwn(defaults,b.type))throw Error('無效積木');if(b.type==='repeat'){let n=Number(b.reps);if(!Number.isInteger(n)||n<1||n>1000||!b.children?.length)throw Error('循環須包含積木，次數 1–1000');visit(b.before||[],path,depth+1);for(let i=1;i<=n;i++){let next=[...path,{name:b.name,current:i,total:n}];visit(b.children,next,depth+1);if(i<n)visit(b.between||[],next,depth+1)}}else{if(steps.length>=10000)throw Error('超過 10,000 個階段');let d=b.type==='countdown'?Number(b.duration):b.type==='cue'?Math.max(0.8,Number(b.times)||1):0;if(b.type==='countdown'&&(!Number.isFinite(d)||d<=0||d>86400))throw Error('倒數時間須為 0–86400 秒（不含 0）');if(b.type==='stopwatch'||b.type==='wait'||b.manual)unknown=true;total+=d;steps.push({...b,duration:d,path})}}}
 visit(p.blocks);if(!steps.length)throw Error('請加入積木');return {steps,total,unknown}}
export class ProtocolEngine {
 constructor(compiled,now=()=>performance.now(),emit=()=>{}){this.steps=compiled.steps;this.now=now;this.emit=emit;this.state='idle';this.index=0;this.elapsed=0;this.duration=0;this.anchor=0;this.speed=1;this.lastAction={};this.manualGate=false}
 get step(){return this.steps[this.index]}
 get active(){return ['running','paused','waiting'].includes(this.state)}
 get elapsedNow(){return this.elapsed+(this.state==='running'?(this.now()-this.anchor)*this.speed/1000:0)}
 get remaining(){return Math.max(0,this.duration-this.elapsedNow)}
 start(speed=1){if(this.state!=='idle')return false;this.speed=speed;this.enter(0,this.now());return true}
 enter(i,at=this.now(),paused=false,previous=null){this.emit('cancel');if(previous)this.emit('end',previous);if(i>=this.steps.length){this.index=this.steps.length-1;this.state='completed';this.elapsed=this.duration;this.emit('complete');return}this.index=Math.max(0,i);this.elapsed=0;this.anchor=at;this.duration=this.step.duration;this.manualGate=false;this.state=paused?'paused':this.step.type==='wait'?'waiting':'running';if(!paused)this.emit('enter',this.step)}
 tick(){let loops=0;while(this.state==='running'&&['countdown','cue'].includes(this.step.type)&&this.elapsedNow>=this.duration&&loops++<10000){const boundary=this.anchor+(this.duration-this.elapsed)*1000/this.speed;if(this.step.manual){this.elapsed=this.duration;this.manualGate=true;this.state='waiting';this.emit('cancel');this.emit('end',this.step);break}this.enter(this.index+1,boundary,false,this.step)}}
 action(a,value){if(!this.active)return false;const n=this.now();if(a!=='pause'&&a!=='stop'&&n-(this.lastAction[a]??-Infinity)<250)return false;const running=this.state==='running',paused=this.state==='paused';switch(a){case 'pause':if(!running)return false;this.elapsed=this.elapsedNow;this.state='paused';this.emit('cancel');break;case 'resume':if(!paused)return false;this.anchor=n;this.state=this.step.type==='wait'?'waiting':'running';this.emit('resume',this.step);break;case 'confirm':if(this.state!=='waiting'&&!(running&&this.step.type==='stopwatch'))return false;this.enter(this.index+1,n,false,running?this.step:null);break;case 'next':this.enter(this.index+1,n,paused);break;case 'prev':if(!this.index)return false;this.enter(this.index-1,n,paused);break;case 'redo':this.enter(this.index,n,paused);break;case 'adjust':if((!running&&!paused)||this.step.type!=='countdown')return false;this.duration=Math.max(this.elapsedNow,this.duration+value);this.emit('reschedule');break;case 'stop':this.state='stopped';this.emit('cancel');break;default:return false}this.lastAction[a]=n;return true}
 get totalRemaining(){return (this.step.type==='countdown'||this.step.type==='cue'?this.remaining:0)+this.steps.slice(this.index+1).reduce((s,x)=>s+x.duration,0)}
}
export class QuickTimer{
 constructor(id,seconds,now=()=>performance.now()){this.id=id;this.name='';this.seconds=seconds;this.now=now;this.anchor=now();this.elapsed=0;this.state='running';this.profile='inherit';this.lastAction=-Infinity}
 get elapsedNow(){return this.elapsed+(this.state==='paused'?0:(this.now()-this.anchor)/1000)}
 get remaining(){return this.seconds===null?this.elapsedNow:this.seconds-this.elapsedNow}
 tick(){if(this.state==='running'&&this.seconds!==null&&this.remaining<=0){this.state='expired';return true}return false}
 toggle(){if(this.now()-this.lastAction<250||this.state==='expired')return;this.lastAction=this.now();if(this.state==='running'){this.elapsed=this.elapsedNow;this.state='paused'}else{this.anchor=this.now();this.state='running'}}
 adjust(s){if(this.seconds!==null&&this.state!=='expired')this.seconds=Math.max(this.elapsedNow,this.seconds+s)}
}
