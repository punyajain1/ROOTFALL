import { Compiler, Story } from "inkjs/full";
import { nearest, type State } from "./world.ts";

// Compile trusted author text once. Replay the single saved decision in a fresh VM.
const bell = new Compiler(`
At midnight a bell rang beneath the well. A scrap in my sister’s hand said, “Ring twice and open the north gate.” She died last winter.
* [Compare the bell ledger]
    The ledger records a funeral peal. Someone cut her signature from a burial slip. Bram will check the register before he answers.
    -> END
* [Send a runner to Bram]
    The runner comes back pale. Bram heard the same voice from inside the wall. He will wait for a second witness.
    -> END
`)
	.Compile()
	.ToJson();

export function hearBell(s: State, id: number) {
	if (
		nearest(s) !== 0 ||
		!s.stage ||
		!Number.isInteger(id) ||
		id < -1 ||
		id > 1 ||
		(id !== -1 && s.bellChoice !== -1)
	)
		throw Error("Unavailable bell choice");
	const story = new Story(bell);
	let line = story.ContinueMaximally().trim();
	const choice = id === -1 ? s.bellChoice : id;
	if (choice !== -1) {
		story.ChooseChoiceIndex(choice);
		line = story.ContinueMaximally().trim();
		s.bellChoice = choice;
	}
	return {
		line,
		choices: story.currentChoices.map((c: { text: string }) => c.text),
	};
}

// Only the two witnesses remember the incident after the rolling news expires.
export function bellMemory(s: State, actor: number) {
	if (s.bellChoice === -1 || (actor !== 0 && actor !== 1)) return undefined;
	if (!s.bellAnswered)
		return s.bellChoice === 0
			? "The bell ledger awaits a check."
			: "A runner has left for the gate.";
	return s.bellChoice === 0
		? "Bram traced the bell order to a burial slip."
		: "Bram posted a second witness at the wall.";
}
