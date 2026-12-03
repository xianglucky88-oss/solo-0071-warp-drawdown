import {liftGrid,gridToPicks} from './lift-grid.js';
import {parseEdits} from './edits.js';
import {cyclicFloats} from './cyclic-floats.js';

function editKey(e){return `${e.pick}:${e.end}`;}

// 以共同底稿为基准，叠合甲、乙两份提综修改，输出可逐项处置的合版会话。
// 冲突分两类：
//   cell  —— 同一格两人改成不同值，可交回甲稿/乙稿/底稿；
//   float —— 各自合规的修改叠合后在完整组织循环上产生超限浮纱，
//            处置方式为撤回一项或多项参与修改（含“全部撤回、回到底稿”）。
// 每次处置后在完整循环上重新扫描，不能按纬行简单拼接。
export function mergeLifts(draft,aRaw,bRaw,limit){
  if(!Number.isInteger(limit)||limit<1)throw Error('浮长上限须为正整数。');
  const baseGrid=liftGrid(draft);
  const aAll=parseEdits(aRaw,'甲',baseGrid);
  const bAll=parseEdits(bRaw,'乙',baseGrid);
  // 两人同格都提交时进入格冲突（二值网格下冲突双方必有一方与底稿同值，
  // 但那仍是该师傅对该格的显式立场，不能当无操作删掉）。
  // 仅当某格只有一人提交、且其值与底稿相同时，才判为无操作、不参与合版。
  const keyOf=e=>`${e.pick}:${e.end}`;
  const aKeys=new Set(aAll.map(keyOf)),bKeys=new Set(bAll.map(keyOf));
  const isNoop=e=>e.noop&&!(e.side==='甲'?bKeys:aKeys).has(keyOf(e));
  const a=aAll.filter(e=>!isNoop(e)),b=bAll.filter(e=>!isNoop(e));
  const noops=[...aAll.filter(isNoop),...bAll.filter(isNoop)];
  const byKey=new Map();
  for(const e of[...a,...b]){
    const list=byKey.get(editKey(e))||[];
    list.push(e);byKey.set(editKey(e),list);
  }
  const cellConflicts=[];
  for(const[key,list]of byKey){
    if(list.length===2&&list[0].value!==list[1].value){
      const [pick,end]=key.split(':').map(Number);
      cellConflicts.push({
        id:`C${cellConflicts.length+1}`,kind:'cell',pick,end,base:list[0].base,
        edits:list.map(e=>e.id),
        a:list.find(e=>e.side==='甲').id,
        b:list.find(e=>e.side==='乙').id,
        resolved:null,
      });
    }
  }
  cellConflicts.sort((p,q)=>p.pick-q.pick||p.end-q.end);
  cellConflicts.forEach((c,i)=>c.id=`C${i+1}`);
  const session={
    draft,limit,baseGrid,
    edits:[...a,...b],
    noops:noops.map(e=>e.id),
    cellConflicts,
    withdrawn:new Set(),
    floatConflicts:[],
    history:[],
  };
  refreshFloats(session);
  return session;
}

// 当前仍然生效的修改：未被撤回、且所属格冲突已有处置（或根本无格冲突）。
export function activeEdits(session){
  const noopSet=new Set(session.noops);
  const decidedCells=new Set(session.cellConflicts.filter(c=>c.resolved).map(c=>`${c.pick}:${c.end}`));
  return session.edits.filter(e=>{
    if(noopSet.has(e.id)||session.withdrawn.has(e.id))return false;
    const key=editKey(e);
    const conflict=session.cellConflicts.find(c=>c.pick===e.pick&&c.end===e.end);
    if(conflict&&!decidedCells.has(key))return false;
    if(conflict){
      const winner=conflict.resolved.edit;
      return winner===e.id; // 底稿或落败方的修改在此都不生效
    }
    return true;
  });
}

// 按当前生效修改在底稿网格上叠合，得到最终提综网格。
export function currentGrid(session){
  const grid=session.baseGrid.map(row=>[...row]);
  for(const e of activeEdits(session))grid[e.pick-1][e.end-1]=e.value===1;
  return grid;
}

