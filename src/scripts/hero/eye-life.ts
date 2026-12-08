/**
 * Clean-room procedural eye blink (timed hold + double-blink roll)
 * and micro-saccade interpolation controller.
 */

export interface EyeLifeState {
  blinkClose: number;
  saccade: [number, number, number];
}

export interface EyeLifeController {
  step(dt: number, reducedMotion: boolean): EyeLifeState;
  reset(): void;
}

const BLINK_HOLD_S = 0.15;
const DOUBLE_BLINK_WAIT_S = 0.30;
const SACCADE_MAX_OFFSET = 0.025;
const SACCADE_STIFFNESS = 15.0;

export function createEyeLifeController(rng: () => number = Math.random): EyeLifeController {
  let blinkWait = 2.26;
  let blinkContinuous = 0;
  let blinkClose = 0;

  let saccadeWait = 2.30;
  const saccadePos: [number, number, number] = [0, 0, 0];
  const saccadeTarget: [number, number, number] = [0, 0, 0];

  const reset = () => {
    blinkWait = 2.26;
    blinkContinuous = 0;
    blinkClose = 0;
    saccadeWait = 2.30;
    saccadePos[0] = saccadePos[1] = saccadePos[2] = 0;
    saccadeTarget[0] = saccadeTarget[1] = saccadeTarget[2] = 0;
  };

  const stepBlink = (dt: number) => {
    blinkWait -= dt;
    if (blinkWait < -BLINK_HOLD_S) {
      blinkClose = 0;
      const roll = rng() * 10;
      blinkWait = roll;
      if (roll > 5) {
        blinkContinuous = 0;
      } else if (roll < 2) {
        if (blinkContinuous < 1) {
          blinkWait = DOUBLE_BLINK_WAIT_S;
          blinkContinuous += 1;
        } else {
          blinkWait = 10.0;
          blinkContinuous = 0;
        }
      } else {
        blinkWait = 5.0;
        blinkContinuous = 0;
      }
    } else if (blinkWait < 0) {
      // Smooth triangular envelope over the 150ms blink hold
      const u = Math.max(0, Math.min(1, -blinkWait / BLINK_HOLD_S));
      blinkClose = u < 0.25 ? u / 0.25 : u > 0.75 ? (1 - u) / 0.25 : 1;
    } else {
      blinkClose = 0;
    }
  };

  const stepSaccade = (dt: number) => {
    saccadeWait -= dt;
    const dy = saccadeTarget[1] - saccadePos[1];
    const dz = saccadeTarget[2] - saccadePos[2];
    const dist = Math.hypot(dy, dz);

    if (dist <= 0.0001) {
      saccadePos[1] = saccadeTarget[1];
      saccadePos[2] = saccadeTarget[2];
      if (saccadeWait < 0) {
        saccadeTarget[0] = 0;
        saccadeTarget[1] = (rng() * 2 - 1) * SACCADE_MAX_OFFSET;
        saccadeTarget[2] = (rng() * 2 - 1) * SACCADE_MAX_OFFSET;
        saccadeWait = 0.5 + rng() * 0.3;
      }
    } else {
      const alpha = 1 - Math.exp(-SACCADE_STIFFNESS * Math.max(0, dt));
      saccadePos[1] += dy * alpha;
      saccadePos[2] += dz * alpha;
    }
  };

  return {
    reset,
    step(dt: number, reducedMotion: boolean): EyeLifeState {
      if (reducedMotion || dt <= 0) {
        if (reducedMotion) {
          blinkClose = 0;
          saccadePos[0] = saccadePos[1] = saccadePos[2] = 0;
        }
        return { blinkClose, saccade: [saccadePos[0], saccadePos[1], saccadePos[2]] };
      }
      stepBlink(dt);
      stepSaccade(dt);
      return { blinkClose, saccade: [saccadePos[0], saccadePos[1], saccadePos[2]] };
    },
  };
}
