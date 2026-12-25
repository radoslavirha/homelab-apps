#!/usr/bin/env bash
# Search or list the issues and pull requests, open and closed, that the owner and the
# agents' bot opened. Prints one line per hit, never a body.
#
# Usage: agent-search [-R owner/repo] [words and GitHub search qualifiers]
#   agent-search 'is:issue is:open label:agent-found,agent-todo'
#   agent-search -R owner/repo 'src/File.ts timeout'
# Needs GH_TOKEN, GITHUB_REPOSITORY, GITHUB_REPOSITORY_OWNER and AGENT_BOT_NAME.
set -euo pipefail

usage='usage: agent-search [-R owner/repo] [words and GitHub search qualifiers]'
repo=$GITHUB_REPOSITORY
if [ "${1:-}" = -R ]; then repo=${2:?$usage}; shift 2; fi
case "${1:-}" in --*) echo "$usage" >&2; exit 2 ;; esac

# Several author qualifiers mean "any of them". The filter below repeats the check, because
# the caller can add qualifiers of their own.
query="repo:$repo author:$GITHUB_REPOSITORY_OWNER author:app/${AGENT_BOT_NAME%\[bot\]} $*"

gh api -X GET search/issues -f q="$query" -f per_page=100 \
  | jq -r --arg owner "$GITHUB_REPOSITORY_OWNER" --arg bot "$AGENT_BOT_NAME" '
  (.items | map(select(.user.login | . == $owner or . == $bot))) as $hits
  | ($hits[] | "#\(.number) \(if .pull_request then "pull request" else "issue" end), \(.state)\(
      if .pull_request.merged_at then " (merged)" elif .state_reason then " (\(.state_reason))" else "" end
      ), by \(.user.login), created \(.created_at), updated \(.updated_at), labels: \(
      [.labels[].name] | join(", ") | if . == "" then "none" else . end)\n  \(.title)"),
    (if $hits == [] then "No hits." else empty end),
    (if .total_count > (.items | length)
     then "(Only the first \(.items | length) of \(.total_count) hits. Narrow the search.)" else empty end)'
