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

import { Client, GuildMember, PartialGuildMember } from "discord.js";

import logger from "../../core/logger.js";

import { BotEvent } from "../../../types/event.js";
import { captchaAfterScreening } from "./onMemberJoin.js";

/** The captcha of a member who joined on the rules screening starts here. */
export const event: BotEvent = {
	name: "guildMemberUpdate",
	run: async (
		client: Client,
		oldMember: GuildMember | PartialGuildMember,
		newMember: GuildMember
	) => {
		try {
			await captchaAfterScreening(client, oldMember, newMember);
		} catch (error) {
			logger.warn(`[Security] Captcha after screening: ${String(error)}`);
		}
	}
};
