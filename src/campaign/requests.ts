import { z } from "zod";

const rev = z.number().int().min(0).optional();
export const reqSchema = z.discriminatedUnion("op", [
	z.object({
		op: z.literal("crossing_trial"),
		mode: z.enum(["start", "exit"]),
		scenario: z.number().int().min(1).max(2000000000).optional(),
		expectedRev: z.number().int().nonnegative(),
	}),
	z.object({ op: z.literal("load") }),
	z.object({
		op: z.literal("new_game"),
		seed: z.number().int().min(1).max(2000000000).optional(),
		travelerName: z.string().trim().min(1).max(28).optional(),
		appearanceId: z
			.enum(["oxblood_wayfarer", "moss_ranger", "slate_scholar", "amber_bearer"])
			.optional(),
		introSeen: z.boolean().optional(),
	}),
	z.object({ op: z.literal("intro_seen") }),
	z.object({
		op: z.literal("walk"),
		expectedRev: rev,
		steps: z.array(z.tuple([z.number(), z.number()])).min(1).max(24),
	}),
	z.object({ op: z.literal("door"), expectedRev: rev }),
	z.object({ op: z.literal("fast_travel"), expectedRev: rev, locationId: z.string().max(40) }),
	z.object({
		op: z.literal("interact_prop"),
		expectedRev: rev,
		propId: z.string().max(40),
		sub: z.string().max(40).optional(),
	}),
	z.object({
		op: z.literal("actor_action"),
		text: z.string().trim().min(6).max(160).optional(),
		sealed: z.boolean().optional(),
		facing: z.number().finite().optional(),
		expectedRev: rev,
		actorId: z.string().max(30),
		action: z.string().max(48).optional(),
		sub: z.string().max(30).optional(),
	}),
	z.object({
		op: z.literal("talk"),
		expectedRev: rev,
		actorId: z.string().max(30),
		text: z.string().trim().min(1).max(240),
	}),
	z.object({
		op: z.literal("post_note"),
		expectedRev: z.number().int().nonnegative(),
		board: z.string().max(30),
		text: z.string().trim().min(6).max(160),
		sealed: z.boolean().optional(),
	}),
	z.object({ op: z.literal("minds_ai"), expectedRev: rev, on: z.boolean() }),
	z.object({
		op: z.literal("map_add_marker"),
		expectedRev: rev,
		x: z.number(),
		z: z.number(),
		label: z.string().max(40),
		note: z.string().max(120).optional(),
		color: z.string().max(16).optional(),
	}),
	z.object({ op: z.literal("map_remove_marker"), expectedRev: rev, id: z.string().max(40) }),
	z.object({ op: z.literal("map_add_note"), expectedRev: rev, note: z.string().max(160) }),
	z.object({ op: z.literal("tick"), seconds: z.number().min(0).max(60).optional() }),
]);
