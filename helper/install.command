#!/bin/bash
# Builds the Vellum helper on this Mac and tells Chrome about it. Double-click it, or run it in Terminal.
# It needs no password. Run it again if you move the Vellum folder. uninstall.command undoes it.
# If Chrome shows another ID for Vellum in chrome://extensions, give it: install.command <ID>
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
app="${VELLUM_APP:-$HOME/Library/Application Support/Vellum}"
chrome="${VELLUM_CHROME:-$HOME/Library/Application Support/Google/Chrome}"

if ! xcode-select -p >/dev/null 2>&1; then
  echo "This needs Apple's free command line tools. A window opens now to install them."
  echo "When that's done, run this again."
  xcode-select --install || true
  exit 1
fi

# Chrome makes the ID of an unpacked extension from the place of its folder.
id="${1:-$(printf %s "$(dirname "$here")" | shasum -a 256 | cut -c1-32 | tr '0-9a-f' 'a-p')}"
if ! [[ "$id" =~ ^[a-p]{32}$ ]]; then echo "That isn't an extension ID: $id"; exit 1; fi

echo "Building the helper…"
mkdir -p "$app" "$chrome/NativeMessagingHosts"
swiftc -O "$here/vellum-helper.swift" -o "$app/vellum-helper"
cat > "$chrome/NativeMessagingHosts/com.vellum.helper.json" <<JSON
{
  "name": "com.vellum.helper",
  "description": "Tells Vellum for Calendar how many keys were pressed and where the mouse is",
  "path": "$app/vellum-helper",
  "type": "stdio",
  "allowed_origins": ["chrome-extension://$id/"]
}
JSON
echo "Done. Now click the Vellum icon in Chrome and look under “Beyond the calendar”."
