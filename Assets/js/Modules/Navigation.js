import {initJobMenu} from "./JobMenu.js";

export function activateTab(id) {
	document.querySelectorAll(".js-tab-trigger").forEach((el) => {
		el.classList.toggle("active", el.dataset.tab === id);
	});
	document.querySelectorAll(".js-tab-content").forEach((el) => {
		el.classList.toggle("active", el.dataset.tab === id);
	});
	const url = new URL(window.location);
	url.hash = id;
	history.replaceState(null, null, url.toString());
}

export function initNavigation() {
	const jsFadeToggle = (el, duration = 300) => {
		if (window.getComputedStyle(el).display === "none") {
			el.style.display = "block";
			el.animate([{opacity: 0}, {opacity: 1}], {duration: duration, fill: "forwards"});
		} else {
			const animation = el.animate([{opacity: 1}, {opacity: 0}], {duration: duration, fill: "forwards"});
			animation.onfinish = () => (el.style.display = "none");
		}
	};

	const currentPath = window.location.pathname.split("/").pop().replace(".html", "") || "index";
	document.querySelectorAll(".btn_gs_menu").forEach((btn) => {
		const href = btn.getAttribute("href");
		if (!href) return;
		const cleanHref = href.replace(".html", "");
		if (currentPath === cleanHref) {
			btn.classList.add("active");
			btn.addEventListener("click", (e) => e.preventDefault());
		}
	});

	const navFloatingIcon = document.querySelector(".nav_floating_icon");
	const navFloatingList = document.querySelector(".nav_floating_list");

	if (navFloatingIcon && navFloatingList) {
		navFloatingIcon.addEventListener("click", () => {
			jsFadeToggle(navFloatingList, 250);
		});
	}

	// Tabs
	document.querySelectorAll(".js-tab-trigger").forEach((trigger) => {
		trigger.addEventListener("click", function (e) {
			e.preventDefault();
			activateTab(this.dataset.tab);
		});
	});

	const menu = document.querySelector("[data-menu-type]");
	if (menu) initJobMenu(menu, navFloatingList, currentPath);
}

// Gold Saucer Menu
export function initGSMenu() {
	const mahjongMenu = document.querySelector(".gs_menu_nav");
	if (!mahjongMenu) return;

	const categories = document.querySelectorAll(".gs_menu_nav_category");
	const contentBlocks = document.querySelectorAll(".gs_wrapper_nav");
	const anchorLinks = document.querySelectorAll(".gs_menu_nav_anchor a");

	function activateMenuAndTab(categoryElement, tabId) {
		categories.forEach((c) => c.classList.remove("active"));
		document.querySelectorAll(".gs_menu_nav_sub").forEach((sub) => sub.classList.remove("open"));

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

	document.addEventListener("click", (e) => {
		const link = e.target.closest("a");
		if (!link) return;

		const href = link.getAttribute("href");

		if (href && href.startsWith("#") && href.length > 1) {
			const targetElement = document.querySelector(href);

			if (targetElement) {
				e.preventDefault();

				const parentTab = targetElement.closest(".gs_wrapper_nav");

				if (parentTab) {
					if (!parentTab.classList.contains("active")) {
						const category = document.querySelector(`.gs_menu_nav_category[data-target="${parentTab.id}"]`);
						activateMenuAndTab(category, parentTab.id);
					}

					targetElement.scrollIntoView({behavior: "smooth"});

					anchorLinks.forEach((l) => l.classList.remove("active"));
					if (link.closest(".gs_menu_nav_anchor")) {
						link.classList.add("active");
					}
				}
			}
		}
	});
}

// Сlick Link
document.addEventListener("click", function (e) {
	const link = e.target.closest("a[href*='#']:not([href='#'])");
	if (!link) return;

	const href = link.getAttribute("href");
	const targetElement = document.querySelector(href);

	if (targetElement) {
		e.preventDefault();
		const targetPos = targetElement.getBoundingClientRect().top + window.scrollY - CONFIG.UI.SCROLL_OFFSET;
		window.scrollTo({top: targetPos, behavior: "smooth"});
	}
});
