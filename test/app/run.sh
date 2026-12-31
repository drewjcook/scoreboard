#!/bin/bash
# Every check of the whole app, or just the ones you name:   bash test/app/run.sh        bash test/app/run.sh cardio past_days
#                                                        and part 2 of 6, so six computers can share it:   PART=2/6 bash test/app/run.sh
# Needs, once:   npm install   and   pip install playwright pillow
# (and   playwright install chromium   unless CHROME_PATH points at a Chrome, as it does in Claude Code's cloud)
# Prints a line only for what fails. "bad 0" is a pass. Screenshots are in test/app/.out
cd "$(dirname "$0")" || exit 1
ROOT=$(cd ../.. && pwd); STATE=$(mktemp -d); PIDS=
[ -f .made/plate.mjpeg ] || python3 make.py || exit 1
[ -d "$ROOT/node_modules/wrangler" ] || (cd "$ROOT" && npm install --no-fund --no-audit) || exit 1
stop() { for p in $PIDS; do kill -TERM -- -"$p" 2>/dev/null; done; PIDS=; rm -rf "$STATE"/*; }
trap 'stop; rm -rf "$STATE"' EXIT
# a new, empty server each time. fake_services.py stands in for Claude and Open Food Facts, so nothing here costs money or leaves this computer
start() {
  stop; setsid python3 fake_services.py >"$STATE/fake.log" 2>&1 & PIDS="$PIDS $!"
  (cd "$ROOT" && exec env -u HTTP_PROXY -u HTTPS_PROXY -u http_proxy -u https_proxy setsid npx wrangler dev --port 8787 --local-protocol https --persist-to "$STATE/data" --var CLAUDE_URL:http://127.0.0.1:8899 --var FOOD_URL:http://127.0.0.1:8899) >.out/server.log 2>&1 & PIDS="$PIDS $!"
  for _ in $(seq 60); do curl -sk https://127.0.0.1:8787/api/hello >/dev/null && return; sleep .5; done; echo "The server didn't start. See test/app/.out/server.log"; exit 1
}
mkdir -p .out; FAILED=0; LINE=0
# DAY sets the page's clock. Tests on the same line share one server, in that order, because later ones use what the first one set up
while read -r day names; do
  LINE=$((LINE + 1)); [ -z "$PART" ] || [ $((LINE % ${PART#*/})) = $((${PART%/*} % ${PART#*/})) ] || continue
  want=; for n in $names; do [ $# = 0 ] && want=1; for w in "$@"; do [ "$w" = "$n" ] && want=1; done; done
  [ "$want" ] || continue
  start; [ "$day" = now ] && day=
  for n in $names; do
    out=$(cd "$(dirname "$n")" && DAY=$day PYTHONDONTWRITEBYTECODE=1 timeout 400 python3 "$(basename "$n").py" 2>&1); code=$?
    if [ $code != 0 ] || grep -q "  FAIL " <<<"$out" || ! grep -qE "(bad|failed:) 0$" <<<"$out"; then FAILED=1; echo "== $n: FAILED"; grep -E '  FAIL |Error|bad |   ! |File ".*/test/app/.*, line' <<<"$out" | cut -c1-240; else echo "== $n: bad 0"; fi
  done
done <<'LIST'
now server_api
now server_claude
now server_friends
now server_lists
now credit
2026-12-21 first_open food settings
2026-12-21 sizes
now delete_workout
2026-12-21 clear_day
2026-12-21 friend_app
now split
2026-12-22 swap_trends
now camera
now photo_words
2026-12-22 nights
2026-12-22 nights_sizes
now sleep_arrives
now sleep_screen
now cardio
now say
now say_sizes
now past_days
now two_phones
now backup
now own_exercises
now own_days
now small_things
now time_frames
now swipe_lifts
now find_food
now food_box
now minimize
now ingredients
now bowls
now bowls_sizes
now old_days
now four_tabs
now sets_a_week
now muscle_page
now exercise_note
now slide_night
now rest_timer
now next_set
now by_halves
now tab_bar
now opening
now food_days
now food_targets
now your_macros
now time_of_day
now good_days
now lock_screen
2026-12-22 about_you
now no_zoom
2026-12-21 phone/lifting phone/checkin phone/exercises phone/trends phone/many_lifts
LIST
exit $FAILED
