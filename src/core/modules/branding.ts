/*
・ iHorizon Discord Bot (https://gitlab.com/ihrz/ihrz)

・ Licensed under the Attribution-NonCommercial-ShareAlike 4.0 International (CC-BY-NC-SA-4.0)

	・   Under the following terms:

		・ Attribution — You must give appropriate credit, provide a link to the license, and indicate if changes were made. You may do so in any reasonable manner, but not in any way that suggests the licensor endorses you or your use.

		・ NonCommercial — You may not use the material for commercial purposes.

		・ ShareAlike — If you remix, transform, or build upon the material, you must distribute your contributions under the same license as the original.

		・ No additional restrictions — You may not apply legal terms or technological measures that legally restrict others from doing anything the license permits.


・ Mainly developed by Kisakay (https://gitlab.com/Kisakay)

・ Copyright © 2020-2026 iHorizon
*/

// Rebranding for self-hosted instances, read from the environment. Every
// variable is optional: unset, the bot keeps its stock iHorizon look.
//   BRAND_NAME           replaces the name "iHorizon" in language strings,
//                        command descriptions and embed footers
//   BRAND_LOGO_URL       image used instead of the iHorizon logo
//   BRAND_BANNER_URL     image used instead of the iHorizon banner
//                        (`{lang}` is replaced by the guild language code)
//   BRAND_LOGO_EMOJI     emoji used instead of the iHorizon logo emoji
//   BRAND_WEBSITE_URL    replaces links to ihorizon.org
//   BRAND_SUPPORT_URL    replaces the iHorizon support server invite
//   BRAND_DOCS_URL       documentation link (falls back to website, support)
//   BRAND_DASHBOARD_URL  dashboard link (falls back to website, support)
// Credits to the iHorizon authors (/kisakay, /ether, licence, repository
// link) are kept on purpose: the CC-BY-NC-SA licence requires attribution.

function read(name: string): string | undefined {
	return process.env[name]?.trim() || undefined;
}

export const brand = {
	name: read("BRAND_NAME"),
	logoUrl: read("BRAND_LOGO_URL"),
	bannerUrl: read("BRAND_BANNER_URL"),
	logoEmoji: read("BRAND_LOGO_EMOJI"),
	websiteUrl: read("BRAND_WEBSITE_URL"),
	supportUrl: read("BRAND_SUPPORT_URL"),
	docsUrl: read("BRAND_DOCS_URL"),
	dashboardUrl: read("BRAND_DASHBOARD_URL")
};

/** The name shown to users: BRAND_NAME, else "iHorizon". */
export function brandName(): string {
	return brand.name ?? "iHorizon";
}

/** First configured URL of the list, else the stock one. */
export function brandUrl(
	stock: string,
	...candidates: (string | undefined)[]
): string {
	return candidates.find(Boolean) ?? stock;
}

// Language keys that credit the iHorizon authors: never rebranded.
const CREDIT_KEYS = new Set([
	"kisakay_message",
	"andru_message",
	"ether_message",
	"irisweb_message"
]);

// "iHorizon" as a word: not inside emoji names (`emoji_iHorizon_Deaf`,
// `<:iHorizon_Yes:1>`), identifiers or URLs. A possessive "s" (German
// "iHorizons") is kept after the new name.
const NAME = /(?<![\w/.])iHorizon(?=s?(?!\w))/g;
const BANNER =
	/https:\/\/www\.ihorizon\.org\/assets\/img\/banner\/ihrz_[\w{}-]+\.png/g;
const SUPPORT = /https:\/\/discord\.gg\/ihorizon(?![\w])/g;
const WEBSITE = /https?:\/\/(?:www\.)?ihorizon\.org(?:\/[^\s"'<>)*\]]*)?/g;
const BARE_WEBSITE = /(?<![\w./-])(?:www\.)?ihorizon\.org(?![\w-])/g;

/** Applies the configured branding to one user-visible string. */
export function brandText(value: string): string {
	if (!value) return value;
	let out = value;
	if (brand.bannerUrl) out = out.replace(BANNER, brand.bannerUrl);
	if (brand.supportUrl) out = out.replace(SUPPORT, brand.supportUrl);
	const website = brand.websiteUrl ?? brand.supportUrl;
	if (website) {
		out = out.replace(WEBSITE, website);
		out = out.replace(BARE_WEBSITE, website.replace(/^https?:\/\//, ""));
	}
	if (brand.name) out = out.replace(NAME, brand.name);
	return out;
}

/** Applies the branding to a language string or list, credits excluded. */
export function brandLangValue<T extends string | string[]>(
	key: string,
	value: T
): T {
	if (CREDIT_KEYS.has(key)) return value;
	return (
		Array.isArray(value) ? value.map(brandText) : brandText(value)
	) as T;
}

/**
 * Rebrands a command definition in place: its descriptions and their
 * localizations, sub commands and options included. Names are untouched.
 */
export function brandCommand<T>(node: T, seen = new WeakSet<object>()): T {
	if (!brand.name || !node || typeof node !== "object" || seen.has(node)) {
		return node;
	}
	seen.add(node);
	const record = node as Record<string, unknown>;
	for (const [key, value] of Object.entries(record)) {
		const isDescription = /^description/i.test(key);
		if (typeof value === "string") {
			if (isDescription) record[key] = brandText(value);
		} else if (value && typeof value === "object") {
			if (isDescription) {
				const localized = value as Record<string, unknown>;
				for (const [locale, text] of Object.entries(localized)) {
					if (typeof text === "string")
						localized[locale] = brandText(text);
				}
			} else {
				brandCommand(value, seen);
			}
		}
	}
	return node;
}

/** The emoji mapping with the configured logo emoji, if any. */
export function brandEmojis<T extends Record<string, string>>(emojis: T): T {
	if (!brand.logoEmoji) return emojis;
	return { ...emojis, Logo: brand.logoEmoji };
}
