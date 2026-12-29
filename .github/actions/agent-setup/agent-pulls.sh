#!/usr/bin/env bash
# Print the open pull requests of the agents that the reviewer handles, one JSON object per line:
# by the agents' bot, with the label agent-pr, for an issue labelled agent-found. What the owner
# ordered (agent-todo) stays with the owner. Another one comes first each run, so that one that
# fails does not hold up the others.
#
#   number, branch, commit, labels
#   base      the branch it goes into: main, or agent-test for a test of the agents
#   issues    the issues it fixes that a finder or a session of the owner filed
#   debt      they are all small debt: the owner set the label `debt`. The agents can set it too, so
#             who set it last decides
#   mergeBase, patch
#             where it left the base branch, and the id of its diff. The id has no line numbers: an
#             update from the base branch that changes nothing here keeps it
#   verdict   the reviewer's word on this diff, or `none`
#   repairs   the repair rounds since the owner last wrote
#   owned     GitHub has asked the owner to review it, for a file in .github/CODEOWNERS
#   busy      the feedback agent works on it, or is about to
#
# Needs GH_TOKEN, GITHUB_REPOSITORY, GITHUB_REPOSITORY_OWNER, GITHUB_RUN_NUMBER, AGENT_BOT_NAME and
# a checkout with the history of the base branches.
set -euo pipefail

issue='number
  labels(first: 50) { nodes { name } }
  timelineItems(itemTypes: [LABELED_EVENT], last: 50) { nodes { ... on LabeledEvent {
    label { name } author: actor { __typename login } } } }
  comments(last: 50) { nodes { body createdAt lastEditedAt author { __typename login } } }'
