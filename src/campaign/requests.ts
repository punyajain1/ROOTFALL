import { z } from "zod";

export const reqSchema = z.discriminatedUnion("op", [
	z.object({
		op: z.literal("crossing_trial"),
		mode: z.enum(["start", "exit"]),scenario:z.number().int().min(1).max(2000000000).optional(),
		expectedRev: z.number().int().nonnegative(),
	}),
	z.object({ op: z.literal("load") }),
	z.object({
		op: z.literal("new_game"),
		seed: z.number().int().min(1).max(2000000000).optional(),
		slotId: z.number().int().min(0).max(3).optional(),
		travelerName: z.string().trim().min(1).max(28).optional(),
		appearanceId: z
			.enum([
				"oxblood_wayfarer",
				"moss_ranger",
				"slate_scholar",
				"amber_bearer",
			])
			.optional(),
		startingKnack: z.enum(["keen_eye", "road_purse", "steady_pack"]).optional(),
		introSeen: z.boolean().optional(),
	}),
	z.object({ op: z.literal("intro_seen") }),
	z.object({
		op: z.literal("accept_quest"),
		expectedRev: z.number().int().min(0).optional(),
		questId: z.string().max(48),
	}),
	z.object({
		op: z.literal("decline_quest"),
		expectedRev: z.number().int().min(0).optional(),
		questId: z.string().max(48),
	}),
	z.object({
		op: z.literal("track_quest"),
		expectedRev: z.number().int().min(0).optional(),
		questId: z.string().max(48),
	}),
	z.object({ op: z.literal("slot"), id: z.number().int().min(0).max(3) }),
	z.object({ op: z.literal("reset") }),
	z.object({ op: z.literal("rewind") }),
	z.object({
		op: z.literal("walk"),
		expectedRev: z.number().int().min(0).optional(),
		steps: z
			.array(z.tuple([z.number(), z.number()]))
			.min(1)
			.max(24),
	}),
	z.object({
		op: z.literal("door"),
		expectedRev: z.number().int().min(0).optional(),
	}),
	z.object({
		op: z.literal("fast_travel"),
		expectedRev: z.number().int().min(0).optional(),
		locationId: z.string().max(40),
	}),
	z.object({
		op: z.literal("collect_find"),
		expectedRev: z.number().int().min(0).optional(),
		findId: z.string().max(40),
	}),
	z.object({
		op: z.literal("encounter"),
		expectedRev: z.number().int().min(0).optional(),
		encounterId: z.string().max(40),
		choiceId: z.string().max(40).optional(),
	}),
	z.object({
		op: z.literal("interact_prop"),
		expectedRev: z.number().int().min(0).optional(),
		propId: z.string().max(40),
		sub: z.string().max(40).optional(),
	}),
	z.object({
		op: z.literal("actor_action"), facing:z.number().finite().optional(),
		expectedRev: z.number().int().min(0).optional(),
		actorId: z.string().max(30),
		action: z.string().max(48).optional(),
		sub: z.string().max(30).optional(),
	}),
	z.object({
		op: z.literal("talk"),
		expectedRev: z.number().int().min(0).optional(),
		actorId: z.string().max(30),
		text: z.string().trim().min(1).max(240),
	}),
	z.object({
		op: z.literal("set_theory"),
		expectedRev: z.number().int().min(0).optional(),
		theory: z.string().max(40),
	}),
	z.object({
		op: z.literal("board_add_link"),
		expectedRev: z.number().int().min(0).optional(),
		from: z.string().max(48),
		to: z.string().max(48),
		note: z.string().max(120).optional(),
	}),
	z.object({
		op: z.literal("board_remove_link"),
		expectedRev: z.number().int().min(0).optional(),
		id: z.string().max(120),
	}),
	z.object({
		op: z.literal("map_add_marker"),
		expectedRev: z.number().int().min(0).optional(),
		x: z.number(),
		z: z.number(),
		label: z.string().max(40),
		note: z.string().max(120).optional(),
		color: z.string().max(16).optional(),
	}),
	z.object({
		op: z.literal("map_remove_marker"),
		expectedRev: z.number().int().min(0).optional(),
		id: z.string().max(40),
	}),
	z.object({
		op: z.literal("map_add_note"),
		expectedRev: z.number().int().min(0).optional(),
		note: z.string().max(160),
	}),
	z.object({
		op: z.literal("track_investigation"),
		expectedRev: z.number().int().min(0).optional(),
		id: z.string().max(40),
	}),
	z.object({ op: z.literal("query_lens"), q: z.string().max(120) }),
	z.object({
		op: z.literal("tick"),
		seconds: z.number().min(0).max(60).optional(),
	}),
]);
