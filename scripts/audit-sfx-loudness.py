#!/usr/bin/env python3
"""Psychoacoustic DSP audit for ateliermizumi.github.io SFX (.ogg).

Measures 48 kHz decoded audio with:
  - ITU-R BS.1770-4 K-weighting max 50 ms sliding window (K_50ms)
  - IEC 61672-1 A-weighting max 100 ms sliding window (A_100ms)
  - 2-5 kHz ear-canal resonance bandpass max 100 ms energy (FFT brickwall + smooth roll)
  - 4x oversampled True Peak (dBTP via zero-padded FFT interpolation)

Reads actual gain formulas from src/scripts/procedural-fx.ts via Node/Vite-free regex or tsx
so this script never drifts from runtime code.
"""

from __future__ import annotations

import json
import math
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 48000
ROOT = Path(__file__).resolve().parent.parent
SFX_DIR = ROOT / "public" / "sfx" / "p3r"
FX_TS = ROOT / "src" / "scripts" / "procedural-fx.ts"


def biquad_filter(x: np.ndarray, b: np.ndarray, a: np.ndarray) -> np.ndarray:
    """Direct Form II Transposed IIR biquad filter in pure NumPy (causal along axis 0)."""
    y = np.zeros_like(x, dtype=np.float64)
    z1 = np.zeros(x.shape[1], dtype=np.float64)
    z2 = np.zeros(x.shape[1], dtype=np.float64)
    b0, b1, b2 = float(b[0]), float(b[1]), float(b[2])
    a1, a2 = float(a[1]), float(a[2])
    for i in range(x.shape[0]):
        xi = x[i]
        yi = b0 * xi + z1
        z1 = b1 * xi - a1 * yi + z2
        z2 = b2 * xi - a2 * yi
        y[i] = yi
    return y


def k_weight(x: np.ndarray, sr: int = SR) -> np.ndarray:
    f0, gain_db, q = 1681.974450955533, 3.999843853973347, 0.7071752369554196
    k = math.tan(math.pi * f0 / sr)
    vh = 10.0 ** (gain_db / 20.0)
    vb = vh ** 0.4996667741545416
    a0 = 1.0 + k / q + k * k
    b_hs = np.array([(vh + vb * k / q + k * k), 2.0 * (k * k - vh), (vh - vb * k / q + k * k)]) / a0
    a_hs = np.array([1.0, 2.0 * (k * k - 1.0) / a0, (1.0 - k / q + k * k) / a0])

    f0_hp, q_hp = 38.13547087602444, 0.5003270373238773
    k_hp = math.tan(math.pi * f0_hp / sr)
    a0_hp = 1.0 + k_hp / q_hp + k_hp * k_hp
    b_hp = np.array([1.0, -2.0, 1.0]) / a0_hp
    a_hp = np.array([1.0, 2.0 * (k_hp * k_hp - 1.0) / a0_hp, (1.0 - k_hp / q_hp + k_hp * k_hp) / a0_hp])
    return biquad_filter(biquad_filter(x, b_hs, a_hs), b_hp, a_hp)


def freq_weighted_power(x: np.ndarray, sr: int = SR) -> tuple[np.ndarray, np.ndarray]:
    """Compute IEC 61672-1 A-weighted and 2-5 kHz bandpass time signals via rFFT."""
    n = x.shape[0]
    nfft = 1 << (n - 1).bit_length()
    freqs = np.fft.rfftfreq(nfft, d=1.0 / sr)
    spec = np.fft.rfft(x, n=nfft, axis=0)

    # IEC 61672-1 A-weighting magnitude response
    f = np.maximum(freqs, 1e-6)
    f2 = f * f
    num = (12194.0 ** 2) * (f2 ** 2)
    den = (f2 + 20.6 ** 2) * np.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194.0 ** 2)
    a_gain = np.where(freqs > 0, (num / den) / 0.7943282347, 0.0)[:, None]
    aw = np.fft.irfft(spec * a_gain, n=nfft, axis=0)[:n]

    # 4th-order Butterworth-like magnitude for 2-5 kHz band
    # Flat inside [2000, 5000] Hz with smooth 24 dB/oct skirts
    bp_lo = 1.0 / np.sqrt(1.0 + (2000.0 / f) ** 8)
    bp_hi = 1.0 / np.sqrt(1.0 + (f / 5000.0) ** 8)
    bp_gain = np.where(freqs > 0, bp_lo * bp_hi, 0.0)[:, None]
    bp = np.fft.irfft(spec * bp_gain, n=nfft, axis=0)[:n]
    return np.sum(aw ** 2, axis=1), np.sum(bp ** 2, axis=1)