# shellcheck disable=SC2016 # GraphQL variables
pulls=$(gh api graphql -f owner="${GITHUB_REPOSITORY%/*}" -f name="${GITHUB_REPOSITORY#*/}" -f query='
  query($owner: String!, $name: String!) {
    repository(owner: $owner, name: $name) {
      pullRequests(states: OPEN, labels: ["agent-pr"], first: 100) {
        nodes {
          number body isDraft baseRefName headRefName headRefOid isCrossRepository
          author { __typename login }
          labels(first: 50) { nodes { name } }
          closingIssuesReferences(first: 10) { nodes { '"$issue"' } }
          comments(last: 100) { nodes { body createdAt lastEditedAt author { __typename login } } }
          reviews(last: 50) { nodes { state body submittedAt lastEditedAt author { __typename login } } }
          reviewRequests(first: 50) { nodes { asCodeOwner } }
        }
      }
    }
  }' | jq -c --arg bot "${AGENT_BOT_NAME%\[bot\]}" '
  .data.repository.pullRequests.nodes[]
  | select(.author.__typename == "Bot" and .author.login == $bot and (.isCrossRepository or .isDraft | not))
  | select(.baseRefName | IN("main", "agent-test"))
  | .issues = .closingIssuesReferences.nodes')

running=$(gh run list -R "$GITHUB_REPOSITORY" --workflow 'Agent feedback' --limit 50 --json status,displayTitle \
  | jq -c '[.[] | select(.status != "completed") | .displayTitle]')

while read -r pull; do
  [ -n "$pull" ] || continue
  number=$(jq -r .number <<<"$pull")
  base=$(jq -r .baseRefName <<<"$pull")
  commit=$(jq -r .headRefOid <<<"$pull")

  # GitHub links an issue only to a pull request into the default branch.
  if [ "$base" != main ]; then
    for n in $(jq -r '[.body | scan("(?i)\\b(?:fix(?:e[sd])?|close[sd]?|resolve[sd]?):?\\s+#([0-9]+)")[0]] | unique[]' <<<"$pull"); do
      # shellcheck disable=SC2016 # GraphQL variables
      found=$(gh api graphql -f owner="${GITHUB_REPOSITORY%/*}" -f name="${GITHUB_REPOSITORY#*/}" -F number="$n" -f query='
        query($owner: String!, $name: String!, $number: Int!) {
          repository(owner: $owner, name: $name) { issue(number: $number) { '"$issue"' } }
        }') || { echo "#$number: #$n is no issue" >&2; continue; }
      pull=$(jq -c --argjson found "$found" '.issues += [$found.data.repository.issue]' <<<"$pull")
    done
  fi
  jq -e '[.issues[] | [.labels.nodes[].name]]
    | any(.[]; index("agent-found")) and all(.[]; index("agent-todo") | not)' <<<"$pull" >/dev/null || continue

  git fetch --quiet origin "+refs/heads/$base:refs/remotes/origin/$base" "+refs/pull/$number/head:refs/agent-pulls/$number"
  if [ "$(git rev-parse "refs/agent-pulls/$number")" != "$commit" ]; then
    echo "#$number: a new commit has just arrived" >&2
    continue
  fi
  merge_base=$(git merge-base "origin/$base" "$commit")
  patch=$(git diff "$merge_base" "$commit" | git patch-id --verbatim | cut -d' ' -f1)
  if [ -z "$patch" ]; then
    echo "#$number: the diff is empty" >&2
    continue
  fi

  # Only a workflow of this repository can write as github-actions, so only its comments count. An
  # edited one is no verdict: the agents' token may edit the comments of others, and the author stays
  # the same. It still counts as a repair, else an edit would allow another round.
  # When the owner writes after a review began, its verdict no longer holds: what they said may
  # change it. With the label agent-needs-human their word is not worked in yet. The E2E check
  # comments as the owner.
  jq -c --arg patch "$patch" --arg mergeBase "$merge_base" --arg owner "$GITHUB_REPOSITORY_OWNER" --argjson running "$running" '
    def by($type; $login): .author.__typename == $type and .author.login == $login;
    [.labels.nodes[].name] as $labels
    | ([.comments.nodes[], (.reviews.nodes[] | select(.state != "APPROVED" or .body != "")), .issues[].comments.nodes[]
        | select(by("User"; $owner) and (.body | contains("<!-- e2e-check") | not))
        | .createdAt, .submittedAt, .lastEditedAt] | max // "") as $ownerAt
    | [.comments.nodes[] | select(by("Bot"; "github-actions"))] as $own
    | ([$own[] | select(.lastEditedAt == null) | .body | split("\n")[0]
        | capture("^<!-- agent-review verdict=(?<verdict>[a-z-]+) commit=[0-9a-f]+ patch=(?<patch>[0-9a-f]+) began=(?<began>[0-9TZ:-]+) sensitive=(?<sensitive>[a-z-]+) -->$")
        | select(.patch == $patch) | select(.began > $ownerAt or ($labels | index("agent-needs-human")))]
      | last // {verdict: "none", sensitive: "none"}) as $review
    | {number, branch: .headRefName, commit: .headRefOid, labels: $labels, base: .baseRefName,
       issues: [.issues[] | select([.labels.nodes[].name] | index("agent-found")) | .number],
       debt: all(.issues[]; any(.labels.nodes[]; .name == "debt")
         and ([.timelineItems.nodes[] | select(.label.name == "debt")] | last | by("User"; $owner))),
       mergeBase: $mergeBase, patch: $patch,
       verdict: $review.verdict, sensitive: $review.sensitive,
       repairs: ([$own[] | select(.createdAt > $ownerAt and (.body | startswith("<!-- agent-review repair -->")))] | length),
       owned: any(.reviewRequests.nodes[]; .asCodeOwner),
       busy: ([.number, .issues[].number | "Agent feedback #\(.)"] | any(.[]; IN($running[])))}' <<<"$pull"
done <<<"$pulls" | jq -sc --argjson run "$GITHUB_RUN_NUMBER" '
  sort_by(.number) | if . == [] then . else ($run % length) as $first | .[$first:] + .[:$first] end | .[]'
