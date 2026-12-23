#!/usr/bin/env bash
# headersHelper of the knowledge-base MCP servers: sign in and print the Authorization
# header. Claude Code runs it at every connection and again after a 401, so a run may
# outlive its first token. It has 10 seconds.
#
# Reads knowledge-bases.json and app-password beside it.
set -euo pipefail

dir=$(dirname "$0")
setting() { jq -re --arg name "$1" '.[$name]' "$dir/knowledge-bases.json"; }
url=$(setting tokenUrl)
client=$(setting clientId)
user=$(setting username)

# Without the profile scope the token gets the wrong audience.
curl -sS --fail -m 8 "$url" -d grant_type=client_credentials \
  --data-urlencode "client_id=$client" --data-urlencode "username=$user" \
  --data-urlencode "password@$dir/app-password" \
  --data-urlencode 'scope=openid profile email roles' |
  jq -ce '{Authorization: "Bearer \(.access_token // error("no token in the answer"))"}'
