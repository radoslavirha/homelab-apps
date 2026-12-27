#!/usr/bin/env bash
# Say why a change may not merge without the owner, one reason per line. No output: it may.
# What a change can break decides, not how much it changes: the reasons are what no check would notice.
# Names and words never find all of it, so the reviewer answers the same question (`sensitive`).
#
# Usage: merge-rules.sh <merge base> <commit> [<label of the pull request>...]
# Needs a checkout that has both commits. Reads them, and runs nothing of them.
set -euo pipefail
shopt -s nocasematch

usage='usage: merge-rules.sh <merge base> <commit> [<label of the pull request>...]'
base=${1:?$usage}
commit=${2:?$usage}
shift 2

area() { # <path>
  case "$1" in
    .github/*) echo 'the workflows or the rules of the agents' ;;
    .apm/* | */.apm/* | AGENTS.md | */AGENTS.md | CLAUDE.md | */CLAUDE.md) echo 'what agents are told' ;;
    *.md) ;;
    package.json | */package.json | pnpm-*.yaml | .npmrc | apm.yml | */apm.yml | apm.lock.yaml) echo 'dependencies' ;;
    scripts/* | *.config.ts | *.config.[cm]js | *.config.js | tsconfig*.json | */tsconfig*.json) echo 'how changes are checked' ;;
    *Dockerfile* | *.dockerignore | */deploy.json | *nginx* | *docker-entrypoint*) echo 'an image' ;;
    # Also who may do what, and what proves who somebody is.
    *auth* | *access* | *role* | *behalf* | *token* | *jwt* | *credential* | *secret* | *security* | */strategies/*) echo 'auth' ;;
    *miot*) echo 'device code' ;;
    # The reconcilers of the migration job create and drop indexes.
    *migrat* | *reconcil*) echo 'a migration' ;;
    *config* | *schema.ts | */schemas/*) echo 'configuration' ;;
    # What else lies in the root or in a hidden folder of it is tooling.
    .*) echo 'how changes are checked' ;;
    */*) ;;
    *) echo 'how changes are checked' ;;
  esac
}

reasons=''
changesets=()
count=0
# Renames as both paths, and paths as they are, not quoted.
while IFS= read -r -d '' path; do
  count=$((count + 1))
  [[ "$path" != .changeset/*.md ]] || changesets+=("$path")
  reason=$(area "$path")
  # One example for each area.
  [ -z "$reason" ] || [[ "$reasons" == *"$reason (\`"* ]] || reasons+="$reason (\`$path\`)"$'\n'
done < <(git diff --no-renames --name-only -z "$base" "$commit")
if [ "$count" = 0 ]; then
  echo 'The changed files could not be read.' >&2
  exit 1
fi

# Auth also stands in other files: the guard of a controller, the role a handler asks for.
if [[ "$reasons" != *'auth (`'* ]]; then
  path=$(git diff --no-renames --no-ext-diff --no-textconv --unified=0 "$base" "$commit" -- \
    '*.ts' '*.tsx' '*.js' '*.mjs' '*.cjs' ':!*.spec.*' ':!*.test.*' \
    | awk '
      /^diff --git / { header = 1 }
      /^@@ / { header = 0; next }
      header { if (/^(---|\+\+\+) [ab]\//) path = substr($0, 7); next }
      /^[+-][[:space:]]*(\/\/|\/\*|\*)/ { next }
      !found && /[Aa]uth($|[^o]|or[iy])|AUTH|[Rr]oles?[A-Z.(]|Forbidden|[Pp]rincipal|[.]access[.]/ { found = 1; print path }')
  [ -z "$path" ] || reasons+="auth (\`$path\`)"$'\n'
fi

for path in ${changesets[@]+"${changesets[@]}"}; do
  git cat-file -e "$commit:$path" 2>/dev/null || continue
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
done

# The agent sets this label itself, and the check is then green without a test.
for label in "$@"; do
  [ "$label" != no-regression-test ] || reasons+=$'a fix without a test (label `no-regression-test`)\n'
done
printf %s "$reasons"
