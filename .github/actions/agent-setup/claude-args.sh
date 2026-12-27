#!/usr/bin/env bash
# Set the step output `args`: the Claude arguments all agents share, for tools and MCP servers.
# A knowledge base that does not answer is left out with a warning; the run goes on. The step
# output `knowledge-bases` is `complete` only when all of them answer.
#
# Usage: claude-args.sh <directory with knowledge-base-headers, knowledge-bases.json and app-password>
set -euo pipefail

headers=$1/knowledge-base-headers
config=$1/knowledge-bases.json
tools=Bash,Read,Edit,Write,Glob,Grep,Skill,Task,TodoWrite,mcp__context7__resolve-library-id,mcp__context7__query-docs
knowledge_bases=incomplete
servers='{"context7":{"type":"http","url":"https://mcp.context7.com/mcp"}}'

# The log is public. GitHub masks the secret as a whole only, so mask each value taken from it.
jq -r '[.clientId, .username] + ([.tokenUrl, .servers[]] | map(., split("/")[2]))
  | map(values) | unique[] | "::add-mask::\(.)"' "$config" || true

if header=$("$headers"); then
  token=$(jq -r '.Authorization | sub("^Bearer "; "")' <<<"$header")
  echo "::add-mask::$token"
  knowledge_bases=complete
  while IFS=$'\t' read -r kb url; do
    if curl -sS --fail -m 20 --retry 2 -o /dev/null "$url" -H @<(echo "Authorization: Bearer $token") \
      -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
      -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'; then
      servers=$(jq -c --arg name "$kb" --arg url "$url" --arg headers "$headers" \
        '.[$name] = {type: "http", url: $url, headersHelper: $headers}' <<<"$servers")
      for tool in search read list links conventions; do tools+=,mcp__${kb}__$tool; done
    else
      echo "::warning::Knowledge base $kb does not answer. The agent runs without it."
      knowledge_bases=incomplete
    fi
  done < <(jq -r '.servers | to_entries[] | [.key, .value] | @tsv' "$config")
else
  echo "::warning::Sign-in to the knowledge bases failed. The agent runs without them."
fi

# Issues and pull requests are found with agent-search and read with agent-thread, which leave
# out what strangers wrote. These rules block the usual ways around them, not every one: the
# prompt forbids the rest.
denied='Bash(gh issue view *),Bash(gh pr view *),Bash(gh pr diff *),'
denied+='Bash(gh issue list *),Bash(gh pr list *),Bash(gh search issues *),Bash(gh search prs *),'
denied+='Bash(gh api search/*),Bash(gh api --paginate *)'
for path in repos /repos; do
  for thread in issues pulls; do denied+=",Bash(gh api $path/*/$thread*)"; done
done
{
  echo 'args<<__CLAUDE_ARGS__'
  echo "--allowedTools \"$tools\""
  echo "--disallowedTools \"$denied\""
  echo "--mcp-config '$(jq -c '{mcpServers: .}' <<<"$servers")'"
  echo __CLAUDE_ARGS__
  echo "knowledge-bases=$knowledge_bases"
} >> "$GITHUB_OUTPUT"
