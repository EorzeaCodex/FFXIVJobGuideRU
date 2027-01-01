const guide = document.getElementById("guide-content");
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

// Оглавление сбоку на ПК и в одну строку под вкладками на телефоне.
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
