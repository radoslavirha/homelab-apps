#!/usr/bin/env bash
# Turn a reviewer's answer, read from stdin, into the comment for the pull request.
# agent-pulls.sh finds the first line again.
#
# Usage: review-comment.sh <commit> <patch id> <began> <URL of the run> <mode> <reasons>
#   began    when the review began, as ISO 8601 in UTC
#   mode     `on`, what follows from the verdict happens. Anything else, it is a trial
#   reasons  what merge-rules.sh printed
set -euo pipefail

usage='usage: review-comment.sh <commit> <patch id> <began> <URL of the run> <mode> <reasons>'

jq -er --arg commit "${1:?$usage}" --arg patch "${2:?$usage}" --arg began "${3:?$usage}" --arg run "${4:?$usage}" \
  --arg mode "${5:?$usage}" --arg reasons "${6?$usage}" '
  def line: gsub("\\s*\n\\s*"; " ");
  def asked($title): "- **\($title)** \(.answer). \(.evidence | line)";
  def reasons: ($reasons | split("\n") | map(select(. != "")))
    + (if .sensitive.answer == "no" then [] else ["the answer to the last question above"] end);
  def next: {
    "merge": (if reasons == [] then "it is merged once its branch is up to date, every check is green and no E2E check is open."
      else "it waits for the owner because of \(reasons | join(", "))." end),
    "not-worth-it": "it is closed, and its issue as not planned.",
    "fix": "the feedback agent gets one round to repair it.",
    "owner": "it waits for the answer of the owner, in a comment here."
  }[.verdict];
  "<!-- agent-review verdict=\(.verdict) commit=\($commit) patch=\($patch) began=\($began) sensitive=\(.sensitive.answer) -->",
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
  (.sensitive | asked("Could it break what no check sees?")),
  "",
  "</details>",
  "",
  (if $mode == "on" then "Next: \(next)" else "A trial, nothing follows by itself. Otherwise: \(next)" end)
    + " Commit \($commit), [run](\($run))."'
