// 解析一位师傅的提综修改稿。纬序允许以明确编号从非首纬开始提交：
// 每条修改必须带 pick（纬号，从 1 开始）与 end（经号，从 1 开始），
// 不按数组位置推断纬行，缺号纬视为该纬未修改。
// value：1=要求提起（经浮点），0=要求不提（纬浮点）。
export function parseEdits(raw,side,grid){
  if(!raw||typeof raw!=='object')throw Error(`${side}改稿须为对象。`);
  const who=raw.author?String(raw.author):side;
  const list=raw.edits;
  if(!Array.isArray(list))throw Error(`${side}改稿缺少 edits 列表。`);
  const height=grid.length,width=grid[0].length;
  const seen=new Set();
  return list.map((item,index)=>{
    if(!item||typeof item!=='object')throw Error(`${side}改稿第 ${index+1} 条不是有效修改。`);
    const pick=item.pick,end=item.end;
    if(!Number.isInteger(pick)||pick<1||pick>height)throw Error(`${side}改稿第 ${index+1} 条纬号越界：须在 1–${height} 之间。`);
    if(!Number.isInteger(end)||end<1||end>width)throw Error(`${side}改稿第 ${index+1} 条经号越界：须在 1–${width} 之间。`);
    if(item.value!==0&&item.value!==1)throw Error(`${side}改稿第 ${index+1} 条取值须为 0 或 1。`);
    const key=`${pick}:${end}`;
    if(seen.has(key))throw Error(`${side}改稿在第 ${pick} 纬第 ${end} 经有重复修改。`);
    seen.add(key);
    const base=grid[pick-1][end-1]?1:0;
    return {
      id:item.id||`${side}-${index+1}`,
      side,who,pick,end,
      value:item.value,
      base,
      noop:item.value===base,
    };
  });
}