export function currentPicks(session){
  return gridToPicks(currentGrid(session),session.draft);
}

// 浮纱冲突的稳定身份：同一条纱线上的超限段视为同一冲突，
// 这样重新扫描后即使序号或起点变化，处置状态也不会错配到别的冲突上。
function floatKey(v){return `${v.axis}:${v.axis==='warp'?v.end:v.pick}`;}

// 重新在完整组织循环上扫描超限浮纱，并为每处浮纱生成可处置的 float 冲突。
export function refreshFloats(session){
  const grid=currentGrid(session);
  const violations=cyclicFloats(grid,session.limit);
  const active=new Set(activeEdits(session).map(e=>e.id));
  const existing=new Map(session.floatConflicts.map(c=>[c.key,c]));
  session.floatConflicts=violations.map((v,i)=>{
    const contributors=contributingEdits(session,v).filter(id=>active.has(id));
    const key=floatKey(v);
    const prev=existing.get(key);
    return {
      id:`F${i+1}`,key,kind:'float',
      axis:v.axis,end:v.end,pick:v.pick,length:v.length,max:v.max,
      contributors,
      options:floatOptions(session,contributors,v),
      resolvable:contributors.length>0,
      resolved:prev?prev.resolved:null,
    };
  });
  return session.floatConflicts;
}

// 找出参与某段超限浮纱的修改：其格位于该浮段内、且取值在维持该浮段方向上。
function contributingEdits(session,v){
  const wanted=v.axis==='warp'; // 经向浮段是连续提起(true)，纬向浮段是连续不提(false)
  const grid=session.baseGrid;
  const cells=[];
  if(v.axis==='warp'){
    for(let k=0;k<v.length;k++)cells.push({pick:((v.pick-1+k)%grid.length)+1,end:v.end});
  }else{
    for(let k=0;k<v.length;k++)cells.push({pick:v.pick,end:((v.end-1+k)%grid[0].length)+1});
  }
  const ids=new Set();
  for(const e of activeEdits(session)){
    if(cells.some(c=>c.pick===e.pick&&c.end===e.end)&&e.value===(wanted?1:0))ids.add(e.id);
  }
  return [...ids];
}

// 为一处 float 冲突枚举处置选项：撤回单个修改、或撤回全部回到底稿；
// 仅保留撤完后该浮纱确实消失的选项，并标注撤改后该方向的最大浮长。
function floatOptions(session,contributors,v){
  const options=[];
  for(const id of contributors){
    const probe=new Set(session.withdrawn);probe.add(id);
    if(!violationRemains(session,probe,v))
      options.push({label:`撤回 ${id}`,withdraw:[id],maxRun:maxRunAfter(session,probe,v.axis)});
  }
  const all=new Set(session.withdrawn);
  contributors.forEach(id=>all.add(id));
  if(!violationRemains(session,all,v))
    options.push({label:'全部撤回，回到底稿',withdraw:[...contributors],maxRun:maxRunAfter(session,all,v.axis)});
  const seen=new Set();
  return options.filter(o=>{const key=o.withdraw.join('|');if(seen.has(key))return false;seen.add(key);return true;});
}

function buildGridWith(session,extraWithdrawn){
  const noopSet=new Set(session.noops);
  const grid=session.baseGrid.map(row=>[...row]);
  for(const e of session.edits){
    if(noopSet.has(e.id)||session.withdrawn.has(e.id)||extraWithdrawn.has(e.id))continue;
    const conflict=session.cellConflicts.find(c=>c.pick===e.pick&&c.end===e.end);
    if(conflict){if(conflict.resolved&&conflict.resolved.edit===e.id)grid[e.pick-1][e.end-1]=e.value===1;continue;}
    grid[e.pick-1][e.end-1]=e.value===1;
  }
  return grid;
}

function violationRemains(session,extraWithdrawn,v){
  const grid=buildGridWith(session,extraWithdrawn);
  // 撤回会让浮段缩短、起点位移，因此按所在纱线判断是否仍有超限段：
  // 经向浮段固定在一条经线上（同 end），纬向浮段固定在一条纬线上（同 pick）。
  return cyclicFloats(grid,session.limit)
    .some(f=>f.axis===v.axis&&(v.axis==='warp'?f.end===v.end:f.pick===v.pick));
}

