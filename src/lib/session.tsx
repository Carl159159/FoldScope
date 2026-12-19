import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import {api} from './api';
export type Preferences={theme:string;accent:string;background:string;language:string;reduceMotion:boolean;compact:boolean};
type User={id:number;email:string;name:string;bio:string;preferences:Partial<Preferences>};
type Session={user:User|null;setUser:(u:User|null)=>void;message:string;setMessage:(s:string)=>void;prefs:Preferences;setPrefs:(p:Preferences)=>Promise<void>;login:(token:string,user:User)=>void;logout:()=>void};
const Context=createContext<Session>(null!);
const defaults:Preferences={theme:'dark',accent:'blue',background:'glow',language:'zh',reduceMotion:false,compact:false};
function readPrefs(){try{return {...defaults,...JSON.parse(localStorage.getItem('foldscope-prefs')||'{}')}}catch{return defaults}}
export function SessionProvider({children}:{children:ReactNode}){const [user,setUser]=useState<User|null>(null),[message,setMessage]=useState(''),[prefs,updatePrefs]=useState<Preferences>(readPrefs);
useEffect(()=>{if(localStorage.getItem('foldscope-token'))api<User>('/me').then(u=>{setUser(u);updatePrefs(p=>({...p,...u.preferences}))}).catch(()=>localStorage.removeItem('foldscope-token'))},[]);
useEffect(()=>{localStorage.setItem('foldscope-prefs',JSON.stringify(prefs));document.documentElement.dataset.theme=prefs.theme;document.querySelector('meta[name="theme-color"]')?.setAttribute('content',prefs.theme==='light'?'#ecf4f8':'#0a1c29');document.documentElement.dataset.accent=prefs.accent;document.documentElement.dataset.background=prefs.background;document.documentElement.dataset.motion=prefs.reduceMotion?'reduced':'normal';document.documentElement.dataset.compact=String(prefs.compact);document.documentElement.lang=prefs.language==='en'?'en':'zh-CN'},[prefs]);
useEffect(()=>{if(message){const t=setTimeout(()=>setMessage(''),4500);return()=>clearTimeout(t)}},[message]);
const login=(token:string,u:User)=>{localStorage.setItem('foldscope-token',token);setUser(u);if(Object.keys(u.preferences).length)updatePrefs(p=>({...p,...u.preferences}));else api('/me/preferences',{method:'PUT',body:JSON.stringify(prefs)}).catch(()=>setMessage('偏好已保存在本机，暂未同步'))};
async function setPrefs(p:Preferences){updatePrefs(p);if(user){try{await api('/me/preferences',{method:'PUT',body:JSON.stringify(p)});setMessage('偏好已同步')}catch{setMessage('偏好已保存到本机，暂未同步')}}}
return <Context.Provider value={{user,setUser,message,setMessage,prefs,setPrefs,login,logout:()=>{localStorage.removeItem('foldscope-token');setUser(null)}}}>{children}{message&&<div role="status" className="site-toast">{message}</div>}</Context.Provider>}
export const useSession=()=>useContext(Context);
