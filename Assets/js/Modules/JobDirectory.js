const navigation = document.querySelector(".catalog-nav");
const links = [...navigation.querySelectorAll('a[href^="#"]')];

function showSection() {
	const selected = links.find(link => link.hash === location.hash) ?? links[0];
	for (const link of links) {
		document.querySelector(link.hash).hidden = link !== selected;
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
		const top = document.querySelector(".battle-banner").offsetHeight;
		if (scrollY > top) window.scrollTo(0, top);
	});
}

window.addEventListener("hashchange", showSection);
showSection();
