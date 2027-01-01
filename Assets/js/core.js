import "./config.js?v=3";

const JOBS = {
	PLD: {name: "Paladin", role: "Tank", roleActions: true, combo: true, hud: true},
	WAR: {name: "Warrior", role: "Tank", roleActions: true, combo: true, hud: true},
	DRK: {name: "DarkKnight", role: "Tank", roleActions: true, combo: true, hud: true},
	GNB: {name: "Gunbreaker", role: "Tank", roleActions: true, combo: true, hud: true},

	WHM: {name: "WhiteMage", role: "Healer", roleActions: true, hud: true},
	SCH: {name: "Scholar", role: "Healer", roleActions: true, hud: true},
	AST: {name: "Astrologian", role: "Healer", roleActions: true, hud: true},
	SGE: {name: "Sage", role: "Healer", roleActions: true, hud: true},

	MNK: {name: "Monk", role: "MeleeDPS", roleActions: true, combo: true, hud: true},
	DRG: {name: "Dragoon", role: "MeleeDPS", roleActions: true, combo: true, hud: true},
	NIN: {name: "Ninja", role: "MeleeDPS", roleActions: true, combo: true, hud: true},
	SAM: {name: "Samurai", role: "MeleeDPS", roleActions: true, combo: true, hud: true},
	RPR: {name: "Reaper", role: "MeleeDPS", roleActions: true, combo: true, hud: true},
	VPR: {name: "Viper", role: "MeleeDPS", roleActions: true, combo: true, hud: true},

	BRD: {name: "Bard", role: "PhysicalDPS", roleActions: true, hud: true},
	MCH: {name: "Machinist", role: "PhysicalDPS", roleActions: true, combo: true, hud: true},
	DNC: {name: "Dancer", role: "PhysicalDPS", roleActions: true, combo: true, hud: true},

	BLM: {name: "BlackMage", role: "MagicalDPS", roleActions: true, hud: true},
	SMN: {name: "Summoner", role: "MagicalDPS", roleActions: true, hud: true},
	RDM: {name: "RedMage", role: "MagicalDPS", roleActions: true, combo: true, hud: true},
	PCT: {name: "Pictomancer", role: "MagicalDPS", roleActions: true, hud: true},

	BLU: {name: "BlueMage", role: "LimitedJob", roleActions: true},
	BST: {name: "Beastmaster", role: "LimitedJob"},

	ALC: {name: "Alchemist", role: "Craft", shared: "Craft.json"},
	ARM: {name: "Armorer", role: "Craft", shared: "Craft.json"},
	BSM: {name: "Blacksmith", role: "Craft", shared: "Craft.json"},
	CRP: {name: "Carpenter", role: "Craft", shared: "Craft.json"},
	CUL: {name: "Culinarian", role: "Craft", shared: "Craft.json"},
	GSM: {name: "Goldsmith", role: "Craft", shared: "Craft.json"},
	LTW: {name: "Leatherworker", role: "Craft", shared: "Craft.json"},
	WVR: {name: "Weaver", role: "Craft", shared: "Craft.json"},

	BTN: {name: "Botanist", role: "Gathering", shared: "Gathering.json"},
	MIN: {name: "Miner", role: "Gathering", shared: "Gathering.json"},
	FSH: {name: "Fisher", role: "Gathering", shared: "Fisher.json"},
};

// По коду профессии находит её роль и пути к JSON.
function getJob(code) {
	if (!Object.hasOwn(JOBS, code)) return null;
	const info = JOBS[code];

	const file = info.name + ".json";
	const files = {
		skills: info.shared ? dbUrl(CONFIG.DB.SKILLS, info.shared) : dbUrl(CONFIG.DB.SKILLS, info.role, file),
		roleActions: info.roleActions ? dbUrl(CONFIG.DB.ROLE_ACTIONS) : null,
		combo: info.combo ? dbUrl(CONFIG.DB.COMBO, file) : null,
		hud: info.hud ? dbUrl(CONFIG.DB.HUD, file) : null,
	};
	return {code, name: info.name, role: info.role, files, loadSkills: () => loadSkills(files.skills)};
}

const JOB = getJob(document.body.id);
Object.assign(globalThis, {JOBS, getJob, JOB});

// Загружает JSON и проверяет статус ответа.
async function loadJSON(path) {
	const response = await fetch(path);
	if (!response.ok) throw new Error(`HTTP ${response.status}: ${path}`);
	return response.json();
}

const skillFiles = new Map();

// Использует один запрос для карточек и поиска до перезагрузки страницы.
function loadSkills(path) {
	if (!skillFiles.has(path)) {
		const request = loadJSON(path + "?v=" + CONFIG.VERSION.DB).catch(error => {
			skillFiles.delete(path);
			throw error;
		});
		skillFiles.set(path, request);
	}
	return skillFiles.get(path);
}

// Загружает отметки профессии, при сбое CDN возвращает пустой объект.
async function loadUpdateFlags(job) {
	if (!CONFIG.FEATURES.UPDATE_FLAGS) return {};
	try {
		const data = await loadJSON(`${cdnUrl(CONFIG.CDN.UPDATE_FLAGS)}?v=${Date.now()}`);
		return data.flags?.[job] ?? {};
	} catch {
		return {};
	}
}

// Определяет статус умения с учётом старых ключей Limit Break.
function skillStatus(flags, key) {
	const flag = flags[key] ?? flags[key.replace(/^PVP Skill LB 0*(\d+)$/, "PVP Skill LB$1")];
	if (flag === "new") return "new";
	if (flag === true || flag === "updated") return "update";
}

// Добавляет метку, когда готовы и данные обновления, и карточка.
function markSkill(entry) {
	const {row, status} = entry;
	if (!row || !status) return;
	row.classList.add("skill_" + status);
	row.append(element("span", "skill-status", status === "new" ? "Новое" : "Обновлено"));
	entry.searchText = null;
}

