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

export function loadBindings(): Bindings {
	const out: Bindings = { ...defaultBindings };
	try {
		const raw = localStorage.getItem("rootfall.keys");
		if (raw) {
			const parsed = JSON.parse(raw) as Partial<Bindings>;
			for (const k of Object.keys(defaultBindings) as BindingKey[]) {
				const v = parsed[k];
				if (typeof v === "string" && v.length >= 1 && v.length <= 16)
					out[k] = v.toLowerCase();
			}
		}
	} catch {
		/* Storage may be disabled in private mode. */
	}
	return out;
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
	const dpadX = (pad.buttons[15]?.pressed ? 1 : 0) - (pad.buttons[14]?.pressed ? 1 : 0);
	const dpadZ = (pad.buttons[13]?.pressed ? 1 : 0) - (pad.buttons[12]?.pressed ? 1 : 0);
	out.moveX = dead(pad.axes[0] || 0) || dpadX;
	out.moveZ = dead(pad.axes[1] || 0) || dpadZ;
	out.orbit = dead(pad.axes[2] || 0);
	out.sprint = Boolean(pad.buttons[4]?.pressed || pad.buttons[10]?.pressed);
	out.zoom =
		(pad.buttons[7]?.value || 0) - (pad.buttons[6]?.value || 0);
	for (const [idx, action] of padButtons) {
		const down = Boolean(pad.buttons[idx]?.pressed);
		if (down && !prevButtons[idx]) out.pressed.push(action);
		prevButtons[idx] = down;
	}
	return out;
}
