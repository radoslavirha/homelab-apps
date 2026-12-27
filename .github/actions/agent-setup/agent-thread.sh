#!/usr/bin/env bash
# Print an issue or pull request with what the owner and the agents' bot wrote in it, and the
# reviewer's verdicts, which a workflow of the repository posts.
# The repositories are public and the agents hold credentials, so text from anyone
# else is left out, and only counted. So is the body of a Renovate pull request: it runs
# with the owner's account, but quotes the release notes of other projects.
#
# Usage: agent-thread [-R owner/repo] [--diff] <number>
#   --diff  print the diff of a pull request by the owner or the bot instead
# Needs GH_TOKEN, GITHUB_REPOSITORY, GITHUB_REPOSITORY_OWNER and AGENT_BOT_NAME.
set -euo pipefail

usage='usage: agent-thread [-R owner/repo] [--diff] <number>'
repo=$GITHUB_REPOSITORY
diff=false
while true; do
  case "${1:-}" in
    -R) repo=${2:?$usage}; shift 2 ;;
    --diff) diff=true; shift ;;
    *) break ;;
  esac
done
number=${1:?$usage}

all() { gh api --paginate "repos/$repo/$1?per_page=100" | jq -s 'add // []'; }

issue=$(gh api "repos/$repo/issues/$number")

if [ "$diff" = true ]; then
  if ! jq -e --arg owner "$GITHUB_REPOSITORY_OWNER" --arg bot "$AGENT_BOT_NAME" \
    '.user.login | . == $owner or . == $bot' <<<"$issue" >/dev/null; then
    echo "Diff hidden: the author is neither the owner nor the agents' bot." >&2
    exit 1
  fi
  exec gh api -H 'Accept: application/vnd.github.diff' "repos/$repo/pulls/$number"
fi

comments=$(all "issues/$number/comments")
reviews='[]'
review_comments='[]'
branch=''
if jq -e .pull_request <<<"$issue" >/dev/null; then
  branch=$(gh api "repos/$repo/pulls/$number" --jq .head.ref)
  reviews=$(all "pulls/$number/reviews")
  review_comments=$(all "pulls/$number/comments")
fi

jq -rn --arg owner "$GITHUB_REPOSITORY_OWNER" --arg bot "$AGENT_BOT_NAME" --arg branch "$branch" \
  --slurpfile issue <(echo "$issue") --slurpfile comments <(echo "$comments") \
  --slurpfile reviews <(echo "$reviews") --slurpfile review_comments <(echo "$review_comments") '
  def trusted: .user.login as $login | $login == $owner or $login == $bot
    or ($login == "github-actions[bot]" and ((.body // "") | startswith("<!-- agent-review ")));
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
    (if ($i | trusted) and ($branch | startswith("renovate/"))
     then "(Body hidden: a Renovate pull request quotes the release notes of other projects.)"
     elif $i | trusted then $i | text
     else "(Body hidden: the author is neither the owner nor the agents'"'"' bot.)" end),
    ($entries[] | select(trusted) | "", "## \(.kind), id \(.id), by \(.user.login), \(.at)", text),
    ([$entries[] | select(trusted | not)] | length
      | if . > 0 then "", "(\(.) comments or reviews by others are hidden.)" else empty end)'
