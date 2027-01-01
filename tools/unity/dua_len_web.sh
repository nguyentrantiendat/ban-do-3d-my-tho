#!/bin/sh
# Chép bản Unity vừa xuất (unity/Build/web) vào public/game và đóng dấu phiên bản để trình duyệt không dùng bản cũ.
set -e; cd "$(dirname "$0")/../.."
rm -rf public/game/Build; mkdir -p public/game/Build; cp unity/Build/web/Build/web.* public/game/Build/
V=$(cat public/game/Build/* | shasum | cut -c1-8)
node -e "const f='public/game/khu.json',fs=require('fs'),j=JSON.parse(fs.readFileSync(f));j.v='$V';fs.writeFileSync(f,JSON.stringify(j))"
ls -la public/game/Build; echo "phiên bản $V"
