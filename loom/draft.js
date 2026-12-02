import {palette} from './palette.js';
import {threading} from './threading.js';
import {liftplan} from './liftplan.js';
import {yarnColors} from './yarns.js';
export function parseDraft(raw){
  const shafts=raw?.shafts;
  if(!Number.isInteger(shafts)||shafts<2||shafts>12) throw Error('综框数量须在 2–12 片之间。');
  const colors=palette(raw.colors), ends=threading(raw.ends,shafts), picks=liftplan(raw.picks,shafts);
  return {shafts,colors,ends,picks,warp:yarnColors(raw.warp,ends.length,colors),weft:yarnColors(raw.weft,picks.length,colors)};
}
