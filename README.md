<h2 align="center">
  <img src="https://raw.githubusercontent.com/catppuccin/catppuccin/main/assets/logos/exports/1544x1544_circle.png" width="100" alt="catppuccin logo"/><br/>
  catppuccin for <a href="https://x.com/i/chat">x chat</a>
</h2>

<p align="center">
  companion userscript that mirrors your <a href="https://github.com/catppuccin/userstyles/tree/main/styles/twitter">catppuccin twitter</a> stylus flavor &amp; accent into x chat.
</p>

<p align="center">
  <a href="https://github.com/sujal-taneja/catppuccin-x-chat/issues"><img src="https://img.shields.io/github/issues/sujal-taneja/catppuccin-x-chat?colorA=363a4f&colorB=f5a97f&style=for-the-badge" alt="issues"/></a>
  <a href="https://greasyfork.org/en/scripts/610632-catppuccin-for-x-chat"><img src="https://img.shields.io/badge/greasyfork-install-a6e3a1?colorA=363a4f&style=for-the-badge" alt="install on greasyfork"/></a>
  <a href="https://raw.githubusercontent.com/sujal-taneja/catppuccin-x-chat/main/catppuccin-x-chat.user.js"><img src="https://img.shields.io/badge/github-install-cba6f7?colorA=363a4f&style=for-the-badge" alt="install from github"/></a>
</p>

<br/>

<p align="center">
  <img src="previews/preview.png" alt="before and after catppuccin mocha x chat"/>
</p>

## install

1. install [stylus](https://add0n.com/stylus.html) ([firefox](https://addons.mozilla.org/firefox/addon/styl-us/) / [chrome](https://chromewebstore.google.com/detail/stylus/clngdbkpkpeebahjckkjfobafhncgmne)) and the [catppuccin twitter userstyle](https://github.com/catppuccin/userstyles/raw/main/styles/twitter/catppuccin.user.less) (`v2026.12.11`+).
2. install [violentmonkey](https://violentmonkey.github.io/get-it/) or [tampermonkey](https://www.tampermonkey.net/).
3. install the script from **[greasyfork](https://greasyfork.org/en/scripts/610632-catppuccin-for-x-chat)** (or directly from **[github](https://raw.githubusercontent.com/sujal-taneja/catppuccin-x-chat/main/catppuccin-x-chat.user.js)**), confirm, and refresh [x.com/i/chat](https://x.com/i/chat).

switching flavors (latte, frappé, macchiato, mocha) or accent colors in stylus updates x chat automatically.

## why a userscript?

x mounts chat inside open shadow DOMs (`[data-xchat-root]`) with an internal stylesheet that resets every `--x-*` token back to `#000` / `#fff` on `:host` and `[data-theme]`. stylus can't inject usercss into shadow roots ([openstyles/stylus#739](https://github.com/openstyles/stylus/issues/739)), so a pure css PR to [catppuccin/userstyles#1980](https://github.com/catppuccin/userstyles/issues/1980) can't reach it.

this script hooks `attachShadow`, mirrors the `--x-*` tokens stylus sets on `:root` into those shadow roots, and fixes sent-bubble text contrast (`var(--x-fg-on-brand)`). `@grant none`, no network calls, no hardcoded colors.

## troubleshooting

- **still black/white after installing?** update twitter catppuccin in stylus to `v2026.12.11`+ (older versions don't set `--x-*` on `:root`) and hard refresh (`Ctrl+Shift+R`).
- **on chrome / brave / edge?** enable **allow user scripts** (or developer mode) for violentmonkey/tampermonkey in `chrome://extensions`.

## contributing

spot an unthemed element or broken contrast in x chat? open an [issue](https://github.com/sujal-taneja/catppuccin-x-chat/issues) or send a PR.

## license

[mit](LICENSE) · unofficial companion script, not affiliated with catppuccin or x.

&nbsp;

<p align="center">
  <img src="https://raw.githubusercontent.com/catppuccin/catppuccin/main/assets/footers/gray0_ctp_on_line.svg?sanitize=true" alt="catppuccin footer"/>
</p>
