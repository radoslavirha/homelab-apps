#!/usr/bin/env bash
# Print the state of the checks of a pull request as one word, and the names of the red ones after it:
#   pending  some still run, or none was found
#   red      a required check is not green
#   green    every required one is green. Others may be red
#
# Usage: pull-checks.sh <number> <commit>
# Needs GH_TOKEN and GITHUB_REPOSITORY.
set -euo pipefail

usage='usage: pull-checks.sh <number> <commit>'
number=${1:?$usage}
commit=${2:?$usage}

# gh fails when a check is red or pending, and prints the list all the same. No list: gh itself failed.
checks=$(gh pr checks "$number" -R "$GITHUB_REPOSITORY" --json name,bucket) || true
required=$(gh pr checks "$number" -R "$GITHUB_REPOSITORY" --required --json name,bucket) || true
# A label starts this workflow too, and its job is then skipped. gh shows that newest run, so a red
# one on the same commit would be hidden behind it.
regression=$(gh api "repos/$GITHUB_REPOSITORY/commits/$commit/check-runs?check_name=Regression%20test&filter=all")

jq -rn --argjson all "${checks:-[]}" --argjson required "${required:-[]}" --argjson regression "$regression" '
  ($regression.check_runs | map(select(.conclusion != "skipped")) | sort_by(.started_at) | last
    | {name: "Regression test", bucket: (
        if . == null or .status != "completed" then "pending"
        elif .conclusion == "success" then "pass"
        else "fail" end)}) as $test
  | ($all | map(select(.name != $test.name))) as $others
  | [$others[], $test | select(.bucket == "fail" or .bucket == "cancel").name] | unique | join(", ") as $red
  | (if $others == [] or $required == [] or any($others[], $test; .bucket == "pending") then "pending"
     elif any($required[]; .bucket != "pass") then "red"
     else "green" end) as $state
  | "\($state) \($red)"'
