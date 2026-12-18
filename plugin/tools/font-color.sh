#!/bin/sh
# No eval; only six-digit hex values accepted. Root from installed location.
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd) || exit 1
F="$ROOT/ui/style.css"
fail() { echo "ERROR: $*" >&2; exit 1; }
[ -s "$F" ] || fail 'style.css missing'
case "$1" in
read)
  awk '/NF-FONT-COLOR-BEGIN/{p=1;next}/NF-FONT-COLOR-END/{p=0} p && /NF-FONT:/{print $3}' "$F"
  exit 0;;
set)
  [ "$#" -eq 2 ] || fail 'expected one color'
  for c in "$2"; do
    [ "${#c}" -eq 7 ] || fail 'invalid color length'
    case "$c" in \#*) ;; *) fail 'missing hash';; esac
    v=${c#\#}; case "$v" in *[!a-fA-F0-9]*) fail 'invalid hex';; esac
  done;;
reset) ;;
*) fail 'use read, set or reset';;
esac
LOCK="$ROOT/ui/.appearance-lock"
mkdir "$LOCK" 2>/dev/null || fail 'busy; retry later'
T="$F.font-tmp.$$"
trap 'rm -f "$T"; rmdir "$LOCK" 2>/dev/null' EXIT
trap 'exit 1' HUP INT TERM
# Reject damaged marker pairs before editing.
awk '/NF-FONT-COLOR-BEGIN/{b++} /NF-FONT-COLOR-END/{e++} END{exit !((b==0 && e==0)||(b==1 && e==1))}' "$F" || fail 'invalid markers'
awk '/NF-FONT-COLOR-BEGIN/{p=1;next} /NF-FONT-COLOR-END/{p=0;next} !p{print}' "$F" > "$T" || fail 'write failed'
if [ "$1" = set ]; then
cat >> "$T" <<EOF
/* ==== NF-FONT-COLOR-BEGIN ==== */
/* NF-FONT: $2 */
html body, html body * { color: $2 !important; }
/* ==== NF-FONT-COLOR-END ==== */
EOF
fi
[ "$?" -eq 0 ] || fail 'append failed'
cp -p "$F" "$F.font-backup" || fail 'backup failed'
chmod 644 "$T" && mv -f "$T" "$F" || fail 'replace failed'
echo FONT_SAVED
