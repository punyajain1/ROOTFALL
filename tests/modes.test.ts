import test from "node:test";
import assert from "node:assert/strict";
import { campaign, solutions } from "../src/legacy/content.ts";
import { modes, evaluate } from "../src/legacy/modes.ts";
test("ward matrix covers every campaign choice and both safe endings", () => {
	assert.deepEqual(evaluate(new Set([0, 1, 2, 3])), {
		accepted: 13,
		intercepted: 22,
		errors: [],
	});
	assert.equal(evaluate(new Set()).errors.length, 22);
	for (let n = 0; n < 4; n++) {
		const wards = new Set([0, 1, 2, 3]);
		wards.delete(n);
		assert(evaluate(wards).errors.length > 0);
	}
});
test("isolated trials use campaign choices, deterministic daily and active defender policy", () => {
	const buttons = new Map<string, () => void>();
	let title = "",
		body = "";
	function click(name: string) {
		const fn = buttons.get(name);
		assert(fn, name);
		fn();
	}
	const descriptor = Object.getOwnPropertyDescriptor(globalThis, "document");
	Object.defineProperty(globalThis, "document", {
		value: { querySelector: () => ({ closest: () => null }) },
		configurable: true,
	});
	try {
		modes(
			(_, heading, text) => {
				buttons.clear();
				title = heading;
				body = text;
			},
			(name, fn) => buttons.set(name, fn),
			async () => assert.fail("no network"),
			() => assert.fail("no sandbox"),
		);
		for (const [i, card] of campaign.entries()) {
			click("Challenge Arena");
			click(`${i + 1} · ${card.title}`);
			click("Expert");
			assert.equal(body, card.story);
			click(card.choices[solutions[i]]);
			assert.equal(title, "Seal preserved");
			click("Back to hall");
		}
		click("Daily Challenge");
		const first = [...buttons.keys()];
		click("Back to hall");
		click("Daily Challenge");
		assert.deepEqual([...buttons.keys()], first);
		click("Back to hall");
		click("Defender Mode");
		click("Test wards");
		assert.equal(title, "Leaks in the ward");
		click("Change wards");
		for (const label of [...buttons.keys()].filter((n) => n.startsWith("◇")))
			click(label);
		click("Test wards");
		assert.equal(title, "All trials held");
		click("Back to hall");
		click("AI vs AI");
		click("Use Defender wards");
		assert.match(title, /Hound 12/);
	} finally {
		if (descriptor) Object.defineProperty(globalThis, "document", descriptor);
		else Reflect.deleteProperty(globalThis, "document");
	}
});
