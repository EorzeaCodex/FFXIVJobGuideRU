import {loadChangelog} from "../main.js?v=5";

const journal = document.querySelector(".journal");
const updates = journal.querySelector(".updates");
const template = document.getElementById("update");

// Добавляет запись о патче в журнал на главной.
function addUpdate(patch) {
	const entry = template.content.cloneNode(true);
	const date = entry.querySelector("time");
	date.dateTime = patch.patch_date.split(".").reverse().join("-");
	date.textContent = patch.patch_date;
	entry.querySelector("summary span").textContent = `${patch.patch_name || "Обновление до патча"} ${patch.patch_version}`;

	const list = entry.querySelector("ul");
	for (const text of patch.patch_changelog) {
		const item = document.createElement("li");
		item.textContent = text.replace(/^-\s*/, "");
		list.append(item);
	}
	if (isLodestoneUrl(patch.patch_link)) {
		const link = entry.querySelector("a");
		link.href = patch.patch_link;
		link.hidden = false;
	}
	updates.append(entry);
}

loadChangelog().then((patches) => {
	for (const patch of patches.slice(-4).reverse()) addUpdate(patch);
	journal.hidden = !updates.childElementCount;
}).catch(() => {
	journal.hidden = false;
	const message = document.createElement("p");
	message.textContent = "Не удалось загрузить журнал изменений.";
	updates.replaceChildren(message);
});
