const CONFIG = {
	SITE: {
		NAME: "FFXIV Job Guide RU",
		URL: location.origin,
		CDN: "https://cdn.ff14jobguide.ru",
	},
	VERSION: {
		DB: "01.01.2027",
	},
	DB: {
		ROOT: "/DB",
		SKILLS: "Skills",
		MENU: "Menu/Menu.json",
		CHANGELOG: "changelog.json",
		ROLE_ACTIONS: "Skills/RoleActions.json",
		COMBO: "Combo",
		HUD: "HUD",
	},
	CDN: {
		ICONS: "data/icons",
		SEARCH: "data/GlobalSearch.json",
		UPDATE_FLAGS: "data/UpdateFlags.json",
	},
	FEATURES: {
		WARNING: false,
		SNOWFALL: false,
		GLOBAL_SEARCH: true,
		UPDATE_FLAGS: true,
	},
	UI: {
		MOBILE_BREAKPOINT: 1023, // px
		PRELOADER_DELAY: 1200, // мс
	},
};

// Собирает путь к файлу в базе сайта.
function dbUrl(...parts) {
	return [CONFIG.DB.ROOT.replace(/\/+$/, ""), ...parts].join("/");
}

// Собирает адрес ресурса на CDN.
function cdnUrl(...parts) {
	return [CONFIG.SITE.CDN.replace(/\/+$/, ""), ...parts].join("/");
}

// Принимает ссылки на задания и патчи только с официального Lodestone.
function isLodestoneUrl(value) {
	return typeof value === "string" && /^https:\/\/(?:eu|na|jp|de|fr)\.finalfantasyxiv\.com\/lodestone\//i.test(value);
}

// Разрешает коды профессий и внутренние пути меню.
function isMenuLink(value) {
	return typeof value === "string" && (/^[A-Z]{3}$/.test(value) || /^\/(?!\/)[^\s\\]*$/.test(value));
}

// Проверяет путь к иконке после разрешения относительных сегментов.
function getIconUrl(iconPath) {
	if (typeof iconPath !== "string" || !iconPath || /[\\\x00-\x1f]/.test(iconPath) || iconPath.startsWith("//")) return "";
	const base = cdnUrl(CONFIG.CDN.ICONS, "");
	if (/^[\w-]+\.png$/i.test(iconPath)) return base + iconPath;
	try {
		if (iconPath.startsWith("/")) {
			const local = new URL(iconPath, CONFIG.SITE.URL);
			return local.pathname.startsWith("/Assets/images/") ? iconPath : "";
		}
		const remote = new URL(iconPath, base);
		return remote.href.startsWith(base) ? remote.href : "";
	} catch {
		return "";
	}
}

Object.assign(globalThis, {CONFIG, dbUrl, cdnUrl, getIconUrl, isLodestoneUrl, isMenuLink});
