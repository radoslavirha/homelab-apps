#!/usr/bin/env bash
# Do what follows from the verdicts on the open pull requests of the agents. No model decides here.
#
#   merge         merged, when neither merge-rules.sh nor the reviewer calls the change sensitive
#                 and every check is green on this commit. A branch behind its base is brought up
#                 to date first; the run after its checks merges it. GitHub holds the App that
#                 merges to the same: the rules of the branch ask for green checks on its tip, for
#                 the check `Agent review`, and for the owner's approval of files in CODEOWNERS
#   not-worth-it  closed, and its issue as not planned
#   fix           goes to the feedback agent, once. So does a conflict or a red check
#   owner         gets the label agent-needs-human, and so does what is still wrong after that round
#
# Everything is read from GitHub again each run, so a run that fails is made up for by the next.
# Nothing happens unless AGENT_MERGE is `on`, except for pull requests into the branch agent-test.
#
# Needs what agent-pulls.sh needs, and AGENT_MERGE, MERGE_METHOD, MERGE_TOKEN of the App that may
# merge, and UPDATE_TOKEN of an App, for an update by the workflow itself would start no checks.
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
  IFS=$'\t' read -r number base commit merge_base verdict sensitive repairs owned debt busy < <(
    jq -r '[.number, .base, .commit, .mergeBase, .verdict, .sensitive, .repairs, .owned, .debt, .busy] | @tsv' <<<"$pull")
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

  reasons=$("$scripts/merge-rules.sh" "$merge_base" "$commit" "$owned" "$debt" "${labels[@]}")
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

  # Only a workflow of this repository can set this check, so the App that merges cannot do it alone.
  gh api -X POST "repos/$GITHUB_REPOSITORY/check-runs" -f name='Agent review' -f head_sha="$commit" \
    -f status=completed -f conclusion=success -f 'output[title]=May be merged' \
    -f "output[summary]=The verdict on this diff is a comment on #$number." --silent
  # The commit that was reviewed and checked, or none: GitHub refuses when the branch has moved on.
  if ! answer=$(GH_TOKEN=$MERGE_TOKEN gh api -X PUT "repos/$GITHUB_REPOSITORY/pulls/$number/merge" \
    -f sha="$commit" -f merge_method="$MERGE_METHOD" 2>&1); then
    echo "#$number: $answer" >&2
    # Somebody has requested changes, or GitHub never asked for the review of the owner, because the
    # line in CODEOWNERS is newer than the pull request. A yes in a comment changes neither.
    [[ "$answer" == *'code owner review'* || "$answer" == *'requesting changes'* ]] || exit 1
    # shellcheck disable=SC2016 # backticks for Markdown
    wait_for_owner 'Only the owner can merge it: it changes files in `.github/CODEOWNERS`, or a review requests changes. **Question:** will you merge it, or what should change?'
    continue
  fi
  echo "#$number: merged"
  git fetch --quiet origin "+refs/heads/$base:refs/remotes/origin/$base"
done <<<"$pulls"

if [ -n "$behind" ] && [ -z "$checking" ]; then
  IFS=$'\t' read -r number commit < <(jq -r '[.number, .commit] | @tsv' <<<"$behind")
  if answer=$(GH_TOKEN=$UPDATE_TOKEN gh api -X PUT "repos/$GITHUB_REPOSITORY/pulls/$number/update-branch" \
    -f expected_head_sha="$commit" 2>&1); then
    echo "#$number: brought up to date"
  else
    # 422: the branch has moved on, or a merge of this run made a conflict. The next run sees which.
    echo "#$number: $answer" >&2
    [[ "$answer" == *'HTTP 422'* ]] || exit 1
  fi
fi
