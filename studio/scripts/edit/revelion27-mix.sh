#!/bin/sh
# Final audio for the Revelion 2027 promo: voice forward, SFX ~13 LU under it and ducked while she talks.
# usage: scripts/edit/revelion27-mix.sh <plate.mov with her audio> <rendered.mp4> <out.mp4>
set -e
PLATE=$1; VID=$2; OUT=$3; T=$(mktemp -d)
SFX=$(dirname "$0")/../../public/footage/rev27/sfx.wav
two_pass() { # in out target tp lra
  J=$(ffmpeg -hide_banner -i "$1" -af loudnorm=I=$3:TP=$4:LRA=$5:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
  g() { echo "$J" | python3 -c "import sys,json;print(json.load(sys.stdin)['$1'])"; }
  ffmpeg -v error -y -i "$1" -af "loudnorm=I=$3:TP=$4:LRA=$5:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true" -ar 48000 "$2"
}
ffmpeg -v error -y -i "$PLATE" -vn -af "highpass=f=90,afftdn=nf=-30,equalizer=f=220:t=q:w=1.2:g=-3,equalizer=f=3200:t=q:w=1.0:g=4,equalizer=f=8000:t=q:w=1:g=1.5,acompressor=threshold=-24dB:ratio=3.5:attack=4:release=90:makeup=4,apad=whole_dur=20.6,atrim=0:20.6" -ar 48000 -ac 2 "$T/v0.wav"
two_pass "$T/v0.wav" "$T/voice.wav" -15 -3 7
ffmpeg -v error -y -i "$T/voice.wav" -i "$SFX" -filter_complex "[1:a]volume=0.22[s];[0:a]asplit[v][sc];[s][sc]sidechaincompress=threshold=0.02:ratio=6:attack=15:release=250[sd];[v][sd]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.7:level=false:attack=1:release=60" -ar 48000 "$T/m0.wav"
two_pass "$T/m0.wav" "$T/mix.wav" -14 -2 11
ffmpeg -v error -y -i "$VID" -i "$T/mix.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"
rm -rf "$T"
