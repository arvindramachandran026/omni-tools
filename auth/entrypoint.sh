#!/bin/sh
set -e

EMAILS_FILE=/data/emails.txt

# On first start, seed the emails file from ALLOWED_EMAILS env var.
# After admin approvals trigger a restart, the file already has content — reuse it.
if [ ! -s "$EMAILS_FILE" ]; then
  if [ -n "$ALLOWED_EMAILS" ]; then
    echo "$ALLOWED_EMAILS" | tr ',' '\n' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//' > "$EMAILS_FILE"
    echo "[auth] Seeded $(wc -l < "$EMAILS_FILE") allowed email(s) from ALLOWED_EMAILS env"
  else
    echo "[auth] WARNING: ALLOWED_EMAILS is empty and no emails file exists — no users will be allowed"
    touch "$EMAILS_FILE"
  fi
else
  echo "[auth] Using existing emails file ($(wc -l < "$EMAILS_FILE") entries)"
fi

exec /bin/oauth2-proxy \
  --authenticated-emails-file="$EMAILS_FILE" \
  --custom-templates-dir=/templates \
  --skip-auth-route="GET=^/$" \
  --skip-auth-route="POST=^/request-access$" \
  "$@"
