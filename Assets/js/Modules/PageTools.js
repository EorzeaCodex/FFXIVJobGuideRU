import {themeToggle} from "./Theme.js";

const tools = document.createElement("div");
tools.className = "page-tools";
tools.setAttribute("role", "group");
tools.setAttribute("aria-label", "Действия на странице");

const source = document.querySelector(".nome_app_top");
const top = source && document.createElement("button");
if (top) {
	top.type = "button";
	top.title = "Наверх";
	top.setAttribute("aria-label", top.title);
	const image = source.querySelector("img");
	image.alt = "";
	top.append(image);
	source.remove();
	top.className = "page-tools-top";
	top.inert = true;
	top.addEventListener("click", () => {
		const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		window.scrollTo({top: 0, behavior: reduced ? "instant" : "smooth"});
	});
	tools.append(top);
}
tools.append(themeToggle);
const menu = document.querySelector(".jobguide_menu_wrapper");
(menu || document.body).append(tools);

const footer = document.querySelector(".footer_info");
let footerOffset = 0;

// Поднимает кнопки над подвалом и управляет кнопкой «Наверх».
function positionTools() {
	const offset = footer ? Math.max(0, window.innerHeight - footer.getBoundingClientRect().top) : 0;
	const hideTop = window.scrollY < 200;
	if (top && top.inert !== hideTop) top.inert = hideTop;
	if (offset !== footerOffset) {
		tools.style.setProperty("--footer-offset", offset + "px");
		footerOffset = offset;
	}
}

if (top || footer) {
	positionTools();
	window.addEventListener("scroll", positionTools, {passive: true});
	window.addEventListener("resize", positionTools);
	window.addEventListener("pageshow", positionTools);
	if (footer) new ResizeObserver(positionTools).observe(document.body);
}
