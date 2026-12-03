// 在循环组织上统计取值等于 wanted 的连续段，首尾相接跨循环边界合并。
// 返回 {start,length}，start 为环上起点下标，length 为格数；全环同值时只返回一段整环。
export function cyclicRuns(values,wanted){
  const n=values.length;
  if(!n)return [];
  if(values.every(v=>v===wanted))return [{start:0,length:n}];
  const spans=[];
  let i=0;
  while(i<n){
    if(values[i]!==wanted){i++;continue;}
    const start=i;
    while(i<n&&values[i]===wanted)i++;
    spans.push({start,length:i-start});
  }
  if(spans.length>1&&values[0]===wanted&&values[n-1]===wanted){
    const head=spans.shift(),tail=spans.pop();
    const merged={start:tail.start,length:tail.length+head.length};
    spans.unshift(merged);
  }
  return spans;
}
