#!/usr/bin/env bash
set -e

echo "=== Waybar & Omarchy Integration Helper ==="

WAYBAR_DIR="$HOME/.config/waybar"
mkdir -p "$WAYBAR_DIR/modules"

cat << EOF > "$WAYBAR_DIR/modules/productivity.jsonc"
{
  "custom/productivity": {
    "format": "{}",
    "return-type": "json",
    "exec": "$HOME/.local/bin/productivity-status --json",
    "interval": 30,
    "on-click": "$HOME/.local/bin/productivity-os",
    "on-click-right": "$HOME/.local/bin/productivity-status --tooltip | xargs -0 notify-send 'Productivity OS Summary'",
    "tooltip": true
  }
}
EOF

echo "✓ Created module definition: $WAYBAR_DIR/modules/productivity.jsonc"

cat << 'EOF' > "$WAYBAR_DIR/modules/productivity.css"
/* Productivity OS Waybar Styling */
#custom-productivity {
  padding: 0 10px;
  margin: 0 4px;
  border-radius: 8px;
  background-color: rgba(24, 24, 27, 0.7);
  color: #e4e4e7;
  font-weight: 500;
  transition: all 0.2s ease-in-out;
}

#custom-productivity.excellent {
  color: #34d399;
  border-bottom: 2px solid #10b981;
}

#custom-productivity.good {
  color: #38bdf8;
  border-bottom: 2px solid #06b6d4;
}

#custom-productivity.moderate {
  color: #fbbf24;
  border-bottom: 2px solid #f59e0b;
}

#custom-productivity.low {
  color: #a1a1aa;
}
EOF

echo "✓ Created module CSS styling: $WAYBAR_DIR/modules/productivity.css"
echo ""
echo "To include in your Waybar configuration:"
echo "1. Add \"include\": [ \"~/.config/waybar/modules/productivity.jsonc\" ] to your ~/.config/waybar/config.jsonc"
echo "2. Add \"custom/productivity\" to modules-right or modules-center"
echo "3. Add @import \"modules/productivity.css\"; to your ~/.config/waybar/style.css"
echo ""
echo "Test command right now:"
echo "  productivity-status --json"
productivity-status --json
