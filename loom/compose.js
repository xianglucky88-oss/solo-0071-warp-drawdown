import {parseDraft} from './draft.js';
import {options} from './options.js';
import {interlace} from './interlace.js';
import {repeatGrid} from './repeat.js';
import {warpFloats} from './warp-floats.js';
import {weftFloats} from './weft-floats.js';
import {shaftUsage} from './shaft-usage.js';
export function compose(raw,settings){
  const draft=parseDraft(raw), view=options(settings), lift=interlace(draft);
  const grid=repeatGrid(lift,view.across,view.down,view.back);
  return {draft,view,grid,usage:shaftUsage(draft),floats:[...warpFloats(grid,view.limit),...weftFloats(grid,view.limit)]};
}
