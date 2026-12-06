-- See https://wiki.hypr.land/Configuring/Basics/Monitors/
-- List current monitors and supported resolutions with: hyprctl monitors all

local omarchy_gdk_scale = 1
local omarchy_monitor_scale = "auto"

hl.env("GDK_SCALE", tostring(omarchy_gdk_scale))
hl.monitor({ output = "", mode = "preferred", position = "auto", scale = omarchy_monitor_scale })

-- Match each LG by its description (including serial), not its current port.
local left = "desc:LG Electronics LG ULTRAGEAR 411NTEPA6948"
local right = "desc:LG Electronics LG ULTRAGEAR 411NTDVA6946"

-- Native 2560x1440 at ~180 Hz, 125% scaling. Logical width: 2560 / 1.25 = 2048.
hl.monitor({ output = left, mode = "2560x1440@180.06", position = "0x0", scale = 1.25 })
hl.monitor({ output = right, mode = "2560x1440@180.06", position = "2048x0", scale = 1.25 })

-- The left numpad column goes on the left monitor, the other columns on the right.
-- Workspace 10 remains unassigned.
for _, workspace in ipairs({ 1, 4, 7 }) do
  hl.workspace_rule({ workspace = tostring(workspace), monitor = left })
end
for _, workspace in ipairs({ 2, 3, 5, 6, 8, 9 }) do
  hl.workspace_rule({ workspace = tostring(workspace), monitor = right })
end

-- Portrait/rotated secondary monitor (transform: 1 = 90°, 3 = 270°).
-- hl.monitor({ output = "DP-2", mode = "preferred", position = "auto", scale = 1, transform = 1 })
