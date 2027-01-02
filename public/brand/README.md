# Brand Assets Directory (`/public/brand`)

All logo, favicon, and social preview assets live in this folder so they can be swapped in one step without modifying UI components.

## Files in This Folder

| File | Purpose |
|------|---------|
| `logo-mark.svg` / `logo-mark.png` | Primary square/circular emblem used across navbars, sidebars, headers, certificates, and auth cards. |
| `logo-full.svg` / `logo-full.png` | Full brand lockup (optional wide horizontal mark; falls back to the primary emblem when paired with text). |
| `logo-mark-on-dark.svg` / `logo-mark-on-dark.png` | High-contrast circular emblem prepared for dark green or dark graphite headers and sidebars. |
| `favicon.svg` | Browser tab icon referenced by `index.html`. |
| `apple-touch-icon.png` | iOS/mobile home-screen icon (`180x180` or `512x512` PNG). |
| `og-image.png` | Open Graph / social share preview image referenced in `index.html`. |

## Design Rules for Replacement Artwork

1. **Inscribed Circle Safe Area**: Keep the artwork centered inside the inscribed circle with at least **10% padding** on all sides so circular crops (`rounded-full`) never clip edges or lettering.
2. **Light & Dark Background Contrast**: Artwork must remain crisp on white (`#FFFFFF`), cream (`#FFFAF0`), and dark (`#0D4825` / `#101112`) backgrounds. Ensure transparent edges or clean circular framing.
3. **24px Readability**: Avoid hairlines or tiny details that disappear when rendered at `24x24` (`xs` size in compact controls).
4. **Color Discipline**: Use at most **2–3 brand colors** (for example brand green `#1B6B3A` and gold `#F5C518` with clean neutral contrast).
5. **Required Export Formats**: Always export both clean vector **SVG** and high-resolution square **PNG at 512px** (or higher, e.g. `1024x1024`).
