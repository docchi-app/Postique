#!/usr/bin/env bash
# Side-by-side comparison clips (needs the single clips from render.py in $1). Audio comes from the last input.
set -e; D=${1:-out}; cd "$D"
h2() { ffmpeg -y -loglevel error -i "$1" -i "$2" -filter_complex "[0:v]scale=540:960[a];[1:v]scale=540:960[b];[a][b]hstack[v]" -map "[v]" -map 1:a -c:v libx264 -crf 28 -pix_fmt yuv420p -c:a copy -shortest -movflags +faststart "$3"; }
h2 1a-twelve-frames-BEFORE.mp4 1b-twelve-frames-AFTER-lively.mp4 1-compare-BEFORE-vs-AFTER.mp4
h2 3a-creator-offer-BEFORE.mp4 3b-creator-offer-AFTER-Lively.mp4 3-compare-BEFORE-vs-AFTER.mp4
h2 4a-countdown-BEFORE.mp4 4b-countdown-AFTER-Bold.mp4 4-compare-BEFORE-vs-AFTER.mp4
ffmpeg -y -loglevel error -i 2a-photo-reel-AFTER-Auto-Calm.mp4 -i 2c-photo-reel-AFTER-named-Fade-Calm.mp4 -i 2b-photo-reel-AFTER-Auto-Bold.mp4 -i 2d-photo-reel-AFTER-named-Whip-Bold.mp4 \
 -filter_complex "[0:v]scale=405:720[a];[1:v]scale=405:720[b];[2:v]scale=405:720[c];[3:v]scale=405:720[d];[a][b][c][d]xstack=inputs=4:layout=0_0|405_0|0_720|405_720[v]" -map "[v]" -map 0:a -c:v libx264 -crf 28 -pix_fmt yuv420p -c:a copy -shortest -movflags +faststart 2-compare-Auto-vs-named-Calm-Bold.mp4
