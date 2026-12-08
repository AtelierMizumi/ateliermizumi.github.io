/** Placeholder "frame at pause": crisp P3R Japanese classroom / hallway perspective geometry (spec §6).
 *  Only its luma matters: the water stack posterizes it into 5 architectural steps. */
export function drawPlaceholderRoom(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const vx = w * 0.28, vy = h * 0.43;
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#5a5a5a'); bg.addColorStop(0.45, '#868686'); bg.addColorStop(1, '#4c4c4c');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

  // sunlit ceiling + perspective beams
  ctx.fillStyle = '#929292';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w, h * 0.14); ctx.lineTo(vx, vy - h * 0.14); ctx.lineTo(0, h * 0.08); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#383838';
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const x0 = w * (0.28 + t * 0.72), y0 = 0;
    const x1 = vx + (x0 - vx) * 0.25, y1 = vy - h * 0.14;
    ctx.beginPath();
    ctx.moveTo(x0, y0); ctx.lineTo(x0 + w * 0.018, y0);
    ctx.lineTo(x1 + w * 0.005, y1); ctx.lineTo(x1, y1);
    ctx.closePath(); ctx.fill();
  }

  // right/back classroom window wall: bright exterior sky + dark crisp mullions
  ctx.fillStyle = '#f2f2f2';
  ctx.beginPath();
  ctx.moveTo(w * 0.46, h * 0.04); ctx.lineTo(w, h * 0.02);
  ctx.lineTo(w, h * 0.56); ctx.lineTo(w * 0.46, h * 0.48);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = '#505050';
  ctx.beginPath();
  ctx.moveTo(w * 0.46, h * 0.36); ctx.lineTo(w, h * 0.40);
  ctx.lineTo(w, h * 0.56); ctx.lineTo(w * 0.46, h * 0.48);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = '#242424';
  for (let i = 0; i <= 6; i++) {
    const u = 0.46 + i * 0.09;
    const pw = (i % 3 === 0) ? w * 0.018 : w * 0.007;
    ctx.fillRect(w * u, h * 0.02, pw, h * 0.54);
  }
  ctx.fillRect(w * 0.46, h * 0.21, w * 0.54, h * 0.012);
  ctx.fillRect(w * 0.46, h * 0.47, w * 0.54, h * 0.022);

  // left/back wall doorway & chalkboard trim
  ctx.fillStyle = '#2e2e2e';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.10); ctx.lineTo(vx, vy - h * 0.14);
  ctx.lineTo(vx, vy + h * 0.10); ctx.lineTo(0, h * 0.68);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6e6e6e';
  ctx.fillRect(w * 0.05, h * 0.22, w * 0.12, h * 0.36);

  // floor plane + sunlit floor shafts
  const fg = ctx.createLinearGradient(0, vy, 0, h);
  fg.addColorStop(0, '#5a5a5a'); fg.addColorStop(1, '#343434');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.68); ctx.lineTo(vx, vy + h * 0.10);
  ctx.lineTo(w, h * 0.56); ctx.lineTo(w, h); ctx.lineTo(0, h);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = 'rgba(245,245,245,0.45)';
  for (let i = 0; i < 4; i++) {
    const wx = w * (0.52 + i * 0.12);
    ctx.beginPath();
    ctx.moveTo(wx, h * 0.50); ctx.lineTo(wx + w * 0.07, h * 0.51);
    ctx.lineTo(wx - w * 0.08, h); ctx.lineTo(wx - w * 0.17, h);
    ctx.closePath(); ctx.fill();
  }

  // perspective classroom desks & chairs
  for (let row = 0; row < 4; row++) {
    const d = 0.22 + row * 0.22;
    const yBase = vy + h * (0.08 + d * 0.42);
    const dw = w * (0.045 + d * 0.055), dh = h * (0.022 + d * 0.032);
    for (let col = 0; col < 4; col++) {
      const xBase = w * (0.34 + col * (0.11 + d * 0.06));
      ctx.fillStyle = '#cfcfcf';
      ctx.fillRect(xBase, yBase, dw, dh * 0.38);
      ctx.fillStyle = '#1f1f1f';
      ctx.fillRect(xBase + dw * 0.08, yBase + dh * 0.38, dw * 0.08, dh * 1.15);
      ctx.fillRect(xBase + dw * 0.84, yBase + dh * 0.38, dw * 0.08, dh * 1.15);
      ctx.fillStyle = '#2a2a2a';
      ctx.fillRect(xBase + dw * 0.16, yBase + dh * 0.65, dw * 0.68, dh * 0.65);
    }
  }
}
export function placeholderRoomCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 1280; c.height = 720;
  drawPlaceholderRoom(c.getContext('2d')!, c.width, c.height); return c;
}
