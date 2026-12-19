import * as T from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

/**
 * Lightweight bloom pipeline for lanterns, crystals, hearth flames, and relics.
 * Skipped automatically on Low graphics quality (resolution <= 0.5).
 */
export function createPipeline(
	renderer: T.WebGLRenderer,
	scene: T.Scene,
	camera: T.Camera,
) {
	const composer = new EffectComposer(renderer);
	composer.addPass(new RenderPass(scene, camera));
	const bloom = new UnrealBloomPass(
		new T.Vector2(Math.max(1, innerWidth), Math.max(1, innerHeight)),
		0.18,
		0.45,
		0.86,
	);
	composer.addPass(bloom);
	composer.addPass(new OutputPass());
	return {
		resize(
			width: number,
			height: number,
			resolution: number,
			bloomStrength?: number,
			bloomEnabled?: boolean,
		) {
			composer.setPixelRatio(1);
			composer.setSize(
				Math.max(1, Math.round(width * resolution)),
				Math.max(1, Math.round(height * resolution)),
			);
			bloom.enabled = bloomEnabled ?? resolution >= 0.75;
			bloom.strength = bloomStrength ?? (resolution >= 1 ? 0.22 : 0.14);
		},
		render(resolution: number, bloomEnabled?: boolean) {
			if (bloomEnabled ?? resolution >= 0.75) composer.render();
			else renderer.render(scene, camera);
		},
	};
}
