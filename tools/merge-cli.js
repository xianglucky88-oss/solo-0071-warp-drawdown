#!/usr/bin/env node
// 提综合版命令行：
//   report  <底稿.json> <甲改.json> <乙改.json> <浮长上限>      列出格冲突与循环浮纱冲突及处置选项
//   resolve <底稿.json> <甲改.json> <乙改.json> <上限> <决策.json> [输出.json]
//          决策文件按冲突编号给出选择，处置后输出最终织稿与逐项回查表
//   audit  <底稿.json> <甲改.json> <乙改.json> <上限> <决策.json>
// 甲乙改稿纬序以明确 pick 编号提交，允许从非首纬开始，缺号纬视为未修改。
import {readFile,writeFile} from 'node:fs/promises';
import {mergeLifts,resolveCell,resolveFloat,refreshFloats,audit,mergedDraft,pendingConflicts} from '../loom/merge-lifts.js';

async function load(path){return JSON.parse(await readFile(path,'utf8'));}
function axisName(a){return a==='warp'?'经向':'纬向';}

async function buildSession(argv){
  const[basePath,aPath,bPath,limitText]=argv;
  const limit=Number(limitText);
  const[base,a,b]=await Promise.all([load(basePath),load(aPath),load(bPath)]);
  return mergeLifts(base,a,b,limit);
}

function printReport(session){
  console.log(`底稿 ${session.baseGrid.length} 纬 × ${session.baseGrid[0].length} 经，浮长上限 ${session.limit}。`);
  if(session.noops.length)console.log(`无操作提交（与底稿同值且单人提交）：${session.noops.join('、')}`);
  for(const c of session.cellConflicts){
    console.log(`\n[${c.id}] 格冲突：第 ${c.pick} 纬第 ${c.end} 经，底稿=${c.base}`);
    console.log(`  甲稿 ${c.a} 与乙稿 ${c.b} 改成不同值。选项：a=交回甲稿，b=交回乙稿，base=保留底稿`);
  }
  refreshFloats(session);
  for(const f of session.floatConflicts){
    console.log(`\n[${f.id}] 浮纱冲突：${axisName(f.axis)}浮长 ${f.length} 格（上限 ${f.max}），起于第 ${f.pick} 纬第 ${f.end} 经`);
    if(!f.resolvable){console.log('  源于底稿本身，无法靠撤回修改消除。');continue;}
    console.log(`  参与修改：${f.contributors.join('、')}`);
    f.options.forEach((o,i)=>console.log(`  ${i}: ${o.label}（处置后该方向最大浮长 ${o.maxRun}）`));
  }
  if(!pendingConflicts(session).length)console.log('\n无待处理冲突，两份改稿可直接合版。');
}

async function main(){
  const[command,...argv]=process.argv.slice(2);
  if(command==='report'){
    printReport(await buildSession(argv));
    return;
  }
  if(command==='resolve'||command==='audit'){
    const session=await buildSession(argv);
    const choices=await load(argv[4]);
    // 先处置格冲突，再循环处置浮纱冲突；每步都在完整组织循环上重新扫描。
    for(const[conflictId,choice]of Object.entries(choices.cells||{}))
      resolveCell(session,conflictId,choice);
    let guard=0;
    while(guard++<1000){
      const floats=refreshFloats(session).filter(f=>!f.resolved);
      if(!floats.length)break;
      for(const f of floats){
        const pick=(choices.floats||{})[f.id];
        if(pick===undefined)throw Error(`浮纱冲突 ${f.id} 未在决策文件中给出选项编号。`);
        resolveFloat(session,f.id,pick);
      }
    }
    const remaining=pendingConflicts(session);
    if(remaining.length)throw Error(`仍有未处置冲突：${remaining.map(c=>c.id).join('、')}`);
    const table=audit(session);
    console.log('逐项回查：');
    for(const r of table)
      console.log(`  第${r.pick}纬 第${r.end}经：底稿=${r.base} 甲=${r.甲??'—'} 乙=${r.乙??'—'} 最终=${r.final} ｜ ${r.basis}${r.withdrawn.length?`（撤回 ${r.withdrawn.join('、')}）`:''}`);
    if(command==='resolve'){
      const out=argv[5]||'merged.json';
      await writeFile(out,JSON.stringify(mergedDraft(session),null,2)+'\n');
      console.log(`\n最终织稿已写入 ${out}。`);
    }
    return;
  }
  throw Error('用法：merge-check.js report|resolve|audit ... 见文件头注释。');
}
main().catch(e=>{console.error(e.message);process.exit(1);});
