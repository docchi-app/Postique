#!/bin/sh
# QA: (1) loudness of the muxed audio (ebur128), (2) hard-cut times vs beats.json, (3) contact sheet.
# usage: check.sh out/film-30.mp4 out/beats.json [sheet.png]
V=$1; BJ=$2; SHEET=${3:-/tmp/sheet.png}
echo "== loudness (target I=-14 LUFS, TP<=-1 dBTP)"
ffmpeg -hide_banner -nostats -i $V -vn -af ebur128=peak=true -f null - 2>&1 | awk '/Integrated loudness/{f=1} f&&/I:|LRA:|Peak:/{print}' | tr -s ' '
echo "== hard cuts vs nearest beat"
ffmpeg -hide_banner -i $V -vf "select='gt(scene,${SCENE:-0.1})',showinfo" -an -f null - 2>&1 | grep -o "pts_time:[0-9.]*" | cut -d: -f2 | python3 -c "
import sys,json
b=json.load(open('$BJ'))['beats'];mx=0
for l in sys.stdin:
    t=float(l);n=min(b,key=lambda x:abs(x-t));d=(t-n)*1000;mx=max(mx,abs(d));print('cut %.3fs  nearest beat %.3fs  offset %+.0f ms'%(t,n,d))
print('max |offset| = %.0f ms (frame = 33 ms)'%mx)"
ffmpeg -y -v error -i $V -vf "select='not(mod(n\,30))',scale=216:-1,tile=10x3:padding=0" -frames:v 1 $SHEET && echo "sheet -> $SHEET"