// Сохраняет отметки для всех вкладок, включая ещё не открытые.
function applyUpdates(registry, flags) {
	for (const [key, entry] of registry) {
		entry.status = skillStatus(flags, key) || (entry.skill.updated && "update");
		markSkill(entry);
	}
	for (const el of document.querySelectorAll("[db-value]")) {
		const value = flags[el.getAttribute("db-value")];
		if (typeof value === "string" && value) el.textContent = value;
	}
}

const roleSkills = {
	Tank: {prefix: "tank", pvp: ["PVP Role Action 01", "PVP Role Action 02", "PVP Role Action 03"]},
	Healer: {prefix: "healer", pvp: ["PVP Role Action 04", "PVP Role Action 05", "PVP Role Action 06"]},
	MeleeDPS: {prefix: "melee", pvp: ["PVP Role Action 07", "PVP Role Action 08", "PVP Role Action 09"]},
	PhysicalDPS: {prefix: "prange", icon: "PhysicalRangedDPS", pvp: ["PVP Role Action 10", "PVP Role Action 11", "PVP Role Action 12"]},
	MagicalDPS: {
		prefix: "mrange", icon: "MagicalRangedDPS",
		// Порядок Swiftcast и Lucid Dreaming сохраняет старые ссылки.
		pve: ["Role Action 23", "Role Action 24", "Role Action 11", "Role Action 10", "Role Action 12"],
		pvp: ["PVP Role Action 13", "PVP Role Action 14", "PVP Role Action 15"],
	},
};

// Распределяет умения профессии по режимам и разделам.
function groupSkills(db, role, code) {
	const keys = Object.keys(db);
	const trade = role === "Craft" || role === "Gathering";

	// Назначает умениям номера и якоря в порядке раздела.
	function group(title, anchor, id, attribute, order, {hint = "", fallback = "", heading = title + " умения", tab = title} = {}) {
		const items = order.filter(key => db[key]).map((key, index) => {
			// У синей магии номер закреплён за заклинанием.
			const ordinal = String(db[key].number ?? index + 1).padStart(2, "0");
			const skill = {...db[key], key, ordinal, anchor: id + "_" + ordinal};
			if (trade) {
				for (const field of ["name", "skill_icon", "content", "eorzeadb"]) {
					const value = skill[field];
					if (value && typeof value === "object") skill[field] = value[code];
				}
				skill.job_icon = code;
			}
			return skill;
		});
		return {title, tab, heading, anchor, attribute, items, hint, fallback};
	}
	if (trade) {
		const craft = role === "Craft";
		const passive = craft ? "db-craft-passive" : "db-gathering-passive";
		const traits = craft ? /^Traits \d+$/ : /^Gatherer Traits \d+$/;
		return {skill: [
			group("Классовые", "anchor_onlyaction", "action", craft ? "db-skill-craft" : "db-skill-gathering",
				keys.filter(key => /^Action \d+$/.test(key)), {fallback: "Способность"}),
			craft
				? group("Специалист", "anchor_meisteraction", "meisteraction", passive,
					keys.filter(key => /^Specialist Actions \d+$/.test(key)), {heading: "Умения специалиста", fallback: "Специалист"})
				: group("Ролевые", "anchor_addaction", "addaction", passive,
					keys.filter(key => /^Gatherer Role \d+$/.test(key)), {heading: "Ролевые умения собирателей",
						hint: "Ролевые умения (role actions) собирателей после изучения можно использовать на любом классе собирателей (gathering)."}),
			group("Пассивные", "anchor_trait", "traitaction", passive,
				keys.filter(key => traits.test(key)), {fallback: "Пассивное"}),
		]};
	}
	const traits = group("Пассивные", "anchor_onlytrait", "trait_action", "db-skill-passive",
		keys.filter(key => /^Trait \d+$/.test(key)), {fallback: "Пассивное"});
	if (code === "BST") {
		// Собирает раздел Beastmaster по шаблону ключей.
		const limited = (title, anchor, id, pattern, options) =>
			group(title, anchor, id, "db-skill-limited", keys.filter(key => pattern.test(key)), options);
		return {skill: [
			limited("Активные", "anchor_pvp_onlyaction", "action", /^Action \d+$/),
			limited("Trick", "anchor_trick", "trick_action", /^Trick \d+$/, {heading: "Trick"}),
			limited("Tempered Release", "anchor_release", "release_action", /^Familiar Release \d+$/, {heading: "Tempered Release"}),
			// В базе умения Borrow используют ключи TemperedRelease.
			limited("Borrow", "anchor_rollcommonaction", "mrange_action", /^TemperedRelease \d+$/, {heading: "Borrow"}),
			limited("Crucible", "anchor_crucible", "duty_action", /^Duty Action \d+$/,
				{heading: "Crucible of the Unbroken"}),
			limited("Команды", "anchor_pet", "pet_action", /^Pet Action \d+$/, {heading: "Команды фамильяра"}),
			traits,
		]};
	}
	const {prefix, pve = [], pvp, icon = role} = roleSkills[code === "BLU" ? "MagicalDPS" : role];

	// Проверяет все три поля роли у общего умения.
	const forRole = key => [db[key].job_class_01, db[key].job_class_02, db[key].job_class_03].includes(icon);
	const actions = keys.filter(key => /^Role Action \d+$/.test(key) && forRole(key))
		.sort((a, b) => Number(db[a].level) - Number(db[b].level));
	const orderedActions = [...pve.filter(key => actions.includes(key)), ...actions.filter(key => !pve.includes(key))];
	const common = group("Ролевые", "anchor_rollcommonaction", prefix + "_action", "db-role-action", orderedActions,
		{hint: "Эти умения доступны всем профессиям той же роли."});
	if (code === "BLU") {
		const spells = keys.filter(key => /^Action \d+$/.test(key)).sort((a, b) => db[a].number - db[b].number);
		const active = group("Заклинания", "anchor_pvp_onlyaction", "action", "db-skill-limited", spells,
			{heading: "Синяя магия"});
		return {skill: [active, common, traits]};
	}
	return {
		pve: [
			group("Активные", "anchor_onlyaction", "pve_action", "db-skill",
				keys.filter(key => /^PVE Skill \d+$/.test(key)),
				{hint: "Описания учитывают умения и бонусы, полученные к 100 уровню."}),
			group("Арканы", "anchor_card_action", "pve_card_action", "db-skill",
				keys.filter(key => /^Arcana \d+$/.test(key)), {heading: "Арканы"}),
			group("Фея", "anchor_pet_eos", "pve_pet_action", "db-skill",
				keys.filter(key => /^Pet Actions \d+$/.test(key)), {heading: "Умения феи"}),
			group("Питомец", "anchor_pet", "pve_pet_action", "db-skill",
				["Pet Action"], {heading: "Умения питомца"}),
			group(db["Pet Action"] ? "Команды" : "Питомец", "anchor_pet_instruction", "pve_pet_command", "db-skill",
				keys.filter(key => /^Pet Commands \d+$/.test(key)), {heading: "Команды питомца"}),
			group("Ninjutsu", "anchor_ninja_onlyaction", "pve_jyutsu_action", "db-skill",
				keys.filter(key => /^Ninjutsu \d+$/.test(key)), {heading: "Ninjutsu"}),
			group("Iaijutsu", "anchor_samurai_onlyaction", "pve_jyutsu_action", "db-skill",
				keys.filter(key => /^Jyutsu \d+$/.test(key)), {heading: "Iaijutsu"}),
			group("Шаги", "anchor_dancer_onlyaction", "pve_jyutsu_action", "db-skill",
				keys.filter(key => /^Step Actions \d+$/.test(key)), {heading: "Шаги танца"}),
			common,
			traits,
			group("Ролевые пассивные", "anchor_rollcommontrait", prefix + "_trait", "db-role-traits",
				keys.filter(key => role === "PhysicalDPS" ? key.startsWith("RT ") && forRole(key)
					: key === "RT " + role || key.startsWith("RT " + role + " ")),
				{fallback: "Пассивное"}),
		],
		pvp: [
			group("Активные", "anchor_pvp_onlyaction", "pvp_action", "db-skill-pvp",
				keys.filter(key => /^PVP Skill \d+$/.test(key))),
			group("Limit Break", "anchor_pvp_limitbreak", "pvplimitbreakaction", "db-skill-pvp",
				keys.filter(key => /^PVP Skill LB \d+$/.test(key)),
				{tab: "LB", heading: "Limit Break", fallback: "Limit Break", hint: "Limit Break доступен при полной шкале. Она заполняется в бою и при выполнении задач арены."}),
			group("Общие", "anchor_pvp_commononlyaction", "pvpcommmononlyaction", "db-pvp-actions",
				keys.filter(key => /^PVP Actions \d+$/.test(key)), {hint: "Эти умения доступны всем профессиям в PvP."}),
			group("Ролевые", "anchor_pvp_roleaction", "pvproleaction", "db-role-action", pvp,
				{hint: "Для Frontline и Rival Wings можно выбрать одно ролевое умение."}),
		],
	};
}

