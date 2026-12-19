#!/bin/sh
# usage: mix.sh <variant 30|15> <raw-music.wav> <workdir>  -> out/music[-15].wav (music alone, -14 LUFS) and <workdir>/mix<v>.wav (music + SFX at -6 LU, -14 LUFS, TP -2 before AAC)
set -e; cd "$(dirname "$0")/../.."; v=$1; R=$2; W=$3
if [ $v = 30 ]; then M=out/music.wav; S=out/sfx.wav; else M=out/music-15.wav; S=out/sfx-15.wav; fi
audio/master.sh $R $M
# SFX layer normalised to music - 6 LU (-20 LUFS)
SI=$(ffmpeg -hide_banner -nostats -i $S -af ebur128 -f null - 2>&1 | awk '/I:/{x=$2} END{print x}')
G=$(python3 -c "print(-20-($SI))")
ffmpeg -y -v error -i $M -i $S -filter_complex "[1:a]volume=${G}dB[s];[0:a][s]amix=inputs=2:duration=first:normalize=0" -ar 44100 $W/mixraw$v.wav
TP=${TP:--2} audio/master.sh $W/mixraw$v.wav $W/mix$v.wav
