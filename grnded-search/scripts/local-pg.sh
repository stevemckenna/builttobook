#!/usr/bin/env bash
# Start a throwaway local Postgres 16 on port 54329 for tests, without Docker.
# Usage: scripts/local-pg.sh start|stop|status
# If you have the Supabase CLI and Docker, `supabase start` works too: point
# TEST_DATABASE_URL at it and set USE_SUPABASE_AUTH=true.
set -euo pipefail
PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
DATA="${PGDATA_DIR:-$HOME/.grnded-pg}"
PORT="${PGPORT:-54329}"
run() { if [ "$(id -u)" = "0" ]; then su postgres -c "$*"; else bash -c "$*"; fi; }
if [ "$(id -u)" = "0" ]; then DATA="${PGDATA_DIR:-/var/lib/postgresql/grnded-pg}"; fi
case "${1:-start}" in
  start)
    if [ ! -d "$DATA" ]; then run "$PGBIN/initdb -D $DATA -U postgres --auth=trust >/dev/null"; fi
    run "$PGBIN/pg_ctl -D $DATA -o '-p $PORT -k /tmp' -l $DATA/server.log -w start"
    ;;
  stop) run "$PGBIN/pg_ctl -D $DATA -w stop" ;;
  status) run "$PGBIN/pg_ctl -D $DATA status" ;;
  *) echo "usage: $0 start|stop|status"; exit 1 ;;
esac
