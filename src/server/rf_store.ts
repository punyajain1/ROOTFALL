// Isolated SQLite save namespace for ROOTFALL v2 (`saves_v2`).
// Original legacy `saves` table is NEVER modified, imported, or deleted.
// Provider budget table `inference` stays shared and independent of campaign resets.

import type { DatabaseSync } from "node:sqlite";
import {
	CAMPAIGN_ID,
	SCHEMA_VERSION,
	restoreV2,
	type SaveBookV2,
} from "../campaign/book.ts";
export * from "../campaign/book.ts";

export function initStoreV2(db: DatabaseSync): void {
	db.exec(
		"CREATE TABLE IF NOT EXISTS saves_v2(id TEXT PRIMARY KEY, data TEXT)",
	);
}

/** Read-only check: true if the original legacy `saves` table has any saved row. */
export function hasLegacySaves(db: DatabaseSync): boolean {
	try {
		const tbl = db
			.prepare(
				"SELECT name FROM sqlite_master WHERE type='table' AND name='saves'",
			)
			.get();
		if (!tbl) return false;
		const row = db.prepare("SELECT COUNT(*) as n FROM saves").get() as
			| { n: number }
			| undefined;
		return Number(row?.n || 0) > 0;
	} catch {
		return false;
	}
}

export function loadBookV2(
	db: DatabaseSync,
	sessionId: string,
): SaveBookV2 | null {
	const row = db
		.prepare("SELECT data FROM saves_v2 WHERE id=?")
		.get(sessionId) as { data: string } | undefined;
	if (!row) return null;
	try {
		const parsed = JSON.parse(String(row.data)) as Partial<SaveBookV2>;
		if (
			parsed.campaign !== CAMPAIGN_ID ||
			parsed.schemaVersion !== SCHEMA_VERSION ||
			!Array.isArray(parsed.slots)
		) {
			return null;
		}
		return {
			campaign: CAMPAIGN_ID,
			schemaVersion: SCHEMA_VERSION,
			active:
				typeof parsed.active === "number" &&
				parsed.active >= 0 &&
				parsed.active <= 3
					? parsed.active
					: 0,
			slots: [0, 1, 2, 3].map((i) =>
				parsed.slots?.[i] ? restoreV2(parsed.slots[i], i) : null,
			),
			checkpoints: [0, 1, 2, 3].map((i) =>
				parsed.checkpoints?.[i] ? restoreV2(parsed.checkpoints[i], i) : null,
			),
		};
	} catch {
		return null;
	}
}

export function saveBookV2Atomic(
	db: DatabaseSync,
	sessionId: string,
	book: SaveBookV2,
): void {
	const payload = JSON.stringify(book);
	db.exec("BEGIN IMMEDIATE");
	try {
		db.prepare("INSERT OR REPLACE INTO saves_v2(id, data) VALUES (?, ?)").run(
			sessionId,
			payload,
		);
		db.exec("COMMIT");
	} catch (err) {
		db.exec("ROLLBACK");
		throw err;
	}
}
