#!/bin/sh
# API_UPSTREAM and API_KEY_FILE: the workaround for a deployment with no IdP. With both set, writes
# the GET-only ${NGINX_BASE_PATH}/api/ proxy that nginx.conf.template includes, which adds the key.
# With neither, writes nothing. With one of them, or an empty key file, the container does not start.
#
# Runs after 10-normalize-base-path.envsh, whose NGINX_BASE_PATH it uses.
#
# Never print the key.
set -eu

fatal() { echo "[knowledge-base-ui] FATAL: $*" >&2; exit 1; }

dir=/tmp/knowledge-base-ui
rm -f "$dir/api-proxy.conf"

[ -n "${API_UPSTREAM:-}" ] || [ -n "${API_KEY_FILE:-}" ] || exit 0
[ -n "${API_UPSTREAM:-}" ] || fatal "API_KEY_FILE is set and API_UPSTREAM is not: set both or neither."
[ -n "${API_KEY_FILE:-}" ] || fatal "API_UPSTREAM is set and API_KEY_FILE is not: set both or neither."
[ -f "$API_KEY_FILE" ] && [ -r "$API_KEY_FILE" ] || fatal "API_KEY_FILE is not a file that UID $(id -u) can read."

# Surrounding whitespace is not part of the key: knowledge-base-api ignores it too.
key=$(cat "$API_KEY_FILE")
key=${key#"${key%%[![:space:]]*}"}
key=${key%"${key##*[![:space:]]}"}
[ -n "$key" ] || fatal "API_KEY_FILE is empty."

# The location prefix is stripped because proxy_pass carries a URI, here always ending in one "/".
upstream=$API_UPSTREAM
while [ "${upstream%/}" != "$upstream" ]; do
    upstream=${upstream%/}
done

# The file holds the key: readable by this user only. `nginx -T` prints it.
umask 077
mkdir -p "$dir"
cat > "$dir/api-proxy.conf" <<EOF
location ${NGINX_BASE_PATH:-}/api/ {
    limit_except GET {
        deny all;
    }
    proxy_pass ${upstream}/;
    proxy_http_version 1.1;
    # Replaces whatever Authorization the browser sent.
    proxy_set_header Authorization "Bearer ${key}";
    # An https upstream gets the key only once its certificate is verified.
    proxy_ssl_server_name on;
    proxy_ssl_verify on;
    proxy_ssl_verify_depth 3;
    proxy_ssl_trusted_certificate /etc/ssl/certs/ca-certificates.crt;
}
EOF

echo "[knowledge-base-ui] API proxy on ${NGINX_BASE_PATH:-}/api/"
