import {card, element, groupSkills, measureGrid, sizes, skillIcon} from "../Core/CoreSkills.js?v=8";

const actions = document.getElementById("actions");
const guideContent = document.getElementById("guide-content");
const pveGuide = document.querySelector(".pve-guide");
const categories = document.querySelector(".categories");
const search = document.querySelector(".skill-filter input");
const status = actions.querySelector(".status");
const controls = actions.querySelector(".skill-controls");
const sectionTitle = actions.querySelector(".section-title");
const views = controls.querySelector(".views");
const viewKey = "ffxiv-guide-skill-view";
let view = "list";
const modeStrip = document.querySelector(".mode-strip");
const registry = new Map();
const anchors = new Map();
let sections = {};
const container = document.querySelector(".skill-sections");
const directory = document.getElementById("directory");
const openDirectory = document.querySelector('[data-dialog="directory"]');
const modes = document.querySelector(".modes");
let mode;
let selected = null;
let highlighted;
let highlightTimer;

// Высота панели меняется, когда вкладки и поиск переносятся на новую строку.
function measureControls() {
	actions.style.setProperty("--controls-height", controls.offsetHeight + "px");
}
new ResizeObserver(measureControls).observe(controls, {box: "border-box"});

function revealStart() {
	const start = mode === "guide" ? guideContent.getBoundingClientRect().top : sectionTitle.getBoundingClientRect().bottom;
	const offset = start - modeStrip.getBoundingClientRect().bottom;
	if (offset < 0) window.scrollBy({top: offset, behavior: "instant"});
}

function select(group, active) {
	for (const button of group.querySelectorAll("button")) {
		button.setAttribute("aria-pressed", String(button === active));
	}
}

function buildSection(group) {
	const section = element("section", "skill-section");
	section.id = group.anchor;
	const heading = element("h3", "section-label", group.heading);
	heading.id = group.anchor + "_title";
	section.setAttribute("aria-labelledby", heading.id);
	section.append(heading);
	if (group.hint) section.append(element("p", "context", group.hint));

	const grid = element("div", "skills");
	grid.dataset.view = view;
	group.items.forEach(skill => {
		const article = card(skill, group, skillLink);
		grid.append(article);
		sizes.observe(article, {box: "border-box"});
		registry.set(skill.key, {row: article, skill});
		anchors.set(skill.anchor, {group, article});
	});
	section.append(grid);
	const note = actions.querySelector(`template[data-after="${group.anchor}"]`);
	if (note) section.append(note.content.cloneNode(true));
	group.section = section;
	group.grid = grid;
	anchors.set(group.anchor, {group});
}