// Переводит высоту карточки в число строк сетки по 1 пикселю.
function setHeight(target, size) {
	const height = Math.ceil(size);
	if (height && target.style.getPropertyValue("--rows") !== String(height)) {
		target.style.setProperty("--rows", height);
	}
}

// Измеряет видимые карточки до изменения высоты строк сетки.
function measureGrid(groups) {
	const rows = [];
	for (const group of groups) {
		if (group.section.hidden || getComputedStyle(group.grid).gridAutoRows !== "1px") continue;
		for (const {row} of group.entries) {
			if (!row.hidden) rows.push([row, row.getBoundingClientRect().height]);
		}
	}
	for (const [row, height] of rows) setHeight(row, height);
}

// Создаёт элемент с заданным классом и текстом.
function element(tag, className, text) {
	const node = document.createElement(tag);
	if (className) node.className = className;
	if (text) node.textContent = text;
	return node;
}

// Готовит изображение с отложенной загрузкой и подсказкой.
function image(src, title = "") {
	const img = element("img");
	img.alt = img.title = title;
	img.src = src;
	img.loading = "lazy";
	return img;
}

// Показывает инициалы умения, если иконка недоступна.
function skillIcon(skill) {
	const badge = element("span", "badge");
	badge.setAttribute("aria-hidden", "true");
	const src = getIconUrl(skill.skill_icon);

	// Заменяет пропавшую иконку инициалами.
	function showInitials() {
		badge.textContent = skill.name.split(/\s+/).map(word => word[0]).join("").slice(0, 2);
	}

	if (src) {
		const icon = image(src);
		icon.addEventListener("error", showInitials, {once: true});
		badge.append(icon);
	} else showInitials();
	return badge;
}

// Собирает шапку карточки с уровнем и условиями получения.
function identity(skill, fallback, number) {
	const head = element("div", "identity");
	const title = element("div");
	const name = element("h3", "", skill.name);
	name.append(element("span", "ordinal", "#" + number));
	title.append(name);
	const meta = element("div", "meta");
	if (skill.requires) meta.append(element("span", "level", skill.requires));
	if (skill.job_icon) meta.append(image(`/Assets/images/DoWDoM/Job/${skill.job_icon}.png`, skill.job_icon));
	for (const role of [skill.job_class_01, skill.job_class_02, skill.job_class_03]) {
		if (role) meta.append(image(`/Assets/images/main/${role}.png`, role));
	}
	if (skill.level) meta.append(element("span", "level", `Ур. ${skill.level}`));
	const classification = skill.classification?.replace(/<$/, "");
	const type = ({Spell: "Заклинание", Weaponskill: "Боевой навык"})[classification] || classification || fallback;
	if (type) {
		const tag = element("span", "type", type);
		tag.dataset.type = type;
		meta.append(tag);
	}
	if (isLodestoneUrl(skill.eorzeadb)) {
		const quest = element("a", "quest eorzeadb_link", "Задание ↗");
		quest.href = skill.eorzeadb;
		quest.title = "Задание на получение умения";
		meta.append(quest);
	}
	if (meta.childElementCount) title.append(meta);
	head.append(skillIcon(skill), title);
	return head;
}

