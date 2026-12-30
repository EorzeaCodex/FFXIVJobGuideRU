function initMobileMenu(menu, skills, mobile) {
	const bar = document.createElement("div");
	bar.className = "mobile-menu";
	const panels = new Map();
	function addPanel(label, panel, icon) {
		const button = document.createElement("button");
		button.type = "button";
		button.innerHTML = `<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24"
			fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
			<path d="${icon}"/></svg>${label}`;
		button.setAttribute("aria-expanded", "false");
		button.addEventListener("click", () => toggle(panel.classList.contains("mobile-open") ? null : panel));
		bar.append(button);
		panels.set(panel, button);
	}
	function toggle(active) {
		for (const [panel, button] of panels) {
			panel.classList.toggle("mobile-open", panel === active);
			button.setAttribute("aria-expanded", String(panel === active));
		}
	}
	addPanel("Профессии", menu, "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z");
	if (skills) addPanel("Умения", skills, "M14 2 4 14h7l-1 8 10-12h-7z");
	function sync() {
		toggle(null);
		if (mobile.matches) menu.prepend(bar);
		else bar.remove();
	}
	sync();
	mobile.addEventListener("change", sync);
	document.addEventListener("click", (event) => {
		if (!mobile.matches || bar.contains(event.target)) return;
		if (event.target.closest("a, .page-tools") || (!menu.contains(event.target) && !skills?.contains(event.target))) toggle(null);
	});
	document.addEventListener("keydown", (event) => {
		if (event.key !== "Escape" || !mobile.matches) return;
		bar.querySelector('[aria-expanded="true"]')?.focus();
		toggle(null);
	});
}

// Общий список ссылок для верхней панели и мобильного меню.
function createJobNavigation(groups, currentJob) {
	const nav = document.createElement("nav");
	nav.className = "job-nav";
	nav.setAttribute("aria-label", "Профессии и разделы сайта");

	function icon(src, size) {
		const image = document.createElement("img");
		image.src = src;
		image.width = image.height = size;
		image.alt = "";
		image.loading = "lazy";
		return image;
	}

	for (const category of groups) {
		const jobs = category.jobs.filter((job) => !job.hidden);
		if (!jobs.length) continue;

		const group = document.createElement("div");
		group.className = "job-nav-group";
		const list = document.createElement("div");
		list.className = "job-nav-list";
		list.id = `job-nav-list-${nav.childElementCount}`;

		const trigger = document.createElement("button");
		trigger.type = "button";
		trigger.setAttribute("aria-controls", list.id);
		trigger.setAttribute("aria-expanded", "false");
		if (category.icon) trigger.append(icon(category.icon, 22));
		trigger.append(category.name);

		const heading = document.createElement("span");
		heading.className = "job-nav-heading";
		heading.textContent = category.name;

		for (const job of jobs) {
			const link = document.createElement("a");
			link.href = job.link;
			if (/^[A-Z]{3}$/.test(job.link)) link.append(icon(`/Assets/images/DoWDoM/Job/${job.link}.png`, 26));
			if (job.link === currentJob) link.setAttribute("aria-current", "page");
			link.append(job.name);
			list.append(link);
		}
		group.append(trigger, heading, list);
		nav.append(group);
	}
	return nav;
}

function initDesktopMenu(nav, mobile) {
	let active = null;
	let preview = false;

	function open(button, onHover = false) {
		active?.setAttribute("aria-expanded", "false");
		active = button;
		preview = onHover;
		active?.setAttribute("aria-expanded", "true");
	}

	const buttons = [...nav.querySelectorAll("button")];
	buttons.forEach((button, index) => {
		const group = button.parentElement;
		const links = [...group.querySelectorAll("a")];
		group.addEventListener("pointerenter", (event) => {
			if (mobile.matches || event.pointerType !== "mouse" || nav.querySelector("a:focus-visible")) return;
			open(button, true);
		});
		group.addEventListener("pointerleave", () => {
			if (active === button && !group.querySelector("a:focus-visible")) open(null);
		});
		button.addEventListener("click", () => open(active === button && !preview ? null : button));
		group.addEventListener("keydown", (event) => {
			if (mobile.matches || event.altKey || event.ctrlKey || event.metaKey) return;
			const {key, target} = event;
			if (key === "ArrowLeft" || key === "ArrowRight") {
				const next = buttons[(index + (key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length];
				open(active ? next : null);
				next.focus();
			} else if (key === "ArrowDown" || key === "ArrowUp") {
				open(button);
				const from = target === button && key === "ArrowUp" ? 0 : links.indexOf(target);
				links[(from + (key === "ArrowDown" ? 1 : -1) + links.length) % links.length].focus();
			} else return;
			event.preventDefault();
		});
	});

	nav.addEventListener("focusout", (event) => {
		if (active && !active.parentElement.contains(event.relatedTarget)) open(null);
	});
	document.addEventListener("keydown", (event) => {
		if (event.key !== "Escape" || !active) return;
		const button = active;
		open(null);
		if (nav.contains(event.target)) button.focus();
	});
	document.addEventListener("click", (event) => {
		if (active && !active.contains(event.target)) open(null);
	});
	mobile.addEventListener("change", () => open(null));
}

export async function initJobMenu(menu, skills, currentJob) {
	const mobile = window.matchMedia(`(max-width: ${CONFIG.UI.MOBILE_BREAKPOINT}px)`);
	const type = menu.dataset.menuType;
	initMobileMenu(menu, skills, mobile);

	try {
		const response = await fetch(dbUrl(CONFIG.DB.MENU));
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		const data = await response.json();
		if (!Array.isArray(data[type])) throw new Error(`Нет раздела ${type}`);
		const nav = createJobNavigation([...data[type], ...(data.Links ?? [])], currentJob);
		initDesktopMenu(nav, mobile);
		menu.append(nav);
	} catch (error) {
		console.error("Не удалось загрузить меню профессий", error);
	}
}
