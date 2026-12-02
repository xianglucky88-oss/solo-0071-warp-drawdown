export function runs(values,wanted){
  const spans=[];
  let start=-1;
  for(let i=0;i<=values.length;i++){
    if(i<values.length&&values[i]===wanted){if(start<0)start=i;}
    else if(start>=0){spans.push({start,length:i-start});start=-1;}
  }
  return spans;
}
