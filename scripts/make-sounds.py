"""
Tạo nhạc nền (mus_*) và tiếng nền ban ngày, đời thường (amb_*) trong public/sfx.
Mọi âm thanh ở đây do mã này tự tổng hợp, không lấy mẫu từ bản thu nào, nên dùng trên YouTube không vướng bản quyền của ai.

Chạy lại khi muốn đổi nhạc (cần Python có numpy, scipy và ffmpeg):
    python scripts/make-sounds.py            # tất cả
    python scripts/make-sounds.py mus_sad    # chỉ món có tên này
"""
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

SR = 44100
OUT = Path(__file__).resolve().parent.parent / "public" / "sfx"


# ---------- Công cụ chung ----------
def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def band(x, lo=None, hi=None, order=2):
    if lo and hi:
        sos = butter(order, [lo, hi], "bandpass", fs=SR, output="sos")
    elif lo:
        sos = butter(order, lo, "highpass", fs=SR, output="sos")
    else:
        sos = butter(order, hi, "lowpass", fs=SR, output="sos")
    return sosfilt(sos, x)


class Track:
    """Bản phối stereo. Phần đuôi vượt quá độ dài được cộng về đầu, nên lặp lại không nghe thấy mối nối."""

    def __init__(self, seconds, seed):
        self.n = int(seconds * SR)
        self.dry = np.zeros((2, self.n))
        self.wet = np.zeros((2, self.n))
        self.rng = np.random.default_rng(seed)

    def add(self, sound, at, gain=1.0, pan=0.0, send=0.35):
        start = int(at * SR)
        left, right = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        idx = (start + np.arange(len(sound))) % self.n
        for ch, g in ((0, left), (1, right)):
            np.add.at(self.dry[ch], idx, sound * gain * g)
            np.add.at(self.wet[ch], idx, sound * gain * g * send)

    def mix(self, room=2.4, peak=0.7):
        t = np.arange(int(room * SR)) / SR
        out = self.dry.copy()
        for ch in range(2):
            ir = band(self.rng.standard_normal(len(t)) * np.exp(-t * 5.2 / room), 180, 5200)
            ir *= np.minimum(1, t / 0.012)
            ir /= np.sqrt(np.sum(ir**2))
            tail = fftconvolve(self.wet[ch], ir)
            out[ch] += tail[: self.n]
            out[ch][: len(tail) - self.n] += tail[self.n:]
        out = np.stack([band(np.tile(c, 2), lo=35)[self.n:] for c in out])
        return out / np.max(np.abs(out)) * peak


