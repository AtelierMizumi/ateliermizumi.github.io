// Godot reference viewport: 1920x1080 base, stretch canvas_items + aspect expand, character container anchored left.
export const GODOT_FOV_Y = 0.8819848354896674;           // glTF camera yfov (rad); Camera3D keeps height
export const GODOT_CAMERA_Z = 0.7098209857940674;

export function godotFrame(winW, winH) {
  const w = winW / winH > 16 / 9 ? Math.round(winH * 16 / 9) : winW;
  return { x: 0, y: 0, w, h: winH, fovY: GODOT_FOV_Y };
}
