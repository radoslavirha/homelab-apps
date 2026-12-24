#!/usr/bin/env bash
# Prints 'true' when this push to main merged a pull request whose head commit has the same
# files and already passed this workflow. Anything else prints 'false', so that the checks
# run: a direct push, a merge past a missing or red check, an outdated branch, a failed call.
#
# Needs GH_TOKEN and the GITHUB_* variables of a workflow run.
set -uo pipefail

no() {
  echo "Not tested yet: $1" >&2
  echo false
  exit 0
}

[ "$GITHUB_EVENT_NAME" = push ] && [ "$GITHUB_REF" = refs/heads/main ] || no "not a push to main"

repo="repos/$GITHUB_REPOSITORY"
workflow="${GITHUB_WORKFLOW_REF%@*}"
workflow="${workflow##*/}"

head=$(gh api "$repo/commits/$GITHUB_SHA/pulls" \
  --jq "[.[] | select(.merge_commit_sha == \"$GITHUB_SHA\" and .merged_at != null)][0].head.sha // empty") \
  || no "could not read the pull request"
[ -n "$head" ] || no "no pull request was merged as $GITHUB_SHA"

main_tree=$(gh api "$repo/git/commits/$GITHUB_SHA" --jq .tree.sha) || no "could not read $GITHUB_SHA"
head_tree=$(gh api "$repo/git/commits/$head" --jq .tree.sha) || no "could not read $head"
[ "$main_tree" = "$head_tree" ] || no "main differs from the pull request"

# Not the filter `status=success` of the API: it leaves out some runs that passed.
passed=$(gh api "$repo/actions/workflows/$workflow/runs?head_sha=$head" --jq '[.workflow_runs[] | select(.conclusion == "success")] | length') \
  || no "could not read the runs of $workflow"
[ "$passed" -gt 0 ] || no "$workflow did not pass on $head"

echo "$workflow already passed on the same files, in $head" >&2
echo true
