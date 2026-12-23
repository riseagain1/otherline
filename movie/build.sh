#!/usr/bin/env bash
# Run from the root as bash movie/build.sh. Intermediate frames need ~4 GB.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
python3 sound/score.py
python3 sound/foley.py
(cd station && bash produce.sh)
cd movie
mkdir -p rail lunar final
ffmpeg -nostdin -loglevel error -y -i ../station/station.mp4 -start_number 0 -threads 2 -q:v 2 rail/%04d.jpg
g++ -std=c++20 -O3 -ffast-math -march=native moon.cpp -o moon
./moon 0 288 | ffmpeg -nostdin -y -loglevel error -f rawvideo -video_size 1080x1920 -pixel_format rgb24 -framerate 24 -i - -q:v 2 -threads 1 -start_number 0 lunar/%04d.jpg
bash render.sh
bash encode.sh OTHERLINE-Trailer.mp4
