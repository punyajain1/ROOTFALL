export type VoiceProvider = "browser" | "livekit" | "offline";

export type VoiceAdapter = {
	provider: VoiceProvider;
	speak: (text: string, npcId: number, volume: number) => void;
	cancel: () => void;
};

/**
 * Clean voice abstraction layer. Uses the browser's built-in SpeechSynthesis
 * API today with zero network setup, and documents the slot where an external
 * LiveKit / Whisper / ElevenLabs bridge can be attached server-side later.
 */
export function createVoice(external?: VoiceAdapter): VoiceAdapter {
	if (external) return external;
	const hasSynth =
		typeof window !== "undefined" && "speechSynthesis" in window;
	if (!hasSynth) {
		return { provider: "offline", speak: () => {}, cancel: () => {} };
	}
	return {
		provider: "browser",
		speak(text: string, npcId: number, volume: number) {
			try {
				window.speechSynthesis.cancel();
				const utter = new SpeechSynthesisUtterance(text);
				utter.pitch = 0.8 + (Math.max(0, npcId) % 5) * 0.12;
				utter.volume = Math.max(0, Math.min(1, volume));
				window.speechSynthesis.speak(utter);
			} catch {
				/* Ignore speech synthesis failures. */
			}
		},
		cancel() {
			try {
				window.speechSynthesis.cancel();
			} catch {
				/* Ignore cancel failures. */
			}
		},
	};
}
