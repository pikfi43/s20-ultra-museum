#!/usr/bin/env bash
# Joins picture, titles, grade and sound: film/edit.sh <work dir> <out.mp4>
set -euo pipefail
D=$1
hit() { echo "if(gte(t,$1),$2*exp(-(t-$1)*7),0)"; }
Z="1+$(hit 3.5 0.04)+$(hit 18 0.075)+$(hit 51 0.05)+$(hit 69 0.06)"
ffmpeg -y -hide_banner -v error -stats_period 20 -framerate 60 -i "$D/cut/%05d.jpg" -framerate 60 -i "$D/titles/%05d.png" -i "$D/music.wav" -filter_complex "
[0:v]scale=w='2*trunc(1080*($Z)/2)':h='2*trunc(1920*($Z)/2)':eval=frame:flags=bicubic:in_range=pc:out_range=tv:out_color_matrix=bt709,crop=1080:1920,format=yuv444p,
curves=master='0/0 0.22/0.195 0.5/0.505 0.8/0.83 1/1',colorbalance=bs=0.018:rs=-0.008:rh=0.012:bh=-0.012,eq=saturation=1.09[v];
[1:v]format=rgba[t];[v][t]overlay=format=auto:shortest=1,noise=c0s=3:c0f=t,format=yuv420p[o]" -map "[o]" -map 2:a -t 73 \
 -c:v libx264 -preset medium -crf 17 -maxrate 14M -bufsize 28M -profile:v high -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 320k -movflags +faststart "$2"
