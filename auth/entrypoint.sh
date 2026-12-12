#!/bin/sh
set -e

# Write ALLOWED_EMAILS (comma-separated env var) to file for oauth2-proxy
# Example: ALLOWED_EMAILS=alice@gmail.com,bob@example.com
if [ -n "$ALLOWED_EMAILS" ]; then
  echo "$ALLOWED_EMAILS" | tr ',' '\n' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//' > /etc/oauth2-proxy/emails.txt
  echo "[auth] Loaded $(wc -l < /etc/oauth2-proxy/emails.txt) allowed email(s)"
else
  echo "[auth] WARNING: ALLOWED_EMAILS is empty — no users will be allowed in"
  touch /etc/oauth2-proxy/emails.txt
fi

exec /bin/oauth2-proxy \
  --authenticated-emails-file=/etc/oauth2-proxy/emails.txt \
  "$@"
