#!/usr/bin/env bash
# Print the answer of a reviewer's run as JSON on one line. Fails when it does not count:
# - the knowledge bases did not answer, so a reason against the change may be missing
# - the run ended without an answer
# - the verdict does not follow from the answers to the questions
#
# Usage: review-answer.sh <execution file of the run>
set -euo pipefail

report=${1:?usage: review-answer.sh <execution file of the run>}

no_verdict() {
  echo "::error::No verdict: $1 A later run tries again." >&2
  exit 1
}

# The last search in each knowledge base of the run must have worked.
jq -e '
  [.[] | select(.type == "user") | .message.content | arrays[]
    | select(.type == "tool_result" and .is_error != true) | .tool_use_id] as $worked
  | [.[] | select(.type == "assistant") | .message.content[]?
      | select(.type == "tool_use")] as $calls
  | [.[] | select(.type == "system" and .subtype == "init") | .mcp_servers[].name | select(endswith("-kb"))]
  | . != [] and all(.[]; "mcp__\(.)__search" as $search
      | [$calls[] | select(.name == $search)] | last.id | IN($worked[]))' "$report" >/dev/null \
  || no_verdict 'the knowledge bases did not answer, or were not asked.'

answer=$(jq -c 'map(select(.type == "result")) | last | select(.is_error != true) | .structured_output // empty' "$report")
[ -n "$answer" ] || no_verdict 'the run ended without an answer.'

jq -e '
  .questions as $q
  | [$q.worthIt, $q.notAnotherPatch, $q.fitsDecisions, $q.isNew, $q.isCorrect | .answer] as $answers
  | {
      "merge": (all($answers[]; . == "yes") and (.sensitive.answer | IN("yes", "no", "unsure"))),
      "not-worth-it": ($q.worthIt.answer == "no"),
      "fix": (.findings != [] and $answers[:3] == ["yes", "yes", "yes"]
        and ($answers[3] == "no" or $answers[3:] == ["yes", "no"])),
      "owner": (.question != "")
    }[.verdict]' <<<"$answer" >/dev/null \
  || no_verdict 'it does not follow from the answers to the questions.'

echo "$answer"