# ---------- Nhạc cụ ----------
def piano(midi, dur, vel=0.7):
    """Piano phím nỉ: bội âm lệch nhẹ, bội âm cao tắt nhanh hơn."""
    f = hz(midi)
    n = int((dur + 1.6) * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for k in range(1, 9):
        fk = f * k * np.sqrt(1 + 0.0004 * k * k)
        if fk > 9000:
            break
        amp = vel ** (1 + 0.25 * k) / k**1.55
        decay = (0.55 + 0.32 * k) * (f / 262) ** 0.45
        out += amp * np.exp(-t * decay) * (np.sin(2 * np.pi * fk * t) + 0.6 * np.sin(2 * np.pi * fk * 1.0009 * t))
    out *= np.minimum(1, t / 0.006)
    out *= np.where(t > dur, np.exp(-(t - dur) * 4.5), 1)
    return out * 0.42


def zither(midi, dur, vel=0.7, bend=0.0, rng=None):
    """Tiếng gảy kiểu đàn tranh. bend: nhấn nhá bao nhiêu nửa cung."""
    f = hz(midi)
    n = int((dur + 1.0) * SR)
    t = np.arange(n) / SR
    glide = bend * np.exp(-((t - 0.16) ** 2) / 0.008) + 0.09 * np.sin(2 * np.pi * 5.4 * t) * np.clip((t - 0.25) * 2, 0, 1)
    phase = 2 * np.pi * np.cumsum(f * 2 ** (glide / 12)) / SR
    out = np.zeros(n)
    for k in range(1, 13):
        if f * k > 11000:
            break
        # Gảy gần đầu dây nên vài bội âm yếu đi
        amp = abs(np.sin(np.pi * k * 0.17)) / k**0.95
        out += amp * np.exp(-t * (1.5 + 0.55 * k)) * np.sin(k * phase)
    return out * np.minimum(1, t / 0.002) * vel * 0.42


def flute(midi, dur, vel=0.6, rng=None):
    f = hz(midi)
    n = int((dur + 0.25) * SR)
    t = np.arange(n) / SR
    vib = 0.22 * np.sin(2 * np.pi * 4.9 * t) * np.clip((t - 0.35) * 1.6, 0, 1) - 0.5 * np.exp(-t * 22)
    phase = 2 * np.pi * np.cumsum(f * 2 ** (vib / 12)) / SR
    env = np.minimum(1, t / 0.09) * np.clip((dur + 0.2 - t) / 0.24, 0, 1)
    tone = np.sin(phase) + 0.26 * np.sin(2 * phase) + 0.1 * np.sin(3 * phase)
    breath = band(rng.standard_normal(n), f * 0.9, min(f * 3, 9000)) * 0.07
    return (tone + breath) * env * vel * 0.3


def pad(midi, dur, vel=0.5, bright=1.7, attack=1.1):
    f = hz(midi)
    n = int((dur + 1.4) * SR)
    t = np.arange(n) / SR
    env = np.clip(t / attack, 0, 1) ** 1.4 * np.clip((dur + 1.3 - t) / 1.4, 0, 1) ** 1.2
    out = np.zeros(n)
    for cents, ph in ((-6, 0.0), (0, 1.7), (7, 3.9)):
        fd = f * 2 ** (cents / 1200)
        for k in range(1, 8):
            if fd * k > 5000:
                break
            out += np.sin(2 * np.pi * fd * k * t + ph * k) / k**bright
    return out * env * vel * 0.13


def bass(midi, dur, vel=0.6):
    f = hz(midi)
    n = int((dur + 0.3) * SR)
    t = np.arange(n) / SR
    env = np.minimum(1, t / 0.02) * np.exp(-t * 0.8) * np.clip((dur + 0.25 - t) / 0.3, 0, 1)
    return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)) * env * vel * 0.5


def drum(vel=0.7, f0=95, f1=44, decay=9):
    t = np.arange(int(0.6 * SR)) / SR
    phase = 2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t * 26)) / SR
    return np.sin(phase) * np.exp(-t * decay) * np.minimum(1, t / 0.003) * vel


def shaker(rng, vel=0.3, dur=0.09):
    t = np.arange(int(dur * SR)) / SR
    return band(rng.standard_normal(len(t)), 5200, 11000) * np.exp(-t * 48) * np.minimum(1, t / 0.006) * vel


def woodblock(midi, vel=0.4):
    t = np.arange(int(0.18 * SR)) / SR
    f = hz(midi)
    return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.42 * t)) * np.exp(-t * 42) * vel


# ---------- Các bản nhạc ----------
def play(tr, notes, beat, voice, **kw):
    """notes: chuỗi (phách bắt đầu, nốt, số phách, lực)"""
    for at, midi, length, vel in notes:
        tr.add(voice(midi, length * beat, vel), at * beat + tr.rng.normal(0, 0.006) + 0.03, **kw)


