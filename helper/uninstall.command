#!/bin/bash
# Removes the Vellum helper from this Mac.
set -euo pipefail
app="${VELLUM_APP:-$HOME/Library/Application Support/Vellum}"
chrome="${VELLUM_CHROME:-$HOME/Library/Application Support/Google/Chrome}"
rm -f "$chrome/NativeMessagingHosts/com.vellum.helper.json" "$app/vellum-helper"
rmdir "$app" 2>/dev/null || true
echo "The Vellum helper is gone. The extension works without it."