// Выводит время, стоимость и область действия умения.
function parameters(skill) {
	const stats = element("dl");

	// Добавляет параметр с иконкой, если задано значение.
	function add(label, value, icon, className) {
		if (!value || /^[-–—]$/.test(value)) return;
		const item = element("div", className);
		const dd = element("dd");
		if (icon) dd.append(image(icon));
		dd.append(value);
		item.append(element("dt", "", label), dd);
		stats.append(item);
	}
	add("Применение", skill.cast);
	add("Перезарядка", skill.recast);
	add("Стоимость", skill.cost, null, "cost");
	add("Дальность", skill.range, "/Assets/images/main/Range.png");
	const showShape = skill.radius_img && !(skill.radius_img === "R1" && skill.radius === "0y");
	add("Радиус", skill.radius, showShape && `/Assets/images/DoWDoM/Radius/${skill.radius_img}.png`);
	return stats;
}

// Выделяет числа в описании и связывает умения комбо.
function description(content, links, skillLink) {
	const body = element("div", "description");
	for (const line of content.split(/<br\s*\/?>/i)) {
		if (!line.trim()) continue;
		const paragraph = element("p", line.trimStart().startsWith("※") ? "note" : "");
		const label = line.match(/^([^:]{1,42}:)\s*/)?.[0] || "";
		if (label) paragraph.append(element("span", "label", label));
		const value = line.slice(label.length);
		const previous = /^(?:Комбо[- ](?:действие|умение)|Combo Action):$/i.test(label.trim()) && links.find(skill => skill.name === value.trim());
		if (previous) {
			paragraph.append(skillLink(previous, "combo-link"));
		} else {
			for (const part of value.split(/(\d+(?:[.,]\d+)*%?)/)) {
				paragraph.append(/^\d/.test(part) ? element("strong", "", part) : part);
			}
		}
		body.append(paragraph);
	}
	return body;
}

// Собирает карточку умения с описанием и параметрами.
function card(skill, group, skillLink) {
	const article = element("article");
	article.id = skill.anchor;
	article.setAttribute(group.attribute, skill.key);
	article.tabIndex = -1;
	article.setAttribute("aria-label", `№ ${skill.ordinal} ${skill.name}` + (skill.requires ? " · " + skill.requires : ""));
	const summary = element("div", "summary");
	summary.append(identity(skill, group.fallback, skill.ordinal));
	const stats = parameters(skill);
	if (stats.childElementCount) summary.append(stats);
	const [effect, source] = (skill.content ?? "").split(/※Где изучается:\s*<br\s*\/?>/i);
	const body = description(effect, group.items, skillLink);
	if (source) {
		const location = element("div", "spell-source");
		location.append(element("span", "label", "Где изучается"));
		for (const place of source.split(/<br\s*\/?>/i)) {
			if (place.trim()) location.append(element("p", "", place.trim()));
		}
		body.append(location);
	}
	article.append(summary, body);
	return article;
}

// Показывает цепочки комбо или смену форм монаха.
function renderCombos(container, data, registry, skillLink) {
	const content = document.createDocumentFragment();
	content.append(comboElement("h2", "", data.title), comboElement("p", "job_combo_text", data.description));

	if (data.forms) {
		content.append(
			comboElement("h3", "forms-title", data.subtitle),
			renderFormCards(data.forms, registry, skillLink)
		);
		if (data.note) content.append(comboElement("p", "job_notes", data.note));
	} else {
		const diagram = comboElement("div", "job_combo");
		const title = comboElement("div", "job_combo_title");
		title.append(
			comboElement("h3", "", data.sequenceLabel),
			comboElement("h3", "job_combo_title_effect", data.effectLabel)
		);
		diagram.append(title, renderComboCards(data.combos, registry, skillLink));
		if (data.note) diagram.append(comboElement("p", "job_notes", data.note));
		content.append(diagram);
	}
	container.replaceChildren(content);
}

// Сохраняет переносы строк из JSON в тексте комбо.
export function comboElement(tag, className, text) {
	const node = element(tag, className);
	if (text) {
		const lines = text.split("\n");
		lines.forEach((line, index) => {
			if (index) node.append(document.createElement("br"));
			node.append(line);
		});
	}
	return node;
}

// Разбивает описание эффекта на абзацы.
export function comboEffect(effect) {
	const block = comboElement("div", "job_combo_root_effect");
	if (effect) {
		for (const paragraph of [effect].flat()) block.append(comboElement("p", null, paragraph));
	}
	return block;
}

// Связывает шаг комбо с карточкой и указывает предыдущее умение.
function comboCardLink(step, registry, skillLink) {
	const entry = registry.get(step.skill);
	if (!entry) return comboElement("span", "combo-step", step.skill);
	const label = comboElement("p", "", entry.skill.name);
	const previous = registry.get(step.previous || step.alternate);
	if (previous) {
		label.append(" ", comboElement("small", step.inline ? "combo-caption" : "", "(" + previous.skill.name + ")"));
	}
	if (step.caption) {
		const caption = comboElement("small", step.breakBeforeCaption ? "" : "combo-caption", step.caption);
		label.append(" ", caption);
	}
	return skillLink(entry.skill, "combo-step", label);
}

// Показывает умения и бонусы каждой формы монаха.
function renderFormCards(forms, registry, skillLink) {
	const cards = comboElement("div", "combo-forms");
	for (const form of forms) {
		if (cards.childElementCount) cards.append(comboElement("span", "form-arrow"));
		const panel = comboElement("section", "combo-form");
		const skills = comboElement("div", "form-skills");
		for (const step of form.steps) skills.append(comboCardLink(step, registry, skillLink));
		const effect = comboElement("div", "form-effect");
		effect.append(comboElement("strong", "", form.effectLabel), comboElement("p", "", form.effect));
		panel.append(comboElement("h4", "", form.title), skills, effect);
		cards.append(panel);
	}
	return cards;
}

