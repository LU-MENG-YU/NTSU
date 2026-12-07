const KEY='lab-timer-v1';
export function load(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return {}}}
export function save(data){try{localStorage.setItem(KEY,JSON.stringify(data));return true}catch{return false}}
let dbPromise;
function db(){return dbPromise??=new Promise((resolve,reject)=>{const r=indexedDB.open('lab-timer-audio',1);r.onupgradeneeded=()=>r.result.createObjectStore('sounds',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function tx(mode,fn){let d=await db();return new Promise((resolve,reject)=>{const t=d.transaction('sounds',mode),r=fn(t.objectStore('sounds'));t.oncomplete=()=>resolve(r.result);t.onerror=()=>reject(t.error)})}
export const sounds=()=>tx('readonly',s=>s.getAll());
export const putSound=x=>tx('readwrite',s=>s.put(x));
export const deleteSound=id=>tx('readwrite',s=>s.delete(id));
export function download(data,name){const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),5000)}
export const asData=blob=>new Promise((resolve,reject)=>{const f=new FileReader();f.onload=()=>resolve(f.result);f.onerror=reject;f.readAsDataURL(blob)});
