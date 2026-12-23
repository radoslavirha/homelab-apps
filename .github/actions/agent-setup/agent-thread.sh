#!/usr/bin/env bash
# Print an issue or pull request with what the owner and the agents' bot wrote in it.
# The repositories are public and the agents hold credentials, so text from anyone
# else is left out, and only counted.
#
# Usage: agent-thread [-R owner/repo] <number>
# Needs GH_TOKEN, GITHUB_REPOSITORY, GITHUB_REPOSITORY_OWNER and AGENT_BOT_NAME.
set -euo pipefail

repo=$GITHUB_REPOSITORY
if [ "${1:-}" = -R ]; then repo=${2:?usage: agent-thread [-R owner/repo] <number>}; shift 2; fi
number=${1:?usage: agent-thread [-R owner/repo] <number>}

all() { gh api --paginate "repos/$repo/$1?per_page=100" | jq -s 'add // []'; }

issue=$(gh api "repos/$repo/issues/$number")
comments=$(all "issues/$number/comments")
reviews='[]'
review_comments='[]'
if jq -e .pull_request <<<"$issue" >/dev/null; then
  reviews=$(all "pulls/$number/reviews")
  review_comments=$(all "pulls/$number/comments")
fi

jq -rn --arg owner "$GITHUB_REPOSITORY_OWNER" --arg bot "$AGENT_BOT_NAME" \
  --slurpfile issue <(echo "$issue") --slurpfile comments <(echo "$comments") \
  --slurpfile reviews <(echo "$reviews") --slurpfile review_comments <(echo "$review_comments") '
  def trusted: .user.login as $login | $login == $owner or $login == $bot;
  def text: if (.body // "") == "" then "(no text)" else .body end;
  $issue[0] as $i
  | ($comments[0] | map(. + {kind: "Comment", at: .created_at}))
    + ($reviews[0] | map(. + {kind: "Review (\(.state))", at: .submitted_at}))
    + ($review_comments[0] | map(. + {at: .created_at,
        kind: "Review comment on \(.path):\(.line // .original_line // "file")\(
          if .in_reply_to_id then ", reply to \(.in_reply_to_id)" else "" end)"}))
  | sort_by(.at // "") as $entries
  | "# #\($i.number) \(if $i | trusted then $i.title else "(title hidden)" end)",
    "\(if $i.pull_request then "Pull request" else "Issue" end) by \($i.user.login), \($i.state)\(
      if $i.pull_request.merged_at then " (merged)" elif $i.state_reason then " (\($i.state_reason))" else "" end), created \($i.created_at)",
    "Labels: \([$i.labels[].name] | join(", "))",
    "",
    (if $i | trusted then $i | text
     else "(Body hidden: the author is neither the owner nor the agents'"'"' bot.)" end),
    ($entries[] | select(trusted) | "", "## \(.kind), id \(.id), by \(.user.login), \(.at)", text),
    ([$entries[] | select(trusted | not)] | length
      | if . > 0 then "", "(\(.) comments or reviews by others are hidden.)" else empty end)'
