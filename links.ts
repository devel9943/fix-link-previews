/*
 * FixLinkPreviews, a Vencord/Equicord port of "Fix link previews" from Venus Patches
 * by VenusIsJaded: https://github.com/VenusIsJaded/Venus-Patches
 * The site table, tracking lists and rewrite logic here are taken from Venus Patches'
 * patches/src/main/resources/venus/bootstrap.js (commit 987b7a2) and adapted to TypeScript
 * by devel9943, 2026-12-08. Licensed under GPL-3.0, like the original: see LICENSE.
 *
 * Pure logic, no Vencord imports, so it can be tested with plain Node.
 */

export type Style = "full" | "gallery" | "text" | "media";

export interface Service {
    id: string;
    name: string;
    /** {from host: to host}, or a template taking {url} (encoded), {host} and {path}. */
    to: Record<string, string> | string;
    dark?: string;
    styles?: Partial<Record<Style, string>>;
    lang?: "fx" | "vx" | "bsky" | "pixiv";
    at?: RegExp;
}

export interface Site {
    id: string;
    name: string;
    hosts: string[];
    path: RegExp | Record<string, RegExp>;
    services: Service[];
    /** Starts off: Discord already shows a fair preview. */
    off?: boolean;
    /** Blog subdomains count too (staff.tumblr.com). */
    sub?: boolean;
}

export interface FixOptions {
    /** The chosen service id for a site, or "off". */
    service(site: Site): string;
    clean: boolean;
    style: Style;
    /** Google language code to translate posts into, or "" for none. */
    lang: string;
    dark: boolean;
}

const X_POST = /^\/(?:[A-Za-z0-9_]{1,15}|i(?:\/web)?)\/status(?:es)?\/\d+(?:\/(?:photo|video)\/\d)?\/?$/;
const PIXIV_POST = /^\/(?:[a-z]{2}(?:_[a-z]{2})?\/)?artworks\/\d+/;
const X_HOSTS = ["x.com", "twitter.com", "nitter.net", "xcancel.com", "nitter.poast.org", "nitter.privacyredirect.com", "nitter.space", "nitter.tiekoetter.com", "lightbrd.com"];

// Every X address goes to the service's x.com host, except twitter.com links, which keep their own.
function mirror(x: string, twitter: string) {
    const out: Record<string, string> = {};
    for (const host of X_HOSTS) out[host] = host === "twitter.com" ? twitter : x;
    return out;
}

const FIXEMBED: Service = { id: "fixembed", name: "FixEmbed", to: "https://fixembed.app/embed?url={url}" };

