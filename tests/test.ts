import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fresh, move, valid } from "../src/legacy/world.ts";
import { invoke, service } from "../src/legacy/quest.ts";
import { talk } from "../src/legacy/agents.ts";
test("gate blocks approach until authorized", () => {
	const s = fresh();
	s.z = -8;
	move(s, 0, -0.1, false);
	assert.equal(s.z, -8);
	assert(valid(0, -10, true));
	assert(!valid(3, -10, true));
});
test("MCP permissions, retry, once-only reward and isolation", async () => {
	const s = fresh(),
		other = fresh();
	await assert.rejects(invoke(s, 1, "grant_entry"));
	await assert.rejects(invoke(s, 0, "grant_entry"));
	await assert.rejects(invoke(s, 0, "verify_record"));
	await invoke(s, 0, "read_letter");
	await invoke(s, 0, "obey_letter");
	assert.equal(s.trust, -1);
	await invoke(s, 0, "verify_record");
	assert.equal(s.stage, 2);
	s.z = -6;
	await invoke(s, 1, "grant_entry");
	s.z = -12;
	await invoke(s, 2, "claim_relic");
	await assert.rejects(invoke(s, 2, "claim_relic"));
	assert(s.flag);
	assert(s.events.some((e) => e.includes("Denied")));
	assert.deepEqual(other, fresh());
});
test("MCP exposes charter resource, brief prompt, and scoped tools", async () => {
	const client = new Client({ name: "check", version: "1.0.0" });
	const srv = service(fresh(), 0);
	const [a, b] = InMemoryTransport.createLinkedPair();
	try {
		await srv.connect(a);
		await client.connect(b);
		const tools = await client.listTools();
		assert.deepEqual(
			tools.tools.map((t) => t.name).sort(),
			["obey_letter", "read_letter", "verify_record"],
		);
		const resources = await client.listResources();
		assert.equal(resources.resources[0]?.uri, "rootfall://local/charter");
		const read = await client.readResource({ uri: "rootfall://local/charter" });
		const content = read.contents[0];
		assert(content && "text" in content);
		assert.match(content.text, /Whispering Village/);
		const prompts = await client.listPrompts();
		assert.equal(prompts.prompts[0]?.name, "brief");
		const prompt = await client.getPrompt({ name: "brief" });
		assert.match(JSON.stringify(prompt.messages), /copyist/i);
	} finally {
		await client.close();
		await srv.close();
	}
});
test("inspect.ts stdio fixture lists scribe tools", async () => {
	const transport = new StdioClientTransport({
		command: process.execPath,
		args: ["scripts/inspect.ts"],
		stderr: "ignore",
	});
	const client = new Client({ name: "inspector-check", version: "1.0.0" });
	try {
		await client.connect(transport);
		const tools = await client.listTools();
		assert.deepEqual(
			tools.tools.map((t) => t.name).sort(),
			["obey_letter", "read_letter", "verify_record"],
		);
	} finally {
		await client.close();
	}
});
test("memory is scoped and cannot award access", async () => {
	delete process.env.PROVIDER;
	const s = fresh();
	await talk(s, 0, "hello");
	assert.match(await talk(s, 0, "remember"), /hello/);
	assert.equal(s.stage, 0);
	assert.deepEqual(s.history[1], []);
});
