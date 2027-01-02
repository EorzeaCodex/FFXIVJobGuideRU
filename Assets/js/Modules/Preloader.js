// Планирует скрытие заставки после загрузки страницы.
export function initPreloader() {
	// Снимает блокировку прокрутки после заданной задержки.
	function hidePreloader() {
		setTimeout(() => {
			const preloader = document.getElementById("page-preloader");
			if (preloader && !preloader.classList.contains("done")) {
				preloader.classList.add("done");
				document.body.style.overflowY = "visible";
			}
		}, CONFIG.UI.PRELOADER_DELAY);
	}

	if (document.readyState === "complete") {
		hidePreloader();
	} else {
		window.addEventListener("load", hidePreloader);
	}
}
