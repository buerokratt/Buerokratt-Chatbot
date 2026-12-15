#!/bin/bash
set -eu

# Collect substitutions so each built asset is processed only once.
substitutions=()
for key in "${!REACT_APP_@}"; do
    # Escape the JavaScript string first, then the sed replacement.
    value=${!key}
    value=${value//\\/\\\\}
    value=${value//\"/\\\"}
    value=${value//$'\n'/\\n}
    value=${value//$'\r'/\\r}
    value=${value//\\/\\\\}
    value=${value//&/\\&}
    value=${value//|/\\|}
    substitutions+=(-e "s|globalThis\\.__runtime_${key}__|\"${value}\"|g")
done

if (( ${#substitutions[@]} )); then
    find /usr/share/nginx/html -type f -name '*.js' -exec sed -i "${substitutions[@]}" {} +
fi

if (( $# == 0 )); then
    exec nginx -g 'daemon off;'
fi
exec "$@"
