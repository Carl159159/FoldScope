import {useEffect,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {Heart,Bookmark} from 'lucide-react';
import {useSession} from '../lib/session';
import {api} from '../lib/api';

let cache:{user:number;items:any[]}|null=null;
let pending:{user:number;promise:Promise<any[]>}|null=null;
let generation=0;
function read(user:number){
 if(cache?.user===user)return Promise.resolve(cache.items);
 if(pending?.user===user)return pending.promise;
 const current=generation;
 const promise=api<any[]>('/me/items').then(items=>{
  if(current===generation)cache={user,items};
  return items;
 }).finally(()=>{if(pending?.promise===promise)pending=null});
 pending={user,promise};
 return promise;
}
export function invalidateSavedItems(){
 generation++;cache=null;pending=null;
 window.dispatchEvent(new Event('foldscope-items'));
}
export default function SavedAction({kind,id,title}:{kind:'favorite'|'bookmark';id:string;title:string}){
 const {user,setMessage}=useSession(),navigate=useNavigate();
 const [saved,setSaved]=useState(false),[busy,setBusy]=useState(false);
 useEffect(()=>{
  let active=true,latest=0;
  const load=()=>{
   const request=++latest;
   if(user)read(user.id).then(items=>{
    if(active&&request===latest)setSaved(items.some(i=>i.kind===kind&&i.id===id));
   }).catch(()=>{});
   else{cache=null;setSaved(false)}
  };
  load();window.addEventListener('foldscope-items',load);
  return()=>{active=false;window.removeEventListener('foldscope-items',load)};
 },[user?.id,id,kind]);
 async function toggle(){
  if(!user){navigate(`/login?next=${encodeURIComponent(location.pathname+location.search)}`);return}
  setBusy(true);
  try{
   await api(`/me/items/${kind}/${id}`,{method:saved?'DELETE':'PUT',body:saved?undefined:JSON.stringify({title})});
   setSaved(!saved);invalidateSavedItems();
   setMessage(saved?'已移除':kind==='favorite'?'已加入收藏':'已标记动态');
  }catch(e){setMessage(e instanceof Error?e.message:'暂未保存，请重试')}
  finally{setBusy(false)}
 }
 const Icon=kind==='favorite'?Heart:Bookmark;
 return <button type="button" className={`item-save ${saved?'is-saved':''}`} aria-label={`${saved?'取消':''}${kind==='favorite'?'收藏':'标记'}：${title}`} aria-pressed={saved} disabled={busy} onClick={toggle}><Icon size={18} fill={saved?'currentColor':'none'}/></button>;
}
