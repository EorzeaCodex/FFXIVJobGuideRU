import {initJobMenu} from "./JobMenu.js?v=3";

// Подключает меню профессий или навигацию Gold Saucer.
export function initNavigation() {
	const menu = document.querySelector("[data-menu-type]");
	if (menu) initJobMenu(menu);

	const goldSaucer = document.querySelectorAll(".btn_gs_menu");
	if (goldSaucer.length) {
		const page = location.pathname.split("/").pop().replace(".html", "");
		for (const link of goldSaucer) {
			if (link.getAttribute("href")?.replace(".html", "") !== page) continue;
			link.classList.add("active");
			link.addEventListener("click", event => event.preventDefault());
		}
	}
	const mahjongMenu = document.querySelector(".gs_menu_nav");
	if (mahjongMenu) initMahjongMenu(mahjongMenu);
}

// Связывает меню маджонга с разделами статьи.
function initMahjongMenu(menu) {
	const categories = menu.querySelectorAll(".gs_menu_nav_category");
	const contentBlocks = document.querySelectorAll(".gs_wrapper_nav");
	const anchorLinks = menu.querySelectorAll(".gs_menu_nav_anchor a");

	// Раскрывает категорию и показывает соответствующий раздел.
	function activateMenuAndTab(categoryElement, tabId) {
		categories.forEach((c) => c.classList.remove("active"));
		menu.querySelectorAll(".gs_menu_nav_sub").forEach((sub) => sub.classList.remove("open"));

		if (categoryElement) {
			categoryElement.classList.add("active");
			const subMenu = categoryElement.nextElementSibling;
			if (subMenu && subMenu.classList.contains("gs_menu_nav_sub")) {
				subMenu.classList.add("open");
			}
		}

		if (tabId) {
			const targetBlock = document.getElementById(tabId);
			if (targetBlock) {
				contentBlocks.forEach((b) => b.classList.remove("active"));
				targetBlock.classList.add("active");
			}
		}
	}

	categories.forEach((category) => {
		category.addEventListener("click", () => {
			const targetId = category.getAttribute("data-target");
			const subMenu = category.nextElementSibling;

			if (category.classList.contains("active")) {
				if (subMenu && subMenu.classList.contains("gs_menu_nav_sub")) {
					subMenu.classList.toggle("open");
				}
			} else {
				activateMenuAndTab(category, targetId);
			}
		});
	});

	document.addEventListener("click", event => {
		const link = event.target.closest('a[href^="#"]');
		if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
		const target = document.getElementById(link.hash.slice(1));
		const tab = target?.closest(".gs_wrapper_nav");
		if (!tab) return;

		event.preventDefault();
		if (!tab.classList.contains("active")) {
			const category = Array.from(categories).find(item => item.dataset.target === tab.id);
			activateMenuAndTab(category, tab.id);
		}
		target.scrollIntoView({behavior: "smooth"});
		for (const anchor of anchorLinks) anchor.classList.toggle("active", anchor === link);
	});
}
