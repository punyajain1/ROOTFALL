declare module "n8ao" {
	import type { Camera, Scene, WebGLRenderTarget } from "three";
	import { Pass } from "three/examples/jsm/postprocessing/Pass.js";
	export class N8AOPass extends Pass {
		constructor(scene: Scene, camera: Camera, width: number, height: number);
		camera: Camera;
		autoDetectTransparency: boolean;
		configuration: { depthBufferType: number };
		beautyRenderTarget: WebGLRenderTarget;
		setQualityMode(mode: "Low" | "Performance"): void;
		configureAOPass(depth: number, ortho: boolean): void;
		configureDenoisePass(depth: number, ortho: boolean): void;
		configureEffectCompositer(depth: number, ortho: boolean): void;
	}
}
