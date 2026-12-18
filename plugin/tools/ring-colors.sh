#!/bin/sh
# No eval; only six-digit hex values accepted. Root from installed location.
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd) || exit 1
F="$ROOT/ui/style.css"
fail() { echo "ERROR: $*" >&2; exit 1; }
[ -s "$F" ] || fail 'style.css missing'
case "$1" in
read)
  awk '/NF-RING-COLOR-BEGIN/{p=1;next}/NF-RING-COLOR-END/{p=0} p && /NF-COLORS:/{print $3,$4,$5}' "$F"
  exit 0;;
set)
  [ "$#" -eq 4 ] || fail 'expected three colors'
  for c in "$2" "$3" "$4"; do
    [ "${#c}" -eq 7 ] || fail 'invalid color length'
    case "$c" in \#*) ;; *) fail 'missing hash';; esac
    v=${c#\#}; case "$v" in *[!a-fA-F0-9]*) fail 'invalid hex';; esac
  done;;
*) fail 'use read or set';;
esac
LOCK="$ROOT/ui/.appearance-lock"
mkdir "$LOCK" 2>/dev/null || fail 'busy; retry later'
T="$F.ring-tmp.$$"
trap 'rm -f "$T"; rmdir "$LOCK" 2>/dev/null' EXIT
trap 'exit 1' HUP INT TERM
# Reject damaged marker pairs before editing.
awk '/NF-RING-COLOR-BEGIN/{b++} /NF-RING-COLOR-END/{e++} END{exit !((b==0 && e==0)||(b==1 && e==1))}' "$F" || fail 'invalid markers'
awk '/NF-RING-COLOR-BEGIN/{p=1;next} /NF-RING-COLOR-END/{p=0;next} !p{print}' "$F" > "$T" || fail 'write failed'
cat >> "$T" <<EOF
/* ==== NF-RING-COLOR-BEGIN ==== */
/* NF-COLORS: $2 $3 $4 */
.cv2 #cv-bat { border: 6px solid $2; }
.cv2 #cv-sig { border: 6px solid $3; }
.cv2 #cv-data { border: 6px solid $4; }
/* ==== NF-RING-COLOR-END ==== */
EOF
[ "$?" -eq 0 ] || fail 'append failed'
cp -p "$F" "$F.ring-backup" || fail 'backup failed'
chmod 644 "$T" && mv -f "$T" "$F" || fail 'replace failed'
echo RING_SAVED
