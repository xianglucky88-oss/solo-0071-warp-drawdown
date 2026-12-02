import {inspect} from '../loom/inspect.js';
export function showDetail(node,result,x,y){
  const cell=inspect(result,x,y);
  if(cell)node.textContent=`第 ${x+1} 经 · 第 ${y+1} 纬 · ${cell.shaft} 号综框 · ${cell.warp?'经':'纬'}纱在上 · 提综 ${cell.lifts.join('、')||'无'}`;
}
