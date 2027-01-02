#!/bin/sh
# Sube un .mp4 a la rama "abuelo-tito-video" (un solo commit, se reemplaza cada dia para no engordar el repo) e imprime el link publico.
# Uso: sh subir_video.sh /ruta/al/clon /ruta/video.mp4 nombre-simple.mp4
set -e
T=$(mktemp -d); URL=$(git -C "$1" remote get-url origin)
cp "$2" "$T/$3"; git -C "$T" init -q -b abuelo-tito-video; git -C "$T" add "$3"
git -C "$T" -c user.name="Hivetronic" -c user.email="hivetronic.ventas@gmail.com" commit -q -m "Video del dia: $3"
git -C "$T" push -q -f "$URL" abuelo-tito-video:abuelo-tito-video >&2
SHA=$(git -C "$T" rev-parse HEAD)
L="https://raw.githubusercontent.com/hivetronicventas-star/hivetronic-/$SHA/$3"
curl -sf -o "$T/bajado.mp4" --retry 5 --retry-delay 5 --retry-all-errors "$L"; cmp "$2" "$T/bajado.mp4"
echo "$L"
