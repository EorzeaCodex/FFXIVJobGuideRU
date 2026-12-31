import {themeToggle} from "./Theme.js";

const tools = document.createElement("div");
tools.className = "page-tools";
tools.setAttribute("role", "group");
tools.setAttribute("aria-label", "Действия на странице");

// Страницы задают доступные действия и иконки. В панели все действия — обычные кнопки.
function takeButton(selector, title) {
	const source = document.querySelector(selector);
	if (!source) return null;
	const button = document.createElement("button");
	button.type = "button";
	button.title = title;
	button.setAttribute("aria-label", title);
	const image = source.querySelector("img");
	image.alt = "";
	button.append(image);
	source.remove();
	return button;
}

const top = takeButton(".nome_app_top", "Наверх");
const search = takeButton("div#floatingSearchBtn", "Поиск по умениям");
if (top) {
	top.className = "page-tools-top";
	top.inert = true;
	top.addEventListener("click", () => {
		const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		window.scrollTo({top: 0, behavior: reduced ? "instant" : "smooth"});
	});
	tools.append(top);
}
if (search) {
	search.id = "floatingSearchBtn";
	search.setAttribute("aria-haspopup", "dialog");
	tools.append(search);
}
tools.append(themeToggle);
const menu = document.querySelector(".jobguide_menu_wrapper");
(menu || document.body).append(tools);

const footer = document.querySelector(".footer_info");
let footerOffset = 0;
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