def mus_warm():
    """Ấm áp, gia đình, quê nhà."""
    beat = 60 / 66
    tr = Track(64 * beat, 1)
    chords = [(48, 52, 55, 59), (45, 52, 55, 60), (41, 48, 57, 60), (43, 50, 55, 59)] * 3 + [(41, 48, 57, 60), (43, 50, 55, 59), (45, 52, 55, 60), (43, 50, 55, 62)]
    for i, c in enumerate(chords):
        b = i * 4
        for m in c[1:]:
            tr.add(pad(m, 4 * beat, 0.5), b * beat, 0.55, tr.rng.uniform(-0.5, 0.5))
        for j, m in enumerate((c[0], c[1], c[2], c[3], c[2], c[1])):
            play(tr, [(b + j * 0.667, m, 1.5, 0.5 if j else 0.62)], beat, piano, gain=0.6, pan=-0.2)
    a = [(0, 76, 2, .6), (2, 74, 1, .5), (3, 72, 1, .5), (4, 69, 3, .55), (8, 72, 1.5, .5), (9.5, 74, .5, .45), (10, 76, 2, .6), (12, 74, 3.5, .55)]
    b = [(0, 79, 2, .65), (2, 76, 2, .55), (4, 76, 1, .5), (5, 74, 1, .5), (6, 72, 2, .55), (8, 69, 2, .5), (10, 72, 2, .5), (12, 74, 3.5, .55)]
    for off, phrase in ((16, a), (32, b), (48, a)):
        play(tr, [(s + off, m, d, v) for s, m, d, v in phrase], beat, piano, gain=0.95, pan=0.15, send=0.5)
    for off in (32,):
        for s, m, d, v in a:
            tr.add(flute(m - 12 + 12, d * beat, v * 0.55, tr.rng), (s + off) * beat, 0.35, 0.35, 0.7)
    return tr.mix()


def mus_sad():
    """Buồn, chia ly, tiếc nuối."""
    beat = 60 / 54
    tr = Track(64 * beat, 2)
    chords = [(45, 52, 57, 60), (41, 48, 57, 60), (48, 52, 55, 60), (43, 50, 55, 59), (45, 52, 57, 60), (41, 48, 57, 60), (38, 50, 53, 57), (40, 47, 56, 59)] * 2
    for i, c in enumerate(chords):
        b = i * 4
        play(tr, [(b, c[0], 3.8, .55), (b + 1, c[1], 2.8, .36), (b + 2, c[2], 1.9, .36), (b + 3, c[3], 1, .32)], beat, piano, gain=0.7, pan=-0.15)
        if i >= 4:
            for m in c[1:]:
                tr.add(pad(m, 4 * beat, 0.5, 1.9), b * beat, 0.5, tr.rng.uniform(-0.5, 0.5))
    line = [(4, 72, 1, .5), (5, 71, 1, .45), (6, 69, 2, .5), (12, 74, 1, .5), (13, 72, 1, .45), (14, 71, 2, .5), (16, 76, 3, .62), (19, 74, 1, .5), (20, 72, 3, .55), (24, 69, 2, .5), (26, 72, 2, .5), (28, 71, 3.5, .52),
            (32, 76, 3, .62), (35, 77, 1, .5), (36, 76, 2, .55), (38, 72, 2, .5), (40, 79, 3, .62), (43, 76, 1, .5), (44, 74, 3.5, .55), (48, 72, 2, .55), (50, 71, 1, .45), (51, 69, 1, .45), (52, 69, 3, .5), (56, 65, 2, .45), (58, 69, 2, .45), (60, 68, 3.4, .45)]
    play(tr, line, beat, piano, gain=1.0, pan=0.12, send=0.6)
    return tr.mix(room=3.2)