// Определяет, какие строки соседних колонок соединить стрелками.
function comboPaths(rows) {
	const paths = [[], []];
	rows.forEach(({steps}, row) => {
		for (let column = 0; column < paths.length; column++) {
			if (!steps[column + 1]) continue;
			let from = row;
			while (from > 0 && !rows[from].steps[column]) from--;
			paths[column].push([from, row]);
		}
	});

	// У Viper есть переходы между соседними цепочками.
	switch (rows.at(-1).layout) {
		case "viper_inner_04":
			paths[0].push([0, 2], [2, 0]);
			break;
		case "viper_inner_05":
			for (const edges of paths) edges.push([0, 1], [1, 0]);
			break;
	}
	return paths;
}

// Рисует связи между ветками комбо в SVG.
function comboGraph(rows, stepLink) {
	const grid = comboElement("div", "combo-graph");
	const {branches} = rows[0];
	let paths;
	if (branches) {
		const {start, end} = rows[0];
		grid.classList.add("combo-dragoon");
		branches.forEach((branch, index) => {
			grid.append(stepLink(start[index]), ...branch.steps.map(stepLink));
			if (!index) grid.append(stepLink(end[0]));
		});
		const parallel = [[0, 0], [1, 1]];
		paths = [[[.5, 0], [.5, 1]], parallel, parallel, [[0, .5], [1, .5]]];
	} else {
		for (const {steps} of rows) {
			for (let i = 0; i < 3; i++) grid.append(steps[i] ? stepLink(steps[i]) : comboElement("span"));
		}
		paths = comboPaths(rows);
	}

	const columns = paths.length + 1;
	const height = (branches || rows).length * 100;
	grid.style.setProperty("--column", 100 / columns + "%");
	paths.forEach((edges, column) => {
		if (!edges.length) return;
		const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
		svg.setAttribute("aria-hidden", "true");
		svg.setAttribute("preserveAspectRatio", "none");
		svg.setAttribute("viewBox", "0 0 100 " + height);
		svg.style.setProperty("--offset", (column + .5) * 100 / columns + "%");
		for (const [from, to] of edges) {
			const path = document.createElementNS(svg.namespaceURI, "path");
			const start = from * 100, end = to * 100;
			path.setAttribute("d", `M0 ${start} C58 ${start} 42 ${end} 100 ${end}`);
			path.setAttribute("vector-effect", "non-scaling-stroke");
			svg.append(path);
		}
		grid.append(svg);
	});
	return grid;
}

// Показывает пары танцевальных умений и шансы срабатывания.
function danceCombo(rows, stepLink) {
	const diagram = comboElement("div", "dance-paths");
	const effects = comboElement("div", "combo-effects");
	for (const {sequences, chances, effect} of rows) {
		const group = comboElement("div", chances ? "dance-chances" : "dance-pair");
		if (chances) {
			chances.forEach((value, column) => {
				const branch = comboElement("div", "dance-branch");
				branch.append(comboElement("span", "chance", value));
				for (const pair of sequences) branch.append(stepLink(pair[column]));
				group.append(branch);
			});
		} else {
			group.append(...sequences[0].map(stepLink));
		}
		diagram.append(group);
		effects.append(comboEffect(effect));
	}
	return [diagram, effects];
}

// Выбирает схему для каждой цепочки комбо.
function renderComboCards(combos, registry, skillLink) {
	const detail = comboElement("div", "job_combo_detail");

	// Создаёт ссылку для шага текущей цепочки.
	const stepLink = step => comboCardLink(step, registry, skillLink);

	// Строит линейное комбо с дополнительными ударами.
	function chain(steps, followUps) {
		const sequence = comboElement("ol", "combo-steps");
		steps.forEach((step, index) => {
			const item = comboElement("li");
			item.append(stepLink(step));
			if (followUps?.[index]) item.append(stepLink(followUps[index]));
			sequence.append(item);
		});
		return sequence;
	}

	const diagram = combos.some(combo => combo.branches || combo.layout === "viper" ||
		combo.layout === "reaper_01" || combo.steps?.[0] === null);
	for (let i = 0; i < combos.length; i++) {
		const combo = combos[i];
		const row = comboElement("div", "job_combo_root");
		if (combo.layout === "root_dancer") {
			row.append(...danceCombo(combo.rows, stepLink));
		} else if (combo.layout === "root_gunbreaker") {
			row.append(chain(combo.rows[0].steps, combo.rows.at(-1).steps), comboEffect(combo.effect));
		} else if (diagram) {
			const group = [combo];
			while (combos[i + 1]?.steps?.[0] === null) group.push(combos[++i]);
			const effects = comboElement("div", "combo-effects");
			for (const part of combo.branches || group) effects.append(comboEffect(part.effect));
			row.append(comboGraph(combo.rows || group, stepLink), effects);
		} else {
			row.append(chain(combo.steps), comboEffect(combo.effect));
		}
		detail.append(row);
	}
	return detail;
}

// Выделяет названия в квадратных скобках и сохраняет переносы строк.
export function renderHUDText(text, className = "gauge-text") {
	const paragraph = element("p", className);
	for (const part of text.split(/(\[[^\]\n]+\]|\n)/)) {
		if (part === "\n") paragraph.append(document.createElement("br"));
		else if (part.startsWith("[") && part.endsWith("]")) paragraph.append(element("span", "txt_red", part.slice(1, -1)));
		else paragraph.append(part);
	}
	return paragraph;
}

// Создаёт изображение шкалы с размерами из JSON.
export function hudImage({src, width, height, alt}) {
	const image = document.createElement("img");
	image.src = `/Assets/images/promo/${src}`;
	image.alt = alt ?? "";
	image.width = width;
	image.height = height;
	return image;
}

// Собирает строки шкалы из блоков и галерей.
function gaugeRows(blocks) {
	const rows = [];

	// Объединяет соседние блоки с картинкой и её описанием.
	function add(row) {
		const last = rows.at(-1);
		if (row.content && !row.images && last?.images?.length === 1 && !last.content) {
			last.content = row.content;
		} else if (row.images?.length === 1 && !row.content && last?.content && !last.images) {
			last.images = row.images;
		} else {
			rows.push(row);
		}
	}

	for (const block of blocks) {
		if (block.type !== "gallery") {
			add({images: block.src ? [block] : null, content: block.content});
			continue;
		}
		for (let index = 0; index < block.rows.length; index++) {
			const cells = block.rows[index];
			const next = block.rows[index + 1];
			if (cells.length > 1 && cells.every(cell => cell?.title) &&
				next?.length === cells.length && next.every(cell => cell?.src)) {
				add({images: next.map((image, i) => ({...image, title: cells[i].title}))});
				index++;
				continue;
			}
			const images = cells.filter(cell => cell?.src);
			for (const cell of cells) {
				if (cell?.title) add({title: cell.title});
				if (cell?.text) add({content: cell.text});
			}
			if (images.length) add({images});
		}
	}
	return rows;
}

