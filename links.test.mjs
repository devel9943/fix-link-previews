// Run: node links.test.mjs   (Node 22.18+ strips the TypeScript types itself)
import assert from "node:assert/strict";

import { fixContent, SITES } from "./links.ts";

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
// Imgur and Newgrounds are off by default too: EmbedEZ sends a browser to its own page, not the post.
for (const text of ["https://imgur.com/gallery/abc1234", "https://www.newgrounds.com/portal/view/1"]) assert.equal(fix(text), text);
assert.equal(fix("https://imgur.com/gallery/abc1234", { service: () => "embedez" }), "https://imgurez.com/gallery/abc1234");
// Code, escapes and <suppressed> links are left alone.
for (const text of ["`https://x.com/a/status/1`", "```\nhttps://x.com/a/status/1\n```", "<https://x.com/a/status/1>"]) assert.equal(fix(text), text);

// --- Security ---
// Only a link whose real host is a known site is rewritten: lookalikes and odd hosts are left alone.
for (const text of ["https://x.com@evil.com/a/status/1", "https://x.com.evil.com/a/status/1", "https://evil.com/https://x.com/a/status/1", "https://x.com:443/a/status/1",
    "https://notx.com/a/status/1", "https://x.com./a/status/1", "https://constructor/a/status/1", "https://a.constructor/post/1", "https://a.b.tumblr.com/post/1"]) assert.equal(fix(text), text);
// "$&" in a link is text, not a replacement pattern.
assert.equal(fix("https://x.com/a/status/1?q=$&$1"), "https://fixupx.com/a/status/1?q=$&$1");
// Settings can be imported or synced, so they're untrusted: bad values fall back and nothing foreign reaches the link.
for (const over of [{ style: "constructor" }, { lang: "ja/../x @everyone" }, { lang: "constructor" }, { service: () => "__proto__" }])
    assert.equal(fix("https://x.com/a/status/1", over), "https://fixupx.com/a/status/1");

// Every host of every site has a path rule, and a target in each service.
for (const site of SITES) for (const key of [...site.hosts, ...(site.sub ? site.hosts.map(h => "*." + h) : [])]) {
    assert.ok(site.path instanceof RegExp || site.path[key], `${site.id}: no path for ${key}`);
    for (const s of site.services) assert.ok(typeof s.to === "string" || s.to[key], `${site.id}/${s.id}: no target for ${key}`);
}

// Fuzz: a link runs until whitespace, "<", ">" or "|", and the rewrite never adds one of those. So the pieces between them
// line up before and after, and wherever a piece changed, the changed part must be a link to an embed service from the table.
const allowed = SITES.flatMap(site => site.services.flatMap(s => typeof s.to === "string" ? [new URL(s.to.replace(/\{\w+\}/g, "")).hostname] : Object.values(s.to).map(to => to.split("/")[0].replace("*.", ""))));
const isService = host => allowed.some(a => host === a || host.endsWith("." + a));
const pieces = text => text.split(/[\s<>|]/);
let seed = 1;
// mulberry32: seeded, so a failure repeats.
const rnd = n => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) % n; };
const pick = list => list[rnd(list.length)];
const hosts = ["x.com", "twitter.com", "www.x.com", "staff.tumblr.com", "tumblr.com", "bsky.app", "pixiv.net", "evil.com", "x.com@evil.com", "x.com.evil.com", "x.com:443", "constructor"];
const paths = ["/a/status/1", "/post/123", "/blog/123", "/profile/a.b/post/abc", "/artworks/1", "/"];
const junk = ["?s=1&utm_x=2", "#", "$&", "`", "\\", "<", ">", ")", "!", " ", "\n", "|", "@", ".", ":", "-", "https://", "http://", "", ""];
let rewritten = 0;
for (let i = 0; i < 20000; i++) {
    const text = Array.from({ length: 1 + rnd(3) }, () => pick(junk) + pick(["https://", "http://"]) + pick(hosts) + pick(paths) + pick(junk) + pick(junk)).join("");
    const out = fix(text, { style: pick(["full", "gallery", "text", "media", "constructor"]), lang: pick(["", "ja", "zh-CN", "x y", "__proto__"]), service: pick([base.service, () => "fixembed", () => "vxtwitter"]) });
    if (out !== text) rewritten++;
    const before = pieces(text), after = pieces(out), message = JSON.stringify([text, out]);
    assert.equal(after.length, before.length, message);
    after.forEach((piece, n) => {
        if (piece === before[n]) return;
        let same = 0;
        while (piece[same] === before[n][same]) same++;
        const at = piece.lastIndexOf("https://", same);
        assert.ok(at >= 0 && isService(new URL(piece.slice(at)).hostname), message);
    });
}
assert.ok(rewritten > 2000, "the fuzz barely rewrites anything: " + rewritten);

// Pathological text stays fast: the trailing-punctuation case took 90 seconds before it was a loop.
const started = performance.now();
for (const text of ["https://x.com/a/status/1" + "!".repeat(200000) + "a", "https://youtube.com/watch?" + "&".repeat(200000), "https://" + "a.".repeat(100000),
    "https://x.com/a/status/1?" + "utm_a=1&".repeat(25000), "``a\n".repeat(50000)]) fix(text);
assert.ok(performance.now() - started < 2000, "pathological input is slow");

console.log("all link checks passed");