def mus_wonder():
    """Cổ tích, phép màu, thiên nhiên. Thang ngũ cung, đàn tranh và sáo."""
    beat = 60 / 76
    tr = Track(64 * beat, 3)
    roots = [(50, 57, 62), (47, 54, 62), (43, 55, 59), (45, 52, 57)] * 4
    scale = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86]
    for i, c in enumerate(roots):
        for m in c:
            tr.add(pad(m, 4 * beat, 0.5), i * 4 * beat, 0.5, tr.rng.uniform(-0.6, 0.6))
        order = [0, 2, 3, 5, 4, 3, 2, 3] if i % 2 == 0 else [1, 3, 4, 6, 5, 4, 3, 2]
        for j, s in enumerate(order):
            tr.add(zither(scale[s], beat, 0.34 + 0.12 * (j == 0)), (i * 4 + j * 0.5) * beat, 0.6, -0.3, 0.5)
    tune = [(0, 74, 1.5), (1.5, 76, .5), (2, 78, 2), (4, 81, 1.5), (5.5, 78, .5), (6, 76, 2), (8, 74, 1), (9, 71, 1), (10, 74, 2), (12, 76, 3)]
    for s, m, d in tune:
        tr.add(flute(m, d * beat, 0.62, tr.rng), (16 + s) * beat, 0.8, 0.25, 0.75)
        tr.add(flute(m, d * beat, 0.62, tr.rng), (48 + s) * beat, 0.8, 0.25, 0.75)
    for s, m, d in tune:
        tr.add(zither(m, d * beat, 0.7, 0.9 if d >= 2 else 0), (32 + s) * beat, 0.95, 0.15, 0.6)
    for bar in (0, 8, 15):  # vuốt dây
        for j, m in enumerate(scale):
            tr.add(zither(m, 0.8, 0.26), (bar * 4 + 2.6) * beat + j * 0.055, 0.7, -0.5 + j * 0.1, 0.8)
    return tr.mix(room=2.9)


