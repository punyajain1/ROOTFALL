import * as T from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { FXAAShader } from "three/examples/jsm/shaders/FXAAShader.js";
import { SMAAPass } from "three/examples/jsm/postprocessing/SMAAPass.js";
import { N8AOPass } from "n8ao";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

/**
 * Direct canvas rendering on Low, FXAA on Medium, linear SMAA and half-resolution
 * ambient occlusion on High and Ultra. Ultra also multisamples the beauty buffer.
 */
export function createPipeline(
	renderer: T.WebGLRenderer,
	scene: T.Scene,
	camera: T.Camera,
) {
	const composer = new EffectComposer(renderer);
	const renderPass = new RenderPass(scene, camera);
	composer.addPass(renderPass);
	const bloom = new UnrealBloomPass(
		new T.Vector2(Math.max(1, innerWidth), Math.max(1, innerHeight)),
		0.18,
		0.45,
		0.86,
	);
	composer.addPass(bloom);
	const smaa = new SMAAPass();
	composer.addPass(smaa);
	composer.addPass(new OutputPass());
	let ao: N8AOPass | undefined;
	let quality = "";
	let w = 0, h = 0;
	// FXAA expects display-space contrast, after linear bloom and output conversion.
	const aa = new ShaderPass(FXAAShader);
	composer.addPass(aa);
	return {
		resize(
			width: number,
			height: number,
			resolution: number,
			bloomStrength?: number,
			bloomEnabled?: boolean,
			preset = "medium",
		) {
			const x = Math.max(1, Math.round(width * resolution));
			const y = Math.max(1, Math.round(height * resolution));
			if (x !== w || y !== h) {
				w = x;
				h = y;
				composer.setSize(w, h);
				aa.uniforms.resolution.value.set(1 / w, 1 / h);
			}
			const detailed = preset === "high" || preset === "ultra";
			if (detailed && !ao) {
				ao = new N8AOPass(scene, camera, w, h);
				ao.autoDetectTransparency = false;
				Object.assign(ao.configuration, {
					halfRes: true, gammaCorrection: false, aoRadius: 0.65,
					distanceFalloff: 0.6, intensity: 1.15,
				});
				composer.insertPass(ao, 0);
			}
			if (ao) {
				ao.enabled = detailed;
				if (quality !== preset) {
					ao.setQualityMode(preset === "ultra" ? "Low" : "Performance");
					const target = ao.beautyRenderTarget;
					const samples = preset === "ultra" ? Math.min(4, renderer.capabilities.maxSamples) : 0;
					if (target.samples !== samples || !detailed) {
						target.dispose();
						target.samples = samples;
					}
				}
			}
			quality = preset;
			renderPass.enabled = !detailed;
			smaa.enabled = detailed;
			aa.enabled = !detailed;
			bloom.enabled = bloomEnabled ?? resolution >= 0.75;
			bloom.strength = bloomStrength ?? (resolution >= 1 ? 0.22 : 0.14);
		},
		render(resolution: number, bloomEnabled?: boolean, view = camera) {
			renderPass.camera = view;
			if (ao?.enabled && ao.camera !== view) {
				ao.camera = view;
				const ortho = view instanceof T.OrthographicCamera;
				const depth = ao.configuration.depthBufferType;
				ao.configureAOPass(depth, ortho);
				ao.configureDenoisePass(depth, ortho);
				ao.configureEffectCompositer(depth, ortho);
			}
			if (bloomEnabled ?? resolution >= 0.75) composer.render();
			else renderer.render(scene, view);
		},
	};
}