def true_peak_4x_dbtp(x: np.ndarray) -> float:
    n = x.shape[0]
    nfft = 1 << (n - 1).bit_length()
    spec = np.fft.rfft(x, n=nfft, axis=0)
    up_nfft = nfft * 4
    up_spec = np.zeros((up_nfft // 2 + 1, x.shape[1]), dtype=np.complex128)
    up_spec[: spec.shape[0]] = spec * 4.0
    up = np.fft.irfft(up_spec, n=up_nfft, axis=0)[: n * 4]
    return 20.0 * math.log10(max(float(np.max(np.abs(up))), 1e-12))


def max_win_db(pwr: np.ndarray, ms: float, sr: int = SR, offset: float = -0.691) -> float:
    n = len(pwr)
    w = min(n, max(1, int(ms / 1000.0 * sr)))
    csum = np.cumsum(np.insert(pwr, 0, 0.0))
    means = (csum[w:] - csum[:-w]) / w
    return offset + 10.0 * math.log10(max(float(np.max(means)), 1e-12))


def evaluate_runtime_gains() -> dict[str, float]:
    """Use Node to import or evaluate sampleGain() directly from src/scripts/procedural-fx.ts."""
    # Extract cue files and evaluate sampleGain via esbuild/vite/node or ts strip via node --experimental-strip-types
    node_code = r"""
import { SAMPLE_FOR_CUE, sampleGain } from './src/scripts/procedural-fx.ts';
const out = {};
for (const [cue, f] of Object.entries(SAMPLE_FOR_CUE)) {
  if (f) out[cue] = { file: f, gain: sampleGain(f, cue) };
}
console.log(JSON.stringify(out));
"""
    proc = subprocess.run(
        ["node", "--experimental-strip-types", "--input-type=module", "-e", node_code],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
    )
    if proc.returncode == 0 and proc.stdout.strip():
        return json.loads(proc.stdout.strip())
    raise RuntimeError(f"Failed to read sampleGain from procedural-fx.ts: {proc.stderr}")


def main() -> int:
    if not SFX_DIR.is_dir():
        print(f"SKIP/MISSING {SFX_DIR}")
        return 1

    cue_gains = evaluate_runtime_gains()
    # Deduplicate by (cue, file)
    results: dict[str, dict[str, float | str]] = {}
    for cue, info in cue_gains.items():
        fname = info["file"]
        gain = float(info["gain"])
        path = SFX_DIR / fname
        raw = subprocess.check_output(
            ["ffmpeg", "-v", "error", "-i", str(path), "-ar", str(SR), "-ac", "2", "-f", "f32le", "-"]
        )
        audio = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).astype(np.float64)
        kw = k_weight(audio, SR)
        kw_pwr = np.sum(kw ** 2, axis=1)
        aw_pwr, bp_pwr = freq_weighted_power(audio, SR)

        k50 = max_win_db(kw_pwr, 50.0)
        a100 = max_win_db(aw_pwr, 100.0)
        bp100 = max_win_db(bp_pwr, 100.0, offset=0.0)
        tp = true_peak_4x_dbtp(audio)
        gdb = 20.0 * math.log10(max(gain, 1e-12))

        results[cue] = {
            "file": fname,
            "durMs": len(audio) / SR * 1000.0,
            "gain": gain,
            "gainDb": gdb,
            "rawK50": k50,
            "effK50": k50 + gdb,
            "effA100": a100 + gdb,
            "effBand2_5k": bp100 + gdb,
            "effTp": tp + gdb,
        }

    print(f"{'Cue':<10} {'File':<30} {'Dur':>5} {'Gain_dB':>8} {'Eff_K50':>8} {'Eff_A100':>9} {'Eff_2-5k':>9} {'Eff_TP':>8}")
    print("-" * 96)
    for cue, r in sorted(results.items(), key=lambda kv: kv[1]["effK50"], reverse=True):
        print(
            f"{cue:<10} {r['file']:<30} {r['durMs']:5.0f} {r['gainDb']:8.2f} "
            f"{r['effK50']:8.2f} {r['effA100']:9.2f} {r['effBand2_5k']:9.2f} {r['effTp']:8.2f}"
        )

    failures: list[str] = []
    cur = results["cursor"]
    conf = results["confirm"]
    back = results["back"]
    page = results["page"]
    tog = results["toggle"]
    err = results["error"]

    if not (-27.0 <= cur["effK50"] <= -25.0):
        failures.append(f"cursor effK50={cur['effK50']:.2f} not in [-27.0, -25.0] LUFS")
    if cur["effK50"] > min(conf["effK50"], back["effK50"]) - 2.0:
        failures.append(
            f"cursor effK50={cur['effK50']:.2f} must be >= 2.0 dB quieter than confirm ({conf['effK50']:.2f}) & back ({back['effK50']:.2f})"
        )
    max_action_25k = max(conf["effBand2_5k"], back["effBand2_5k"], err["effBand2_5k"])
    if cur["effBand2_5k"] > max_action_25k:
        failures.append(
            f"cursor 2-5 kHz band ({cur['effBand2_5k']:.2f}) exceeds max action/error ({max_action_25k:.2f})"
        )
    for cname, lo, hi in [
        ("confirm", -24.5, -21.5),
        ("back", -24.5, -21.5),
        ("page", -24.5, -21.5),
        ("toggle", -24.5, -21.0),
        ("error", -24.5, -21.0),
    ]:
        val = results[cname]["effK50"]
        if not (lo <= val <= hi):
            failures.append(f"{cname} effK50={val:.2f} not in [{lo}, {hi}]")

    for cname, r in results.items():
        if r["effTp"] > -1.5:
            failures.append(f"{cname} effTp={r['effTp']:.2f} > -1.5 dBTP")

    if failures:
        print("\nFAILURES:")
        for f in failures:
            print(" -", f)
        return 1

    print("\nAUDIO DSP AUDIT PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
