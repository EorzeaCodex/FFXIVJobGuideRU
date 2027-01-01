import assert from "node:assert/strict";
import {readFileSync, readdirSync} from "node:fs";
import {test} from "node:test";
import {runInNewContext} from "node:vm";

const root = new URL("../", import.meta.url);
const site = {URL, location: new URL("https://ff14jobguide.ru/")};
const jobs = readdirSync(new URL("Page/", root)).filter(name => name.endsWith(".html"));
const pages = ["index.html", "404.html", "JobGuide.html", "CraftingGatheringGuide.html", ...jobs.map(job => "Page/" + job)];
const assets = new Set(readdirSync(new URL("Assets/", root), {recursive: true})
	.map(path => "/Assets/" + path.replaceAll("\\", "/")));

// Читает файлы проекта независимо от каталога запуска тестов.
function read(path) {
	return readFileSync(new URL(path, root), "utf8");
}

runInNewContext(read("Assets/js/config.js"), site);

test("Ссылки на задания и патчи ведут в Lodestone по HTTPS", () => {
	assert.ok(site.isLodestoneUrl("https://eu.finalfantasyxiv.com/lodestone/topics/detail/example"));
	for (const url of [null, 12, "javascript:", "data:text/plain,test", "//example.invalid/",
		"http://eu.finalfantasyxiv.com/lodestone/", "https://eu.finalfantasyxiv.com.example.invalid/lodestone/",
		"https://eu.finalfantasyxiv.com@example.invalid/lodestone/"]) {
		assert.equal(site.isLodestoneUrl(url), false, String(url));
	}
});

test("Меню принимает только коды профессий и пути внутри сайта", () => {
	for (const path of ["PLD", "/", "/JobGuide", "/Page/DRG#pvp"]) {
		assert.ok(site.isMenuLink(path), path);
	}
	for (const path of [null, "javascript:", "//example.invalid", "/\\example.invalid", "/\t/example.invalid", "https://example.invalid/"]) {
		assert.equal(site.isMenuLink(path), false, String(path));
	}
});

test("Иконки загружаются только из локальных изображений и настроенного CDN", () => {
	const local = "/Assets/images/DoHDoL/SkillJob/Basic Synthesis.png";
	const remote = site.cdnUrl(site.CONFIG.CDN.ICONS, "skill.png");
	assert.equal(site.getIconUrl(local), local);
	assert.equal(site.getIconUrl("skill.png"), remote);
	assert.equal(site.getIconUrl(remote), remote);
	for (const path of ["", null, 123, {}, "//example.invalid/i.png", "https://example.invalid/i.png",
		"data:text/plain,test", "../other.png", "/Assets/images/../../index.html", "/Assets/images/%2e%2e/test.png"]) {
		assert.equal(site.getIconUrl(path), "", String(path));
	}
});

test("Текущая база проходит те же проверки, что и данные в браузере", () => {
	const files = readdirSync(new URL("DB/", root), {recursive: true});
	for (const file of files.filter(name => name.endsWith(".json"))) {
		JSON.parse(read("DB/" + file.replaceAll("\\", "/")), (key, value) => {
			if (key === "src" && /^HUD[\\/]/.test(file)) {
				assert.ok(assets.has("/Assets/images/promo/" + value), file + " " + value);
			}
			if (!["patch_link", "eorzeadb", "skill_icon", "icon", "link"].includes(key)) return value;
			const values = value && typeof value === "object" ? Object.values(value) : [value];
			if (key === "patch_link" || key === "eorzeadb") {
				for (const url of values) if (url) assert.ok(site.isLodestoneUrl(url), file + " " + url);
			} else if (key === "skill_icon" || key === "icon") {
				for (const path of values) {
					if (!path) continue;
					assert.ok(site.getIconUrl(path), file + " " + path);
					if (path.startsWith("/")) assert.ok(assets.has(path), file + " " + path);
				}
			} else if (key === "link") {
				assert.ok(site.isMenuLink(value), file + " " + value);
			}
			return value;
		});
	}
});

test("Страницы используют известные внешние скрипты и изолируют новые вкладки", () => {
	const external = new Set([
		"https://www.googletagmanager.com/gtag/js",
		"https://lds-img.finalfantasyxiv.com/pc/global/js/eorzeadb/loader.js",
	]);
	for (const file of pages) {
		const html = read(file);
		for (const [, src] of html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)) {
			const url = new URL(src, site.location);
			assert.ok(url.origin === site.location.origin || external.has(url.origin + url.pathname), file + " " + src);
		}
		for (const [tag] of html.matchAll(/<a\s[^>]*\btarget=["']_blank["'][^>]*>/gi)) {
			assert.match(tag, /\brel=["'][^"']*\bnoopener\b/i, file + " " + tag);
		}
	}
});

test("Локальные ресурсы страниц и манифеста существуют с учётом регистра", () => {
	for (const file of pages) {
		for (const [, path] of read(file).matchAll(/\b(?:src|href)=["'](\/Assets\/[^"'?#]+)/gi)) {
			assert.ok(assets.has(decodeURI(path)), file + " " + path);
		}
	}
	const manifest = JSON.parse(read("manifest.json"));
	for (const {src} of [...manifest.icons, ...manifest.screenshots]) assert.ok(assets.has(src), src);
});
