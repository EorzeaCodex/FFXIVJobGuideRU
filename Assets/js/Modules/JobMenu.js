// Настраивает раскрытие и закрытие мобильного меню.
function initMobileMenu(menu, mobile) {
	const bar = document.createElement("div");
	bar.className = "mobile-menu";
	const button = document.createElement("button");
	button.type = "button";
	button.innerHTML = `<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24"
		fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
		<path d="M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z"/></svg>Профессии`;
	bar.append(button);

	// Обновляет видимость меню и состояние кнопки.
	function setOpen(open) {
		menu.classList.toggle("mobile-open", open);
		button.setAttribute("aria-expanded", String(open));
	}
	button.addEventListener("click", () => setOpen(!menu.classList.contains("mobile-open")));

	// Добавляет кнопку меню только на узких экранах.
	function sync() {
		setOpen(false);
		if (mobile.matches) menu.prepend(bar);
		else bar.remove();
	}
	sync();
	mobile.addEventListener("change", sync);
	document.addEventListener("click", event => {
		if (!menu.classList.contains("mobile-open")) return;
		if (!menu.contains(event.target) || event.target.closest("a, .page-tools")) setOpen(false);
	});
	document.addEventListener("keydown", event => {
		if (event.key !== "Escape" || !menu.classList.contains("mobile-open")) return;
		setOpen(false);
		button.focus();
	});
}

// Группирует ссылки по ролям и отмечает текущую профессию.
function createJobNavigation(groups, currentJob) {
	const nav = document.createElement("nav");
	nav.className = "job-nav";
	nav.setAttribute("aria-label", "Профессии и разделы сайта");

	// Создаёт иконку меню заданного размера.
	function icon(src, size) {
		const image = document.createElement("img");
		image.src = src;
		image.width = image.height = size;
		image.alt = "";
		image.loading = "lazy";
		return image;
	}

	for (const category of groups) {
		const jobs = category.jobs.filter(job => job && !job.hidden && isMenuLink(job.link));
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
		const iconPath = getIconUrl(category.icon);
		if (iconPath) trigger.append(icon(iconPath, 22));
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

// Настраивает управление меню мышью и клавиатурой.
function initDesktopMenu(nav, mobile) {
	let active = null;
	let preview = false;

	// Переключает группу и запоминает, открыта ли она наведением.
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

// Загружает меню для текущего типа страницы.
export async function initJobMenu(menu) {
	const mobile = window.matchMedia(`(max-width: ${CONFIG.UI.MOBILE_BREAKPOINT}px)`);
	const type = menu.dataset.menuType;
	initMobileMenu(menu, mobile);

	try {
		const response = await fetch(dbUrl(CONFIG.DB.MENU));
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		const data = await response.json();
		if (!Array.isArray(data[type])) throw new Error(`Нет раздела ${type}`);
		const nav = createJobNavigation([...data[type], ...(data.Links ?? [])], document.body.id);
		initDesktopMenu(nav, mobile);
		menu.append(nav);
	} catch (error) {
		console.error("Не удалось загрузить меню профессий", error);
	}
}
