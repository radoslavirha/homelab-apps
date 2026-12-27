#!/usr/bin/env bash
# Turn a reviewer's answer, read from stdin, into the comment for the pull request.
# review-pick.sh finds the first line again.
#
# Usage: review-comment.sh <commit> <patch id> <URL of the run>
set -euo pipefail

usage='usage: review-comment.sh <commit> <patch id> <URL of the run>'

jq -er --arg commit "${1:?$usage}" --arg patch "${2:?$usage}" --arg run "${3:?$usage}" '
  def line: gsub("\\s*\n\\s*"; " ");
  def asked($title): "- **\($title)** \(.answer). \(.evidence | line)";
  "<!-- agent-review verdict=\(.verdict) commit=\($commit) patch=\($patch) -->",
  "**Agent review: `\(.verdict)`.** \(.summary | line)",
  (if .verdict == "owner" then "", "**Question:** \(.question)" else empty end),
  (if .verdict == "fix" then "", (.findings[] | "- [ ] `\(.location)`: \(.problem | line) \(.change | line)") else empty end),
  "",
  "<details><summary>Evidence</summary>",
  "",
  (.questions
    | (.worthIt | asked("Worth it?")),
      (.notAnotherPatch | asked("More than the next patch on the same spot?")),
      (.fitsDecisions | asked("Fits the decisions?")),
      (.isNew | asked("New?")),
      (.isCorrect | asked("Correct?"))),
  "",
  "</details>",
  "",
  "Commit \($commit), [run](\($run)). A trial: nothing is merged, changed or closed because of this comment."'
