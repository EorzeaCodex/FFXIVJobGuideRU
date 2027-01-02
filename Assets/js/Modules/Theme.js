const key = "ffxiv-guide-theme";
const system = window.matchMedia("(prefers-color-scheme: dark)");
const root = document.documentElement;
const meta = document.querySelector('meta[name="theme-color"]');
const originalColor = meta?.content;
const toggle = document.createElement("button");
toggle.className = "theme-toggle";
toggle.type = "button";
toggle.setAttribute("aria-label", "Тёмная тема");
toggle.innerHTML = `
	<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor"
		stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		<path class="moon" d="M20.8 13.2A9 9 0 0 1 10.8 3.2a9 9 0 1 0 10 10Z"/>
		<g class="sun">
			<circle cx="12" cy="12" r="4"/>
			<path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>
		</g>
	</svg>`;

let preference;

// Читает сохранённую тему и применяет её в текущей вкладке.
function readPreference() {
	try {
		preference = localStorage.getItem(key);
	} catch {
		// Хранилище может быть недоступно.
	}
	applyTheme();
}

// Выбирает тему по настройке пользователя или системы.
function applyTheme() {
	const dark = preference === "dark" || (preference !== "light" && system.matches);
	root.dataset.theme = dark ? "dark" : "light";
	toggle.setAttribute("aria-pressed", String(dark));
	toggle.title = dark ? "Включить светлую тему" : "Включить тёмную тему";
	if (meta) meta.content = dark ? "#161c26" : originalColor;
}

readPreference();
export {toggle as themeToggle};
toggle.addEventListener("click", () => {
	preference = root.dataset.theme === "dark" ? "light" : "dark";
	applyTheme();
	try {
		localStorage.setItem(key, preference);
	} catch {
		// Тема изменится только в этой вкладке.
	}
});
system.addEventListener("change", applyTheme);
window.addEventListener("storage", event => {
	if (event.key === key || event.key === null) readPreference();
});
window.addEventListener("pageshow", event => {
	if (event.persisted) readPreference();
});
