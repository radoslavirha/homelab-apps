#!/usr/bin/env bash
# Choose the agent pull request to review and set the step outputs `pr`, `issue`, `base`, `commit`,
# `patch` and `red`. Sets none when no pull request is ready.
#
# Usage: review-pick.sh [--branch <name> | --again <number>]
#   --branch  only the pull request of this branch, after its checks have finished
#   --again   this pull request, also when its diff has a verdict already
#   Without either, one of those that wait: another one each run, so that a pull request whose
#   review fails does not hold up the others.
# Needs GH_TOKEN, GITHUB_REPOSITORY, GITHUB_RUN_NUMBER, AGENT_BOT_NAME and a checkout with the
# history of main.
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

# shellcheck disable=SC2016 # GraphQL variables
query='query($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    pullRequests(states: OPEN, labels: ["agent-pr"], baseRefName: "main", first: 100) {
      nodes {
        number headRefName headRefOid isCrossRepository
        author { __typename login }
        closingIssuesReferences(first: 10) { nodes { number labels(first: 50) { nodes { name } } } }
        comments(last: 100) { nodes { body author { __typename login } } }
      }
    }
  }
}'

# From the agents, for an issue a finder filed. What the owner ordered stays with the owner.
# `verdicts` are the first lines of the comments that review-comment.sh made. Only a workflow of
# this repository can write as github-actions.
candidates=$(gh api graphql -f owner="${GITHUB_REPOSITORY%/*}" -f name="${GITHUB_REPOSITORY#*/}" -f query="$query" \
  | jq -c --arg bot "${AGENT_BOT_NAME%\[bot\]}" --arg branch "$branch" --argjson again "$again" \
    --argjson run "$GITHUB_RUN_NUMBER" '
  def by($login): .author.__typename == "Bot" and .author.login == $login;
  [.data.repository.pullRequests.nodes[]
    | .issues = [.closingIssuesReferences.nodes[] | {number, labels: [.labels.nodes[].name]}]
    | select(by($bot) and (.isCrossRepository | not))
    | select(any(.issues[]; .labels | index("agent-found")) and all(.issues[]; .labels | index("agent-todo") | not))
    | select($branch == "" or .headRefName == $branch)
    | select($again == 0 or .number == $again)
    | {number, commit: .headRefOid, issue: (.issues | map("#\(.number)") | join(", ")),
       verdicts: [.comments.nodes[] | select(by("github-actions")) | .body | split("\n")[0]
         | select(startswith("<!-- agent-review "))]}]
  | sort_by(.number)
  | if . == [] then . else ($run % length) as $first | .[$first:] + .[:$first] end
  | .[]')

while read -r candidate; do
  [ -n "$candidate" ] || continue
  number=$(jq -r .number <<<"$candidate")
  commit=$(jq -r .commit <<<"$candidate")

  # gh fails when a check is red or pending, and prints the list all the same. No list: gh itself failed.
  checks=$(gh pr checks "$number" -R "$GITHUB_REPOSITORY" --json name,bucket) || true
  required=$(gh pr checks "$number" -R "$GITHUB_REPOSITORY" --required --json name,bucket) || true
  if ! jq -en --argjson all "${checks:-[]}" --argjson required "${required:-[]}" '
    $all != [] and all($all[]; .bucket != "pending") and $required != [] and all($required[]; .bucket == "pass")' >/dev/null; then
    echo "#$number: the checks are not finished, or a required one is not green"
    continue
  fi

  git fetch --quiet origin "refs/pull/$number/head"
  if [ "$(git rev-parse FETCH_HEAD)" != "$commit" ]; then
    echo "#$number: a new commit has just arrived"
    continue
  fi
  # The id of the diff without its line numbers: an update from main that changes nothing here keeps it.
  base=$(git merge-base origin/main "$commit")
  patch=$(git diff "$base" "$commit" | git patch-id --verbatim | cut -d' ' -f1)
  if [ -z "$patch" ]; then
    echo "#$number: the diff is empty"
    continue
  fi
  if [ "$again" = 0 ] && jq -e --arg patch "$patch" \
    'any(.verdicts[]; contains(" patch=\($patch) "))' <<<"$candidate" >/dev/null; then
    echo "#$number: this diff has a verdict"
    continue
  fi

  echo "#$number: goes to the reviewer"
  {
    echo "pr=$number"
    echo "issue=$(jq -r .issue <<<"$candidate")"
    echo "base=$base"
    echo "commit=$commit"
    echo "patch=$patch"
    echo "red=$(jq -r 'map(select(.bucket == "fail" or .bucket == "cancel").name) | join(", ")' <<<"$checks")"
  } >> "$GITHUB_OUTPUT"
  exit 0
done <<<"$candidates"
echo "No pull request to review."
