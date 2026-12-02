import assert from 'node:assert/strict';
import {compose} from '../loom/compose.js';
import {inspect} from '../loom/inspect.js';
import {demo} from '../loom/demo.js';
import {exportDraft} from '../loom/export-draft.js';
import {renderSvg} from '../loom/export-svg.js';
const settings={across:2,down:2,limit:3,back:false};
const scenarios={
  draft(){const result=compose(demo,settings);assert.equal(result.usage.reduce((s,r)=>s+r.ends,0),12);assert.throws(()=>compose({...demo,picks:[[1,1]]},settings));},
  interlace(){const result=compose(demo,settings);assert.equal(inspect(result,0,0).warp,true);assert.equal(inspect(result,2,0).warp,false);assert.equal(inspect(result,0,0).color,demo.colors[0]);},
  floats(){const input={...demo,ends:[1,2],picks:[[1],[1]],warp:[0],weft:[1]};const result=compose(input,settings);assert(result.floats.some(f=>f.axis==='warp'&&f.length===4));assert(!compose(input,{...settings,limit:4}).floats.length);},
  reverse(){const front=compose(demo,settings),back=compose(demo,{...settings,back:true});const n=demo.ends.length-1;assert.equal(back.grid[0][0].warp,!front.grid[0][n].warp);assert.equal(inspect(back,0,0).shaft,front.draft.ends[n]);},
  export(){const result=compose(demo,{...settings,limit:1});assert.deepEqual(compose(JSON.parse(exportDraft(result)),result.view).grid,result.grid);assert(renderSvg(result,true).includes('#ff6d42'));assert(!renderSvg(result,false).includes('#ff6d42'));},
};
const keys=process.argv[2]?[process.argv[2]]:Object.keys(scenarios);
for(const key of keys){
  if(!Object.hasOwn(scenarios,key))throw Error(`未知的操作检查 ${key}`);
  scenarios[key]();
  console.log(`${key} 通过`);
}
