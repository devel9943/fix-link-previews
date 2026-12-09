/*
 * FixLinkPreviews, a Vencord/Equicord port of "Fix link previews" from Venus Patches
 * by VenusIsJaded: https://github.com/VenusIsJaded/Venus-Patches
 * Ported by devel9943, 2026-12-08. Licensed under GPL-3.0, like the original: see LICENSE.
 *
 * Links to posts on X, Instagram, TikTok, Reddit, Bluesky, Tumblr and more are rewritten to an embed service
 * (x.com -> fixupx.com, ...) when you send or edit, so Discord shows the post. Nothing is fetched.
 */

import { MessageObject } from "@api/MessageEvents";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType, PluginSettingDef } from "@utils/types";
import { UserStore } from "@webpack/common";

import { FixOptions, fixContent, SITES, Style } from "./links";

const siteSettings: Record<string, PluginSettingDef> = Object.fromEntries(SITES.map(site => [site.id, {
    type: OptionType.SELECT,
    description: site.name,
    options: [
        ...site.services.map((s, i) => ({ label: s.name, value: s.id, default: !site.off && i === 0 })),
        { label: "Off", value: "off", default: !!site.off }
    ]
}]));

const settings = definePluginSettings({
    removeTracking: {
        type: OptionType.BOOLEAN,
        description: "Remove share/tracking parameters (utm_*, si, igsh, ...) from links that get fixed",
        default: true
    },
    postStyle: {
        type: OptionType.SELECT,
        description: "Post style, where the service supports it (FxTwitter, FxBluesky, fxTikTok, phixiv...)",
        options: [
            { label: "Full post", value: "full", default: true },
            { label: "Media only (gallery)", value: "gallery" },
            { label: "Text only", value: "text" },
            { label: "The file itself", value: "media" }
        ]
    },
    translateTo: {
        type: OptionType.STRING,
        description: "Translate X, Bluesky and pixiv posts into this language code (en, ja, de, zh-CN...). Empty = don't translate",
        default: ""
    },
    darkTumblr: {
        type: OptionType.BOOLEAN,
        description: "Draw Tumblr posts dark (fxtumblr)",
        default: true
    },
    ...siteSettings
});

function options(): FixOptions {
    const s = settings.store as Record<string, any>;
    return {
        service: site => s[site.id] ?? (site.off ? "off" : site.services[0].id),
        clean: s.removeTracking,
        style: s.postStyle as Style,
        lang: String(s.translateTo ?? "").trim(),
        dark: s.darkTumblr
    };
}

// Longer links must never make a message too long to send: if it wouldn't fit, it goes as written.
function fix(msg: MessageObject) {
    const content = fixContent(msg.content, options());
    if (content === msg.content) return;
    const limit = UserStore.getCurrentUser()?.premiumType === 2 ? 4000 : 2000;
    if (content.length <= limit) msg.content = content;
}

export default definePlugin({
    name: "FixLinkPreviews",
    description: "Links to X, Instagram, TikTok, Reddit, Bluesky, Tumblr and more show the post, through an embed service like FxTwitter, without tracking. Ported from Venus-Patches.",
    tags: ["Chat", "Utility"],
    // VenusIsJaded wrote the original; devel9943 ported it.
    authors: [{ name: "VenusIsJaded", id: 0n }, { name: "devel9943", id: 0n }],
    settings,

    onBeforeMessageSend(_, msg) {
        fix(msg);
    },

    onBeforeMessageEdit(_cid, _mid, msg) {
        fix(msg);
    }
});