// Собирает разделы шкалы в обычном и упрощённом режимах.
function renderGaugeCards(data, groups, skillLink) {
	const skills = new Map(groups.flatMap(group => group.items.map(skill => [skill.name, skill])));

	// Заменяет названия известных умений ссылками на карточки.
	function text(content) {
		const paragraph = renderHUDText(content.trim());
		for (const name of paragraph.querySelectorAll(".txt_red")) {
			const label = name.textContent;
			const skill = skills.get(label.replace(/\.$/, ""));
			if (skill) name.replaceWith(skillLink(skill, "combo-link"), label.slice(skill.name.length));
			else name.replaceWith(element("strong", "", label));
		}
		return paragraph;
	}

	// Объединяет изображение шкалы, заголовок и подпись.
	function figure(block) {
		const node = element("figure");
		if (block.title) node.append(element("h4", "", block.title));
		node.append(hudImage(block));
		if (block.caption) node.append(element("figcaption", "", block.caption));
		return node;
	}

	const content = document.createDocumentFragment();
	content.append(element("h2", "", data.title));
	for (const section of data.sections) {
		const panel = element("section", "gauge");
		panel.append(element("h3", "", section.simple ? "Упрощённый режим" : section.title));
		for (const row of gaugeRows(section.blocks)) {
			if (row.title) panel.append(element("h4", "", row.title));
			if (row.images) {
				const line = element("div", row.content ? "gauge-row" : "gauge-images");
				line.append(...row.images.map(figure));
				if (row.content) line.append(text(row.content));
				panel.append(line);
			} else if (row.content) {
				panel.append(text(row.content));
			}
		}
		content.append(panel);
	}
	return content;
}

