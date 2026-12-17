#!/bin/bash
# usage: sheet.sh <episode dir> <comma list of unsped times> [cols]
set -e
export PATH="/c/Program Files/nodejs:/c/Users/SoRea/AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.1-full_build/bin:$PATH"
cd "$1"; rm -rf st; T=$(node -e "console.log(process.argv[1].split(',').map(t=>(t/1.29).toFixed(3)).join(','))" "$2")
GL=gpu node render.mjs stills $T x st 2>&1 | grep -v "^t \|^GL" || true
mkdir -p st/seq; i=0; for f in $(ls st/*.jpg | sort -t_ -k2 -n); do cp $f st/seq/n_$(printf %02d $i).jpg; i=$((i+1)); done
ffmpeg -v error -y -i st/seq/n_%02d.jpg -vf "scale=360:640,tile=${3:-7}x$(( (i + ${3:-7} - 1) / ${3:-7} ))" -frames:v 1 st/sheet.jpg; echo "sheet: $i stills"
