import {validOpening} from "../campaign/first_bell.ts";
import {validEconomy} from "../campaign/ledger.ts";
import {validCourt,validEvent} from "../shared/rf_court.ts";
import {
	CAMPAIGN_ID,
	SCHEMA_VERSION,
	createEmptyBookV2,
	freshV2,
	restoreV2,
	type SaveBookV2,
} from "../campaign/book.ts";
import { LOCATIONS } from "../shared/rf_world_map.ts";

export const maxBackup = 8 * 1024 * 1024;
const store = "saves_v2";
type Snapshot = { version: number; book: SaveBookV2 };
export function decodeBackup(raw: string): SaveBookV2 {
	if (raw.length > maxBackup) throw Error("Backup exceeds 8 MB.");
	const invalid = () => {
		throw Error("Invalid ROOTFALL v2 backup. Your saves are unchanged.");
	};
	const book: SaveBookV2 = JSON.parse(raw, (key, value) => {
		if (
			["__proto__", "prototype", "constructor"].includes(key) ||
			(typeof value === "number" && !Number.isFinite(value))
		)
			invalid();
		return value;
	});
	if (
		book?.campaign !== CAMPAIGN_ID ||
		book.schemaVersion !== SCHEMA_VERSION ||
		!Number.isInteger(book.active) ||
		book.active < 0 ||
		book.active > 3 ||
		!Array.isArray(book.slots) ||
		!Array.isArray(book.checkpoints) ||
		book.slots.length !== 4 ||
		book.checkpoints.length !== 4 ||
		!book.slots[book.active]
	)
		invalid();
	for (const entries of [book.slots, book.checkpoints]) {
		entries.forEach((s, i) => {
			if (s === null) return;
			if (
				s.campaign !== CAMPAIGN_ID ||
				s.schemaVersion !== SCHEMA_VERSION ||
				s.slotId !== i ||
				!Number.isSafeInteger(s.rev) ||
				s.rev < 0 ||
				!Number.isFinite(s.x) ||
				!Number.isFinite(s.z) ||
				Math.abs(s.x) > 150 ||
				Math.abs(s.z) > 150 ||
				!s.floorId ||
				(s.floorId !== "surface" &&
					!LOCATIONS.some((l) => l.interiorFloor === s.floorId))
			)
				invalid();
			if (s.trial) {
				const t = s.trial;
				if (
					(t.opening!==undefined&&!validOpening(t.opening))||i !== 3 || !Number.isSafeInteger(s.coins)||s.coins<0||s.coins>1000000||(t.court?.economy!==undefined&&!validEconomy(t.court.economy))||
					!t.parked ||
					(t.court?.street?.cell && (s.floorId!=="int_guard_station"||s.coins!==0))||t.parked.trial || (t.court!==undefined&&!validCourt(t.court)) ||
 (t.reign!==undefined && !["throne","regent","free"].includes(t.reign)) ||
 (t.decree!==undefined && !["posts","assembly"].includes(t.decree)) ||
					!Array.isArray(t.tokens) ||
					t.tokens.length > 10 ||
					!t.tokens.every((x) => typeof x === "string") ||
					!Number.isFinite(t.next) ||
					typeof t.report !== "string"
				)
					invalid();
				const nested = createEmptyBookV2();
				nested.active = 3;
				nested.slots[3] = t.parked;
				decodeBackup(JSON.stringify(nested));
			}
			const base = freshV2(i);
			for (const key of Object.keys(base) as (keyof typeof base)[]) {
				if (
					typeof s[key] !== typeof base[key] ||
					s[key] === null ||
					Array.isArray(s[key]) !== Array.isArray(base[key])
				)
					invalid();
			}
			for (const key of [
				"actors",
				"quests",
				"investigations",
				"encounters",
				"institutionState",
			] as const) {
				const template = base[key];
				const values = s[key];
				for (const [id, fields] of Object.entries(template)) {
					if (!Object.hasOwn(values, id)) invalid();
					const record = Reflect.get(values, id);
					if (!record || typeof record !== "object") invalid();
					for (const [name, value] of Object.entries(fields)) {
						if (
							typeof record[name] !== typeof value ||
							Array.isArray(record[name]) !== Array.isArray(value)
						)
							invalid();
					}
				}
			}
			for (const list of [
				s.events,
				s.evidence,
				s.boardNodes,
				s.boardLinks,
				s.mapMarkers,
				s.tasks,
			]) {
				if (list.some((entry) => typeof entry?.id !== "string")) invalid();
			}
			for (const actor of Object.values(s.actors)) {
				if (
					!Array.isArray(actor.memories) ||actor.memories.length>20||actor.memories.some(m=>!m||typeof m.text!=="string"||typeof m.source!=="string"||!Number.isFinite(m.at)||typeof m.reliable!=="boolean"||
 (m.eventId!==undefined&&!validEvent(m.eventId))||(m.root!==undefined&&!validEvent(m.root))||
 (m.importance!==undefined&&![0,1,2,3].includes(m.importance))||
 (m.confidence!==undefined&&(!Number.isInteger(m.confidence)||m.confidence<0||m.confidence>100))||
 (m.decision!==undefined&&(typeof m.decision!=="string"||m.decision.length>240)))||
					!Array.isArray(actor.history) ||
					!Array.isArray(actor.knownFacts)
				)
					invalid();
			}
			for (const list of [
				s.items,
				s.seals,
				s.exploredChunks,
				s.discoveredLocations,
				s.unlockedAbilities,
			])
				if (!list.every((entry) => typeof entry === "string")) invalid();
			entries[i] = restoreV2(s, i);
		});
	}
	return book;
}

let db: Promise<IDBDatabase> | undefined;
function open() {
	db ??= new Promise<IDBDatabase>((resolve, reject) => {
		const req = indexedDB.open(CAMPAIGN_ID, 1);
		req.onupgradeneeded = () => req.result.createObjectStore(store);
		req.onsuccess = () => resolve(req.result);
		req.onerror = () =>
			reject(Error("Allow site storage to save your journey."));
		req.onblocked = () =>
			reject(Error("Close other ROOTFALL tabs and reload."));
	});
	return db;
}
export async function readSnapshot(key = "current"): Promise<Snapshot> {
	const database = await open();
	return new Promise((resolve, reject) => {
		const req = database.transaction(store).objectStore(store).get(key);
		req.onsuccess = () =>
			resolve(req.result ?? { version: 0, book: createEmptyBookV2() });
		req.onerror = () => reject(req.error);
	});
}

// Compare and write inside one IDB transaction, even when a model request took seconds.
export async function commit(snapshot: Snapshot, backup: boolean) {
	const database = await open();
	return new Promise<void>((resolve, reject) => {
		const tx = database.transaction(store, "readwrite");
		const target = tx.objectStore(store);
		const read = target.get("current");
		read.onsuccess = () => {
			const old = read.result as Snapshot | undefined;
			if ((old?.version ?? 0) !== snapshot.version) {
				tx.abort();
				return;
			}
			if (backup && old) target.put(old, "previous");
			target.put(
				{ version: snapshot.version + 1, book: snapshot.book },
				"current",
			);
		};
		tx.oncomplete = () => resolve();
		tx.onabort = () =>
			reject(
				tx.error ??
					Error(
						"A newer save exists in another tab. Reload before continuing.",
					),
			);
	});
}
