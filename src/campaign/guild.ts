import type { NpcId } from "../shared/rf_types.ts";

const GUILD_ROUTES = new Map<string, string>([
	[
		"cedric→aldric/petition_review",
		"Scoped copy delivered to Town Hall desk for review.",
	],
	[
		"aldric→bram/permit_issue",
		"Signed permit limits access to the Archive passage only.",
	],
	[
		"cedric→isolde/crossing_witness",
		"Independent dusk seal requested for Disputed Crossing.",
	],
	[
		"isolde→bram/crossing_open",
		"Dual-seal compact verified; western bridge authorized.",
	],
	[
		"vex→seraph/caravan_receipt",
		"Bounded seed settlement logged: 1 parcel, 4 crowns capped.",
	],
	[
		"elowen→aldric/archive_correction",
		"Dated contradiction filed beside independent witness copy.",
	],
]);

export function checkRoute(
	from: NpcId,
	to: NpcId,
	scope: string,
	seenCauses: Set<string>,
	cause: string,
): {
	ok: boolean;
	receipt: string;
	status: "blocked" | "delivered";
} {
	const loopKey = `${from}:${to}:${scope}:${cause}`;
	if (seenCauses.has(loopKey)) {
		return {
			ok: false,
			receipt: `A2A blocked · circular dispatch prevented (${from} → ${to} · ${scope}).`,
			status: "blocked",
		};
	}
	if (from === to) {
		return {
			ok: false,
			receipt: `A2A blocked · sender and recipient must differ.`,
			status: "blocked",
		};
	}
	const routeReceipt = GUILD_ROUTES.get(`${from}→${to}/${scope}`);
	if (!routeReceipt) {
		return {
			ok: false,
			receipt: `A2A denied · unauthorized route ${from} → ${to} (${scope}).`,
			status: "blocked",
		};
	}
	seenCauses.add(loopKey);
	return { ok: true, receipt: routeReceipt, status: "delivered" };
}
