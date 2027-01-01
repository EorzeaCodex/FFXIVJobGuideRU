import "./config.js?v=3";
import "./Modules/PageTools.js?v=2";
import {initNavigation} from "./Modules/Navigation.js?v=3";
import {initMenuSearch} from "./Modules/Search.js?v=4";
import {initPreloader} from "./Modules/Preloader.js?v=2";
import {Snowfall} from "./Modules/Snowfall.js";

document.addEventListener("DOMContentLoaded", () => {
	initPreloader();
	initGlobal();
	initJobStory();
	initNavigation();
	initMenuSearch();
	initWARNING();
	if (CONFIG.FEATURES.SNOWFALL) Snowfall();
});

// Открывает полный текст истории профессии в диалоге.
function initJobStory() {
	const story = document.querySelector(".job-intro .job-story");
	if (!story) return;

	const text = document.createElement("div");
	text.className = "job-story-text";
	text.append(...story.childNodes);
	const toggle = document.createElement("button");
	toggle.type = "button";
	toggle.className = "job-story-toggle";
	toggle.setAttribute("aria-haspopup", "dialog");
	toggle.textContent = "Читать полностью";
	story.append(text, toggle);

	// Показывает кнопку чтения, если текст не помещается.
	function updateToggle() {
		toggle.hidden = text.scrollHeight <= text.clientHeight;
	}
	updateToggle();
	new ResizeObserver(updateToggle).observe(text);

	toggle.addEventListener("click", () => {
		const dialog = document.createElement("dialog");
		dialog.className = "job-story-dialog";
		dialog.setAttribute("aria-labelledby", "job-story-title");
		dialog.innerHTML = `
			<div class="story-heading">
				<h2 id="job-story-title"></h2>
				<button type="button" aria-label="Закрыть">×</button>
			</div>
			<div class="story-body" tabindex="0"></div>`;
		dialog.querySelector("h2").textContent = document.querySelector(".job-heading img").alt;
		dialog.querySelector(".story-body").append(...text.cloneNode(true).childNodes);
		dialog.querySelector("button").onclick = () => dialog.close();
		dialog.addEventListener("click", event => {
			if (event.target === dialog) dialog.close();
		});
		dialog.addEventListener("close", () => dialog.remove());
		document.body.append(dialog);
		dialog.showModal();
	});
}

let changelog;

// Использует один запрос для даты патча и журнала изменений.
export function loadChangelog() {
	return changelog ??= fetch(`${dbUrl(CONFIG.DB.CHANGELOG)}?v=${Date.now()}`).then((response) => {
		if (!response.ok) throw new Error(`changelog.json HTTP ${response.status}`);
		return response.json();
	});
}

// Заполняет ссылку на патч и подвал страницы.
function initGlobal() {
	loadChangelog()
		.then((data) => {
			const latestPatch = data.at(-1);
			if (!latestPatch) return;
			const patchLink = document.querySelector(".skill-panel .patch");
			if (patchLink) {
				const linked = isLodestoneUrl(latestPatch.patch_link);
				if (linked) patchLink.href = latestPatch.patch_link;
				else patchLink.removeAttribute("href");
				patchLink.textContent = "Патч " + latestPatch.patch_version + " · " + latestPatch.patch_date + (linked ? " ↗" : "");
				patchLink.hidden = false;
			}
		})
		.catch((err) => console.error("Ошибка загрузки changelog.json", err));

	const year = new Date().getFullYear();
	const footerInfo = document.querySelector(".footer_info");
	if (footerInfo) {
		footerInfo.innerHTML = `
			<span>FINAL FANTASY XIV © SQUARE ENIX · <a href="https://support.eu.square-enix.com/rule.php?id=5383&amp;la=2&amp;tag=authc">Materials Usage Policy (Europe)</a></span>
			<span><a data-site-name href="https://github.com/EorzeaCodex/FFXIVJobGuideRU"></a> © 2024–${year} Murakumo-JP and Morriganna Latrial</span>
			<span>
				Code — <a href="https://github.com/EorzeaCodex/FFXIVJobGuideRU/blob/main/LICENSE">MIT</a> ·
				Translation and documentation — <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>
			</span>
		`;
		footerInfo.querySelector("[data-site-name]").textContent = CONFIG.SITE.NAME;
	}
}

// Показывает включённое в настройках уведомление сайта.
function initWARNING() {
	if (!CONFIG.FEATURES.WARNING) return;

	// Запоминает закрытие уведомления на заданный срок.
	const setCookie = (name, value, days) => {
		const date = new Date();
		date.setTime(date.getTime() + days * 86400000);
		document.cookie = `${name}=${value};expires=${date.toUTCString()};path=/`;
	};

	// Читает значение cookie по имени.
	const getCookie = (name) =>
		document.cookie
			.split("; ")
			.find((c) => c.startsWith(`${name}=`))
			?.split("=")[1] || null;

	// Скрывает уведомление на неделю после закрытия.
	const showErrorInfo = (info) => {
		const container = document.querySelector(".warn_info");
		if (!container || getCookie("warnInfoHidden") === "true") return;
		const warning = document.createElement("div");
		warning.id = "warnInfo";
		warning.className = "error_info";
		warning.innerHTML = '<h5>Важная информация!</h5><span id="closeInfo">✖</span><p></p>';
		warning.querySelector("p").textContent = info;
		warning.querySelector("#closeInfo").addEventListener("click", () => {
			warning.remove();
			setCookie("warnInfoHidden", "true", 7);
		});
		container.prepend(warning);
	};
	showErrorInfo("Error");
}
