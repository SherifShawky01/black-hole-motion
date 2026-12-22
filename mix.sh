#!/usr/bin/env bash
# Places the narration lines (out/vo/t1..t10.wav, silence-trimmed) on the
# timeline, ducks the score under the voice, and muxes the final video.
# To use a different voice, replace the t*.wav files and run this again.
set -euo pipefail
cd "$(dirname "$0")/out"

# Start time (seconds) of each line, locked to the on-screen text.
STARTS=(0.50 1.83 4.93 6.00 9.67 10.87 12.10 14.40 18.10 19.07)

inputs=(); chains=""; labels=""
for i in "${!STARTS[@]}"; do
  n=$((i + 1)); ms=$(awk "BEGIN{printf \"%d\", ${STARTS[$i]} * 1000}")
  inputs+=(-i "vo/t$n.wav")
  chains+="[$i:a]aformat=sample_rates=48000:channel_layouts=mono,adelay=${ms}:all=1[v$n];"
  labels+="[v$n]"
done

ffmpeg -loglevel error -y "${inputs[@]}" -filter_complex \
  "${chains}${labels}amix=inputs=${#STARTS[@]}:normalize=0,apad=whole_dur=20,atrim=0:20,
   highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=2,
   volume=7dB,alimiter=limit=0.9:level=disabled,
   aecho=0.8:0.55:45|70:0.12|0.07,pan=stereo|c0=c0|c1=c0[vo]" \
  -map "[vo]" -ar 48000 voice.wav

# Duck the score ~8 dB while the narrator speaks, then mix and loudness-normalize.
ffmpeg -loglevel error -y -i video_silent.mp4 -i score.wav -i voice.wav -filter_complex \
  "[2:a]asplit=2[vs][vm];
   [1:a][vs]sidechaincompress=threshold=0.02:ratio=5:attack=15:release=350:makeup=1[duck];
   [duck][vm]amix=inputs=2:weights=0.5 1.0:normalize=0,afade=t=out:st=19.88:d=0.12,atrim=0:20,
   loudnorm=I=-14:TP=-1:LRA=11[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 256k -ar 48000 -movflags +faststart black_holes.mp4

echo "wrote out/black_holes.mp4"
