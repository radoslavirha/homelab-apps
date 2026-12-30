#!/usr/bin/env bash
# Asserts the behaviour of the entrypoint hooks and the snippets against a real nginx image.
#
# Confirms the load-bearing assumption that the stock nginx entrypoint runs
# /docker-entrypoint.d/*.sh under `set -e`, so a failing hook aborts the start
# before nginx binds. If that ever stops being true, this fails loudly rather
# than leaving a guard that silently does nothing.
#
# Requires Docker. Not part of `pnpm run test`.
set -euo pipefail

cd "$(dirname "$0")/.."

IMAGE="nginx-runtime-test:local"
CONTAINER="nginx-runtime-test-run"
SENTINEL="s3cr3t-sentinel-value"
WORK="$(mktemp -d)"
cleanup() {
    docker rm -f "$CONTAINER" >/dev/null 2>&1 || true
    docker rmi -f "$IMAGE" >/dev/null 2>&1 || true
    rm -rf "$WORK"
}
trap cleanup EXIT

pass=0
fail=0
ok()  { printf '  \033[32mPASS\033[0m %s\n' "$1"; pass=$((pass + 1)); }
bad() { printf '  \033[31mFAIL\033[0m %s\n' "$1"; fail=$((fail + 1)); }

cat > "$WORK/Dockerfile" <<'EOF'
FROM nginx:1.31-alpine
RUN apk add --no-cache jq
COPY healthz.conf /etc/nginx/snippets/healthz.conf
COPY --chmod=755 docker-entrypoint.d/ /docker-entrypoint.d/
COPY default.conf /etc/nginx/conf.d/default.conf
COPY base-path.conf.template /etc/nginx/templates/base-path.conf.template
EOF

# Mirrors a real UI: an SPA catch-all that would happily swallow /healthz if the
# location were a prefix match rather than an exact one.
cat > "$WORK/default.conf" <<'EOF'
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name _;
    root /usr/share/nginx/html;
    include /etc/nginx/snippets/healthz.conf;
    location / { try_files $uri $uri/ /index.html; }
}
EOF

# Rendered by the stock 20-envsubst-on-templates.sh, which has to see the normalized value.
printf '# base-path=[${NGINX_BASE_PATH}]\n' > "$WORK/base-path.conf.template"

cp conf.d/healthz.conf "$WORK/healthz.conf"
cp -R docker-entrypoint.d "$WORK/docker-entrypoint.d"

echo "building $IMAGE"
docker build -q -t "$IMAGE" "$WORK" >/dev/null

# NOTE: deliberately no --rm. A container that exits with --rm is deleted before
# `docker logs` can read it, which silently turns every failure assertion green.
start() {
    docker rm -f "$CONTAINER" >/dev/null 2>&1 || true
    docker run -d --name "$CONTAINER" "$@" >/dev/null 2>&1 || true
    sleep 3
    LOGS="$(docker logs "$CONTAINER" 2>&1 || true)"
    RUNNING="$(docker inspect -f '{{.State.Running}}' "$CONTAINER" 2>/dev/null || echo false)"
}

config_at() { printf '%s' "$2" > "$WORK/$1"; echo "$WORK/$1"; }

echo
echo "case: valid JSON config"
CFG=$(config_at config.json "{\"apiBaseURL\":\"http://example.test\",\"apiKey\":\"$SENTINEL\"}")
start -v "$CFG:/usr/share/nginx/html/config.json:ro" "$IMAGE"
[ "$RUNNING" = "true" ] && ok "container stays up" || bad "container should stay up"
grep -q 'present and parseable' <<<"$LOGS" && ok "guard logs success" || bad "guard should log success"
grep -q "$SENTINEL" <<<"$LOGS" && bad "SENTINEL LEAKED INTO LOGS" || ok "no config value in logs"

echo
echo "case: config file absent"
start "$IMAGE"
[ "$RUNNING" = "true" ] && bad "container should NOT stay up" || ok "container exits"
grep -q 'not found' <<<"$LOGS" && ok "log names the missing path" || bad "log should name the path"

echo
echo "case: config present but not JSON"
CFG=$(config_at broken.json '{ this is not json')
start -v "$CFG:/usr/share/nginx/html/config.json:ro" "$IMAGE"
[ "$RUNNING" = "true" ] && bad "container should NOT stay up" || ok "container exits"
grep -q 'not valid JSON' <<<"$LOGS" && ok "log says not valid JSON" || bad "log should say not valid JSON"

echo
echo "case: jq-accepted but JSON.parse-rejected config"
for INPUT in '{"a":1}{"b":2}' '{"a":1} 1' '{"a":NaN}' '{"a":Infinity}' '{"port":08080}' '{"a":.5}' '{"a":1.}' '{"a":0.}' '{"a":+1}' '{"a":-.5}'; do
    CFG=$(config_at lenient.json "$INPUT")
    start -v "$CFG:/usr/share/nginx/html/config.json:ro" "$IMAGE"
    node -e 'try{JSON.parse(process.argv[1]);process.exit(1)}catch{}' "$INPUT" || { bad "precondition: $INPUT should be invalid for JSON.parse"; continue; }
    [ "$RUNNING" = "true" ] && bad "container should NOT stay up for $INPUT" || ok "container exits for $INPUT"
