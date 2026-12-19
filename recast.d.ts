// Recast 0.44 re-exports extensionless ESM type paths that NodeNext cannot resolve.
// Point at the same declarations explicitly. Nothing here executes at runtime.
declare module "recast-navigation" {
	export { init } from "@recast-navigation/core/dist/raw.js";
	export { NavMeshQuery } from "@recast-navigation/core/dist/nav-mesh-query.js";
}
declare module "recast-navigation/generators" {
	export { generateSoloNavMesh } from "@recast-navigation/generators/dist/generators/generate-solo-nav-mesh.js";
}
