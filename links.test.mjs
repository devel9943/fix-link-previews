// Run: node links.test.mjs   (Node 22.18+ strips the TypeScript types itself)
import assert from "node:assert/strict";

import { fixContent } from "./links.ts";

const base = { service: site => site.off ? "off" : site.services[0].id, clean: true, style: "full", lang: "", dark: true };
const fix = (text, over = {}) => fixContent(text, { ...base, ...over });

assert.equal(fix("https://x.com/wumpus/status/1846602926837096812?s=20&t=abc"), "https://fixupx.com/wumpus/status/1846602926837096812");
assert.equal(fix("https://twitter.com/a/status/1"), "https://fxtwitter.com/a/status/1");
assert.equal(fix("see (https://www.x.com/a/status/1)."), "see (https://fixupx.com/a/status/1).");
assert.equal(fix("https://x.com/a/status/1", { style: "gallery", lang: "ja" }), "https://g.fixupx.com/a/status/1/ja");
assert.equal(fix("https://x.com/a/status/1", { service: () => "vxtwitter", lang: "zh-CN" }), "https://fixvx.com/a/status/1/zh-hans");
assert.equal(fix("https://x.com/a/status/1", { service: () => "fixembed" }), "https://fixembed.app/embed?url=https%3A%2F%2Fx.com%2Fa%2Fstatus%2F1");
assert.equal(fix("https://x.com/a/status/1", { service: () => "off" }), "https://x.com/a/status/1");
assert.equal(fix("https://x.com/home"), "https://x.com/home"); // not a post
assert.equal(fix("https://www.instagram.com/reel/C5nYWo0P5yK/?igsh=xyz&utm_source=ig"), "https://oginstagram.com/reel/C5nYWo0P5yK/");
assert.equal(fix("https://www.instagram.com/reel/C5nYWo0P5yK/?igsh=xyz", { clean: false }), "https://oginstagram.com/reel/C5nYWo0P5yK/?igsh=xyz");
assert.equal(fix("https://www.tiktok.com/@w/video/7137423965982592302"), "https://a.tnktok.com/@w/video/7137423965982592302");
assert.equal(fix("https://vm.tiktok.com/ZMabc/"), "https://vm.tnktok.com/ZMabc/");
assert.equal(fix("https://staff.tumblr.com/post/123"), "https://staff.tpmblr.com/post/123?dark");
assert.equal(fix("https://staff.tumblr.com/post/123", { dark: false }), "https://staff.tpmblr.com/post/123");
assert.equal(fix("https://www.pixiv.net/artworks/123", { lang: "en" }), "https://phixiv.net/en/artworks/123");
assert.equal(fix("https://mastodon.social/@a/123", { service: () => "fxmastodon" }), "https://fxmas.to/mastodon.social/@a/123");
assert.equal(fix("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), "https://www.youtube.com/watch?v=dQw4w9WgXcQ"); // off by default
// Code, escapes and <suppressed> links are left alone.
for (const text of ["`https://x.com/a/status/1`", "```\nhttps://x.com/a/status/1\n```", "<https://x.com/a/status/1>"]) assert.equal(fix(text), text);

console.log("all link checks passed");
