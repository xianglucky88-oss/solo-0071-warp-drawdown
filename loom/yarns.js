export function yarnColors(sequence,count,colors){
  if(!Array.isArray(sequence)||!sequence.length||sequence.length>count||sequence.some(n=>!Number.isInteger(n)||n<0||n>=colors.length))
    throw Error('纱色序列需使用调色板编号，且长度不可超过相应纱线数。');
  return [...sequence];
}
export function yarnAt(sequence,index){return sequence[index%sequence.length];}