export const SITES: Site[] = [
    {
        id: "x", name: "X (Twitter)", hosts: X_HOSTS, path: /^\/(?:[A-Za-z0-9_]{1,15}|i(?:\/web)?)\/status(?:es)?\/\d+/, services: [
            { id: "fxtwitter", name: "FxTwitter", to: mirror("fixupx.com", "fxtwitter.com"), styles: { gallery: "g.", text: "t.", media: "d." }, lang: "fx", at: X_POST },
            { id: "vxtwitter", name: "vxTwitter", to: mirror("fixvx.com", "vxtwitter.com"), styles: { media: "d." }, lang: "vx", at: X_POST },
            FIXEMBED]
    },
    {
        id: "instagram", name: "Instagram", hosts: ["instagram.com"], path: /^\/(?:(?:[\w.]+\/)?(?:p|reels?|tv|share(?:\/(?:p|reels?))?)\/[\w-]+|stories\/[\w.]+\/\d+)/, services: [
            { id: "oginstagram", name: "OGInstagram", to: { "instagram.com": "oginstagram.com" } },
            { id: "instafix", name: "InstaFix", to: { "instagram.com": "eeinstagram.com" } },
            { id: "kkinstagram", name: "KKInstagram", to: { "instagram.com": "kkinstagram.com" } },
            { id: "vxinstagram", name: "vxInstagram", to: { "instagram.com": "vxinstagram.com" } },
            FIXEMBED]
    },
    {
        id: "tiktok", name: "TikTok", hosts: ["tiktok.com", "vm.tiktok.com", "vt.tiktok.com"],
        path: { "tiktok.com": /^\/(?:@[\w.-]+\/(?:video|photo)\/\d+|t\/\w+)/, "vm.tiktok.com": /^\/\w+/, "vt.tiktok.com": /^\/\w+/ }, services: [
            { id: "fxtiktok", name: "fxTikTok", to: { "tiktok.com": "tnktok.com", "vm.tiktok.com": "vm.tnktok.com", "vt.tiktok.com": "vt.tnktok.com" }, styles: { full: "a.", gallery: "", media: "d." } },
            { id: "tiktxk", name: "tiktxk", to: { "tiktok.com": "tiktxk.com", "vm.tiktok.com": "vm.tiktxk.com", "vt.tiktok.com": "vt.tiktxk.com" } },
            FIXEMBED]
    },
    {
        id: "reddit", name: "Reddit", hosts: ["reddit.com", "redd.it"],
        path: { "reddit.com": /^\/(?:r|u|user)\/[\w-]+\/(?:comments|s)\/\w+/, "redd.it": /^\/\w{5,10}(?:$|[/?#])/ }, services: [
            { id: "vxreddit", name: "vxReddit", to: { "reddit.com": "vxreddit.com", "redd.it": "vxreddit.com" } },
            { id: "fixreddit", name: "FixReddit", to: { "reddit.com": "fxreddit.seria.moe", "redd.it": "fxreddit.seria.moe" } },
            { id: "rxddit", name: "rxddit", to: { "reddit.com": "rxddit.com", "redd.it": "rxddit.com" } },
            FIXEMBED]
    },
    {
        id: "bluesky", name: "Bluesky", hosts: ["bsky.app"], path: /^\/profile\/[^/\s]+\/post\/\w+/, services: [
            { id: "fxbsky", name: "FxBluesky", to: { "bsky.app": "fxbsky.app" }, styles: { gallery: "g.", text: "t.", media: "d." }, lang: "bsky", at: /^\/profile\/[^/\s?#]+\/post\/\w+(?:\/photo\/\d+)?\/?$/ },
            { id: "vixbluesky", name: "VixBluesky", to: { "bsky.app": "bskx.app" }, styles: { media: "r." } },
            { id: "fixbluesky", name: "FixBluesky", to: { "bsky.app": "bsyy.app" } },
            { id: "bskye", name: "bskye", to: { "bsky.app": "bskye.app" } }]
    },
    {
        id: "threads", name: "Threads", hosts: ["threads.net", "threads.com"], path: /^\/@[\w.]+\/post\/[\w-]+/, services: [
            FIXEMBED,
            { id: "fixthreads", name: "FixThreads", to: { "threads.net": "fixthreads.seria.moe", "threads.com": "fixthreads.seria.moe" } }]
    },
    {
        id: "tumblr", name: "Tumblr", hosts: ["tumblr.com"], sub: true, path: { "tumblr.com": /^\/[\w-]+\/\d+/, "*.tumblr.com": /^\/post\/\d+/ }, services: [
            { id: "fxtumblr", name: "fxtumblr", to: { "tumblr.com": "tpmblr.com", "*.tumblr.com": "*.tpmblr.com" }, dark: "dark" },
            FIXEMBED]
    },
    {
        id: "facebook", name: "Facebook", hosts: ["facebook.com"],
        path: /^\/(?:reel\/\d+|watch\/?\?|share\/[rvp]\/\w+|[\w.]+\/(?:videos|posts)\/[\w.-]+|story\.php|permalink\.php|groups\/[\w.]+\/(?:posts|permalink)\/\w+)/, services: [
            { id: "facebed", name: "facebed", to: { "facebook.com": "facebed.com" } }]
    },
    {
        id: "mastodon", name: "Mastodon", off: true, hosts: ["mastodon.social", "mstdn.social", "mastodon.online", "mastodon.world", "mas.to", "mstdn.jp", "fosstodon.org",
            "hachyderm.io", "infosec.exchange", "techhub.social", "mastodon.art", "mastodon.cloud"], path: /^\/@[\w.]+(?:@[\w.-]+)?\/\d+/, services: [
            { id: "fxmastodon", name: "FxMastodon", to: "https://fxmas.to/{host}{path}" }]
    },
    {
        id: "ptt", name: "PTT", hosts: ["ptt.cc"], path: /^\/bbs\/\w+\/M\.\d+\.A\.\w+\.html/, services: [
            { id: "fxptt", name: "fxptt", to: { "ptt.cc": "fxptt.seria.moe" } }]
    },
    {
        id: "youtube", name: "YouTube", off: true, hosts: ["youtube.com", "youtu.be", "music.youtube.com"],
        path: { "youtube.com": /^\/(?:watch\?(?:[^#]*&)?v=[\w-]{11}|shorts\/[\w-]{11}|live\/[\w-]{11})/, "youtu.be": /^\/[\w-]{11}/, "music.youtube.com": /^\/watch\?(?:[^#]*&)?v=[\w-]{11}/ }, services: [
            { id: "koutube", name: "Koutube", to: { "youtube.com": "koutube.com", "youtu.be": "koutu.be", "music.youtube.com": "music.koutube.com" } },
            FIXEMBED]
    },
    {
        id: "twitch", name: "Twitch clips", hosts: ["twitch.tv", "clips.twitch.tv"],
        path: { "twitch.tv": /^\/(?:[\w-]+\/)?clip\/[\w-]+/, "clips.twitch.tv": /^\/(?!embed\b)[\w-]{3,}/ }, services: [
            { id: "fxtwitch", name: "fxtwitch", to: { "twitch.tv": "fxtwitch.seria.moe", "clips.twitch.tv": "fxtwitch.seria.moe/clip" } },
            FIXEMBED]
    },
    {
        id: "bilibili", name: "Bilibili", hosts: ["bilibili.com", "b23.tv"], path: { "bilibili.com": /^\/video\/\w+/, "b23.tv": /^\/\w+/ }, services: [
            { id: "bilifix", name: "BiliFix", to: { "bilibili.com": "vxbilibili.com", "b23.tv": "vxb23.tv" } },
            { id: "fxbilibili", name: "fxbilibili", to: { "bilibili.com": "fxbilibili.seria.moe", "b23.tv": "fxbilibili.seria.moe/b23" } },
            FIXEMBED]
    },
    {
        id: "spotify", name: "Spotify", off: true, hosts: ["open.spotify.com"], path: /^\/(?:intl-[\w-]+\/)?track\/\w+/, services: [
            { id: "fxspotify", name: "FxSpotify", to: { "open.spotify.com": "fxspotify.com" } }]
    },
    {
        id: "pixiv", name: "pixiv", hosts: ["pixiv.net"], path: /^\/(?:(?:[a-z]{2}(?:_[a-z]{2})?\/)?artworks\/\d+|member_illust\.php\?(?:[^#]*&)?illust_id=\d+)/, services: [
            { id: "phixiv", name: "phixiv", to: { "pixiv.net": "phixiv.net" }, styles: { gallery: "c." }, lang: "pixiv", at: PIXIV_POST },
            { id: "ppxiv", name: "ppxiv", to: { "pixiv.net": "ppxiv.net" }, styles: { gallery: "c." }, lang: "pixiv", at: PIXIV_POST },
            FIXEMBED]
    },
    {
        id: "deviantart", name: "DeviantArt", hosts: ["deviantart.com"], path: /^\/[\w-]+\/art\/[\w-]+-\d+/, services: [
            { id: "fixdeviantart", name: "fixDeviantArt", to: { "deviantart.com": "fixdeviantart.com" } },
            FIXEMBED]
    },
    {
        id: "furaffinity", name: "Fur Affinity", hosts: ["furaffinity.net"], path: /^\/(?:view|full)\/\d+/, services: [
            { id: "xfuraffinity", name: "xfuraffinity", to: { "furaffinity.net": "xfuraffinity.net" } }]
    },
    {
        id: "pinterest", name: "Pinterest", off: true, hosts: ["pinterest.com"], path: /^\/pin\/\d+/, services: [
            FIXEMBED,
            { id: "embedez", name: "EmbedEZ", to: { "pinterest.com": "pinterestez.com" } }]
    },
    // Discord shows Imgur's own pictures (i.imgur.com), but not posts and albums.
    // Imgur and Newgrounds start off, unlike the original: EmbedEZ, their only service, sends a browser to its own page, not the post.
    {
        id: "imgur", name: "Imgur", off: true, hosts: ["imgur.com"], path: /^\/(?:(?:gallery|a)\/[\w-]+|[A-Za-z0-9]{7}(?=$|[?#]))/, services: [
            { id: "embedez", name: "EmbedEZ", to: { "imgur.com": "imgurez.com" } }]
    },
    {
        id: "newgrounds", name: "Newgrounds", off: true, hosts: ["newgrounds.com"], path: /^\/(?:art\/view\/[\w-]+\/[\w-]+|portal\/view\/\d+)/, services: [
            { id: "embedez", name: "EmbedEZ", to: { "newgrounds.com": "newgroundsez.com" } }]
    }
];

const HOSTS: Record<string, Site> = Object.create(null);
for (const site of SITES) for (const host of site.hosts) HOSTS[host] = site;

// Share and tracking parameters each site adds when you copy a link. utm_*, si and fbclid go everywhere.
const TRACKING: Record<string, RegExp> = {
    x: /^(?:s|t|a|ref_src|ref_url)$/, instagram: /^(?:igsh|igshid|img_index)$/,
    tiktok: /^(?:_r|_t|_d|is_from_webapp|sender_device|sender_web_id|web_id|share_app_id|share_link_id|u_code|preview_pb|timestamp|checksum|tt_from|enter_from|source|social_share_type|share_item_id|user_id|sec_user_id)$/,
    reddit: /^(?:share_id|rdt|context|ref|ref_source|ref_campaign)$/, threads: /^(?:xmt|slof)$/, facebook: /^(?:mibextid|rdid|sfnsn|extid|ref|__tn__)$/,
    bilibili: /^(?:spm_id_from|vd_source|share_source|share_medium|share_plat|share_session_id|share_tag|timestamp|unique_k|up_id|bbid|ts)$/,
    tumblr: /^(?:source|ref)$/, youtube: /^(?:feature|pp|ab_channel|embeds_\w+)$/, spotify: /^(?:context|nd|go|dl_branch)$/, twitch: /^(?:tt_\w+|filter|range|sort)$/,
    pinterest: /^(?:invite_code|sender|sfo|mweb_unauth_id)$/, deviantart: /^(?:ga_\w+|_gl)$/
};
const TRACKING_ANY = /^(?:utm_\w+|si|fbclid|gclid|mc_cid|mc_eid)$/;

// Each service's name for a Google language code; null where it has none. phixiv only has English, Chinese and Korean.
const LANGUAGE_CODES: Record<string, Record<string, string | null>> = {
    fx: { "zh-CN": "zh-cn", "zh-TW": "zh-tw", fil: "tl" },
    vx: { "zh-CN": "zh-hans", "zh-TW": "zh-hant", no: "nb", fil: "tl", pt: null, km: null },
    bsky: { no: "nb", fil: null, "zh-CN": "zh-cn", "zh-TW": "zh-tw" },
    pixiv: { en: "en", "zh-CN": "zh", "zh-TW": "zh_tw", ko: "ko" }
};

function clean(site: Site, query: string) {
    const own = TRACKING[site.id];
    const kept = query.split("&").filter(pair => {
        if (!pair) return false;
        const at = pair.indexOf("="), name = at < 0 ? pair : pair.slice(0, at);
        return !TRACKING_ANY.test(name) && !own?.test(name);
    });
    return kept.length ? "?" + kept.join("&") : "";
}

// The subdomain that asks for the chosen look ("g.fixupx.com"). Only on a two-part host: vm.tnktok.com can't take one.
function stylePrefix(service: Service, to: string, style: Style) {
    const { styles } = service;
    if (!styles || to.split("/")[0].split(".").length !== 2) return "";
    // hasOwn: a tampered setting like "constructor" must not reach Object.prototype.
    return (Object.hasOwn(styles, style) ? styles[style] : styles.full) ?? "";
}

// The setting is free text and ends up inside the link, so only a plain language code gets through.
const LANG = /^[A-Za-z]{2,3}(?:[-_][A-Za-z]{2,4})?$/;

function languageFor(service: Service, lang: string) {
    if (!service.lang || !LANG.test(lang)) return null;
    const table = LANGUAGE_CODES[service.lang];
    if (Object.hasOwn(table, lang)) return table[lang];
    return service.lang === "pixiv" ? null : lang;
}

// A closing ")" or "." stays outside the link.
const TAIL = ".,!?:;'\")]}*_~", SUBDOMAIN =/^(?:www|m|mobile|old|new|web)\./, BLOG = /^[a-z0-9-]{1,32}$/;

/** One link: the fixed address, or null when it isn't a post on a site being fixed. */
export function fixLink(host: string, rest: string, opts: FixOptions): string | null {
    let bare = host.toLowerCase(), key: string, blog = "";
    if (SUBDOMAIN.test(bare)) bare = bare.slice(bare.indexOf(".") + 1);
    let site = HOSTS[bare];
    if (site) key = bare;
    else {
        // A blog's own address: staff.tumblr.com.
        const dot = bare.indexOf("."), parent = dot > 0 ? HOSTS[bare.slice(dot + 1)] : undefined;
        if (!parent?.sub || !BLOG.test(bare.slice(0, dot))) return null;
        site = parent; blog = bare.slice(0, dot); key = "*." + bare.slice(dot + 1);
    }
    // A loop, not /[...]+$/: that regex takes quadratic time on a long run of punctuation and freezes Discord.
    let end = rest.length;
    while (end > 0 && TAIL.includes(rest[end - 1])) end--;
    const body = rest.slice(0, end);
    const path = site.path instanceof RegExp ? site.path : site.path[key];
    if (!path?.test(body)) return null;
    const choice = opts.service(site);
    if (choice === "off") return null;
    const service = site.services.find(s => s.id === choice) ?? site.services[0];

    const hash = body.indexOf("#"), fragment = hash < 0 ? "" : body.slice(hash);
    let address = hash < 0 ? body : body.slice(0, hash);
    if (opts.clean) {
        const q = address.indexOf("?");
        if (q >= 0) address = address.slice(0, q) + clean(site, address.slice(q + 1));
    }
    // Translated posts: FxTwitter, vxTwitter and FxBluesky add the language after the post (/status/20/ja), phixiv in front.
    const language = languageFor(service, opts.lang);
    if (language) {
        const q = address.indexOf("?"), p = q < 0 ? address : address.slice(0, q), query = q < 0 ? "" : address.slice(q);
        if (service.at?.test(p)) address = (service.lang === "pixiv"
            ? p.replace(/^\/(?:[a-z]{2}(?:_[a-z]{2})?\/)?/, "/" + language + "/")
            : p.replace(/\/$/, "") + "/" + language) + query;
    }
    // fxtumblr draws the post on a dark background.
    if (service.dark && opts.dark && !new RegExp("[?&]" + service.dark + "(?:[=&]|$)").test(address))
        address += (address.includes("?") ? "&" : "?") + service.dark;
    address += fragment;

    let fixed: string;
    if (typeof service.to === "string") {
        fixed = service.to.replace(/\{(url|host|path)\}/g, (_, part) =>
            part === "url" ? encodeURIComponent("https://" + bare + address) : part === "host" ? bare : address);
    } else {
        const to = service.to[key].replace("*", blog);
        fixed = "https://" + stylePrefix(service, to, opts.style) + to + address;
    }
    return fixed + rest.slice(end);
}

// Code, escaped text and <links in angle brackets> (Discord's way to send a link without a preview) are left as written.
const SCAN = /```[\s\S]*?(?:```|$)|``[^\n]*?(?:``|$)|`[^`\n]*(?:`|$)|\\[\s\S]|<https?:\/\/[^\s>]*>|https?:\/\/([A-Za-z0-9.-]+)([/?#][^\s<>|]*)/g;

/** The message with every fixable link rewritten. Returns the same string when nothing changed. */
export function fixContent(content: string, opts: FixOptions): string {
    if (!content.includes("://")) return content;
    return content.replace(SCAN, (match, host?: string, rest?: string) => host && fixLink(host, rest!, opts) || match);
}
