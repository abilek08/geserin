#!/bin/bash
# Runner untuk GESERIN POS Desktop
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if command -v electron43 >/dev/null 2>&1; then
  exec electron43 "$DIR" "$@"
elif command -v electron >/dev/null 2>&1; then
  exec electron "$DIR" "$@"
else
  echo "[ERROR] Biner electron tidak ditemukan. Install via: sudo pacman -S electron"
  exit 1
fi
