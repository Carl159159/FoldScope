import {Link} from 'react-router-dom';
import {Atom} from 'lucide-react';
import {MolecularPortrait} from './ProteinCard';
import {builtins} from '../lib/api';

type Entry={id:string;title:string;cover?:string;coverKind?:string};
export default function StructureEntry({id,title,cover,coverKind}:Entry){
  const modeled=coverKind==='structure'||builtins.includes(id);
  return <Link className="structure-entry" to={'/explore?id='+encodeURIComponent(id)}
    aria-label={'在完整实验室中探索 '+title+' 的三维结构'}>
    {cover||modeled?
      <MolecularPortrait key={id} id={id} title={title} modeled={modeled} cover={cover} large/>:
      <span className="atlas-no-preview"><Atom size={62} strokeWidth={.8}/>暂无本地结构预览</span>}
    <span className="structure-entry-top">{id}</span>
    <span className="structure-entry-bottom">
      <strong>{modeled?'进入三维实验室':'尝试在线载入结构'}</strong>
    </span>
  </Link>;
}
