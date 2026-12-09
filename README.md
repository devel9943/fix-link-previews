# FixLinkPreviews

A [Vencord](https://github.com/Vendicated/Vencord) / [Equicord](https://github.com/Equicord/Equicord) userplugin. Links to posts on X, Instagram, TikTok, Reddit, Bluesky, Threads, Tumblr, pixiv and more are rewritten to an embed service when you send or edit a message, so Discord shows the post. For example, `x.com/…/status/…` becomes `fixupx.com/…/status/…`. Share and tracking parameters are removed along the way. The plugin only changes the link text; it fetches nothing.

> [!WARNING]
> **This project is heavily vibecoded.** The port was written almost entirely by an AI (Claude), and I don't know TypeScript or JavaScript, so I can't review or debug the code myself. It has tests and works for me, but use it at your own risk.

## Credit

**This is a port of the "Fix link previews" patch from [Venus Patches](https://github.com/VenusIsJaded/Venus-Patches) by [VenusIsJaded](https://github.com/VenusIsJaded).** The site list, embed services, tracking-parameter lists and link-rewriting logic are all theirs, taken from `patches/src/main/resources/venus/bootstrap.js` (commit [`987b7a2`](https://github.com/VenusIsJaded/Venus-Patches/blob/987b7a22d96d41a0ba80c060b485291e1c7bcc4b/patches/src/main/resources/venus/bootstrap.js)). Every service in it was picked and tested by VenusIsJaded against Discord's own link crawler. If you use Discord on Android, use their original.

Venus Patches credits its patch as inspired by **FixEmbed by the ShiggyCord team**.

Thanks also to the people running the embed services this relies on: FxTwitter, vxTwitter, FixEmbed, InstaFix, fxTikTok, vxReddit, FxBluesky, fxtumblr, phixiv and the others listed in the plugin settings.

## Changes from the original

Ported to Vencord/Equicord by devel9943 on 2026-12-08:

- Rewritten in TypeScript and hooked into Vencord's `onBeforeMessageSend` / `onBeforeMessageEdit` instead of Discord Android's message actions.
- One dropdown per site picks the service, or Off. Remove tracking, post style, translation language and dark Tumblr posts are single settings for all sites, where the original has separate ones per site.
- Translation takes a language code (`en`, `ja`, `zh-CN`, …). The original can also follow Discord's or your phone's language.
- Imgur and Newgrounds start Off (the original has them on), because their only service sends anyone who opens the link to its own page instead of the post. You can turn them on in settings.
- The original's settings screen (preview, counter, per-site sheets) is not included.

## Security and privacy

- The plugin only edits the text of messages you send or edit. It makes no network requests, has no dependencies, stores nothing and reads nothing else.
- A link is rewritten only when its host is one of the listed sites. Lookalikes such as `x.com.evil.com` or `x.com@evil.com` are left alone, and the new host always comes from the built-in table. `links.test.mjs` checks this against 20,000 randomized messages, along with tampered settings and text built to be slow to process.
- The embed services are third parties. Each one sees the links sent through it and, like any website, the IP address of anyone who opens them. Most send a browser on to the original post. EmbedEZ (Imgur, Newgrounds, Pinterest) and KKInstagram send it to a page of their own instead (checked 2026-12-08), so those three sites start Off and KKInstagram is not the default for Instagram.

## Install

1. Build Vencord or Equicord from source (userplugins need a source build).
2. Copy `index.ts` and `links.ts` into `src/userplugins/fixLinkPreviews/`.
3. Run `pnpm build`, and `pnpm inject` if you haven't already.
4. Restart Discord and turn on **FixLinkPreviews** in the plugin settings.

## Test

```
node links.test.mjs
```

Needs Node 22.18 or later, which runs the TypeScript directly.

## License

[GPL-3.0](LICENSE), the same as Venus Patches.
