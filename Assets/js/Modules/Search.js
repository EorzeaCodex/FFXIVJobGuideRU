const safeBtoa = (str) => {
	const bytes = new TextEncoder().encode(str);
	let result = "";
	for (let i = 0; i < bytes.length; i++) {
		result += String.fromCharCode(bytes[i]);
	}
	return btoa(result);
};

export function initMenuSearch() {
	// Local Search
	const searchInput = document.getElementById("searchInput");
	if (searchInput) {
		searchInput.addEventListener("input", (e) => {
			const query = e.target.value.toLowerCase();
			document.querySelectorAll("tbody[data-search='true'] tr").forEach((row) => {
				const nameEl = row.querySelector(".skill p strong:not(.blu_number)");
				const numberEl = row.querySelector(".blu_number");

				const skillName = nameEl ? nameEl.textContent.toLowerCase() : "";
				const skillNumber = numberEl ? numberEl.textContent.toLowerCase() : "";

				row.style.display = skillName.includes(query) || skillNumber.includes(query) ? "" : "none";
			});
		});
	}
	const launcher = document.querySelector(".guide-search, #floatingSearchBtn");
	if (!launcher) return;
	if (!CONFIG.FEATURES.GLOBAL_SEARCH) {
		launcher.remove();
		return;
	}
	initFinder(launcher);
}

const roleNames = {
	Tank: "Tank",
	Healer: "Healer",
	MeleeDPS: "Melee DPS",
	PhysicalDPS: "Physical Ranged DPS",
	MagicalDPS: "Magical Ranged DPS",
	LimitedJob: "Limited Job",
	Craft: "Disciples of the Hand",
	Gathering: "Disciples of the Land",
};

function jobRole(code) {
	return typeof JOBS !== "undefined" ? JOBS[code]?.role : undefined;
}

function finderRole(code) {
	const role = jobRole(code);
	if (["Tank", "Healer", "Craft", "Gathering"].includes(role)) return role.toLowerCase();
	// В списке профессий Limited Job оформлены в цветах DPS.
	return role && (role.endsWith("DPS") || role === "LimitedJob") ? "dps" : "";
}

function createFinderDialog() {
	const dialog = document.createElement("dialog");
	dialog.className = "finder";
	dialog.id = "searchPopup";
	dialog.style.display = "none";
	dialog.setAttribute("aria-label", "Поиск по умениям");
	dialog.innerHTML = `
		<div class="finder-panel">
			<div class="finder-field">
				<img src="/Assets/images/svg/search.svg" width="26" height="26" alt="">
				<button type="button" class="finder-job" hidden></button>
				<input id="searchPopupInput" type="search" autocomplete="off" autofocus spellcheck="false"
					aria-label="Название умения, профессия или номер заклинания" placeholder="Умение, профессия или № заклинания">
				<button type="button" class="finder-close" aria-label="Закрыть поиск">Esc</button>
			</div>
			<div class="finder-bar">
				<div class="finder-modes" role="group" aria-label="Режим"></div>
				<span class="finder-count" role="status"></span>
			</div>
			<ul id="searchPopupResults" class="finder-list"></ul>
			<div class="finder-footer">
				<span><kbd>↑</kbd> <kbd>↓</kbd> <span class="finder-horizontal"><kbd>←</kbd> <kbd>→</kbd> </span>Выбрать</span>
				<span><kbd>Enter</kbd> Открыть</span>
				<span class="finder-feedback" role="status"></span>
			</div>
		</div>`;
	document.body.append(dialog);
	return dialog;
}

async function fetchCatalog(url) {
	const response = await fetch(url);
	if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
	return response.json();
}

async function loadCraftCatalog() {
	// У ремесленников одна общая база, у собирателей отдельная база только для Fisher.
	const files = new Map();
	const codes = [...document.querySelectorAll(".trades .profession[data-code]")].map(link => link.dataset.code);
	if (!codes.length) {
		for (const [code, job] of Object.entries(JOBS)) {
			if (job.role === "Craft" || job.role === "Gathering") codes.push(code);
		}
	}
	return Promise.all(codes.map(async jobCode => {
		const {code, name, role, files: paths} = getJob(jobCode);
		const url = `${paths.skills}?v=${CONFIG.VERSION.DB}`;
		if (!files.has(url)) files.set(url, fetchCatalog(url));
		const db = await files.get(url);
		const value = field => typeof field === "string" ? field : field?.[code];
		const actions = [];
		for (const [key, entry] of Object.entries(db)) {
			const skill = value(entry.name);
			if (!skill) continue;
			actions.push({
				"db-skill": key,
				skill,
				icon: value(entry.skill_icon),
				level: "Ур. " + entry.level,
				mode: role === "Craft" ? "DoH" : "DoL",
			});
		}
		return {job: name, page_job: code, skills: actions};
	}));
}

