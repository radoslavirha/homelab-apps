#!/usr/bin/env bash
# Choose the agent pull request to review and set the step outputs `pr`, `issue`, `into`, `base`,
# `commit`, `patch`, `owned`, `debt`, `began` and `red`. Sets none when no pull request is ready.
#
# Usage: review-pick.sh [--branch <name> | --again <number>]
#   --branch  only the pull request of this branch, after its checks have finished
#   --again   this pull request, also when its diff has a verdict already
#   Without either, the first of those that wait.
# Needs what agent-pulls.sh needs.
set -euo pipefail

usage='usage: review-pick.sh [--branch <name> | --again <number>]'
branch=''
again=0
case "${1:-}" in
  '') ;;
  --branch) branch=${2:?$usage} ;;
  --again) again=${2:?$usage} ;;
  *) echo "$usage" >&2; exit 2 ;;
esac

scripts=$(dirname "$0")
# Before anything is read: what the owner writes from now on may be missing from the review.
began=$(date -u +%Y-%m-%dT%H:%M:%SZ)
pulls=$("$scripts/agent-pulls.sh" | jq -c --arg branch "$branch" --argjson again "$again" '
  select($branch == "" or .branch == $branch) | select($again == 0 or .number == $again)')

while read -r pull; do
  [ -n "$pull" ] || continue
  number=$(jq -r .number <<<"$pull")
  commit=$(jq -r .commit <<<"$pull")

  if [ "$(jq -r .busy <<<"$pull")" = true ]; then
    echo "#$number: the feedback agent works on it"
    continue
  fi
  if [ "$again" = 0 ] && [ "$(jq -r .verdict <<<"$pull")" != none ]; then
    echo "#$number: this diff has a verdict"
    continue
  fi
  checks=$("$scripts/pull-checks.sh" "$number" "$commit")
  if [ "${checks%% *}" != green ]; then
    echo "#$number: the checks are not finished, or a required one is not green"
    continue
  fi

  echo "#$number: goes to the reviewer"
  {
    jq -r '"pr=\(.number)", "issue=\(.issues | map("#\(.)") | join(", "))", "into=\(.base)",
      "base=\(.mergeBase)", "commit=\(.commit)", "patch=\(.patch)", "owned=\(.owned)", "debt=\(.debt)"' <<<"$pull"
    echo "began=$began"
    echo "red=${checks#* }"
  } >> "$GITHUB_OUTPUT"
  exit 0
done <<<"$pulls"
echo "No pull request to review."
