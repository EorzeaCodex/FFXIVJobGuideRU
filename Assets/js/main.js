import "./config.js";
import "./Modules/PageTools.js?v=skills";
import {activateTab, initNavigation, initGSMenu} from "./Modules/Navigation.js";
import {initMenuSearch} from "./Modules/Search.js?v=2";
import {initPreloader} from "./Modules/Preloader.js";
import {Snowfall} from "./Modules/Snowfall.js";

// CoreDB переключает вкладку при переходе по ссылке на умение.
window.activateTab = activateTab;

// Loader
document.addEventListener("DOMContentLoaded", () => {
	document.querySelectorAll("img[data-cdn-icon]").forEach((img) => {
		img.src = getIconUrl(img.dataset.cdnIcon);
	});
	initPreloader();
	initGlobal();
	initJobStory();
	initNavigation();
	initMenuSearch();
	initWARNING();
	initGSMenu();
	if (CONFIG.FEATURES.SNOWFALL) Snowfall();
});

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

// Дата в шапке и журнал на главной используют один ответ.
export function loadChangelog() {
	return changelog ??= fetch(`${dbUrl(CONFIG.DB.CHANGELOG)}?v=${Date.now()}`).then((response) => {
		if (!response.ok) throw new Error(`changelog.json HTTP ${response.status}`);
		return response.json();
	});
}

function initGlobal() {
	loadChangelog()
		.then((data) => {
			const latestPatch = data.at(-1);
			if (!latestPatch) return;
			const linkUpdate = document.querySelector(".link_update");
			const patchLink = document.querySelector(".skill-panel .patch");
			if (patchLink) {
				if (latestPatch.patch_link) patchLink.href = latestPatch.patch_link;
				patchLink.textContent = "Патч " + latestPatch.patch_version + " · " + latestPatch.patch_date + (latestPatch.patch_link ? " ↗" : "");
				patchLink.hidden = false;
			}
			const patchInfo = document.getElementById("patch_info");

			if (linkUpdate) linkUpdate.insertAdjacentHTML("afterbegin", `Обновление: ${latestPatch.patch_date} | Патч: ${latestPatch.patch_version} `);
			if (patchInfo)
				patchInfo.insertAdjacentHTML(
					"afterbegin",
					`Все описания основаны на активных умениях и бонусах, полученных на 100 уровне.<br/>
                 Более подробную информацию об изменениях в активных и пассивных умениях можно найти 
                 в примечаниях к <a target="_blank" href="${latestPatch.patch_link}">патчноутам</a>.`
				);
		})
		.catch((err) => console.error("Ошибка загрузки changelog.json", err));

	const year = new Date().getFullYear();
	const footerInfo = document.querySelector(".footer_info");
	if (footerInfo) {
		footerInfo.innerHTML = `
			<span>FINAL FANTASY XIV © SQUARE ENIX · <a href="https://support.eu.square-enix.com/rule.php?id=5383&amp;la=2&amp;tag=authc">Materials Usage Policy (Europe)</a></span>
			<span><a href="https://github.com/EorzeaCodex/FFXIVJobGuideRU">${CONFIG.SITE.NAME}</a> © 2024–${year} Murakumo-JP and Morriganna Latrial</span>
			<span>
				Code — <a href="https://github.com/EorzeaCodex/FFXIVJobGuideRU/blob/main/LICENSE">MIT</a> ·
				Translation and documentation — <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>
			</span>
		`;
	}
}

// WARNING
function initWARNING() {
	if (!CONFIG.FEATURES.WARNING) return;
	const setCookie = (name, value, days) => {
		const date = new Date();
		date.setTime(date.getTime() + days * 86400000);
		document.cookie = `${name}=${value};expires=${date.toUTCString()};path=/`;
	};
	const getCookie = (name) =>
		document.cookie
			.split("; ")
			.find((c) => c.startsWith(`${name}=`))
			?.split("=")[1] || null;

	const showErrorInfo = (info) => {
		const warnHTML = `<div class="error_info" id="warnInfo"><h5>Важная информация!</h5><span id="closeInfo">✖</span><p>${info}</p></div>`;
		document.querySelectorAll(".job_skil_list, .warn_info").forEach((el) => el.insertAdjacentHTML("afterbegin", warnHTML));

		const warnInfoEl = document.getElementById("warnInfo");
		const closeInfoEl = document.getElementById("closeInfo");

		if (getCookie("warnInfoHidden") === "true" && warnInfoEl) warnInfoEl.classList.add("hidden");

		if (closeInfoEl && warnInfoEl) {
			closeInfoEl.addEventListener("click", () => {
				warnInfoEl.classList.add("hidden");
				setCookie("warnInfoHidden", "true", 7);
			});
		}
	};
	showErrorInfo("Error");
}
