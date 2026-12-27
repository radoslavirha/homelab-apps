#!/usr/bin/env bash
# Do what follows from the verdicts on the open pull requests of the agents. No model decides here.
#
#   merge         merged, when neither merge-rules.sh nor the reviewer calls the change sensitive
#                 and every check is green on this commit. A branch behind its base is brought up
#                 to date first; the run after its checks merges it
#   not-worth-it  closed, and its issue as not planned
#   fix           goes to the feedback agent, once. So does a conflict or a red check
#   owner         gets the label agent-needs-human, and so does what is still wrong after that round
#
# Everything is read from GitHub again each run, so a run that fails is made up for by the next.
# Nothing happens unless AGENT_MERGE is `on`, except for pull requests into the branch agent-test.
#
# Needs what agent-pulls.sh needs, and AGENT_MERGE, MERGE_METHOD, MERGE_TOKEN of the App that may
# merge, a git identity, and an origin that git may push to.
set -euo pipefail

scripts=$(dirname "$0")

comment() { # <text>
  gh pr comment "$number" -R "$GITHUB_REPOSITORY" --body "$1"
}

wait_for_owner() { # [<question>]
  [ -z "${1:-}" ] || comment "<!-- agent-review question -->
**Waits for the owner.** $1"
  gh api -X POST "repos/$GITHUB_REPOSITORY/issues/$number/labels" -f 'labels[]=agent-needs-human' --silent
  echo "#$number: waits for the owner"
}

repair() { # <what is wrong>
  if [ "$repairs" -gt 0 ]; then
    wait_for_owner "The feedback agent had its round, and there is still something open: $1. **Question:** what should it do, or should this pull request be closed?"
    return
  fi
  # The comment first: without it the agent would not know what to repair, nor a later run that it had its round.
  comment "<!-- agent-review repair -->
**Repair round.** The feedback agent gets one round for: $1."
  gh workflow run 'Agent feedback' -R "$GITHUB_REPOSITORY" -f pr="$number"
  echo "#$number: goes to the feedback agent for $1"
}

pulls=$("$scripts/agent-pulls.sh")
checking=''
behind=''

while read -r pull; do
  [ -n "$pull" ] || continue
  IFS=$'\t' read -r number base commit merge_base verdict sensitive repairs busy < <(
    jq -r '[.number, .base, .commit, .mergeBase, .verdict, .sensitive, .repairs, .busy] | @tsv' <<<"$pull")
  labels=()
  while IFS= read -r label; do labels+=("$label"); done < <(jq -r '.labels[]' <<<"$pull")

  if [ "$AGENT_MERGE" != on ] && [ "$base" != agent-test ]; then
    echo "#$number: verdict $verdict, a trial"
    continue
  fi
  if [ "$busy" = true ]; then
    echo "#$number: the feedback agent works on it"
    continue
  fi
  if [[ " ${labels[*]} " == *' agent-needs-human '* ]]; then
    echo "#$number: waits for the owner"
    continue
  fi

  case "$verdict" in
    not-worth-it)
      # The issue first: a closed pull request does not come up again.
      for issue in $(jq -r '.issues[]' <<<"$pull"); do
        gh issue close "$issue" -R "$GITHUB_REPOSITORY" --reason 'not planned' --comment "Not worth a change, says the review of #$number."
      done
      gh pr close "$number" -R "$GITHUB_REPOSITORY"
      continue
      ;;
    owner)
      wait_for_owner
      continue
      ;;
    fix)
      repair 'the findings of the last review'
      continue
      ;;
  esac

  # What is left has the verdict merge, or none yet.
  status=0
  tree=$(git merge-tree --write-tree --name-only --no-messages "origin/$base" "$commit") || status=$?
  if [ "$status" = 1 ]; then
    # shellcheck disable=SC2016 # backticks for Markdown
    repair "a conflict with \`$base\` in $(sed '1d; s/^/\`/; s/$/\`/' <<<"$tree" | paste -sd, - | sed 's/,/, /g')"
    continue
  fi
  [ "$status" = 0 ] || exit "$status"

  checks=$("$scripts/pull-checks.sh" "$number" "$commit")
  state=${checks%% *}
  red=${checks#* }
  if [ "$state" = pending ]; then
    echo "#$number: the checks are not finished"
    # Only one is brought up to date at a time: each merge puts the others behind again.
    [ "$verdict" != merge ] || ! git merge-base --is-ancestor "origin/$base" "$commit" || checking=$number
    continue
  fi
  # A red check that is not required goes to the reviewer first.
  if [ "$state" = red ] || { [ "$verdict" = merge ] && [ -n "$red" ]; }; then
    repair "red checks (${red:-a required one did not run})"
    continue
  fi
  if [ "$verdict" != merge ]; then
    echo "#$number: has no verdict yet"
    continue
  fi

  reasons=$("$scripts/merge-rules.sh" "$merge_base" "$commit" "${labels[@]}")
  if [ -n "$reasons" ] || [ "$sensitive" != no ]; then
    # The verdict comment names the reasons.
    wait_for_owner
    continue
  fi
  if [[ " ${labels[*]} " == *' needs-e2e '* ]]; then
    echo "#$number: waits for its E2E check"
    continue
  fi

  if ! git merge-base --is-ancestor "origin/$base" "$commit"; then
    echo "#$number: is behind $base"
    behind=${behind:-$pull}
    continue
  fi

  # The commit that was reviewed and checked, or none: GitHub refuses when the branch has moved on.
  GH_TOKEN=$MERGE_TOKEN gh api -X PUT "repos/$GITHUB_REPOSITORY/pulls/$number/merge" \
    -f sha="$commit" -f merge_method="$MERGE_METHOD" --silent
  echo "#$number: merged"
  git fetch --quiet origin "+refs/heads/$base:refs/remotes/origin/$base"
done <<<"$pulls"

if [ -n "$behind" ] && [ -z "$checking" ]; then
  IFS=$'\t' read -r number branch base commit < <(jq -r '[.number, .branch, .base, .commit] | @tsv' <<<"$behind")
  # Again, for a merge in this run has moved the base. Without a checkout, so nothing of the pull
  # request lands on the disk, and without force, so a branch that has moved on is left alone.
  if tree=$(git merge-tree --write-tree --no-messages "origin/$base" "$commit"); then
    update=$(git commit-tree "$tree" -p "$commit" -p "origin/$base" -m "Merge branch '$base' into $branch")
    git push --quiet origin "$update:refs/heads/$branch"
    echo "#$number: brought up to date with $base"
  fi
fi
