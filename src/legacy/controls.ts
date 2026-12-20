export const defaultBindings = {
	up: "w",
	down: "s",
	left: "a",
	right: "d",
	sprint: "shift",
	crouch: "x",
	orbitLeft: "q",
	orbitRight: "e",
	north: "n",
	interact: "f",
	map: "m",
	journal: "j",
	sight: "v",
	menu: "p",
	view: "c",
	stars: "t",
	mouseLook: "l",
};

export type BindingKey = keyof typeof defaultBindings;
export type Bindings = Record<BindingKey, string>;

export const bindingLabels: Record<BindingKey, string> = {
	up: "Move north",
	down: "Move south",
	left: "Move west",
	right: "Move east",
	sprint: "Sprint",
	crouch: "Crouch (hold)",
	orbitLeft: "Orbit left",
	orbitRight: "Orbit right",
	north: "Face north",
	interact: "Interact",
	map: "Kingdom map",
	journal: "Journal",
	sight: "True Sight",
	menu: "Menu / Pause",
	view: "First person / overhead",
	stars: "Stargaze / return",
	mouseLook: "Capture / release mouse",
};

export function keyName(key: string): string {
	return key === " " ? "space" : key.toLowerCase();
}

const actions = Object.keys(defaultBindings) as BindingKey[];
const reserved = new Set([
	"b",
	"1",
	"2",
	"3",
	"4",
	"arrowup",
	"arrowdown",
	"arrowleft",
	"arrowright",
	"pageup",
	"pagedown",
	"escape",
	"tab",
	"enter",
	"meta",
	"control",
	"alt",
	"dead",
	"process",
	"unidentified",
	"capslock",
	"numlock",
	"scrolllock",
]);

function usable(key: string) {
	return !!key.trim() && key.length <= 16 && !reserved.has(key);
}

export function bindingError(keys: Bindings, action: BindingKey, key: string) {
	if (!usable(key)) return "That key is reserved. Choose another key.";
	const owner = actions.find(
		(other) => other !== action && keys[other] === key,
	);
	return owner
		? `Already used by ${bindingLabels[owner]}. Choose another key.`
		: "";
}

// Resolve old conflicts without breaking valid swaps or unrelated custom keys.
// A default owner wins a tie. Otherwise the first claimant keeps the key.
export function repairBindings(saved: Partial<Bindings>): Bindings {
	const out: Bindings = { ...defaultBindings };
	for (const action of actions) {
		const raw = saved[action];
		if (typeof raw === "string" && usable(keyName(raw)))
			out[action] = keyName(raw);
	}
	// Returning an action to its default can displace another custom binding.
	// Each pass resets at least one custom key, so this always terminates.
	for (;;) {
		const owners = new Map<string, BindingKey>();
		let changed = false;
		for (const action of actions) {
			const key = out[action];
			const owner = owners.get(key);
			if (!owner) {
				owners.set(key, action);
				continue;
			}
			const reset = defaultBindings[action] === key ? owner : action;
			out[reset] = defaultBindings[reset];
			if (reset === owner) owners.set(key, action);
			changed = true;
		}
		if (!changed) return out;
	}
}

export function loadBindings(): Bindings {
	try {
		const raw = localStorage.getItem("rootfall.keys");
		if (raw) {
			const parsed = JSON.parse(raw);
			const repaired = repairBindings(parsed);
			if (actions.some((k) => repaired[k] !== parsed[k]))
				saveBindings(repaired);
			return repaired;
		}
	} catch {
		// Storage may be disabled in private mode.
	}
	return { ...defaultBindings };
}

export function saveBindings(bindings: Bindings) {
	try {
		localStorage.setItem("rootfall.keys", JSON.stringify(bindings));
	} catch {
		/* Ignore storage failures. */
	}
}

export type GamepadSnapshot = {
	moveX: number;
	moveZ: number;
	orbit: number;
	sprint: boolean;
	zoom: number;
	pressed: string[];
};

const padButtons: [number, string][] = [
	[0, "interact"], // A / Cross
	[1, "close"], // B / Circle
	[2, "journal"], // X / Square
	[3, "sight"], // Y / Triangle
	[8, "map"], // Select / Share
	[9, "menu"], // Start / Options
];

let prevButtons: boolean[] = [];

export function pollGamepad(): GamepadSnapshot {
	const out: GamepadSnapshot = {
		moveX: 0,
		moveZ: 0,
		orbit: 0,
		sprint: false,
		zoom: 0,
		pressed: [],
	};
	if (typeof navigator.getGamepads !== "function") return out;
	const pad = navigator.getGamepads().find((g) => g?.connected);
	if (!pad) {
		prevButtons = [];
		return out;
	}
	const dead = (v: number) => (Math.abs(v) < 0.2 ? 0 : v);
	const dpadX =
		(pad.buttons[15]?.pressed ? 1 : 0) - (pad.buttons[14]?.pressed ? 1 : 0);
	const dpadZ =
		(pad.buttons[13]?.pressed ? 1 : 0) - (pad.buttons[12]?.pressed ? 1 : 0);
	out.moveX = dead(pad.axes[0] || 0) || dpadX;
	out.moveZ = dead(pad.axes[1] || 0) || dpadZ;
	out.orbit = dead(pad.axes[2] || 0);
	out.sprint = Boolean(pad.buttons[4]?.pressed || pad.buttons[10]?.pressed);
	out.zoom = (pad.buttons[7]?.value || 0) - (pad.buttons[6]?.value || 0);
	for (const [idx, action] of padButtons) {
		const down = Boolean(pad.buttons[idx]?.pressed);
		if (down && !prevButtons[idx]) out.pressed.push(action);
		prevButtons[idx] = down;
	}
	return out;
}
