import assert from 'node:assert/strict';
import {mergeLifts,resolveCell,resolveFloat,refreshFloats,activeEdits,audit,mergedDraft,currentGrid} from '../loom/merge-lifts.js';
import {cyclicRuns} from '../loom/cyclic-runs.js';
import {cyclicFloats} from '../loom/cyclic-floats.js';
import {parseEdits} from '../loom/edits.js';
import {liftGrid} from '../loom/lift-grid.js';

// 验收底稿：同一经线（第 1 经）原本只在首纬露出（提起），其余纬沉下。
// 4 纬 × 3 经，浮长上限 2。
const draft={
  shafts:3,ends:[1,2,3],
  picks:[[1],[2],[3],[2,3]],
  colors:['#163b47','#e8d4a6'],warp:[0,0,0],weft:[1,1,1,1],
};
const baseGrid=liftGrid(draft);

const scenarios={
  // 循环浮段识别：首尾相接的连续段必须合并，整环同值只报一段。
  cyclic(){
    assert.deepEqual(cyclicRuns([1,0,1,1],1).map(r=>r.length),[3]);
    assert.deepEqual(cyclicRuns([1,1,1,1],1),[{start:0,length:4}]);
    assert.deepEqual(cyclicRuns([0,1,0,0],1),[{start:1,length:1}]);
    // 底稿第 1 经为 [1,0,0,0]，无经浮超限；各纬最长连续不提为 2，上限 2 不报。
    assert.equal(cyclicFloats(baseGrid,2).length,0);
    assert(cyclicFloats(baseGrid,1).some(f=>f.axis==='warp'&&f.length===2));
    assert(cyclicFloats(baseGrid,1).some(f=>f.axis==='weft'&&f.length===2));
  },

  // 纬序以明确编号从非首纬开始提交：解析只认 pick 字段，不看数组位置。
  numbering(){
    const edits=parseEdits({edits:[{pick:4,end:1,value:1},{pick:2,end:1,value:1}]},'甲',baseGrid);
    assert.deepEqual(edits.map(e=>[e.pick,e.end]),[[4,1],[2,1]]);
    assert.throws(()=>parseEdits({edits:[{pick:5,end:1,value:1}]},'甲',baseGrid),/纬号越界/);
    assert.throws(()=>parseEdits({edits:[{pick:2,end:1,value:1},{pick:2,end:1,value:0}]},'甲',baseGrid),/重复修改/);
  },

  // 两处相隔的单纬修改各自合规：甲在第二纬加提，乙在末纬加提，上限 2 均不超限。
  alone(){
    const a={edits:[{pick:2,end:1,value:1}]};
    const b={edits:[{pick:4,end:1,value:1}]};
    const onlyA=mergeLifts(draft,a,{edits:[]},2);
    const onlyB=mergeLifts(draft,{edits:[]},b,2);
    assert.equal(onlyA.floatConflicts.length,0);
    assert.equal(onlyB.floatConflicts.length,0);
    // 合到一起：第 1 经变成 [1,1,0,1]，首尾相接跨循环末端形成长度 3 的经浮，超过上限 2。
    const together=mergeLifts(draft,a,b,2);
    assert.equal(together.cellConflicts.length,0);
    assert.equal(together.floatConflicts.length,1);
    const f=together.floatConflicts[0];
    assert.equal(f.axis,'warp');assert.equal(f.end,1);assert.equal(f.length,3);
    assert.deepEqual([...f.contributors].sort(),['乙-1','甲-1'].sort());
    // 不能只按纬行拼接：若逐行拼而不做整循环检查，会漏掉这条跨末端浮纱。
  },

  // 合版主流程：加入一处独立修改，处理冲突后它必须保留；处置选项要标明连带撤去的修改。
  merge(){
    // 独立修改 甲-2（第 4 纬第 3 经由提改不提），与第 1 经的浮纱无关。
    const a={author:'甲师傅',edits:[{pick:2,end:1,value:1},{pick:4,end:3,value:0}]};
    const b={author:'乙师傅',edits:[{pick:4,end:1,value:1}]};
    const session=mergeLifts(draft,a,b,2);
    const f=session.floatConflicts[0];
    // 独立修改 甲-2 不在任何冲突的撤回集合里。
    assert(f.options.every(o=>!o.withdraw.includes('甲-2')));
    assert(activeEdits(session).some(e=>e.id==='甲-2'));

    // 选择“撤回 乙-1”，只撤这一项，甲的第二纬修改与独立修改都留下。
    const idx=f.options.findIndex(o=>o.withdraw.length===1&&o.withdraw[0]==='乙-1');
    assert(idx>=0);
    resolveFloat(session,f.id,idx);
    assert.equal(refreshFloats(session).length,0);
    assert(session.withdrawn.has('乙-1'));
    assert(!session.withdrawn.has('甲-1'));
    assert(!session.withdrawn.has('甲-2'));
    const grid=currentGrid(session);
    assert.deepEqual(grid.map(r=>r[0]),[true,true,false,false]); // 第 1 经
    assert.equal(grid[3][2],false); // 独立修改保留：第 4 纬第 3 经改为不提
    // 导出的织稿可直接表达最终提综。
    assert.deepEqual(mergedDraft(session).picks,[[1],[1,2],[3],[2]]);

    // 逐项回查最终决策。
    const rows=audit(session);
    const k1=rows.find(r=>r.pick===2&&r.end===1);
    assert.deepEqual([k1.甲,k1.乙,k1.final,k1.basis[0]],[1,null,1,'采']);
    const k4=rows.find(r=>r.pick===4&&r.end===1);
    assert.equal(k4.final,0);assert(k4.basis.includes('撤回'));
    const ind=rows.find(r=>r.pick===4&&r.end===3);
    assert.equal(ind.final,0);assert(ind.basis.includes('甲-2'));
  },

  // 格冲突：同一格两人改成不同值即冲突；只有一人提交且与底稿同值才判无操作。
  cell(){
    const session=mergeLifts(draft,
      {edits:[{pick:2,end:1,value:1}]},
      {edits:[{pick:2,end:1,value:0}]},2); // 底稿该格为 0，乙显式维持底稿
    assert.equal(session.cellConflicts.length,1);
    assert.equal(session.noops.length,0); // 同格双提交，乙的立场进入冲突而非丢弃
    const c0=session.cellConflicts[0];
    assert.equal(c0.base,0);assert.equal(c0.pick,2);assert.equal(c0.end,1);

    // 单人独占且与底稿同值 → 无操作，不产生任何冲突。
    const solo=mergeLifts(draft,{edits:[]},{edits:[{pick:2,end:1,value:0}]},2);
    assert.equal(solo.cellConflicts.length,0);
    assert.equal(solo.noops.length,1);

    // 真冲突 + 一项独立修改：未决前涉事两改暂不叠入，独立修改照常生效。
    const s3=mergeLifts(draft,
      {edits:[{pick:3,end:1,value:1},{pick:2,end:2,value:0,id:'甲-x'}]},
      {edits:[{pick:2,end:2,value:1,id:'乙-y'}]},2);
    assert.equal(s3.cellConflicts.length,1);
    const c=s3.cellConflicts[0];
    assert.equal(c.pick,2);assert.equal(c.end,2);assert.equal(c.base,1);
    assert(activeEdits(s3).some(e=>e.id==='甲-1'));
    assert(!activeEdits(s3).some(e=>e.id==='甲-x'));
    assert(!activeEdits(s3).some(e=>e.id==='乙-y'));
    resolveCell(s3,c.id,'base'); // 回到底稿：甲乙两项都连带撤回
    assert(s3.withdrawn.has('甲-x')&&s3.withdrawn.has('乙-y'));
    assert.equal(currentGrid(s3)[1][1],true); // 底稿 (2,2)=1
    assert(audit(s3).find(r=>r.pick===2&&r.end===2).basis.includes('底稿'));
  },

  // 格冲突交回甲稿：落败的乙稿修改被撤，甲稿生效；若因此在完整循环上
  // 产生超限浮纱，必须重新扫描出来并可继续处置。
  cellKeepA(){
    const s=mergeLifts(draft,
      {edits:[{pick:2,end:2,value:0}]},
      {edits:[{pick:2,end:2,value:1}]},2);
    const c=s.cellConflicts[0];
    resolveCell(s,c.id,'a');
    assert.equal(currentGrid(s)[1][1],false);
    assert(s.withdrawn.has('乙-1'));
    const floats=refreshFloats(s);
    assert.equal(floats.length,1);
    assert.equal(floats[0].length,3);
    assert.deepEqual(floats[0].contributors,['甲-1']);
    resolveFloat(s,floats[0].id,0); // 撤回引入浮纱的甲稿修改
    assert.equal(refreshFloats(s).length,0);
    assert.equal(currentGrid(s)[1][1],true); // 回到底稿值
  },

  // 两条经线上各有一处独立超限浮纱：处置一处只撤回该处参与修改，
  // 另一处保持未决、且另一师傅的修改不被牵连；重扫后冲突身份不能错配。
  cascade(){
    const long={
      shafts:2,ends:[1,2],
      picks:[[1],[2],[1],[2],[1],[2],[1],[2]],
      colors:['#163b47','#e8d4a6'],warp:[0,0],weft:[1,1,1,1,1,1,1,1],
    };
    const s=mergeLifts(long,
      {edits:[{pick:8,end:1,value:1}]},
      {edits:[{pick:3,end:2,value:1}]},2);
    const fs=refreshFloats(s);
    assert.equal(fs.length,2);
    assert.deepEqual(fs.map(f=>f.end).sort(),[1,2]);
    const fA=fs.find(f=>f.end===1);
    resolveFloat(s,fA.id,0);
    const after=refreshFloats(s);
    assert.equal(after.length,1);
    assert.equal(after[0].end,2);
    assert.equal(after[0].resolved,null); // 身份稳定，未继承另一冲突的已决状态
    assert([...s.withdrawn].every(id=>!id.startsWith('乙'))); // 乙的修改不被牵连
    resolveFloat(s,after[0].id,0);
    assert.equal(refreshFloats(s).length,0);
    assert.deepEqual([...s.withdrawn].sort(),['乙-1','甲-1']);
  },
};

const keys=process.argv[2]?[process.argv[2]]:Object.keys(scenarios);
for(const key of keys){
  if(!Object.hasOwn(scenarios,key))throw Error(`未知的合版检查 ${key}`);
  scenarios[key]();
  console.log(`${key} 通过`);
}
