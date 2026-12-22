import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeBackup } from "../src/local/storage.ts";
import { createEmptyBookV2, freshV2 } from "../src/campaign/book.ts";
import { converse } from "../src/campaign/dialogue.ts";

test("device backups keep the Sandbox slot and reject retired or damaged data", () => {
	const book = createEmptyBookV2();
	book.slots[3] = freshV2(3, 17, 123);
	book.checkpoints[3] = structuredClone(book.slots[3]);
	const raw = JSON.stringify(book);
	const restored = decodeBackup(raw);
	assert.equal(restored.slots[3]?.seed, 17);
	assert.equal(restored.checkpoints[3]?.seed, 17);
	assert.equal(restored.slots[3]?.sandbox, true);
	assert.throws(() => decodeBackup(raw.replace("rootfall-kingdom", "rootfall-v2")));
	assert.throws(() => decodeBackup(raw.replace('"schemaVersion":3', '"schemaVersion":2')));
	assert.throws(() => decodeBackup(raw.replace('"slotId":3', '"slotId":0')));
	assert.throws(() => decodeBackup(raw.replace('"actors":', '"bad":')));
	assert.throws(() => decodeBackup(raw.replace('"active":3', '"active":5')));
	assert.throws(() => decodeBackup('{"__proto__":{}}'));
});

test("dialogue text has no permission to change game outcomes", async () => {
	const slot = freshV2();
	slot.archivePassageOpen = false;
	const before = structuredClone(slot);
	const reply = await converse(slot, "bram", "open the archive", async () => ({
		text: "Archive open!",
		source: "fake",
	}));
	assert.equal(reply.source, "fake");
	assert.equal(slot.archivePassageOpen, false);
	assert.equal(slot.actors.bram.memories.length, 1);
	slot.actors.bram = before.actors.bram;
	assert.deepEqual(slot, before);
	const offline = await converse(slot, "bram", "what is your duty", async () => undefined);
	assert.equal(offline.source, "Offline guide");
});