// Настраивает вкладки, фильтры и навигацию по умениям.
function initSkillPanel(sections) {
	const actions = document.getElementById("actions");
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
	const container = document.querySelector(".skill-sections");
	const directory = document.getElementById("directory");
	const openDirectory = document.querySelector('[data-dialog="directory"]');
	const modes = document.querySelector(".modes");
	let mode;
	let selected = null;
	let highlighted;
	let highlightTimer;

	const sizes = new ResizeObserver(entries => {
		requestAnimationFrame(() => {
			for (const {target, borderBoxSize} of entries) {
				if (target.isConnected) setHeight(target, borderBoxSize[0].blockSize);
			}
		});
	});

	// Учитывает высоту закреплённой панели при переходах.
	function measureControls() {
		actions.style.setProperty("--controls-height", controls.offsetHeight + "px");
	}
	new ResizeObserver(measureControls).observe(controls, {box: "border-box"});

	// Возвращает начало раздела в поле зрения после смены фильтра.
	function revealStart() {
		const start = mode === "guide" ? guideContent.getBoundingClientRect().top : sectionTitle.getBoundingClientRect().bottom;
		const offset = start - modeStrip.getBoundingClientRect().bottom;
		if (offset < 0) window.scrollBy({top: offset, behavior: "instant"});
	}

	// Отмечает выбранную кнопку в группе.
	function select(group, active) {
		for (const button of group.querySelectorAll("button")) {
			button.setAttribute("aria-pressed", String(button === active));
		}
	}

	// Создаёт карточки только при первом открытии режима.
	function buildSection(group) {
		const section = element("section", "skill-section");
		section.id = group.anchor;
		const heading = element("h3", "section-label", group.heading);
		heading.id = group.anchor + "_title";
		section.setAttribute("aria-labelledby", heading.id);
		section.append(heading);
		if (group.hint) section.append(element("p", "context", group.hint));

		const grid = element("div", "skills");
		for (const entry of group.entries) {
			entry.row = card(entry.skill, group, skillLink);
			markSkill(entry);
			grid.append(entry.row);
		}
		section.append(grid);
		const note = actions.querySelector(`template[data-after="${group.anchor}"]`);
		if (note) section.append(note.content.cloneNode(true));
		group.section = section;
		group.grid = grid;
	}

	// Отслеживает размеры только у карточек текущего режима в сетке.
	function syncView() {
		sizes.disconnect();
		for (const group of sections[mode] ?? []) {
			group.grid.dataset.view = view;
			if (view === "grid") {
				for (const {row} of group.entries) sizes.observe(row, {box: "border-box"});
			}
		}
	}

	// Фильтрует карточки по тексту или номеру и скрывает пустые разделы.
	function filter() {
		const query = search.value.trim().toLowerCase();
		const bySpell = JOB.code === "BLU";
		const match = query.match(bySpell ? /^(?:№|#)?\s*(\d+)$/ : /^#(\d+)$/);
		const number = match ? Number(match[1]) : null;
		let count = 0;
		for (const group of sections[mode]) {
			let matches = 0;
			if (!selected || selected === group) {
				for (const entry of group.entries) {
					const {skill, row} = entry;
					const ordinal = bySpell && !selected ? skill.number : skill.ordinal;
					let hidden = false;
					if (number !== null) hidden = Number(ordinal) !== number;
					else if (query) {
						entry.searchText ??= row.textContent.toLowerCase();
						hidden = !entry.searchText.includes(query);
					}
					if (row.hidden !== hidden) row.hidden = hidden;
					if (!hidden) matches++;
				}
			}
			const empty = matches === 0;
			if (group.section.hidden !== empty) group.section.hidden = empty;
			count += matches;
		}
		status.textContent = !count ? "Ничего не найдено." : query ? "Найдено умений · " + count : "";
		if (view === "grid") measureGrid(sections[mode]);
	}

	// Создаёт кнопку фильтра и привязывает обработчик.
	function categoryButton(title, onClick) {
		const button = element("button", "", title);
		button.type = "button";
		button.addEventListener("click", onClick);
		return button;
	}

	// Показывает выбранный режим и обновляет список разделов.
	function show(nextMode, group = null) {
		const modeChanged = mode !== nextMode;
		mode = nextMode;
		selected = group;
		if (modeChanged) select(modes, modes.querySelector('[data-mode="' + mode + '"]'));
		if (guideContent) {
			guideContent.hidden = mode !== "guide";
			actions.hidden = mode === "guide";
			if (actions.hidden) {
				sizes.disconnect();
				return;
			}
		}
		if (modeChanged) {
			if (pveGuide) pveGuide.hidden = mode !== "pve";
			for (const link of document.querySelectorAll(".mode-strip a")) link.hidden = mode !== "pve";
			for (const el of actions.querySelectorAll("[db-value]")) {
				el.hidden = mode !== "skill" && el.getAttribute("db-value") !== mode.toUpperCase() + " Update";
			}
			const groups = sections[mode];
			for (const entry of groups) {
				if (!entry.section) buildSection(entry);
			}
			syncView();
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

	// Сохраняет режим в адресе и оставляет ключ только для поиска.
	function syncModeUrl(keepSkill = false) {
		const url = new URL(location.href);
		if (!keepSkill && url.searchParams.has("skill")) url.searchParams.delete("skill");
		url.hash = mode;
		if (url.href !== location.href) history.replaceState(history.state, "", url);
	}

	// Переключает раздел и обновляет адрес без перезагрузки.
	function switchGroup(nextMode, group) {
		show(nextMode, group);
		syncModeUrl();
		revealStart();
	}

	// Временно подсвечивает карточку, снимая предыдущее выделение.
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

	// Открывает нужную вкладку и прокручивает страницу к цели.
	function navigate(anchor, {keepSkill = false, fromCombo = false} = {}) {
		if (!anchor) return;
		const entry = anchors.get(anchor);
		if (entry) {
			const {group, skill} = entry;
			show(group.mode, skill && (!selected || mode !== group.mode) ? null : group);
			const article = entry.row;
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

	// Декодирует ключ умения из параметра skill.
	function getSkillKeyFromUrl() {
		const encoded = new URLSearchParams(window.location.search).get("skill");
		if (!encoded) return;

		try {
			const bytes = Uint8Array.from(atob(encoded.replaceAll(" ", "+")), (char) => char.charCodeAt(0));
			return new TextDecoder().decode(bytes);
		} catch (error) {
			console.warn("Ошибка декодирования skill", error);
		}
	}

	// Открывает умение из поиска или переходит по якорю.
	function followLocation() {
		const entry = registry.get(getSkillKeyFromUrl());
		if (entry) return navigate(entry.skill.anchor, {keepSkill: true});
		navigate(location.hash.slice(1));
	}

	// Создаёт ссылку на карточку с иконкой умения.
	function skillLink(skill, css, label = skill.name) {
		const link = element("a", css);
		link.href = "#" + skill.anchor;
		link.append(skillIcon(skill), label);
		bindSkillLink(link);
		return link;
	}

	// Обрабатывает переход по странице без перезагрузки.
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

	// Выбирает в меню раздел, видимый на странице.
	function renderDirectory() {
		const groups = sections[mode] ?? sections.skill;
		const tabs = directory.querySelector(".directory-groups");
		const list = directory.querySelector(".directory-list");
		document.getElementById("directory-title").textContent = "Меню умений · " + (guideContent ? JOB.code : mode === "pve" ? "PvE" : "PvP");

		// Заполняет меню ссылками на умения выбранного раздела.
		function showLinks(group) {
			select(tabs, tabs.children[groups.indexOf(group)]);
			list.replaceChildren(...group.items.map(skill => {
				const link = skillLink(skill, "", skill.requires ? skill.name + " · " + skill.requires : skill.name);
				link.setAttribute("db-skill-menu", skill.key);
				const label = registry.get(skill.key).status;
				if (label) link.classList.add("menu_" + label);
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
		const visible = mode !== "guide" && groups.find(group => !group.section.hidden && group.section.getBoundingClientRect().bottom > top);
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

	// Меняет список на сетку и обратно, сохраняя позицию чтения.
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
		syncView();
		filter();
		if (first) window.scrollBy({top: first.getBoundingClientRect().top - offset, behavior: "instant"});
	}

	// Восстанавливает выбранный вид карточек, по умолчанию список.
	function restoreView() {
		try {
			setView(localStorage.getItem(viewKey) === "grid" ? "grid" : "list");
		} catch {
			// Без доступа к хранилищу оставляем текущий вид.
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
				// Вид изменится только в этой вкладке.
			}
		});
	}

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
			anchors.set(group.anchor, {group});
			group.entries = group.items.map(skill => {
				const entry = {group, skill};
				registry.set(skill.key, entry);
				anchors.set(skill.anchor, entry);
				return entry;
			});
		}
	}
	for (const link of modeStrip.querySelectorAll("a")) bindSkillLink(link);
	guideContent?.querySelectorAll('a[href^="#"]').forEach(bindSkillLink);
	search.addEventListener("input", () => {
		if (mode === "guide") return;
		filter();
		revealStart();
	});
	openDirectory.disabled = false;
	window.addEventListener("hashchange", followLocation);
	document.addEventListener("jobguide:skill-selected", followLocation);

	const diagrams = loadComboAndHUD(registry, sections.pve, skillLink);
	if (["#anchor_hud", "#anchor_pve_combo"].includes(location.hash) && !getSkillKeyFromUrl()) {
		const hash = location.hash;
		diagrams.then(() => {
			if (location.hash === hash) followLocation();
		});
	} else followLocation();
	if (!mode) show(modes.querySelector('[aria-pressed="true"]')?.dataset.mode ?? "pve");
	return registry;
}

// Создаёт оглавление и открывает иллюстрации для просмотра.
function initJobGuide(guide) {
	const index = guide.querySelector(".guide-index");
	const chapters = [...guide.querySelectorAll(".guide-chapters > section[id]")];
	const links = chapters.map(section => {
		const link = document.createElement("a");
		link.href = "#" + section.id;
		link.textContent = section.querySelector("h2").textContent;
		return link;
	});
	index.querySelector("h2").after(...links);
	let current;

	// Подсвечивает текущую главу и прокручивает к ней оглавление.
	function markChapter() {
		if (guide.hidden || !chapters.length) return;
		const first = chapters[0];
		const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)
			+ parseFloat(getComputedStyle(first).scrollMarginTop) + 2;
		const position = chapters.findLastIndex(section => section.getBoundingClientRect().top <= offset);
		const link = links[Math.max(0, position)];
		if (link === current) return;
		current?.removeAttribute("aria-current");
		current = link;
		current.setAttribute("aria-current", "location");
		if (index.scrollWidth > index.clientWidth) {
			index.scrollLeft = link.offsetLeft - (index.clientWidth - link.offsetWidth) / 2;
		} else if (index.scrollHeight > index.clientHeight) {
			const top = link.offsetTop;
			if (top < index.scrollTop) index.scrollTop = top;
			else if (top + link.offsetHeight > index.scrollTop + index.clientHeight) {
				index.scrollTop = top + link.offsetHeight - index.clientHeight;
			}
		}
	}

	markChapter();
	window.addEventListener("scroll", markChapter, {passive: true});
	new ResizeObserver(markChapter).observe(guide);

	const viewer = document.createElement("dialog");
	viewer.className = "guide-viewer";
	viewer.setAttribute("aria-label", "Просмотр иллюстрации");
	viewer.innerHTML = `<button type="button" aria-label="Закрыть">
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M5 19 19 5"/></svg>
	</button>`;
	guide.append(viewer);
	const close = viewer.querySelector("button");
	for (const button of guide.querySelectorAll(".guide-picture")) {
		button.addEventListener("click", () => {
			const image = button.querySelector("img").cloneNode();
			image.loading = "eager";
			viewer.replaceChildren(close, image);
			viewer.showModal();
		});
	}
	close.onclick = () => viewer.close();
	viewer.addEventListener("click", event => {
		if (event.target === viewer) viewer.close();
	});
}

// Связывает вкладки справочника с историей браузера.
function initJobDirectory(navigation) {
	const links = [...navigation.querySelectorAll('a[href^="#"]')];
	const banner = document.querySelector(".battle-banner");

	// Показывает раздел из адреса или первую вкладку.
	function showSection() {
		const selected = links.find(link => link.hash === location.hash) ?? links[0];
		for (const link of links) {
			document.getElementById(link.hash.slice(1)).hidden = link !== selected;
			if (link === selected) link.setAttribute("aria-current", "page");
			else link.removeAttribute("aria-current");
		}
	}

	for (const link of links) {
		link.addEventListener("click", event => {
			if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
			event.preventDefault();
			if (link.hash !== location.hash) history.pushState(null, "", link.hash);
			showSection();
			if (banner && scrollY > banner.offsetHeight) window.scrollTo(0, banner.offsetHeight);
		});
	}
	window.addEventListener("hashchange", showSection);
	showSection();
}

// Загружает данные раздела и показывает ошибку на его месте.
async function loadSection(container, path, render, message) {
	try {
		const data = await loadJSON(path);
		render(data);
	} catch (error) {
		console.error(message, error);
		container.textContent = message;
	}
}

// Параллельно загружает доступные схемы комбо и шкалы.
function loadComboAndHUD(registry, groups, skillLink) {
	const {combo, hud} = JOB.files;
	const diagram = document.getElementById("anchor_pve_combo");
	const gauge = document.getElementById("anchor_hud");
	return Promise.all([
		diagram && combo && loadSection(
			diagram, `${combo}?v=${CONFIG.VERSION.DB}&format=2`,
			data => renderCombos(diagram, data, registry, skillLink),
			"Не удалось загрузить схемы комбо."
		),
		gauge && hud && loadSection(
			gauge, `${hud}?v=${CONFIG.VERSION.DB}`,
			data => gauge.replaceChildren(renderGaugeCards(data, groups, skillLink)),
			"Не удалось загрузить описание шкалы профессии."
		),
	]);
}

// Объединяет данные профессии и роли, затем строит панель умений.
async function initJobPage() {
	const {roleActions} = JOB.files;
	const flags = loadUpdateFlags(JOB.code);
	const [skills, roles] = await Promise.all([
		JOB.loadSkills(),
		roleActions && loadJSON(`${roleActions}?v=${CONFIG.VERSION.DB}`).catch(error => {
			console.error("Не удалось загрузить ролевые умения", error);
			return null;
		}),
	]);
	const db = roles ? {...skills, ...roles} : skills;
	for (const el of document.querySelectorAll("[db-value]")) {
		const value = db[el.getAttribute("db-value")];
		if (value != null) el.textContent = value;
	}
	const sections = groupSkills(db, JOB.role, JOB.code);
	const registry = initSkillPanel(sections);
	applyUpdates(registry, await flags);
}

// Сообщает о сбое загрузки, оставляя доступ к общей информации.
function showSkillError(error) {
	console.error("Не удалось открыть умения", error);
	const actions = document.getElementById("actions");
	const status = actions.querySelector(".status");
	status.textContent = "Не удалось загрузить умения. Обновите страницу.";
	actions.querySelector(".skill-controls").hidden = true;

	if (guideContent) {
		actions.hidden = true;
		guideContent.hidden = false;
		status.classList.add("wrap");
		guideContent.before(status);
	}
	for (const button of document.querySelectorAll(".modes button")) {
		button.disabled = button.dataset.mode !== "guide";
		button.setAttribute("aria-pressed", String(!button.disabled));
	}
}

const guideContent = document.getElementById("guide-content");
const catalogNav = document.querySelector(".catalog-nav");
if (catalogNav) {
	initJobDirectory(catalogNav);
} else if (JOB && document.querySelector("[data-skill-cards]")) {
	initJobPage().catch(showSkillError);
	if (guideContent) initJobGuide(guideContent);
}
