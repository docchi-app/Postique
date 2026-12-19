#!/bin/sh
# usage: master.sh raw.wav out.wav  -> two-pass loudnorm I=-14 LUFS, TP -1 dBTP, LRA 7 (44.1k stereo 16-bit)
set -e
J=$(ffmpeg -hide_banner -nostats -i "$1" -af loudnorm=I=-14:TP=${TP:--1}:LRA=7:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$J" | grep "\"$1\"" | sed 's/[^0-9.-]*\(-\?[0-9.]*\).*/\1/'; }
ffmpeg -y -v error -i "$1" -af "loudnorm=I=-14:TP=${TP:--1}:LRA=7:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true" -ar 44100 -c:a pcm_s16le "$2"
