#!/bin/sh
# CC0 scans used by bake.mjs. See research/foliage/scans.md.
set -e
out="${1:-.test/plants}"
mkdir -p "$out"
cd "$out"
for a in LeafSet014 LeafSet024 LeafSet029 LeafSet002 LeafSet022 LeafSet019 LeafSet025 FlowerSet001 Foliage001 Grass004; do
  [ -d "$a" ] && continue
  curl -sfL -o "$a.zip" "https://ambientcg.com/get?file=${a}_2K-JPG.zip"
  mkdir "$a"
  unzip -qo "$a.zip" -d "$a"
  rm "$a.zip"
done
host=https://dl.polyhaven.org/file/ph-assets
for m in diff nor_gl arm; do
  [ -f "bark_platanus_$m.jpg" ] || curl -sf -o "bark_platanus_$m.jpg" "$host/Textures/jpg/2k/bark_platanus/bark_platanus_${m}_2k.jpg"
done
mkdir -p periwinkle
[ -f periwinkle/diff.png ] || curl -sf -o periwinkle/diff.png "$host/Models/png/1k/periwinkle_plant/periwinkle_plant_diff_1k.png"
