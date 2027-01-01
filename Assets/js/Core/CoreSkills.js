// Ролевые PvP-умения в RoleActions.json не содержат поля с ролью.
const roleSkills = {
	Tank: {prefix: "tank", pvp: ["PVP Role Action 01", "PVP Role Action 02", "PVP Role Action 03"]},
	Healer: {prefix: "healer", pvp: ["PVP Role Action 04", "PVP Role Action 05", "PVP Role Action 06"]},
	MeleeDPS: {prefix: "melee", pvp: ["PVP Role Action 07", "PVP Role Action 08", "PVP Role Action 09"]},
	PhysicalDPS: {prefix: "prange", icon: "PhysicalRangedDPS", pvp: ["PVP Role Action 10", "PVP Role Action 11", "PVP Role Action 12"]},
	MagicalDPS: {
		prefix: "mrange", icon: "MagicalRangedDPS",
		// В старых ссылках Swiftcast идёт перед Lucid Dreaming независимо от уровня.
		pve: ["Role Action 23", "Role Action 24", "Role Action 11", "Role Action 10", "Role Action 12"],
		pvp: ["PVP Role Action 13", "PVP Role Action 14", "PVP Role Action 15"],
	},
};

export function groupSkills(db, role, code) {
	const keys = Object.keys(db);
	const trade = role === "Craft" || role === "Gathering";
	function group(title, anchor, id, attribute, order, {hint = "", fallback = "", heading = title + " умения", tab = title} = {}) {
		const items = order.filter(key => db[key]).map((key, index) => {
			// В книге синей магии номер закреплён за заклинанием.
			const ordinal = String(db[key].number ?? index + 1).padStart(2, "0");
			const skill = {...db[key], key, ordinal, anchor: id + "_" + ordinal};
			if (trade) {
				// В общих файлах только часть полей зависит от профессии.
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
		const limited = (title, anchor, id, pattern, options) =>
			group(title, anchor, id, "db-skill-limited", keys.filter(key => pattern.test(key)), options);
		return {skill: [
			limited("Активные", "anchor_pvp_onlyaction", "action", /^Action \d+$/),
			limited("Trick", "anchor_trick", "trick_action", /^Trick \d+$/, {heading: "Trick"}),
			limited("Tempered Release", "anchor_release", "release_action", /^Familiar Release \d+$/, {heading: "Tempered Release"}),
			// В старой базе варианты Borrow получили ключи TemperedRelease. Сохраняем их и старые ссылки.
			limited("Borrow", "anchor_rollcommonaction", "mrange_action", /^TemperedRelease \d+$/, {heading: "Borrow"}),
			limited("Crucible", "anchor_crucible", "duty_action", /^Duty Action \d+$/,
				{heading: "Crucible of the Unbroken"}),
			limited("Команды", "anchor_pet", "pet_action", /^Pet Action \d+$/, {heading: "Команды фамильяра"}),
			traits,
		]};
	}
	const {prefix, pve = [], pvp, icon = role} = roleSkills[code === "BLU" ? "MagicalDPS" : role];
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

// В сетке одна строка равна 1px. Высота карточки определяется только её содержимым.
export const sizes = new ResizeObserver(entries => {
	// Изменение сетки влияет на высоту страницы, за которой следит PageTools.
	requestAnimationFrame(() => {
		for (const {target, borderBoxSize} of entries) {
			if (target.isConnected) setHeight(target, borderBoxSize[0].blockSize);
		}
	});
});

function setHeight(target, size) {
	const height = Math.ceil(size);
	if (height && target.style.getPropertyValue("--rows") !== String(height)) {
		target.style.setProperty("--rows", height);
	}
}

export function measureGrid(grid) {
	if (grid.dataset.view !== "grid" || getComputedStyle(grid).gridAutoRows !== "1px") return;
	const rows = Array.from(grid.children, item => [item, item.getBoundingClientRect().height]);
	for (const [item, height] of rows) setHeight(item, height);
}

export function element(tag, className, text) {
	const node = document.createElement(tag);
	if (className) node.className = className;
	if (text) node.textContent = text;
	return node;
}

function image(src, title = "") {
	const img = element("img");
	img.alt = img.title = title;
	img.src = src;
	img.loading = "lazy";
	return img;
}

export function skillIcon(skill) {
	const badge = element("span", "badge");
	badge.setAttribute("aria-hidden", "true");
	const icon = image(getIconUrl(skill.skill_icon));
	icon.addEventListener("error", () => {
		badge.textContent = skill.name.split(/\s+/).map(word => word[0]).join("").slice(0, 2);
	});
	badge.append(icon);
	return badge;
}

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
	if (skill.eorzeadb) {
		const quest = element("a", "quest eorzeadb_link", "Задание ↗");
		quest.href = skill.eorzeadb;
		quest.title = "Задание на получение умения";
		meta.append(quest);
	}
	if (meta.childElementCount) title.append(meta);
	head.append(skillIcon(skill), title);
	return head;
}

function parameters(skill) {
	const stats = element("dl");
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

export function card(skill, group, skillLink) {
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
