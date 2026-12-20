if ("serviceWorker" in navigator) {
	const status = document.getElementById("offline");
	navigator.serviceWorker.register("/sw.js")
		.then(() => navigator.serviceWorker.ready)
		.then(() => {
			if (status) status.textContent = "Ready offline. Your journeys are saved in this browser.";
		})
		.catch(() => {
			if (status) status.textContent = "Offline caching unavailable. Keep this tab online.";
		});
}
