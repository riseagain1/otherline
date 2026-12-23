#!/usr/bin/env bash
set -euo pipefail
mkdir -p frames
g++ -o scene scene.cpp -Ofast -march=native -std=c++20
pids=()
for i in 0 1 2 3; do ./scene "$i" 215 4 2>"frames/log$i.txt" & pids+=("$!"); done
for i in "${pids[@]}";do wait "$i";done
for f in 0006 0142;do ffmpeg -nostdin -threads 2 -loglevel error -y -f rawvideo -pix_fmt rgb24 -s 1080x1920 -i frames/$f.rgb -q:v 2 -pix_fmt yuvj444p -frames:v 1 "station-$f.jpg";done
cp station-0142.jpg station.jpg
cat frames/????.rgb | ffmpeg -loglevel error -nostdin -threads 2 -y -f rawvideo -pixel_format rgb24 -s 1080x1920 -framerate 24 -i - -vf "scale=out_color_matrix=bt709:flags=bicubic+accurate_rnd+full_chroma_int,format=yuv420p" -c:v libx264 -threads 4 -preset fast -crf 13 -x264-params "lookahead-threads=1" -color_trc bt709 -colorspace bt709 -color_primaries bt709 -movflags +faststart -an station.mp4
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,pix_fmt,nb_frames,duration,r_frame_rate,color_space,codec_name -of json station.mp4
