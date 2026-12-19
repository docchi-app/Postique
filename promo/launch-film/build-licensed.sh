#!/bin/sh
# v5 build with the licensed track (NOT in the repo). usage: ./build-licensed.sh /path/to/track.mp3
# needs: node >= 18 + playwright (NODE_PATH), ffmpeg, python3 + numpy. Writes out/film-{30,15}.mp4, out/sfx*.wav, out/still-*.png (out/music*.wav are gitignored).
set -e; cd "$(dirname "$0")"; export NODE_PATH=${NODE_PATH:-$(npm root -g)}
TRACK=$1; W=${TMPDIR:-/tmp}/postique-film; mkdir -p $W/fr out; rm -f $W/fr/*
ffmpeg -y -v error -i footage/app.mp4 -q:v 2 -start_number 1 $W/fr/f_%05d.jpg
python3 audio/licensed/make-music.py "$TRACK" $W
for v in 30 15; do
  if [ $v = 30 ]; then BJ=out/beats.json; R=$W/music-raw.wav; SF=out/sfx.wav; else BJ=out/beats-15.json; R=$W/music-15-raw.wav; SF=out/sfx-15.wav; fi
  python3 audio/licensed/make-beats.py $v $BJ
  node audio/sfx.mjs $v $SF
  audio/licensed/mix.sh $v $R $W
  node render.mjs $v $BJ $W/fr/ $W/v$v.mp4
  ffmpeg -y -v error -i $W/v$v.mp4 -i $W/mix$v.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart out/film-$v.mp4
done
for s in "chat:3.4" "intro:7.5" "app:13.4" "post:17.6" "tag:22.0" "notif:26.0" "logo:30.0"; do ffmpeg -y -v error -ss ${s#*:} -i out/film-30.mp4 -frames:v 1 out/still-${s%%:*}.png; done
echo built
