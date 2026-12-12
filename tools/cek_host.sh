#!/bin/sh
# Tes: server lokal hanya melayani Host 127.0.0.1:8000 / localhost:8000 (cegah DNS rebinding).
asing=$(curl -s -o /dev/null -w '%{http_code}' -H 'Host: contoh-asing.example:8000' http://127.0.0.1:8000/_asli/)
lokal=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8000/tests/)
echo "host asing=$asing host lokal=$lokal"
[ "$asing" = "403" ] && [ "$lokal" = "200" ] && echo "LULUS: 1 GAGAL: 0" && exit 0
echo "LULUS: 0 GAGAL: 1"; exit 1
