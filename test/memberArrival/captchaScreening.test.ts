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

import { EventEmitter } from "node:events";

import { beforeEach, describe, expect, mock, test } from "bun:test";

import type { Client, GuildMember } from "discord.js";

import { readyTables } from "../readyTables.ts";

mock.module("../../src/Events/client/ready.js", () => readyTables());
mock.module("../../src/core/captcha.ts", () => ({
	default: async () => ({ code: "ABC1234", image: Buffer.from("png") })
}));

const arrival = await import("../../src/core/modules/memberArrival.ts");
const { event: onJoin, captchaAfterScreening } =
	await import("../../src/Events/security/onMemberJoin.ts");

const GUILD = "100000000000000020";
const CHANNEL = "300000000000000020";
const ROLE = "400000000000000020";

let sent: { collector: EventEmitter & { stop: (r?: string) => void } }[];
let roleAdds: unknown[];
let welcomes: number;

const channel = {
	send: async () => {
		const collector = Object.assign(new EventEmitter(), {
			stop(reason?: string) {
				collector.emit("end", reason);
			}
		});
		sent.push({ collector });
		return {
			channel: { createMessageCollector: () => collector },
			edit: async () => null,
			delete: async () => null
		};
	}
};

let security: Record<string, unknown> | null;
const client = {
	db: { get: async () => security },
	func: {
		getLanguageData: async () => ({
			event_security: "${member} captcha",
			event_security_expiry: "{emoji} ${timestamp} ${attempts}",
			event_security_footer: "footer",
			event_security_kick_reason: "failed"
		})
	},
	iHorizon_Emojis: { Schedule: "s" }
} as unknown as Client;

let joined = 1_700_000_000_000;
function member(pending: boolean, id = "200000000000000020") {
	return {
		id,
		pending,
		user: { id, bot: false },
		joinedTimestamp: ++joined,
		toString: () => `<@${id}>`,
		roles: {
			add: async (r: unknown) => roleAdds.push(r),
			remove: async () => null
		},
		guild: {
			id: GUILD,
			channels: { cache: new Map([[CHANNEL, channel]]) },
			members: {
				me: { permissions: { has: () => true } },
				fetch: async () => null
			}
		}
	} as unknown as GuildMember;
}

const flush = () => new Promise((r) => setTimeout(r, 20));

beforeEach(() => {
	arrival.resetArrivals();
	arrival.setArrivalTimings({ graceMs: 5, holdCapMs: 200 });
	sent = [];
	roleAdds = [];
	welcomes = 0;
	security = { channel: CHANNEL, role: ROLE, disable: false };
	arrival.setWelcomeSteps({
		roles: [],
		messages: [async () => welcomes++]
	});
});

describe("captcha and the rules screening", () => {
	test("joined without screening: captcha at once", async () => {
		await onJoin.run(client, member(false));
		expect(sent.length).toBe(1);
	});

	test("joined on the screening: captcha only once the rules are accepted", async () => {
		const m = member(true);
		await onJoin.run(client, m);
		expect(sent.length).toBe(0);
		expect(await arrival.settleArrival(client, m, {})).toBe("captcha");

		// Another update while still pending: nothing.
		await captchaAfterScreening(client, { pending: true }, m);
		expect(sent.length).toBe(0);

		(m as { pending: boolean }).pending = false;
		await captchaAfterScreening(client, { pending: true }, m);
		expect(sent.length).toBe(1);

		// A later update (nickname, roles…) never posts a second one.
		await captchaAfterScreening(client, { pending: false }, m);
		expect(sent.length).toBe(1);

		sent[0].collector.emit("collect", {
			content: "ABC1234",
			author: { id: m.id },
			delete: async () => null
		});
		await flush();
		expect(roleAdds).toEqual([ROLE]);
		expect(welcomes).toBe(1);
	});

	test("screening accepted during the join handler: posted by the join, once", async () => {
		const m = member(true);
		const run = onJoin.run(client, m);
		(m as { pending: boolean }).pending = false;
		await captchaAfterScreening(client, { pending: true }, m);
		await run;
		expect(sent.length).toBe(1);
	});

	test("an update of a member never held by the screening: nothing", async () => {
		await captchaAfterScreening(client, { pending: false }, member(false));
		expect(sent.length).toBe(0);
	});

	test("joined before a restart, rules accepted after: captcha posted", async () => {
		await captchaAfterScreening(client, { pending: true }, member(false));
		expect(sent.length).toBe(1);
	});

	test("captcha turned off while waiting: welcomed without a captcha", async () => {
		const m = member(true);
		await onJoin.run(client, m);
		await arrival.settleArrival(client, m, {});
		security = { channel: CHANNEL, role: ROLE, disable: true };
		(m as { pending: boolean }).pending = false;
		await captchaAfterScreening(client, { pending: true }, m);
		expect(sent.length).toBe(0);
		expect(welcomes).toBe(1);
	});
});
