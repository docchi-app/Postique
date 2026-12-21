#!/usr/bin/env python3
"""Offline dev tool: tag each library track calm / lively / bold (matches Creator Look > Motion levels).

  pip install -r scripts/requirements-music.txt      (m4a needs ffmpeg on the PATH)
  python3 scripts/music-tags.py [--dir music/v1] [--write]

Per track: tempo (our beat map's bpm when present; librosa's beat_track is only a cross-check, it halves fast EDM),
onset density (onsets/s), RMS loudness (dBFS), spectral centroid (Hz). Rule (tuned on the 8 v1 tracks; RMS and onset density are printed but do NOT score: every track is loudness-normalised to about -17 dBFS,
and onsets/s sit at 4-6 for all vibes, EDM half-time reads included):
  tempo score : bpm < 100 -> 0, < 120 -> 1, < 140 -> 1.25, >= 140 -> 2.5
  brightness  : spectral centroid >= 3000 Hz -> +1, >= 2700 -> +0.5
  motion = bold if score >= 2, lively if score >= 1, else calm.
--write adds "motion" to each track in <dir>/index.json (no rev bump: the app ignores unknown fields; music-index --check still passes).
Nothing is uploaded; audio is decoded to a temp dir and never committed.
"""
import argparse, json, os, subprocess, sys, tempfile
import numpy as np
import librosa

def score(bpm, dens, rms_db, cent):
    s = 0 if bpm < 100 else 1 if bpm < 120 else 1.25 if bpm < 140 else 2.5
    return s + (1 if cent >= 3000 else 0.5 if cent >= 2700 else 0)

def motion_of(s):
    return 'bold' if s >= 2 else 'lively' if s >= 1 else 'calm'

def analyse(path, tmp):
    wav = os.path.join(tmp, 'x.wav')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', path, '-ac', '1', '-ar', '22050', wav], check=True)
    y, sr = librosa.load(wav, sr=22050, mono=True)
    dur = len(y) / sr
    tempo = float(np.atleast_1d(librosa.beat.beat_track(y=y, sr=sr)[0])[0])
    dens = len(librosa.onset.onset_detect(y=y, sr=sr)) / dur
    rms = float(np.sqrt(np.mean(y ** 2)))
    cent = float(np.mean(librosa.feature.spectral_centroid(y=y, sr=sr)))
    return tempo, dens, 20 * np.log10(max(rms, 1e-9)), cent

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dir', default='music/v1')
    ap.add_argument('--write', action='store_true')
    a = ap.parse_args()
    ip = os.path.join(a.dir, 'index.json')
    idx = json.load(open(ip, encoding='utf8'))
    print(f"{'track':24}{'vibe':6}{'bpm':>5}{'lib':>7}{'on/s':>6}{'rmsdB':>7}{'cent':>6}{'score':>6}  motion")
    with tempfile.TemporaryDirectory() as tmp:
        for t in idx['tracks']:
            lt, d, r, c = analyse(os.path.join(a.dir, t['file']), tmp)
            bpm = t.get('bpm') or lt
            s = score(bpm, d, r, c)
            t['motion'] = motion_of(s)
            print(f"{t['id']:24}{t['vibe']:6}{bpm:5.0f}{lt:7.0f}{d:6.1f}{r:7.1f}{c:6.0f}{s:6.2f}  {t['motion']}")
    if a.write:
        with open(ip, 'w', encoding='utf8') as f:
            json.dump(idx, f, indent=1)
            f.write('\n')
        print('wrote', ip)

if __name__ == '__main__':
    sys.exit(main())