function filter() {
	const query = search.value.trim().toLowerCase();
	const bySpell = JOB.code === "BLU";
	const match = query.match(bySpell ? /^(?:№|#)?\s*(\d+)$/ : /^#(\d+)$/);
	const number = match ? Number(match[1]) : null;
	let count = 0;
	for (const group of sections[mode]) {
		let matches = 0;
		if (!selected || selected === group) {
			for (const [index, item] of Array.from(group.grid.children).entries()) {
				const skill = group.items[index];
				const ordinal = bySpell && !selected ? skill.number : skill.ordinal;
				item.hidden = number === null ? !item.textContent.toLowerCase().includes(query) : Number(ordinal) !== number;
				if (!item.hidden) matches++;
			}
		}
		group.section.hidden = !matches;
		count += matches;
	}
	status.textContent = !count ? "Ничего не найдено." : query ? "Найдено умений · " + count : "";
	for (const group of sections[mode]) {
		if (!group.section.hidden) measureGrid(group.grid);
	}
}

function categoryButton(title, onClick) {
	const button = element("button", "", title);
	button.type = "button";
	button.addEventListener("click", onClick);
	return button;
}

function show(nextMode, group = null) {
	const modeChanged = mode !== nextMode;
	mode = nextMode;
	selected = group;
	if (modeChanged) select(modes, modes.querySelector('[data-mode="' + mode + '"]'));
	if (guideContent) {
		guideContent.hidden = mode !== "guide";
		actions.hidden = mode === "guide";
		if (actions.hidden) return;
	}
	if (modeChanged) {
		if (pveGuide) pveGuide.hidden = mode !== "pve";
		for (const link of document.querySelectorAll(".mode-strip a")) link.hidden = mode !== "pve";
		for (const el of actions.querySelectorAll("[db-value]")) {
			el.hidden = mode !== "skill" && el.getAttribute("db-value") !== mode.toUpperCase() + " Update";
		}
		const groups = sections[mode];
		container.replaceChildren(...groups.map(entry => entry.section));
		categories.replaceChildren(
			categoryButton("Все", () => switchGroup(mode)),
			...groups.map(entry => {
				const button = categoryButton(entry.tab, () => switchGroup(mode, entry));
				button.title = entry.heading;
				return button;
			})
		);
	}
	const active = categories.children[sections[mode].indexOf(group) + 1];
	select(categories, active);
	if (categories.scrollWidth > categories.clientWidth) {
		categories.scrollLeft = active.offsetLeft - (categories.clientWidth - active.offsetWidth) / 2;
	}
	search.value = "";
	filter();
}

// В адресе сохраняем режим и, только для переходов из поиска, ключ умения.
function syncModeUrl(keepSkill = false) {
	const url = new URL(location.href);
	if (!keepSkill && url.searchParams.has("skill")) url.searchParams.delete("skill");
	url.hash = mode;
	if (url.href !== location.href) history.replaceState(history.state, "", url);
}

function switchGroup(nextMode, group) {
	show(nextMode, group);
	syncModeUrl();
	revealStart();
}

function highlightSkill(article) {
	clearTimeout(highlightTimer);
	highlighted?.classList.remove("is-highlighted");
	highlighted = article;
	article.classList.add("is-highlighted");
	highlightTimer = setTimeout(() => {
		article.classList.remove("is-highlighted");
		highlighted = null;
	}, 2200);
}

function navigate(anchor, {keepSkill = false, fromCombo = false} = {}) {
	const entry = anchors.get(anchor);
	if (entry) {
		const {group, article} = entry;
		// В режиме «Все» переход к умению сохраняет соседние разделы.
		show(group.mode, article && (!selected || mode !== group.mode) ? null : group);
		syncModeUrl(keepSkill);
		if (!article) return actions.scrollIntoView();
		measureControls();
		article.focus({preventScroll: true});
		highlightSkill(article);
		const space = window.innerHeight - parseFloat(getComputedStyle(controls).top) - controls.offsetHeight;
		article.scrollIntoView({block: fromCombo || article.offsetHeight + 32 > space ? "start" : "center"});
	} else if (anchor === "anchor_pve_combo" || anchor === "anchor_hud") {
		const target = document.getElementById(anchor);
		if (!target) return;
		if (mode !== "pve") show("pve");
		syncModeUrl();
		target.scrollIntoView();
	} else if (guideContent?.contains(document.getElementById(anchor))) {
		show("guide");
		syncModeUrl();
		document.getElementById(anchor).scrollIntoView();
	} else if (Object.hasOwn(sections, anchor) || (guideContent && anchor === "guide")) {
		show(anchor);
	}
}

function followLocation() {
	const entry = registry.get(getSkillKeyFromUrl());
	if (entry) return navigate(entry.row.id, {keepSkill: true});
	navigate(location.hash.slice(1));
}

function skillLink(skill, css, label = skill.name) {
	const link = element("a", css);
	link.href = "#" + skill.anchor;
	link.append(skillIcon(skill), label);
	bindSkillLink(link);
	return link;
}

function bindSkillLink(link) {
	link.addEventListener("click", event => {
		if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
			event.stopPropagation();
			return;
		}
		event.preventDefault();
		event.stopPropagation();
		link.closest("dialog")?.close();
		const fromCombo = link.matches(".combo-step, .skills .combo-link");
		navigate(link.hash.slice(1), {fromCombo});
	});
}

export function markCard(article, status) {
	const label = status === "new" ? "Новое" : "Обновлено";
	article.append(element("span", "skill-status", label));
}

function renderDirectory() {
	const groups = sections[mode] ?? sections.skill;
	const tabs = directory.querySelector(".directory-groups");
	const list = directory.querySelector(".directory-list");
	document.getElementById("directory-title").textContent = "Меню умений · " + (guideContent ? JOB.code : mode === "pve" ? "PvE" : "PvP");

	function showLinks(group) {
		select(tabs, tabs.children[groups.indexOf(group)]);
		list.replaceChildren(...group.items.map(skill => {
			const link = skillLink(skill, "", skill.requires ? skill.name + " · " + skill.requires : skill.name);
			link.setAttribute("db-skill-menu", skill.key);
			const classes = registry.get(skill.key).row.classList;
			if (classes.contains("skill_update")) link.classList.add("menu_update");
			if (classes.contains("skill_new")) link.classList.add("menu_new");
			link.append(element("span", "number", "#" + skill.ordinal));
			return link;
		}));
		list.scrollTop = 0;
	}

	tabs.replaceChildren(...groups.map(group => {
		const button = categoryButton(group.title, () => showLinks(group));
		button.append(element("span", "", String(group.items.length)));
		return button;
	}));
	const top = controls.getBoundingClientRect().bottom;
	const visible = groups.find(group => !group.section.hidden && group.section.getBoundingClientRect().bottom > top);
	showLinks(selected || visible || groups[0]);
}

openDirectory.addEventListener("click", () => {
	renderDirectory();
	directory.showModal();
});
directory.querySelector("button").onclick = () => directory.close();
directory.addEventListener("click", event => {
	if (event.target === directory) directory.close();
});

for (const button of modes.querySelectorAll("button")) {
	button.onclick = () => {
		if (mode && mode !== button.dataset.mode) switchGroup(button.dataset.mode);
	};
}
function setView(next) {
	if (next === view) return;
	view = next;
	select(views, views.querySelector('[data-view="' + view + '"]'));
	if (!mode || mode === "guide") return;

	const edge = controls.getBoundingClientRect().bottom;
	const first = Array.from(container.querySelectorAll("article")).find(item => {
		const rect = item.getBoundingClientRect();
		return rect.bottom > edge && rect.top < window.innerHeight;
	});
	const offset = first?.getBoundingClientRect().top;
	for (const groups of Object.values(sections)) {
		for (const group of groups) group.grid.dataset.view = view;
	}
	filter();
	if (first) window.scrollBy({top: first.getBoundingClientRect().top - offset, behavior: "instant"});
}

function restoreView() {
	try {
		setView(localStorage.getItem(viewKey) === "grid" ? "grid" : "list");
	} catch {
		// При запрете доступа к хранилищу оставляем текущий вид.
	}
}

restoreView();
window.addEventListener("pageshow", event => {
	if (event.persisted) restoreView();
});
for (const button of views.querySelectorAll("button")) {
	button.addEventListener("click", () => {
		setView(button.dataset.view);
		try {
			localStorage.setItem(viewKey, view);
		} catch {
			// Переключение работает и без сохранения.
		}
	});
}

export function initSkillPanel(db) {
	sections = groupSkills(db, JOB.role, JOB.code);
	const primary = sections.pve ?? sections.skill;
	if (!primary[0].items.length) throw new Error("Нет активных умений " + JOB.code);
	if (JOB.files.roleActions && !primary.some(group => group.attribute === "db-role-action" && group.items.length)) {
		const warning = element("p", "context", "Не удалось загрузить ролевые умения. Обновите страницу.");
		status.before(warning);
	}
	for (const [mode, groups] of Object.entries(sections)) {
		sections[mode] = groups.filter(group => group.items.length);
		for (const group of sections[mode]) {
			group.mode = mode;
			buildSection(group);
		}
	}
	for (const link of modeStrip.querySelectorAll("a")) bindSkillLink(link);
	guideContent?.querySelectorAll('a[href^="#"]').forEach(bindSkillLink);
	show(modes.querySelector('[aria-pressed="true"]')?.dataset.mode ?? "pve");
	search.addEventListener("input", () => {
		filter();
		revealStart();
	});
	openDirectory.disabled = false;
	window.addEventListener("hashchange", followLocation);
	document.addEventListener("jobguide:skill-selected", followLocation);

	// Описания комбо и шкалы загружаются независимо от списка умений.
	const combo = document.getElementById("anchor_pve_combo");
	const hud = document.getElementById("anchor_hud");
	const guide = Promise.all([
		combo && JOB.files.combo && loadCombos(combo, registry, skillLink),
		hud && JOB.files.hud && loadHUD(hud, sections.pve, skillLink),
	]);
	if (!getSkillKeyFromUrl() && ["#anchor_hud", "#anchor_pve_combo"].includes(location.hash)) {
		const hash = location.hash;
		guide.then(() => {
			if (location.hash === hash) followLocation();
		});
	} else followLocation();
	return registry;
}