def mus_mystery():
    """Trinh thám, điều tra, nghi ngờ."""
    beat = 60 / 84
    tr = Track(80 * beat, 4)
    line = [38, None, 45, None, 41, None, 45, 44]
    for bar in range(20):
        shift = (0, 0, -2, 0, 3)[(bar // 2) % 5]
        for j, m in enumerate(line):
            if m:
                tr.add(bass(m + shift, beat * 0.55, 0.62), (bar * 4 + j * 0.5) * beat, 0.8, 0, 0.12)
        for j in range(8):
            tr.add(shaker(tr.rng, 0.3 if j % 2 else 0.16), (bar * 4 + j * 0.5) * beat, 0.45, 0.4, 0.2)
        if bar % 2 == 1:
            tr.add(woodblock(74, 0.32), (bar * 4 + 2.5) * beat, 0.6, -0.5, 0.8)
            tr.add(woodblock(69, 0.26), (bar * 4 + 3.0) * beat, 0.6, -0.4, 0.8)
        if bar % 4 == 0 and bar >= 4:
            for m in (50, 57, 60, 65):
                tr.add(pad(m, 8 * beat, 0.4, 2.0, 2.5), bar * 4 * beat, 0.5, tr.rng.uniform(-0.6, 0.6), 0.5)
    for bar, notes in ((4, (74, 77, 76)), (6, (72, 74, 69)), (10, (77, 76, 73)), (12, (74, 72, 68)), (16, (81, 77, 76)), (18, (74, 73, 74))):
        play(tr, [(bar * 4 + k * 0.75, m, 1.8, .5) for k, m in enumerate(notes)], beat, piano, gain=0.8, pan=0.2, send=0.8)
    return tr.mix(room=2.2)


def mus_chase():
    """Rượt đuổi, chạy đua với thời gian."""
    beat = 60 / 132
    tr = Track(96 * beat, 5)
    for bar in range(24):
        root = (38, 38, 41, 36)[(bar // 2) % 4]
        for j in range(8):
            accent = j in (0, 3, 6)
            tr.add(bass(root + (12 if j in (3, 6) else 0), beat * 0.4, 0.62 if accent else 0.36), (bar * 4 + j * 0.5) * beat, 0.8, 0, 0.1)
            tr.add(shaker(tr.rng, 0.34 if j % 2 else 0.2), (bar * 4 + j * 0.5) * beat, 0.5, 0.35, 0.15)
        for j, v in ((0, 0.85), (1.5, 0.5), (2, 0.7), (3.5, 0.45)):
            tr.add(drum(v), (bar * 4 + j) * beat, 0.75, -0.1, 0.18)
        if bar >= 4:
            arp = (62, 65, 69, 65, 74, 69, 65, 69)
            for j, m in enumerate(arp):
                tr.add(zither(m + root - 38, beat * 0.5, 0.32), (bar * 4 + j * 0.5) * beat, 0.5, 0.45 if j % 2 else -0.45, 0.35)
        if bar % 4 == 0 and bar >= 8:
            for m in (50, 57, 62):
                tr.add(pad(m + root - 38, 14 * beat, 0.5, 1.5, 3), bar * 4 * beat, 0.5, tr.rng.uniform(-0.5, 0.5), 0.4)
    return tr.mix(room=1.6)


def mus_playful():
    """Hài hước, trẻ con, đời thường vui."""
    beat = 60 / 104
    tr = Track(64 * beat, 6)
    prog = [(48, 64, 67), (45, 60, 64), (41, 60, 65), (43, 59, 62)] * 4
    for i, (r, a, b) in enumerate(prog):
        for j in range(4):
            at = (i * 4 + j) * beat
            if j % 2 == 0:
                tr.add(bass(r if j == 0 else r + 7, beat * 0.45, 0.55), at, 0.8, 0, 0.1)
                tr.add(woodblock(67, 0.2), at + beat, 0.5, 0.4, 0.3)
            else:
                for m in (a, b):
                    tr.add(zither(m, beat * 0.3, 0.34), at, 0.55, -0.3, 0.25)
            tr.add(shaker(tr.rng, 0.2), at + beat / 2, 0.4, 0.3, 0.1)
    tune = [(0, 79, .5), (.5, 76, .5), (1, 79, 1), (2, 81, .5), (2.5, 79, .5), (3, 76, 1), (4, 72, .5), (4.5, 74, .5), (5, 76, 1), (6, 74, 1), (7, 72, 1), (8, 69, .5), (8.5, 72, .5), (9, 74, 1), (10, 76, .5), (10.5, 74, .5), (11, 72, 1), (12, 74, 1), (13, 79, 1), (14, 74, 1.6)]
    for off in (16, 32):
        play(tr, [(s + off, m, d * 0.7, .62) for s, m, d in tune], beat, piano, gain=0.9, pan=0.15, send=0.3)
    for s, m, d in tune:
        tr.add(flute(m, d * beat * 0.75, 0.6, tr.rng), (s + 48) * beat, 0.8, 0.2, 0.35)
    return tr.mix(room=1.4)


def mus_dark():
    """Ma quái, bất an."""
    tr = Track(72, 7)
    for i in range(6):
        for m, g in ((33, 0.8), (40, 0.5), (45 + (i % 3 == 2), 0.45)):
            tr.add(pad(m, 12, 0.6, 1.6, 4), i * 12, g, tr.rng.uniform(-0.6, 0.6), 0.6)
    for at, m in ((6, 69), (9.4, 68), (20, 72), (23, 71), (26.5, 68), (40, 69), (43.4, 63), (55, 76), (58, 75), (61.4, 69)):
        tr.add(piano(m, 2.6, 0.42), at, 0.8, tr.rng.uniform(-0.4, 0.4), 1.2)
    for at in (15, 34, 49, 67):
        tr.add(zither(57, 2.2, 0.5, -1.4), at, 0.6, tr.rng.uniform(-0.6, 0.6), 1.2)
    for at in range(0, 72, 6):
        tr.add(drum(0.5, 60, 34, 5), at, 0.6, 0, 0.5)
    return tr.mix(room=3.8)


def mus_hope():
    """Hy vọng, đoàn tụ, kết phim sáng."""
    beat = 60 / 72
    tr = Track(64 * beat, 8)
    prog = [(43, 50, 59, 62), (40, 52, 55, 59), (36, 52, 55, 60), (38, 50, 54, 57)] * 4
    for i, c in enumerate(prog):
        lift = 0.45 + 0.35 * min(1, i / 10)
        for m in c[1:] + ((c[3] + 12,) if i >= 8 else ()):
            tr.add(pad(m, 4 * beat, lift, 1.55), i * 4 * beat, 0.6, tr.rng.uniform(-0.6, 0.6))
        for j, m in enumerate((c[0], c[1], c[2], c[3], c[2] + 12, c[3], c[2], c[1])):
            tr.add(piano(m, beat, 0.4 + 0.15 * (j == 0)), (i * 4 + j * 0.5) * beat, 0.6, -0.2)
        if i >= 8:
            tr.add(drum(0.45, 80, 42, 8), i * 4 * beat, 0.6, 0, 0.3)
    tune = [(0, 71, 1.5), (1.5, 74, .5), (2, 79, 2), (4, 78, 1), (5, 76, 1), (6, 74, 2), (8, 76, 1.5), (9.5, 79, .5), (10, 76, 1), (11, 74, 1), (12, 74, 3)]
    for off, voice in ((16, "p"), (32, "pf"), (48, "pf")):
        for s, m, d in tune:
            tr.add(piano(m, d * beat, 0.62), (s + off) * beat, 0.95, 0.15, 0.5)
            if "f" in voice:
                tr.add(flute(m, d * beat, 0.5, tr.rng), (s + off) * beat, 0.6, 0.35, 0.7)
    return tr.mix(room=2.8)


# ---------- Tiếng nền ----------
def noise_bed(tr, lo, hi, gain, swell=0.25):
    """Nền ồn liền mạch: tạo ngay trên miền tần số nên đầu cuối khớp nhau."""
    freq = np.fft.rfftfreq(tr.n, 1 / SR)
    shape = 1 / np.maximum(freq, 30) ** 0.5 * (freq > lo) * np.exp(-((np.maximum(freq, 1) / hi) ** 2))
    t = np.arange(tr.n) / tr.n
    for ch in range(2):
        spec = tr.rng.standard_normal(len(freq)) + 1j * tr.rng.standard_normal(len(freq))
        x = np.fft.irfft(spec * shape, tr.n)
        x *= 1 + swell * np.sin(2 * np.pi * (3 * t + ch * 0.2)) * np.sin(2 * np.pi * (5 * t + 0.3))
        tr.dry[ch] += x / np.std(x) * gain


def chirp(rng, f, steps, step=0.09, spread=0.25):
    parts = []
    for _ in range(steps):
        t = np.arange(int(step * SR)) / SR
        a, b = f * rng.uniform(1 - spread, 1 + spread), f * rng.uniform(1 - spread, 1 + spread)
        sweep = 2 * np.pi * np.cumsum(np.linspace(a, b, len(t))) / SR
        parts += [np.sin(sweep) * np.sin(np.pi * t / step) ** 1.5, np.zeros(int(rng.uniform(0.02, 0.07) * SR))]
    return np.concatenate(parts)


def amb_countryside_day():
    """Ban ngày ở quê: chim hót thưa, lá xào xạc."""
    tr = Track(44, 11)
    noise_bed(tr, 300, 2600, 0.035, 0.6)
    at = 0.8
    while at < 43:
        f = tr.rng.choice([2600, 3300, 4100, 4800])
        for _ in range(tr.rng.integers(1, 4)):
            tr.add(chirp(tr.rng, f, tr.rng.integers(2, 6)), at, tr.rng.uniform(0.05, 0.2), tr.rng.uniform(-0.9, 0.9), 0.7)
            at += tr.rng.uniform(0.5, 1.0)
        at += tr.rng.uniform(1.2, 3.6)
    return tr.mix(room=1.8, peak=0.5)


def amb_city_day():
    """Đường phố ban ngày: rì rầm xe cộ, xe chạy qua, còi xa."""
    tr = Track(44, 12)
    noise_bed(tr, 45, 420, 0.16, 0.3)
    noise_bed(tr, 500, 2400, 0.018, 0.4)
    for at in (2, 9, 14.5, 22, 29, 35.5):
        d = tr.rng.uniform(4, 6.5)
        t = np.arange(int(d * SR)) / SR
        env = np.exp(-(((t - d / 2) / (d / 5.5)) ** 2))
        car = band(tr.rng.standard_normal(len(t)), 140, 1300) * env
        engine = np.sin(2 * np.pi * np.cumsum(82 - 12 * np.tanh((t - d / 2) * 1.6)) / SR) * env
        side = tr.rng.choice([-1, 1])
        half = len(t) // 2
        tr.add(np.where(np.arange(len(t)) < half, car + engine * 0.25, 0) * np.clip((half - np.arange(len(t))) / 4000, 0, 1), at, 0.2, -side * 0.5, 0.3)
        tr.add((car + engine * 0.25) * np.clip((np.arange(len(t)) - half + 4000) / 4000, 0, 1), at, 0.2, side * 0.5, 0.3)
    for at in (6.5, 19, 19.35, 32.4):
        t = np.arange(int(0.22 * SR)) / SR
        horn = band(np.sign(np.sin(2 * np.pi * 420 * t)) + np.sign(np.sin(2 * np.pi * 530 * t)), hi=1500) * np.sin(np.pi * t / 0.22) ** 0.4
        tr.add(horn, at, 0.02, tr.rng.uniform(-0.8, 0.8), 2.2)
    return tr.mix(room=1.6, peak=0.5)


def amb_stream():
    """Suối, bờ nước ban ngày."""
    tr = Track(36, 13)
    noise_bed(tr, 350, 3000, 0.1, 0.25)
    for _ in range(900):
        d = tr.rng.uniform(0.02, 0.07)
        t = np.arange(int(d * SR)) / SR
        f = tr.rng.uniform(420, 1500)
        tr.add(np.sin(2 * np.pi * (f + f * 3 * t) * t) * np.sin(np.pi * t / d) ** 2, tr.rng.uniform(0, 36), tr.rng.uniform(0.02, 0.13), tr.rng.uniform(-0.8, 0.8), 0.3)
    return tr.mix(room=0.9, peak=0.5)


def amb_night_crickets():
    """Đêm quê yên bình: dế kêu, không rùng rợn."""
    tr = Track(40, 14)
    noise_bed(tr, 200, 1200, 0.03, 0.3)
    for f, gap, gain, pan in ((4300, 0.8, 0.09, -0.6), (4720, 1.0, 0.07, 0.6), (3900, 1.6, 0.05, 0.1)):
        for k in range(int(40 / gap)):
            if tr.rng.random() < 0.12:
                continue
            t = np.arange(int(0.34 * SR)) / SR
            pulse = np.maximum(0, np.sin(2 * np.pi * 29 * t)) ** 1.5 * np.sin(np.pi * t / 0.34)
            tr.add(np.sin(2 * np.pi * f * t) * pulse, k * gap, gain * tr.rng.uniform(0.7, 1), pan, 0.4)
    return tr.mix(room=1.2, peak=0.45)


def amb_room_clock():
    """Trong nhà yên ắng: hơi phòng rất khẽ và đồng hồ tích tắc."""
    tr = Track(40, 15)
    noise_bed(tr, 60, 500, 0.02, 0.2)
    for k in range(40):
        t = np.arange(int(0.05 * SR)) / SR
        f = 2100 if k % 2 else 1750
        tick = (np.sin(2 * np.pi * f * t) + 0.6 * tr.rng.standard_normal(len(t))) * np.exp(-t * 170)
        tr.add(tick, k + 0.1, 0.12, 0.35, 0.6)
    return tr.mix(room=0.8, peak=0.35)


MAKERS = [mus_warm, mus_sad, mus_wonder, mus_mystery, mus_chase, mus_playful, mus_dark, mus_hope,
          amb_countryside_day, amb_city_day, amb_stream, amb_night_crickets, amb_room_clock]

if __name__ == "__main__":
    wanted = set(sys.argv[1:])
    OUT.mkdir(parents=True, exist_ok=True)
    for make in MAKERS:
        if wanted and make.__name__ not in wanted:
            continue
        pcm = (np.clip(make(), -1, 1).T * 32767).astype("<i2").tobytes()
        # .ogg vì lặp lại không hở khoảng lặng như .mp3
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "libvorbis", "-q:a", "4",
                        str(OUT / f"{make.__name__}.ogg")], input=pcm, check=True)
        print(make.__name__, f"{len(pcm) / 4 / SR:.0f}s")
