#!/usr/bin/env python3
"""AC2/AC3-style numbers for the mockup: beat offset of every change, and mean abs frame diff Auto vs named (inside transition windows)."""
import json, os, subprocess, sys, numpy as np
D = sys.argv[1]; rep = {r['name']: r for r in json.load(open(os.path.join(D, 'report.json')))}
def frames(n):
    p = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.join(D, n + '.mp4'), '-vf', 'crop=540:800:0:80,scale=135:200', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
    return np.frombuffer(p, np.uint8).reshape(-1, 200, 135).astype(float)
for a, b in [('2a-photo-reel-AFTER-Auto-Calm', '2c-photo-reel-AFTER-named-Fade-Calm'), ('2b-photo-reel-AFTER-Auto-Bold', '2d-photo-reel-AFTER-named-Whip-Bold'), ('2a-photo-reel-AFTER-Auto-Calm', '2b-photo-reel-AFTER-Auto-Bold')]:
    A, B = frames(a), frames(b); wins = rep[a]['win']; fr = sorted({f for w in rep[a]['win'].values() for f in range(w[0], w[1])} | {f for w in rep[b]['win'].values() for f in range(w[0], w[1])})
    d = [abs(A[f] - B[f]).mean() for f in fr if f < min(len(A), len(B))]
    ident = sum(1 for x in d if x < 0.5)
    print(f'{a.split("-AFTER-")[1]} vs {b.split("-AFTER-")[1]}: window frames {len(d)}, mean diff {np.mean(d):.1f}/255, pixel-identical frames {ident}')
