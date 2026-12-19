#!/bin/sh
# Rebuilds everything in out/ from source. Needs: node >= 18, playwright (global or NODE_PATH), ffmpeg.
# (Footage is recorded separately: footage/record.cjs + footage/cfr.py -> footage/app.mp4 + marks.json, committed.)
set -e
cd "$(dirname "$0")"; export NODE_PATH=${NODE_PATH:-$(npm root -g)}
W=${TMPDIR:-/tmp}/postique-film; mkdir -p $W/fr out
rm -f $W/fr/*; ffmpeg -y -v error -i footage/app.mp4 -q:v 2 -start_number 1 $W/fr/f_%05d.jpg
for v in 30 15; do
  NO_SCENE_FX=1 node audio/synth.mjs $v $W/raw$v.wav $W/beats$v.json
  if [ $v = 30 ]; then A=out/music.wav; BJ=out/beats.json; else A=out/music-15.wav; BJ=out/beats-15.json; fi
  audio/master.sh $W/raw$v.wav $A; cp $W/beats$v.json $BJ
  node audio/sfx.mjs $v out/sfx$( [ $v = 30 ] && echo '' || echo -15 ).wav
  SF=out/sfx$( [ $v = 30 ] && echo '' || echo -15 ).wav
  # film mix = music bed (-4 dB) + SFX layer (~-18 LUFS alone), re-normalised to -14 LUFS / -1 dBTP
  ffmpeg -y -v error -i $A -i $SF -filter_complex "[0:a]volume=0.6[m];[m][1:a]amix=inputs=2:duration=first:normalize=0" -ar 44100 $W/mixraw$v.wav
  audio/master.sh $W/mixraw$v.wav $W/mix$v.wav
  node render.mjs $v $BJ $W/fr/ $W/v$v.mp4
  ffmpeg -y -v error -i $W/v$v.mp4 -i $W/mix$v.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart out/film-$v.mp4
done
for s in "chat:4.0" "intro:6.8" "app:19.8" "tag:23.0" "notif:26.0" "logo:28.8"; do ffmpeg -y -v error -ss ${s#*:} -i out/film-30.mp4 -frames:v 1 out/still-${s%%:*}.png; done
echo built