function maxRunAfter(session,extraWithdrawn,axis){
  const grid=buildGridWith(session,extraWithdrawn);
  const violations=cyclicFloats(grid,session.limit).filter(f=>f.axis===axis);
  return violations.length?Math.max(...violations.map(f=>f.length)):session.limit;
}

// 格冲突处置：choice = 'a' | 'b' | 'base'。
export function resolveCell(session,conflictId,choice){
  const c=session.cellConflicts.find(x=>x.id===conflictId);
  if(!c)throw Error(`未知格冲突 ${conflictId}。`);
  let edit=null,label='';
  if(choice==='a'){edit=c.a;label=`保留甲稿 ${c.a}`;}
  else if(choice==='b'){edit=c.b;label=`保留乙稿 ${c.b}`;}
  else if(choice==='base'){edit=null;label='回到底稿';}
  else throw Error('格冲突处置须为 a、b 或 base。');
  // 落败或被退回底稿的修改连带撤回，且在后续重新扫描中不再出现。
  for(const id of c.edits)if(id!==edit)session.withdrawn.add(id);
  c.resolved={choice,edit,label};
  session.history.push({conflict:c.id,action:label,withdrawn:c.edits.filter(id=>id!==edit)});
  refreshFloats(session);
  return c;
}

// 浮纱冲突处置：optionIndex 取 refreshFloats 后该冲突 options 的下标。
export function resolveFloat(session,conflictId,optionIndex){
  refreshFloats(session);
  const c=session.floatConflicts.find(x=>x.id===conflictId);
  if(!c)throw Error(`未知浮纱冲突 ${conflictId}。`);
  if(!c.resolvable)throw Error('该浮纱源于底稿本身，无法靠撤回修改消除。');
  const opt=c.options[optionIndex];
  if(!opt)throw Error(`冲突 ${conflictId} 没有第 ${optionIndex} 个处置选项。`);
  opt.withdraw.forEach(id=>session.withdrawn.add(id));
  c.resolved={optionIndex,label:opt.label,withdraw:opt.withdraw};
  session.history.push({conflict:c.id,action:opt.label,withdrawn:opt.withdraw});
  refreshFloats(session);
  return c;
}

export function pendingConflicts(session){
  return [
    ...session.cellConflicts.filter(c=>!c.resolved),
    ...session.floatConflicts.filter(c=>!c.resolved),
  ];
}

// 逐项回查：每个被改动过的格给出底稿值、甲改、乙改、最终值与决策来源。
export function audit(session){
  const rows=[];
  const noopSet=new Set(session.noops);
  const keys=[...new Set(session.edits.filter(e=>!noopSet.has(e.id)).map(editKey))].sort();
  for(const key of keys){
    const[pick,end]=key.split(':').map(Number);
    const list=session.edits.filter(e=>!noopSet.has(e.id)&&e.pick===pick&&e.end===end);
    const aEdit=list.find(e=>e.side==='甲');
    const bEdit=list.find(e=>e.side==='乙');
    const cell=session.cellConflicts.find(c=>c.pick===pick&&c.end===end);
    let basis;
    if(cell?.resolved)basis=`格冲突 ${cell.id}：${cell.resolved.label}`;
    else{
      const kept=list.find(e=>!session.withdrawn.has(e.id));
      basis=kept?`采用 ${kept.side}稿 ${kept.id}`:'底稿（修改已撤回）';
    }
    rows.push({
      pick,end,
      base:session.baseGrid[pick-1][end-1]?1:0,
      甲:aEdit?aEdit.value:null,
      乙:bEdit?bEdit.value:null,
      final:currentGrid(session)[pick-1][end-1]?1:0,
      withdrawn:list.filter(e=>session.withdrawn.has(e.id)).map(e=>e.id),
      basis,
    });
  }
  return rows;
}

// 导出可被既有 parseDraft 读回的完整织稿（提综替换为最终决策）。
export function mergedDraft(session){
  return {...session.draft,picks:currentPicks(session)};
}
