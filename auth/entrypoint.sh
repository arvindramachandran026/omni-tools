#!/bin/sh
set -e

EMAILS_FILE=/data/emails.txt

# On first start, seed the emails file from ALLOWED_EMAILS env var.
if [ ! -s "$EMAILS_FILE" ]; then
  if [ -n "$ALLOWED_EMAILS" ]; then
    echo "$ALLOWED_EMAILS" | tr ',' '\n' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//' > "$EMAILS_FILE"
    echo "[auth] Seeded $(wc -l < "$EMAILS_FILE") allowed email(s) from ALLOWED_EMAILS env"
  else
    echo "[auth] WARNING: ALLOWED_EMAILS is empty and no emails file exists"
    touch "$EMAILS_FILE"
  fi
else
  echo "[auth] Using existing emails file ($(wc -l < "$EMAILS_FILE") entries)"
fi

start_proxy() {
  /bin/oauth2-proxy \
    --authenticated-emails-file="$EMAILS_FILE" \
    --custom-templates-dir=/templates \
    --skip-auth-route="GET=^/$" \
    --skip-auth-route="POST=^/request-access$" \
    "$@" &
  PROXY_PID=$!
  echo "[auth] started oauth2-proxy pid=$PROXY_PID"
}

start_proxy "$@"

# Watch for changes to emails.txt (written by admin service on approval).
# When the file changes, kill and restart oauth2-proxy to reload the list.
LAST_MOD=$(stat -c %Y "$EMAILS_FILE" 2>/dev/null || echo 0)
while true; do
  sleep 10
  # Exit if the proxy died unexpectedly — let Docker restart the whole container
  if ! kill -0 $PROXY_PID 2>/dev/null; then
    echo "[auth] oauth2-proxy exited unexpectedly, exiting wrapper"
    exit 1
  fi
  CURR_MOD=$(stat -c %Y "$EMAILS_FILE" 2>/dev/null || echo 0)
  if [ "$CURR_MOD" != "$LAST_MOD" ]; then
    echo "[auth] emails.txt changed, reloading oauth2-proxy"
    kill "$PROXY_PID" 2>/dev/null || true
    wait "$PROXY_PID" 2>/dev/null || true
    start_proxy "$@"
    LAST_MOD=$CURR_MOD
  fi
done
