# StreamShield

StreamShield is a Manifest V3 browser extension prototype. Its network rules run across ordinary websites. Page JavaScript helpers are limited to YouTube and Spotify Web, with small site-specific cosmetic rules for Novel Phoenix and Novel Fire.

## Load in Chrome or another Chromium browser

1. Open the browser's extensions page.
2. Turn on Developer mode.
3. Choose **Load unpacked** and select this folder.

Network blocking uses `declarativeNetRequest` and does not need page access. The pause button adds a per-site allow rule; use the extension popup on a page and reload after changing the setting.

## Current coverage

`rules.json` is a small, hand-maintained starter set of ad network and player URL rules. It is not a full EasyList/EasyPrivacy or Brave-quality filter set, and it will miss first-party and in-stream ads. Adding reliable broad coverage requires a filter-list update and compilation pipeline that converts maintained filter lists into valid browser rules within each browser's rule limits.

YouTube and Spotify page helpers are deliberately limited to those sites. They do not replace page-wide JavaScript APIs. Spotify's helper only mutes content the page identifies as an advertisement; the extension cannot reliably skip server-controlled ad segments.

Novel Phoenix and Novel Fire have a targeted `.nf-ads` cosmetic rule, and `0xclicks.com` is blocked as an ad server, based on the [reported AdGuard filter fix](https://github.com/xglossyntx/AdguardFilters/commit/6dc0dfe6d6107aa2c9b698a9964e9109ed82373a). The `7a73fdc21d.com` ad landing domain and its randomized subdomains are also blocked based on a reported Novel Phoenix redirect. These rules remove the identified ad paths, but may not remove other first-party placements or newly introduced ad vendors.

The toolbar and popup artwork is rendered from the Canvas generator at [`tools/generate-icons.html`](tools/generate-icons.html); the exported PNG sizes are stored in `icons/`.

## Browser support

The current manifest targets Chrome and Chromium browsers with Manifest V3 and `declarativeNetRequest`. Firefox has a related API, but permission names, rule limits, and extension behavior differ by browser version. Treat Firefox as unsupported until a separate manifest/build target is added and tested. Safari is not currently targeted.

## Permissions

- `declarativeNetRequest`: apply the bundled network block and site pause rules.
- `storage`: save paused sites.
- `tabs`: read the selected tab URL for the popup and reload it after a setting change.

The extension does not request blanket host permissions. JavaScript and CSS access is limited to YouTube, Spotify, Novel Phoenix, and Novel Fire.
