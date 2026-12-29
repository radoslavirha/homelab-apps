#!/usr/bin/env bash
# Say why a change may not merge without the owner, one reason per line. No output: it may.
# Which files the owner has to approve stands in .github/CODEOWNERS. Here is what GitHub cannot
# tell from the names of files. What both miss, the reviewer has to see (`sensitive`).
#
# Usage: merge-rules.sh <merge base> <commit> <owned> <debt> [<label of the pull request>...]
#   owned  `true` when GitHub has asked the owner to review the change
#   debt   `true` when it settles small debt, not a bug
# Needs a checkout that has both commits. Reads them, and runs nothing of them.
set -euo pipefail

usage='usage: merge-rules.sh <merge base> <commit> <owned> <debt> [<label of the pull request>...]'
base=${1:?$usage}
commit=${2:?$usage}
owned=${3:?$usage}
debt=${4:?$usage}
shift 4

if git diff --quiet "$base" "$commit"; then
  echo 'There is no change to read.' >&2
  exit 1
fi

reasons=''
[ "$owned" = false ] || reasons+=$'files that the owner has to approve (`.github/CODEOWNERS`)\n'

# Auth stands in any file: the guard of a controller, the role a handler asks for.
path=$(git diff --no-renames --no-ext-diff --no-textconv --unified=0 "$base" "$commit" -- \
  '*.ts' '*.tsx' '*.js' '*.mjs' '*.cjs' ':!*.spec.*' ':!*.test.*' \
  | awk '
    /^diff --git / { header = 1 }
    /^@@ / { header = 0; next }
    header { if (/^(---|\+\+\+) [ab]\//) path = substr($0, 7); next }
    /^[+-][[:space:]]*(\/\/|\/\*|\*)/ { next }
    !found && /[Aa]uth($|[^o]|or[iy])|AUTH|[Rr]oles?[A-Z.(]|Forbidden|[Pp]rincipal|[.]access[.]/ { found = 1; print path }')
[ -z "$path" ] || reasons+="auth (\`$path\`)"$'\n'

while IFS= read -r -d '' path; do
  text=$(git show "$commit:$path")
  # Only lines `<package>: patch` between two fences, whatever else Changesets would read.
  other=$(awk '
    /^---[[:space:]]*$/ { fences++; next }
    NR == 1 || (fences == 1 && !/^[[:space:]]*$/ && !/^["'\''"]?[@a-z0-9\/_.-]+["'\''"]?:[[:space:]]*patch[[:space:]]*$/)
    END { if (fences < 2) print "no front matter" }' <<<"$text")
  if [ -n "$other" ]; then
    reasons+="more than a patch release (\`$path\`)"$'\n'
    break
  fi
done < <(git diff --no-renames --name-only --diff-filter=d -z "$base" "$commit" -- '.changeset/*.md')

# The agent sets this label itself, and the check is then green without a test. Debt changes no
# behaviour, so there is nothing that a new test could show.
for label in "$@"; do
  [ "$label" != no-regression-test ] || [ "$debt" = true ] || reasons+=$'a fix without a test (label `no-regression-test`)\n'
done
printf %s "$reasons"
