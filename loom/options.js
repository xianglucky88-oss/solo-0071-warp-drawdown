export function options(raw){
  if(!raw || [raw.across,raw.down].some(n=>!Number.isInteger(n)||n<1||n>3)||
     !Number.isInteger(raw.limit)||raw.limit<1||raw.limit>144||typeof raw.back!=='boolean')throw Error('重复次数或浮长门槛无效。');
  return {...raw};
}
