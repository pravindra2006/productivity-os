#!/usr/bin/env bash
set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
echo "=== Installing Productivity OS for Linux / Omarchy ==="

# 1. Ensure binaries are executable
chmod +x "$DIR/bin/productivity-os"
chmod +x "$DIR/server/cli.cjs"

# 2. Symlink binaries to ~/.local/bin
mkdir -p "$HOME/.local/bin"
ln -sf "$DIR/server/cli.cjs" "$HOME/.local/bin/productivity-status"
ln -sf "$DIR/bin/productivity-os" "$HOME/.local/bin/productivity-os"
ln -sf "$DIR/bin/productivity-os" "$HOME/.local/bin/omarchy-productivity"

echo "✓ Symlinked productivity-status and productivity-os to ~/.local/bin"

# 3. Install desktop launcher
mkdir -p "$HOME/.local/share/applications"
cp "$HOME/.local/share/applications/productivity-os.desktop" "$HOME/.local/share/applications/productivity-os.desktop" 2>/dev/null || true

# 4. Systemd user service setup
mkdir -p "$HOME/.config/systemd/user"
systemctl --user daemon-reload
systemctl --user enable --now productivity-os.service
echo "✓ Systemd user service productivity-os.service active"

# 5. Build frontend if needed
if [ ! -d "$DIR/dist" ]; then
  echo "Building production frontend assets..."
  (cd "$DIR" && npm run build)
fi

echo "=== Installation Complete! ==="
echo "Launch with: productivity-os or omarchy-productivity"
echo "Waybar status: productivity-status --json"
