export type SceneRect = {x:number; y:number; width:number; height:number};
export type HotspotBox = SceneRect & {selected:boolean};

const gap = 6, margin = 8;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value,max));

/** Rectangles use center coordinates in stage pixels. A closest free position
 * must line up with the anchor, the stage boundary, or an obstacle edge. */
export function layoutHotspots(items: HotspotBox[], width:number, height:number, reserved: SceneRect[] = []) {
  const result: HotspotBox[] = [];
  const placed: SceneRect[] = [...reserved];
  const order = items.map((item,index) => ({item,index})).sort((a,b) => Number(b.item.selected)-Number(a.item.selected));
  for (const {item,index} of order) {
    const insetX = item.width / 2 + margin, insetY = item.height / 2 + margin;
    const x0 = clamp(item.x, insetX, width-insetX), y0 = clamp(item.y, insetY, height-insetY);
    const xs = [x0], ys = [y0];
    const bounds = placed.map(p => {
      const dx = (item.width + p.width)/2 + gap, dy = (item.height + p.height)/2 + gap;
      const left = p.x-dx, right = p.x+dx, top = p.y-dy, bottom = p.y+dy;
      if (left >= insetX) xs.push(left);
      if (right <= width-insetX) xs.push(right);
      if (top >= insetY) ys.push(top);
      if (bottom <= height-insetY) ys.push(bottom);
      return {left,right,top,bottom};
    });
    let best = {...item,x:x0,y:y0}, bestScore = Infinity;
    for (const x of xs) for (const y of ys) {
      let score = (x-item.x)**2 + (y-item.y)**2;
      if (score >= bestScore) continue;
      for (const b of bounds) {
        if (x > b.left && x < b.right && y > b.top && y < b.bottom) {
          // Minimize intersection if a severely zoomed stage cannot fit all labels.
          score += 1e6 * Math.min(x-b.left,b.right-x) * Math.min(y-b.top,b.bottom-y);
        }
      }
      if (score < bestScore) { bestScore=score; best={...item,x,y}; }
    }
    result[index]=best; placed.push(best);
  }
  return result;
}
