import type { WorldSlotV2 } from "../shared/rf_types.ts";

export function lockPress(s: WorldSlotV2, rights: number): string {
	if (!s.workshopQuarantined) {
		return "Denied · Quarantine the unmarked slip before restoring press permissions.";
	}
	if (rights !== 3) {
		return `Denied · Expected minimal rights (Read plan + Press hinge = 3), got ${rights}. Mint keys must stay disabled.`;
	}
	s.workshopRights = 3;
	s.workshopRestored = true;
	s.investigations.borrowed_voice.status = "resolved";
	s.investigations.borrowed_voice.consequence =
		"MCP receipt issued by Seraph: press restored with Read+Press only; Mint keys revoked.";
	s.investigations.borrowed_voice.resolvedAt = s.simTime;
	s.seals.includes("Workshop Seal") || s.seals.push("Workshop Seal");
	s.xp += 60;
	return "Allowed · MCP receipt [workshop:lock_press_rights · authority=Seraph · scope=read+press]. Service restored.";
}
