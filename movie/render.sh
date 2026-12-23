#!/bin/bash
set -euo pipefail
mkdir -p final
seq 0 36 1079 | xargs -P 4 -I '{}' bash -c 'node film.cjs $1 $(($1+36))' render '{}'
