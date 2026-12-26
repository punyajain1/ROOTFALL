if ("serviceWorker" in navigator) {
	const status = document.getElementById("offline");
	const workers = navigator.serviceWorker;
	if (workers.controller && location.pathname.startsWith("/play")) {
		workers.addEventListener("controllerchange", () => {
			if (document.querySelector("#cover") && !document.querySelector("dialog[open]")) location.reload();
		}, {once:true});
	}
	window.rootfallInstallation = workers.register("/sw.js", {updateViaCache:"none"})
		.then(() => navigator.serviceWorker.ready)
		.then(() => {
			if (status) status.textContent = "Ready offline. Your journeys are saved in this browser.";
		})
		.catch(() => {
			if (status) status.textContent = "Offline caching unavailable. Keep this tab online.";
		});
}
