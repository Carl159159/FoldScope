import {lazy,Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter,Routes,Route} from 'react-router-dom';
import {SessionProvider} from './lib/session';
import Layout from './components/Layout';
import Home from './pages/Home';
import {Learn,News,ReadingDetail,NotFound} from './pages/Reading';
import {Proteins,ProteinDetail,PdbDetail} from './pages/Proteins';
import {Login,Account} from './pages/Account';
import {Settings,About} from './pages/Settings';
import './style.css';
import './site.css';
import './design.css';
import './refinement.css';
const Explorer=lazy(()=>import('./pages/Explorer'));
createRoot(document.getElementById('root')!).render(<BrowserRouter><SessionProvider><Suspense fallback={<div className="empty-box">正在打开探索空间…</div>}><Routes><Route element={<Layout/>}><Route index element={<Home/>}/><Route path="learn" element={<Learn/>}/><Route path="learn/:id" element={<ReadingDetail kind="learn"/>}/><Route path="proteins" element={<Proteins/>}/><Route path="proteins/:id" element={<ProteinDetail/>}/><Route path="pdb/:id" element={<PdbDetail/>}/><Route path="explore" element={<Explorer/>}/><Route path="news" element={<News/>}/><Route path="news/:id" element={<ReadingDetail kind="news"/>}/><Route path="login" element={<Login/>}/><Route path="account" element={<Account/>}/><Route path="settings" element={<Settings/>}/><Route path="about" element={<About/>}/><Route path="*" element={<NotFound/>}/></Route></Routes></Suspense></SessionProvider></BrowserRouter>);

import './lux.css';

import './pearl.css';
import './tide.css';
import './pearl-atlas.css';
import './pearl-reading.css';
import './pearl-lab.css';
import './silver.css';
import './nacre.css';
import './sequence-preview.css';
import './typography.css';
import './molecular-title.css';
