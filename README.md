# StyleLens — CSS, Tailwind & Token Inspector

Inspect computed CSS, fonts, colors, box dimensions, and WCAG contrast ratios on hover inside any webpage. Export page design tokens in 4 formats (`:root` CSS variables, Tailwind v4 `@theme`, Tailwind v3 config, and W3C Design Tokens JSON) and generate WCAG contrast audit reports locally.

- **Website & Pricing:** https://stylelens.windseed.app
- **Downloads (Firefox `.xpi` & Chromium `.zip`):** https://github.com/WooodHead/stylelens/releases/tag/v1.0.0
- **Account & License Keys:** https://stylelens.windseed.app/account

## Free Core vs Pro Lifetime ($19 One-Time)

| Feature | Free Core | Pro Lifetime ($19) |
| --- | :---: | :---: |
| Live hover CSS, font, box size & WCAG contrast HUD | Yes | Yes |
| Copy clean computed CSS block | Yes | Yes |
| Top page color swatches & font snapshot | Yes | Yes |
| Contrast pass/fail summary counts | Yes | Yes |
| Full element-to-Tailwind utility conversion | Preview (3 classes) | Full + 1-click Copy |
| CSS Variables, Tailwind v4, Tailwind v3 & W3C JSON exports | Preview | Full Copy + Download |
| WCAG contrast audit CSV & Markdown reports | Top 2 preview | Full Download |
| Inline SVG asset extraction | Count only | Copy Markup |

## Install

1. **Firefox:** Download `stylelens-1.0.0.xpi` from the [v1.0.0 Release](https://github.com/WooodHead/stylelens/releases/tag/v1.0.0) (AMO Store listing pending one-time developer distribution agreement approval).
2. **Chrome / Edge / Brave (Developer Mode):** Download and unzip `stylelens-chrome-1.0.0.zip`, open `chrome://extensions`, enable Developer mode, and click **Load unpacked**.

## Privacy & Permissions

StyleLens runs 100% locally on your active tab only after you click the toolbar icon. Minimal permissions: `activeTab`, `scripting`, `storage`, and optional HTTPS verification against `https://stylelens.windseed.app` when activating a Pro license key. Zero browsing history, HTML, or design tokens leave your browser.

Contrast audit outputs are for engineering and design review and do not constitute formal legal accessibility certification.
