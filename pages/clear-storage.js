const confirmErase = document.querySelector("#confirm");
const result = document.querySelector("#result");
document.querySelector("#manage").onclick = () => confirmErase.showModal();
document.querySelector("#cancel").onclick = () => confirmErase.close();
function eraseDatabase(name) {
	return new Promise((resolve, reject) => {
		const request = indexedDB.deleteDatabase(name);
		request.onsuccess = resolve;
		request.onerror = () => reject(request.error);
		request.onblocked = () => { result.textContent = "Close other ROOTFALL tabs to finish clearing your data."; };
	});
}
document.querySelector("#erase").onclick = async () => {
	confirmErase.close();
	const manage = document.querySelector("#manage");
	manage.disabled = true;
	result.textContent = "Clearing game data…";
	try {
		await Promise.all(["rootfall-kingdom","rootfall-v2"].map(eraseDatabase));
		for (const key of ["rootfall.keys","rootfall.headMotion","rootfall.v2.graphics","rootfall.settings"]) localStorage.removeItem(key);
		await window.rootfallInstallation;
		if ("serviceWorker" in navigator) {
			const reg = await navigator.serviceWorker.getRegistration("/");
			if (reg && reg.scope === location.origin + "/" && [reg.active,reg.waiting,reg.installing].some(w => w?.scriptURL === location.origin + "/sw.js") && await caches.keys().then(names=>names.some(n=>/^rootfall-static-[a-f0-9]{20}$/.test(n)))) await reg.unregister();
		}
		if ("caches" in window) for (const name of await caches.keys()) if (/^rootfall-static-[a-f0-9]{20}$/.test(name)) await caches.delete(name);
		document.querySelector("#offline").textContent = "Open the game online to download offline files again.";
		result.textContent = "ROOTFALL data cleared.";
	} catch {
		result.textContent = "Clearing was interrupted. Close other game tabs and try again.";
	} finally { manage.disabled = false; }
};
