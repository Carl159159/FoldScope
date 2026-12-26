import {useEffect,useRef,useState,type KeyboardEvent} from 'react';
import {Link,NavLink,Outlet,useLocation} from 'react-router-dom';
import {Menu,Sun,Moon,Settings2 as Settings,X,ArrowUpRight,ChevronDown} from 'lucide-react';
import {useSession} from '../lib/session';
import {translator} from '../lib/i18n';
import Sea from './Sea'
import SiteMotion from './SiteMotion';


export default function Layout(){
 const [scrolled,setScrolled]=useState(false);
  const [open,setOpen]=useState(false),[accountOpen,setAccountOpen]=useState(false);
 const {user,prefs,logout,setPrefs}=useSession(),{pathname}=useLocation(),t=translator(prefs.language);
 useEffect(()=>{const check=()=>setScrolled(window.scrollY>38);check();window.addEventListener('scroll',check,{passive:true});return()=>window.removeEventListener('scroll',check)},[pathname]);
 const account=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const menu=useRef<HTMLButtonElement>(null),navigation=useRef<HTMLElement>(null);
 useEffect(()=>{
  if(!open)return;
  const first=navigation.current?.querySelector<HTMLElement>('a[aria-current="page"]')||navigation.current?.querySelector<HTMLElement>('a');
  first?.focus({preventScroll:true});
  const outside=(e:Event)=>{
   if(!navigation.current?.contains(e.target as Node)&&!menu.current?.contains(e.target as Node))setOpen(false);
  };
  const escape=(e:globalThis.KeyboardEvent)=>{
   if(e.key!=='Escape')return;
   e.preventDefault();setOpen(false);menu.current?.focus({preventScroll:true});
  };
  document.addEventListener('keydown',escape);
  document.addEventListener('pointerdown',outside);
  document.addEventListener('focusin',outside);
  return()=>{
   document.removeEventListener('keydown',escape);
   document.removeEventListener('pointerdown',outside);
   document.removeEventListener('focusin',outside);
  };
 },[open]);
 useEffect(()=>{setOpen(false);setAccountOpen(false);window.scrollTo({top:0,behavior:'instant'})},[pathname]);
 useEffect(()=>{
  const close=(e:PointerEvent)=>{if(!account.current?.contains(e.target as Node))setAccountOpen(false)};
  document.addEventListener('pointerdown',close);
  return()=>document.removeEventListener('pointerdown',close);
 },[]);
 function accountKeys(e:KeyboardEvent<HTMLDivElement>){
  if(e.key==='Escape'){setAccountOpen(false);trigger.current?.focus()}
  if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
  e.preventDefault();const backwards=e.key==='ArrowUp';setAccountOpen(true);
  setTimeout(()=>{
   const items=Array.from(account.current?.querySelectorAll<HTMLElement>('nav a,nav button')||[]);
   const index=items.indexOf(document.activeElement as HTMLElement);
   const next=index<0?(backwards?items.length-1:0):(index+(backwards?-1:1)+items.length)%items.length;
   items[next]?.focus();
  },0);
 }
 const links=[['/','home'],['/learn','learn'],['/proteins','proteins'],['/explore','explore'],['/news','news']] as const;
 return <Sea>
  <header className={'site-header pearl-head'+(pathname==='/'&&!scrolled?' over-tide':'')}>
   <Link className="site-logo" to="/" aria-label="FoldScope 首页"><img src="/silver.svg" alt="" width="38" height="38"/><strong>Fold<span>Scope</span></strong></Link>
   <nav ref={navigation} id="main-navigation" aria-label="主导航" className={open?'site-nav open':'site-nav'}>
    {links.map(([to,key])=><NavLink key={to} to={to} end={to==='/'} onClick={()=>setOpen(false)}>{t(key)}</NavLink>)}
   </nav>
   <div className="header-actions">
    <button type="button" className="silver-switch" aria-label={prefs.theme==='light'?'切换为深色':'切换为浅色'}
      title={prefs.theme==='light'?'切换为深色':'切换为浅色'}
      onClick={()=>setPrefs({...prefs,theme:prefs.theme==='light'?'dark':'light',
        background:prefs.theme==='light'&&prefs.background==='grid'?'glow':prefs.background})}>
      {prefs.theme==='light'?<Moon size={19}/>:<Sun size={20}/>}
    </button>
    <Link to="/settings" aria-label="设置"><Settings size={20}/></Link>
    {user?<div className="account-menu" ref={account}
     onMouseEnter={()=>setAccountOpen(true)}
     onMouseLeave={()=>{if(!account.current?.contains(document.activeElement))setAccountOpen(false)}}
     onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setAccountOpen(false)}}
     onKeyDown={accountKeys}>
     <button ref={trigger} className="account-trigger" aria-expanded={accountOpen} aria-controls="account-navigation" onClick={()=>setAccountOpen(!accountOpen)}>
      <span className="avatar">{user.name[0]}</span><span>{user.name}</span><ChevronDown size={14}/>
     </button>
     {accountOpen&&<nav id="account-navigation" className="account-dropdown" aria-label="用户菜单">
      <Link to="/account" onClick={()=>setAccountOpen(false)}>{t('profile')}</Link>
      <Link to="/account?tab=favorite" onClick={()=>setAccountOpen(false)}>{t('favorites')}</Link>
      <Link to="/settings" onClick={()=>setAccountOpen(false)}>{t('settings')}</Link>
      <button onClick={()=>{logout();setAccountOpen(false)}}>{t('logout')}</button>
     </nav>}
    </div>:<Link className="login-link" to="/login">{t('signin')}</Link>}
    <button ref={menu} aria-label={open?'收起导航':'展开导航'} aria-expanded={open} aria-controls="main-navigation" className="mobile-menu" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
   </div>
  </header>
  <SiteMotion/><Outlet/>
  <footer className="site-footer pearl-footer">
   <div><Link className="site-logo" to="/"><img src="/silver.svg" alt="" width="38" height="38"/><strong>Fold<span>Scope</span></strong></Link><p>蛋白质序列、结构与功能的交互图鉴。</p></div>
   <div><Link to="/learn">开始学习</Link><Link to="/about">关于我们</Link><Link to="/settings">设置</Link></div>
   <div>
    <a href="https://www.uniprot.org/" target="_blank" rel="noreferrer">UniProt <ArrowUpRight size={14}/></a>
    <a href="https://alphafold.ebi.ac.uk/" target="_blank" rel="noreferrer">AlphaFold DB <ArrowUpRight size={14}/></a>
    <a href="https://www.rcsb.org/" target="_blank" rel="noreferrer">RCSB PDB <ArrowUpRight size={14}/></a>
   </div>
   <span>© 2026 FoldScope · 生物信息学课程项目</span>
  </footer>
 </Sea>;
}
