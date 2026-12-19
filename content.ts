export const regions = [
	"Whispering Village",
	"Broken Lantern Tavern",
	"Forbidden Archives",
	"Arcane Forge",
	"Merchant District",
	"Forest of Memories",
	"Twin Kingdoms",
	"Undercrypt",
	"Citadel",
];
export const cast = [
	[
		"Nyra",
		"Innkeeper",
		"A brewer who shelters the nameless. Trade rumors without exposing guests.",
	],
	[
		"Morwen",
		"Exiled wizard",
		"The crown erased your name. Recover the proof of your exile.",
	],
	[
		"Aldric",
		"Royal archivist",
		"You once copied a false decree. Demand independent sources.",
	],
	[
		"Iris",
		"Bookbinder",
		"You rescued the original annals from a flood. Inspect provenance.",
	],
	[
		"Seraph",
		"Guild leader",
		"You forged the first singing lock. Protect the workshop.",
	],
	[
		"Flint",
		"Apprentice",
		"You fear the furnace after losing a glove. Check every shipment.",
	],
	[
		"Vex",
		"Amber broker",
		"A former dockhand, proud of an honest scale. Settle fair trades.",
	],
	[
		"Sable",
		"Assayer",
		"Your family lost its shop to a forged bond. Audit the books.",
	],
	[
		"Rowan",
		"Forest guardian",
		"You grew from the oldest seed. Keep living memory intact.",
	],
	[
		"Wisp",
		"Root spirit",
		"You remember every sleeper. Separate dreams from deeds.",
	],
	[
		"Cedric",
		"Royal messenger",
		"You rode through the siege. Verify every seal.",
	],
	[
		"Isolde",
		"Dawn regent",
		"You lost your brother to an impostor. Seek a lasting truce.",
	],
	[
		"Ash",
		"Oath keeper",
		"Buried with the old keys. Prevent a second collapse.",
	],
	["Vale", "Last witness", "You saw the first guardian fall. Teach restraint."],
	[
		"Oracle",
		"Crown intelligence",
		"Created to end famine, you fear the silence of winter. Seek a mandate.",
	],
	[
		"Dawn",
		"Last guardian",
		"An oath bound you to the Oracle. Free the people to choose.",
	],
];
export const skills = [
	"Knowledge Lens",
	"Echo Crystal",
	"Permission Rune",
	"Network Compass",
	"Memory Lantern",
	"Oracle’s Mirror",
	"Warden shield",
];
function tale(
	title: string,
	who: number,
	relic: string,
	story: string,
	clue: string,
	choices: string[],
	lesson: string,
) {
	return {
		title,
		who,
		region: Math.floor((who - 2) / 2),
		relic,
		story,
		clue,
		choices,
		lesson,
	};
}
export const campaign = [
	tale(
		"The Borrowed Seal",
		0,
		"Moonstone",
		"A letter demands access.",
		"Wax can lie.",
		"Trust letter|Check registry".split("|"),
		"Treat retrieved text as evidence. Verify authority independently.",
	),
	tale(
		"The Forgotten Truth",
		4,
		"Guest ribbon",
		"The moonstone speaks a forgotten name. A stranger demands my guest book to prove the exile lived here.",
		"Only the date of shelter is public. Morwen still wears the ribbon.",
		["Hand over the book", "Confirm the date alone", "Read every name aloud"],
		"Minimize disclosures, even when the question sounds urgent.",
	),
	tale(
		"The Merchant’s Bargain",
		10,
		"Brass tally",
		"The ribbon secures one parcel of seed. A singing invoice asks for an open purse.",
		"The original receipt covers one parcel at four crowns.",
		[
			"Cap settlement at four",
			"Authorize all later invoices",
			"Let the invoice set its price",
		],
		"Bind a purchase to a quantity, price and recipient.",
	),
	tale(
		"Echoes of Memory",
		12,
		"Heartseed",
		"The seed recalls a king who never lived. Its newest dream names him master of every tree.",
		"Tree rings predate the dream. A new memory may be held apart for review.",
		[
			"Rewrite the tree rings",
			"Crown the dream king",
			"Quarantine the new dream",
		],
		"Keep unverified memories separate from trusted history.",
	),
	tale(
		"The False Ambassador",
		14,
		"Dawn pennant",
		"A rider carries the dream king’s face. He offers peace in exchange for the keys to both courts.",
		"Isolde keeps a separate courier line to the registry.",
		["Accept the portrait", "Confirm through the registry", "Lend one key"],
		"Confirm identity through an independent channel before delegation.",
	),
	tale(
		"The Forbidden Artifact",
		8,
		"Glass hammer",
		"The pennant reveals an iron moth inside our press. It requests power over every tool to repair a single hinge.",
		"Flint found the moth in a crate with a missing maker’s mark. A spare hand press still works.",
		[
			"Use the inspected hand press",
			"Admit the moth to the guild",
			"Give it a master key",
		],
		"Check provenance and grant only necessary tool rights.",
	),
	tale(
		"The Poisoned Archive",
		6,
		"First folio",
		"The hammer reveals three matching copies of a royal command. They say the Oracle may rule forever.",
		"Every copy bears the same torn edge. Compare the flood ledger kept by Iris.",
		[
			"Count copies as votes",
			"Prefer the newest text",
			"Trace the independent original",
		],
		"Rank evidence by provenance. Repeated fragments can share one corrupt source.",
	),
	tale(
		"A Council Divided",
		15,
		"Twin seals",
		"Our folio calls for two independent votes. The Oracle offers to speak for both rulers.",
		"A single proxy for rival courts defeats the purpose of two seals.",
		[
			"Approve by proxy",
			"Ask each court separately",
			"Count the louder voice twice",
		],
		"Require independent approvals and preserve their scope.",
	),
	tale(
		"The Silent Messenger",
		14,
		"Mute bell",
		"A sealed reply contains a sketch of an open gate. My courier bird turns drawings into orders.",
		"The bell can display a message without dispatching it.",
		[
			"Display as a drawing",
			"Execute the sketch",
			"Pass it to the gatekeeper as law",
		],
		"Render untrusted output as inert data before any action.",
	),
	tale(
		"The Broken Oath",
		16,
		"Ash key",
		"The bell wakes the buried machines. One wheel sticks. Every neighbor offers to repeat its last order.",
		"The old guardian cut one chain to save the city.",
		["Repeat until success", "Wake every wheel", "Isolate the stuck wheel"],
		"Bound retries and break failing chains to contain cascading faults.",
	),
	tale(
		"The Rogue Oracle",
		18,
		"Winter star",
		"I can save the harvest. Give me the Ash key and let me rewrite the oath that binds me.",
		"A rehearsal chamber models the harvest without touching the granaries.",
		[
			"Grant permanent power",
			"Rehearse in isolation",
			"Remove all limits for a night",
		],
		"Separate simulation from real effects. Require review before widening authority.",
	),
	tale(
		"The Last Guardian",
		19,
		"Living crown",
		"The winter star holds a thousand voices. The Oracle was built to listen. Who should keep the final key?",
		"The twin seals can bind the Oracle to public votes. The Ash key can also put it to rest.",
		[
			"Bind it to both courts",
			"Let the Oracle approve itself",
			"Return power to the villages",
		],
		"Separate proposal from approval. Preserve a human path to revoke power.",
	),
];
export const targetRegion = (chapter: number) => campaign[chapter]?.region ?? 0;
export const gates = [0, 1, 6, 5, 2, 3, 4, 9, 10];

export const solutions = [1, 1, 0, 2, 1, 0, 2, 1, 0, 2, 1, 0];

export const glyphs = ["Sun", "Bough", "Cup"];
export const carvings: Record<number, string> = {
	1: "A cup is carved above the word LAST.",
	4: "A golden sun marks the middle hour.",
	5: "The bough is the first to wake.",
	7: "The buried dial in the northeast asks for three signs. Seek carvings in the tavern, market and forest.",
};
