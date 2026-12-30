#!/bin/sh
# /bin/sh is the guest's Bash. Read the same localized source as the site build.
set -eu
# Homepage tools run from this user's home, outside the build environment.
[ "$EUID" = 1000 ] && [ "$USER" = brenoslivio ] && [ "$HOME" = /home/brenoslivio ] || exit 1
[ "$#" = 1 ] || exit 2
case "${0##*/}" in
    whoami|guitar|help|funfact) command=${0##*/} ;;
    fastfetch)
        exec /run/current-system/sw/bin/fastfetch --pipe true --logo nixos_small \
            --structure title:separator:os:kernel:uptime:shell:memory
        ;;
    *) exit 2 ;;
esac
case "${1:-en}" in
    en) page=/nix/site/index.html ;;
    pt-BR) page=/nix/site/pt-br/index.html ;;
    *) exit 2 ;;
esac

start="<!-- $command -->"
end="<!-- /$command -->"
# Scan once by line. Whole-page shell glob expansion is costly under emulation.
mapfile -t lines < "$page"
for i in "${!lines[@]}"; do
    case "${lines[i]}" in
        *"$start") first=$((i + 1)) ;;
        *"$end")
            printf '%s\n' "${lines[@]:first:i-first}"
            exit 0
            ;;
    esac
done
echo "Missing $command in $page" >&2
exit 1
