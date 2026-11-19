/** Placeholder "frame at pause": a gray room drawn in code (the real source will be a snapshot of the page behind the menu, see Q8).
 *  Only its luma matters: the water stack posterizes it, so it only has to be readable, not pretty. */
export function drawPlaceholderRoom(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9a9a9a'); g.addColorStop(.62, '#7b7b7b'); g.addColorStop(.63, '#5d5d5d'); g.addColorStop(1, '#8c8c8c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#3c3c3c'; ctx.fillRect(w * .06, h * .14, w * .14, h * .5);                       // door
  ctx.fillStyle = '#e8e8e8'; ctx.fillRect(w * .58, h * .06, w * .3, h * .42);                        // window
  ctx.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) ctx.fillRect(w * (.6 + i * .075), 0, w * .03, h * .62);   // light pillars
  ctx.fillStyle = '#4a4a4a'; for (let i = 0; i < 5; i++) ctx.fillRect(w * (.585 + i * .07), h * .06, w * .008, h * .42);
  ctx.fillStyle = '#2e2e2e'; ctx.fillRect(w * .28, h * .5, w * .26, h * .05); ctx.fillRect(w * .3, h * .55, w * .02, h * .2); ctx.fillRect(w * .5, h * .55, w * .02, h * .2);   // desk
  ctx.fillStyle = '#555'; ctx.fillRect(w * .26, h * .2, w * .18, h * .03); ctx.fillRect(w * .26, h * .3, w * .18, h * .03);   // shelves
  ctx.fillStyle = '#c9c9c9'; ctx.fillRect(w * .1, h * .78, w * .5, h * .12);                         // bed edge
}
export function placeholderRoomCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 640; c.height = 360;
  drawPlaceholderRoom(c.getContext('2d')!, c.width, c.height); return c;
}
