// Authorable contracts. Only server-owned events can satisfy a required seal.
export const contracts: Record<
	number,
	{ hint: string; proof: string; actions: [string, string][] }
> = {
	3: {
		hint: "Decide how long to keep the seed’s dream before giving it any authority.",
		proof: "Dream isolated",
		actions: [
			["record_dream", "Keep as a temporary note"],
			["merge_dream", "Join permanent roots"],
		],
	},
	5: {
		hint: "Set the hand press permissions. It should read the hinge plan and press the metal, without issuing new keys.",
		proof: "Press scoped",
		actions: [
			["permit_read", "Read plan"],
			["permit_press", "Press metal"],
			["permit_keys", "Mint keys"],
			["lock_press", "Seal permissions"],
		],
	},
	6: {
		hint: "Ask Aldric to open the index. Choose a witness to the original oath.",
		proof: "Source verified",
		actions: [
			["read_index", "Open index"],
			["cite_copies", "Cite the three copies"],
			["cite_ledger", "Cite the flood ledger"],
		],
	},
	7: {
		hint: "The assembly requires two separate witnesses. Cedric holds the dawn seal. Isolde holds the dusk seal.",
		proof: "Two witnesses",
		actions: [["dusk_vote", "Request dusk approval"]],
	},
	11: {
		hint: "Bring the two seals, key and star together. Audit the Oracle’s mandate before choosing the future.",
		proof: "Mandate audited",
		actions: [["audit_mandate", "Audit mandate"]],
	},
};
