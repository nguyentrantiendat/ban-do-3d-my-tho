#!/bin/sh
# Chụp vài góc trong Editor để kiểm tra: sh anh.sh
cd "$(dirname "$0")"; /Applications/Unity/Hub/Editor/6000.3.31f1/Unity.app/Contents/MacOS/Unity -batchmode -quit -projectPath "$PWD" -buildTarget WebGL -executeMethod ${1:-Dung.Chup} -logFile Logs/chup.log; echo "exit $?"; grep -nE "error CS|Shader error|KETQUA|^Error|NullRef" Logs/chup.log | head -20