function initFinder(launcher) {
	const pageRole = finderRole(document.body.id);
	launcher.dataset.finderRole = pageRole;
	const dialog = launcher.id === "floatingSearchBtn" ? createFinderDialog() : null;
	const root = dialog || launcher;
	const panel = root.querySelector("#guide-search-panel");
	const toggle = root.querySelector(".guide-search-toggle");
	const input = root.querySelector("input");
	const list = root.querySelector("ul");
	const chip = root.querySelector(".finder-job");
	const count = root.querySelector(".finder-count");
	const feedback = root.querySelector(".finder-feedback");
	const crafting = launcher.dataset.catalog === "crafting";
	if (crafting && dialog) {
		input.placeholder = "Умение или профессия";
		input.setAttribute("aria-label", "Название умения или профессии");
	}
	const filters = crafting ? ["", "DoH", "DoL"] : ["", "PvE", "PvP"];
	root.querySelector(".finder-modes").innerHTML = filters.map(value =>
		`<button type="button" data-mode="${value}" aria-pressed="${!value}">${value || "Все"}</button>`
	).join("");
	const modes = root.querySelectorAll("[data-mode]");
	let catalog, loading, selectedJob, timer;
	let mode = "", active = -1, matches = [];
	let jobGroups = [], activeJob = null;

	function select(index, scroll = true) {
		list.children[active]?.classList.remove("current");
		active = index;
		const row = list.children[index];
		if (!row) return;
		row.classList.add("current");
		if (scroll) row.scrollIntoView({block: "nearest"});
	}

	function chooseJob(job) {
		selectedJob = job;
		root.dataset.finderRole = job?.palette || pageRole;
		chip.hidden = !job;
		chip.textContent = job ? job.job + " ×" : "";
		chip.title = job ? "Снять фильтр " + job.job : "";
		input.focus();
		draw();
	}

	function jobButton(job) {
		const button = document.createElement("button");
		button.type = "button";
		button.innerHTML = '<img width="30" height="30" alt=""><span></span>';
		button.querySelector("img").src = "/Assets/images/DoWDoM/Job/" + job.page_job + ".png";
		button.querySelector("span").textContent = job.job;
		if (job.page_job === document.body.id) button.setAttribute("aria-current", "page");
		button.onclick = () => chooseJob(job);
		return button;
	}

	function showJobs(jobs) {
		const groups = new Map();
		for (const job of jobs) {
			const role = jobRole(job.page_job) || "Другие";
			if (!groups.has(role)) groups.set(role, []);
			groups.get(role).push(job);
		}
		for (const [role, group] of groups) {
			const row = document.createElement("li");
			row.dataset.finderRole = group[0].palette;
			const label = document.createElement("span");
			label.textContent = roleNames[role] || role;
			const buttons = group.map(jobButton);
			const container = document.createElement("div");
			container.setAttribute("role", "group");
			container.setAttribute("aria-label", label.textContent);
			container.append(...buttons);
			row.append(label, container);
			list.append(row);
			jobGroups.push(buttons);
		}
	}

	function navigateJobs(event) {
		if (event.key === "Enter" && activeJob) {
			event.preventDefault();
			activeJob.click();
			return;
		}
		if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
		event.preventDefault();

		// В одной роли может быть несколько строк. Учитываем переносы и изменение ширины окна.
		const rows = [];
		for (const group of jobGroups) {
			group.forEach((button, index) => {
				if (!index || button.offsetTop !== group[index - 1].offsetTop) rows.push([]);
				rows.at(-1).push(button);
			});
		}
		let row = rows.findIndex(buttons => buttons.includes(activeJob));
		let column = rows[row]?.indexOf(activeJob) ?? 0;
		if (row < 0) row = 0;
		else if (event.key === "ArrowDown") row = Math.min(row + 1, rows.length - 1);
		else if (event.key === "ArrowUp") row = Math.max(row - 1, 0);
		else column += event.key === "ArrowRight" ? 1 : -1;
		activeJob?.classList.remove("current");
		activeJob = rows[row][Math.max(0, Math.min(column, rows[row].length - 1))];
		activeJob.classList.add("current");
		activeJob.scrollIntoView({block: "nearest"});
	}

	function skillRow(item) {
		const row = document.createElement("li");
		row.dataset.finderRole = finderRole(item.code);
		row.innerHTML = `
			<a>
				<img width="40" height="40" loading="lazy" alt="">
				<div><strong></strong><small></small></div>
				<span></span>
			</a>
			<button class="finder-copy" type="button"><img src="/Assets/images/svg/link.svg" width="19" height="19" alt=""></button>`;
		const link = row.firstElementChild;
		const key = item["db-skill"];
		const encoded = safeBtoa(key);
		const path = "/Page/" + item.code + "?skill=" + encodeURIComponent(encoded);
		link.href = path;
		if (dialog && item.code === document.body.id) {
			link.addEventListener("click", event => {
				if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
				event.preventDefault();
				dialog.close();
				const url = new URL(window.location.href);
				url.searchParams.set("skill", encoded);
				history.replaceState(history.state, "", url);
				document.dispatchEvent(new Event("jobguide:skill-selected"));
			});
		}
		link.querySelector("img").src = getIconUrl(item.icon);
		link.querySelector("strong").textContent = item.skill;
		link.querySelector("small").textContent = item.mode === "PvP" ? item.job : item.job + " · " + item.level;
		const badge = link.querySelector("span");
		badge.className = item.mode;
		badge.textContent = key.startsWith("PVP Skill LB ") ? "PvP · LB" : item.mode;
		const copy = row.lastElementChild;
		copy.title = "Скопировать ссылку на " + item.skill + " (" + item.mode + ")";
		copy.onclick = async () => {
			try {
				await navigator.clipboard.writeText(new URL(path, CONFIG.SITE.URL).href);
				feedback.textContent = "Ссылка скопирована";
			} catch {
				feedback.textContent = "Не удалось скопировать ссылку";
			}
			clearTimeout(timer);
			timer = setTimeout(() => feedback.textContent = "", 2000);
		};
		return row;
	}

	// Частый запрос из одной буквы может вернуть сотни строк с иконками.
	function appendResults() {
		const start = list.children.length;
		if (start < matches.length) list.append(...matches.slice(start, start + 40).map(skillRow));
	}

	list.addEventListener("scroll", () => {
		if (list.scrollTop + list.clientHeight >= list.scrollHeight - 100) appendResults();
	});

	function draw() {
		if (!catalog) return;
		const query = input.value.trim().toLowerCase();
		const grid = !query && !selectedJob;
		const jobs = selectedJob ? [selectedJob] : catalog;
		let items;
		if (grid) {
			items = jobs.filter(job => !mode || job.skills.some(skill => skill.mode === mode));
		} else {
			const skills = jobs.flatMap(job => job.skills).filter(skill => !mode || skill.mode === mode);
			const number = query.match(/^(?:№|#)?\s*0*(\d+)$/)?.[1];
			const spells = number ? skills.filter(skill => skill.code === "BLU" && skill.level === "№ " + number) : [];
			const words = query.split(/\s+/);
			items = spells.length ? spells : skills.filter(skill => words.every(word => skill.search.includes(word)));
		}
		active = -1;
		activeJob = null;
		jobGroups = [];
		root.querySelector(".finder-horizontal").hidden = !grid;
		feedback.textContent = "";
		count.textContent = (grid ? "Профессий · " : "Найдено · ") + items.length;
		list.classList.toggle("jobs", grid);
		matches = grid ? [] : items;
		list.replaceChildren();
		if (grid) showJobs(items);
		else appendResults();
		if (!items.length) list.innerHTML = '<li class="finder-empty">Ничего не найдено</li>';
		list.scrollTop = 0;
		if (!grid && items.length) select(0, false);
	}

	async function loadCatalog() {
		if (catalog || loading) return;
		loading = true;
		count.textContent = "Загрузка…";
		list.replaceChildren();
		try {
			const data = crafting
				? await loadCraftCatalog()
				: await fetchCatalog(cdnUrl(CONFIG.CDN.SEARCH) + "?v=" + Date.now());
			catalog = data.map(job => ({
				...job,
				palette: finderRole(job.page_job),
				skills: job.skills.map(skill => ({
					...skill,
					code: job.page_job,
					job: job.job,
					mode: crafting ? skill.mode : skill["db-skill"].startsWith("PVP Skill ") ? "PvP" : "PvE",
					search: [skill.skill, job.job, job.page_job].join(" ").toLowerCase(),
				})),
			}));
		} catch (error) {
			console.error("Ошибка загрузки поиска", error);
			count.textContent = "";
			list.innerHTML = '<li class="finder-empty">Не удалось загрузить умения. <button type="button">Повторить</button></li>';
			list.querySelector("button").onclick = loadCatalog;
		} finally {
			loading = false;
		}
		if (!dialog || dialog.open) draw();
	}

	function setMode(value) {
		mode = value;
		for (const button of modes) button.setAttribute("aria-pressed", button.dataset.mode === mode);
		if (mode && selectedJob && !selectedJob.skills.some(skill => skill.mode === mode)) chooseJob(null);
		else draw();
		input.focus();
	}

	function setExpanded(expanded) {
		panel.hidden = !expanded;
		toggle.setAttribute("aria-expanded", expanded);
		toggle.setAttribute("aria-label", expanded ? "Свернуть поиск" : "Развернуть поиск");
		if (expanded && !catalog) loadCatalog();
	}

	function openSearch() {
		if (!dialog) {
			setExpanded(true);
			input.focus();
			return;
		}
		if (dialog.open) return;
		dialog.style.display = "block";
		dialog.showModal();
		document.body.classList.add("no-scroll");
		input.value = "";
		selectedJob = null;
		dialog.dataset.finderRole = pageRole;
		chip.hidden = true;
		feedback.textContent = "";
		setMode("");
		loadCatalog();
	}

	chip.onclick = () => chooseJob(null);
	for (const button of modes) button.onclick = () => setMode(button.dataset.mode);
	input.addEventListener("input", () => {
		if (panel?.hidden) setExpanded(true);
		if (catalog) draw();
		else loadCatalog();
	});
	input.addEventListener("keydown", event => {
		if (event.isComposing) return;
		if (panel?.hidden) {
			if (event.key === "ArrowDown" || event.key === "Enter") {
				event.preventDefault();
				openSearch();
			}
			return;
		}
		if (event.key === "Backspace" && !input.value && selectedJob) chooseJob(null);
		if (jobGroups.length) return navigateJobs(event);
		if (!list.children.length || list.firstElementChild.classList.contains("finder-empty")) return;
		if (event.key === "ArrowDown" || event.key === "ArrowUp") {
			event.preventDefault();
			if (event.key === "ArrowDown" && active === list.children.length - 1) appendResults();
			const size = list.children.length;
			select(event.key === "ArrowDown" ? Math.min(active + 1, size - 1) : Math.max(active - 1, 0));
		}
		if (event.key === "Enter" && active >= 0) {
			event.preventDefault();
			list.children[active].firstElementChild.click();
		}
	});

	document.addEventListener("keydown", event => {
		if ((event.ctrlKey || event.metaKey) && event.code === "KeyK") {
			event.preventDefault();
			openSearch();
		}
	});
	if (!dialog) {
		input.addEventListener("focus", () => setExpanded(true));
		input.addEventListener("click", () => setExpanded(true));
		toggle.onclick = () => panel.hidden ? openSearch() : setExpanded(false);
		root.addEventListener("keydown", event => {
			if (event.key !== "Escape" || event.isComposing || panel.hidden) return;
			event.preventDefault();
			setExpanded(false);
			toggle.focus({preventScroll: true});
		});
		document.addEventListener("click", event => {
			// После выбора профессии draw() уже заменил нажатую кнопку в списке.
			if (!panel.hidden && !event.composedPath().includes(root)) setExpanded(false);
		});
		return;
	}

	dialog.querySelector(".finder-close").onclick = () => dialog.close();
	dialog.addEventListener("click", event => {
		if (event.target === dialog) dialog.close();
	});
	dialog.addEventListener("close", () => {
		dialog.style.display = "none";
		list.replaceChildren();
		matches = [];
		document.body.classList.remove("no-scroll");
	});
	if (launcher.tagName !== "BUTTON") {
		launcher.tabIndex = 0;
		launcher.setAttribute("role", "button");
		launcher.setAttribute("aria-label", "Поиск по умениям");
		launcher.addEventListener("keydown", event => {
			if (event.key === "Enter" || event.key === " ") {
				event.preventDefault();
				openSearch();
			}
		});
	}
	launcher.addEventListener("click", openSearch);
}
