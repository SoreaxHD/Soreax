#!/bin/bash
# Render one Engine A episode to an MP4: ./render.sh <episode-folder> [workers]
# frames (4 browsers in parallel) + captions + the episode's mix.m4a -> <episode>/out.mp4
set -e
cd "$(dirname "$0")/$1"; W=${2:-4}
[ -d node_modules ] || npm install --silent
N=$(python3 -c "import subprocess,math;d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0','mix.m4a']));print(math.ceil(d*30))")
echo "$1: $N frames, $W workers"
rm -rf frames caps && mkdir frames caps
q=$(( (N+W-1)/W ))
for ((w=0; w<W; w++)); do a=$((w*q)); b=$(( (w+1)*q < N ? (w+1)*q : N )); node render.mjs frames $a $b frames 30 > log_$w.txt 2>&1 & done
node render.mjs caps 0 $N caps 30 > log_caps.txt 2>&1
wait
echo "frames $(ls frames | wc -l), captions $(ls caps | wc -l)"
ffmpeg -v error -y -framerate 30 -i frames/f_%05d.jpg -framerate 30 -i caps/c_%05d.png -i mix.m4a \
  -filter_complex "[0:v][1:v]overlay=0:0:format=auto,format=yuv420p[v]" -map "[v]" -map 2:a \
  -c:v libx264 -preset medium -crf 18 -c:a copy -shortest -movflags +faststart out.mp4
echo "done: $(pwd)/out.mp4"