done

echo
echo "case: valid but unusual JSON config"
for INPUT in 'null' 'false' '{"a":"NaN 08080 {}{}","b":1.5e-08,"c":-0.5}' '{"a":1E+5,"b":[0.5,-1.5e+3]}' '{"a":"\ud800"}' '{"a":"\\ud800 😀 \udc00x"}'; do
    CFG=$(config_at unusual.json "$INPUT")
    start -v "$CFG:/usr/share/nginx/html/config.json:ro" "$IMAGE"
    node -e 'JSON.parse(process.argv[1])' "$INPUT" || { bad "precondition: $INPUT should be valid for JSON.parse"; continue; }
    [ "$RUNNING" = "true" ] && ok "container stays up for $INPUT" || bad "container should stay up for $INPUT"
done

echo
echo "case: /healthz is an exact match"
CFG=$(config_at ok.json '{"ok":true}')
docker rm -f "$CONTAINER" >/dev/null 2>&1 || true
docker run -d --name "$CONTAINER" -p 18080:80 -v "$CFG:/usr/share/nginx/html/config.json:ro" "$IMAGE" >/dev/null
sleep 3
BODY="$(curl -fsS http://localhost:18080/healthz || echo FAILED)"
# Not a 404 check: the SPA catch-all serves index.html for unknown paths, so the
# real question is whether the probe body leaks past the exact-match location.
OTHER="$(curl -fsS http://localhost:18080/healthzzz || echo FAILED)"
LOGLINES="$(docker logs "$CONTAINER" 2>&1 | grep -c 'GET /healthz ' || true)"
docker rm -f "$CONTAINER" >/dev/null 2>&1 || true
[ "$BODY" = "ok" ] && ok "/healthz returns ok" || bad "/healthz returned '$BODY'"
[ "$OTHER" != "ok" ] && ok "/healthzzz does NOT hit the probe (exact match)" || bad "/healthzzz returned 'ok' — prefix match"
[ "$LOGLINES" = "0" ] && ok "/healthz is not access-logged" || bad "/healthz appeared in the access log $LOGLINES times"

echo
echo "case: probe answers on IPv4 and IPv6 alike"
CFG=$(config_at dualstack.json '{"ok":true}')
docker rm -f "$CONTAINER" >/dev/null 2>&1 || true
docker run -d --name "$CONTAINER" -v "$CFG:/usr/share/nginx/html/config.json:ro" "$IMAGE" >/dev/null
sleep 3
# Stricter than the probe itself needs — the probe only ever hits the pod IP —
# but this is the property the documentation claims: localhost, 127.0.0.1 and
# [::1] must all resolve to a working listener inside the container.
LOCALHOST="$(docker exec "$CONTAINER" wget -qO- localhost/healthz || echo FAILED)"
V4="$(docker exec "$CONTAINER" wget -qO- 127.0.0.1/healthz || echo FAILED)"
V6="$(docker exec "$CONTAINER" wget -qO- '[::1]/healthz' || echo FAILED)"
docker rm -f "$CONTAINER" >/dev/null 2>&1 || true
[ "$LOCALHOST" = "ok" ] && ok "localhost/healthz returns ok" || bad "localhost/healthz returned '$LOCALHOST'"
[ "$V4" = "ok" ] && ok "127.0.0.1/healthz returns ok" || bad "127.0.0.1/healthz returned '$V4'"
[ "$V6" = "ok" ] && ok "[::1]/healthz returns ok" || bad "[::1]/healthz returned '$V6'"

echo
echo "case: a template sees the base path without a slash at the end"
CFG=$(config_at base-path.json '{"ok":true}')
# `nginx -T` prints the rendered configuration and exits, after the entrypoint has run every hook.
rendered_base_path() {
    docker run --rm -v "$CFG:/usr/share/nginx/html/config.json:ro" "$@" "$IMAGE" nginx -T 2>/dev/null \
        | sed -n 's/^# base-path=//p'
}
for CASE in '/=' '/app=/app' '/app/=/app' '/app//=/app' '/a/b/=/a/b'; do
    GOT="$(rendered_base_path -e "NGINX_BASE_PATH=${CASE%%=*}" || true)"
    [ "$GOT" = "[${CASE#*=}]" ] && ok "'${CASE%%=*}' becomes '${CASE#*=}'" || bad "'${CASE%%=*}' became '$GOT'"
done
GOT="$(rendered_base_path || true)"
[ "$GOT" = "[]" ] && ok "no base path at all is the root" || bad "no base path at all became '$GOT'"

echo
echo "passed: $pass  failed: $fail"
[ "$fail" -eq 0 ]
