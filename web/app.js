import {demo} from '../loom/demo.js';
import {compose} from '../loom/compose.js';
import {renderSvg} from '../loom/export-svg.js';
import {exportDraft} from '../loom/export-draft.js';
import {fromForm,fillForm} from './form-data.js';
import {readView} from './view-controls.js';
import {showSwatches} from './swatches.js';
import {showShafts} from './shaft-table.js';
import {preview,previewPosition} from './preview.js';
import {showDetail} from './detail.js';
import {download} from './download.js';
import {importDraft} from './import.js';
const $=id=>document.getElementById(id);
let result,load=0,draftDirty=false;
function render(){
  $('svg').disabled=$('json').disabled=true;
  try{
    result=compose(fromForm($('draft')),readView($('view')));preview($('preview'),result);
    showShafts($('usage'),result);showSwatches($('swatches'),result.draft.colors);
    $('status').textContent=`${result.grid[0].length} 经 × ${result.grid.length} 纬 · ${result.floats.length} 处超过浮长门槛`;
    $('cell').textContent='点击图样查看交织点';$('svg').disabled=$('json').disabled=false;
  }catch(e){$('status').textContent=e.message;}
}
$('draft').onsubmit=e=>{e.preventDefault();draftDirty=false;render();};
$('draft').oninput=()=>{draftDirty=true;$('svg').disabled=$('json').disabled=true;$('status').textContent='织稿已修改，请重新计算。';};
$('view').onchange=()=>{if(!draftDirty)render();};
$('preview').onclick=e=>{if(result){const {x,y}=previewPosition($('preview'),e,result);showDetail($('cell'),result,x,y);}};
$('svg').onclick=()=>download('drawdown.svg',renderSvg(result,$('markers').checked),'image/svg+xml');
$('json').onclick=()=>download('draft.json',exportDraft(result),'application/json');
$('upload').onchange=async e=>{const id=++load;try{const d=await importDraft(e.target.files[0]);if(id===load){draftDirty=false;fillForm($('draft'),d);render();}}catch(error){if(id===load)$('status').textContent=error.message;}};
$('demo').onclick=()=>{++load;draftDirty=false;fillForm($('draft'),demo);render();};
fillForm($('draft'),demo);render();
