async function loadCombos(container, registry, skillLink) {
	try {
		const data = await loadJSON(`${JOB.files.combo}?v=${CONFIG.VERSION.DB}&format=2`);
		const content = document.createDocumentFragment();
		content.append(comboElement("h2", skillLink ? "" : "job_title", data.title), comboElement("p", "job_combo_text", data.description));

		if (data.forms) {
			content.append(
				comboElement("h3", skillLink ? "forms-title" : "job_hud_title", data.subtitle),
				skillLink ? renderFormCards(data.forms, registry, skillLink) : renderForms(data, registry)
			);
			if (data.note) content.append(comboElement("p", "job_notes", data.note));
		} else {
			const diagram = comboElement("div", "job_combo");
			const title = comboElement("div", skillLink ? "job_combo_title" : "job_combo_title clearfix");
			title.append(
				comboElement("h3", skillLink ? "" : "job_combo_title_sequence", data.sequenceLabel),
				comboElement("h3", "job_combo_title_effect", data.effectLabel)
			);
			const detail = skillLink ? renderComboCards(data.combos, registry, skillLink) : comboElement("div", "job_combo_detail");
			if (!skillLink) {
				for (const combo of data.combos) detail.append(renderCombo(combo, registry));
			}
			diagram.append(title, detail);
			if (data.note) diagram.append(comboElement("p", "job_notes", data.note));
			content.append(diagram);
		}
		container.replaceChildren(content);
	} catch (error) {
		console.error("Не удалось отобразить комбо", error);
		container.textContent = "Не удалось загрузить схемы комбо.";
	}
}

function comboElement(tag, className, text) {
	const element = document.createElement(tag);
	if (className) element.className = className;
	if (text) {
		const lines = text.split("\n");
		lines.forEach((line, index) => {
			if (index) element.append(document.createElement("br"));
			element.append(line);
		});
	}
	return element;
}

function renderComboStep(step, registry, className, form = false) {
	const cell = comboElement("div", className);
	if (!step) return cell;

	const entry = registry.get(step.skill);
	if (!entry) {
		console.warn("В комбо отсутствует умение", step.skill);
		cell.append(comboElement("p", null, step.skill || "Не указано умение"));
		return cell;
	}

	const {skill, row} = entry;
	const link = comboElement("a", "job_combo_skill_icon");
	link.href = `#${row.id}`;
	const image = document.createElement("img");
	image.src = getIconUrl(skill.skill_icon);
	image.alt = skill.name;
	image.width = image.height = 76;
	link.append(image);
	const label = comboElement("p", form ? "job_monkcombo_action_skill_name" : null, skill.name);
	const related = step.previous || step.alternate;
	if (related) {
		const other = registry.get(related);
		if (other) label.append(step.inline ? " " : document.createElement("br"), `(${other.skill.name})`);
		else console.warn("В комбо отсутствует связанное умение", related);
	}
	if (step.caption) label.append(step.breakBeforeCaption ? document.createElement("br") : " ", step.caption);

	if (form) {
		const icon = comboElement("div", "job_monkcombo_action_skill_icon");
		icon.append(link);
		cell.append(icon, label);
	} else {
		cell.append(link, label);
	}
	return cell;
}

function appendComboSteps(parent, steps, registry, columns = steps.length, markLast = true) {
	for (let i = 0; i < columns; i++) {
		let suffix = "";
		if (markLast && i === columns - 1) suffix = "_last";
		else if (i === 0 && columns === 4) suffix = "_first";
		parent.append(renderComboStep(steps[i], registry, "job_combo_root_skill" + suffix));
	}
}

function comboEffect(effect, extraClass = "") {
	const block = comboElement("div", extraClass + "job_combo_root_effect");
	if (effect) {
		for (const paragraph of [effect].flat()) block.append(comboElement("p", null, paragraph));
	}
	return block;
}

function renderCombo(combo, registry) {
	const {layout, steps, rows, effect} = combo;
	if (layout === "root_gunbreaker") {
		const group = comboElement("div", "job_combo_root_gunbreaker");
		const chains = comboElement("div", "job_combo_gunbreaker");
		for (const row of rows) chains.append(renderCombo(row, registry));
		group.append(chains, comboEffect(effect));
		return group;
	}

	const root = comboElement("div", `job_combo_root job_combo_${layout}`);
	switch (layout) {
		case "dragoon_04": {
			const start = comboElement("div", "job_combo_dragoon_04_start");
			appendComboSteps(start, combo.start, registry, combo.start.length, false);
			root.append(start);
			combo.branches.forEach((branch, index) => {
				const name = `job_combo_dragoon_04_0${index + 1}`;
				const sequence = comboElement("div", name);
				appendComboSteps(sequence, branch.steps, registry, branch.steps.length, false);
				root.append(sequence, comboEffect(branch.effect, name + "_effect "));
			});
			const end = comboElement("div", "job_combo_dragoon_04_end");
			appendComboSteps(end, combo.end, registry);
			root.append(end);
			break;
		}
		case "viper":
			for (const row of rows) {
				const inner = comboElement("div", `job_combo_viper_inner job_combo_${row.layout}`);
				appendComboSteps(inner, row.steps, registry);
				root.append(inner);
			}
			break;
		case "root_dancer":
			for (const row of rows) {
				const chain = comboElement("div", `job_combo_root job_combo_${row.layout}`);
				for (const sequence of row.sequences) {
					const inner = comboElement("div", `job_combo_${row.layout}_inner`);
					appendComboSteps(inner, sequence, registry);
					chain.append(inner);
				}
				if (row.chances) {
					const chances = comboElement("div", `job_combo_${row.layout}_percent`);
					for (const chance of row.chances) {
						const cell = comboElement("div", "job_combo_root_skill");
						const label = document.createElement("p");
						label.append(comboElement("span", null, chance));
						cell.append(label);
						chances.append(cell);
					}
					chain.append(chances);
				}
				chain.append(comboEffect(row.effect));
				root.append(chain);
			}
			break;
		default:
			appendComboSteps(root, steps, registry, Math.max(3, steps.length));
	}
	if (effect !== undefined) root.append(comboEffect(effect));
	return root;
}

function renderForms({forms, arrow}, registry) {
	const root = comboElement("div", "job_monkcombo");
	forms.forEach((form, index) => {
		if (index) {
			const divider = comboElement("div", "job_monkcombo_arrow");
			const image = document.createElement("img");
			image.src = `/Assets/images/promo/${arrow.src}`;
			image.width = arrow.width;
			image.height = arrow.height;
			image.alt = "";
			divider.append(image);
			root.append(divider);
		}
		const panel = comboElement("div", "job_monkcombo_action");
		panel.append(comboElement("h4", "job_monkcombo_action_title", form.title));
		form.steps.forEach((step, i) => {
			const suffix = i === form.steps.length - 1 ? "_last" : "";
			panel.append(renderComboStep(step, registry, "job_monkcombo_action_skill" + suffix, true));
		});
		panel.append(
			comboElement("strong", "job_monkcombo_action_effect_title", form.effectLabel),
			comboElement("p", "job_monkcombo_action_effect_text", form.effect)
		);
		root.append(panel);
	});
	return root;
}

function comboCardLink(step, registry, skillLink) {
	const entry = registry.get(step.skill);
	if (!entry) return comboElement("span", "combo-step", step.skill);
	const label = comboElement("p", "", entry.skill.name);
	const previous = registry.get(step.previous || step.alternate);
	if (previous) {
		label.append(" ", comboElement("small", step.inline ? "combo-caption" : "", "(" + previous.skill.name + ")"));
	}
	if (step.caption) {
		const caption = comboElement("small", step.breakBeforeCaption ? "" : "combo-caption", step.caption);
		label.append(" ", caption);
	}
	return skillLink(entry.skill, "combo-step", label);
}

function renderFormCards(forms, registry, skillLink) {
	const cards = comboElement("div", "combo-forms");
	for (const form of forms) {
		if (cards.childElementCount) cards.append(comboElement("span", "form-arrow"));
		const panel = comboElement("section", "combo-form");
		const skills = comboElement("div", "form-skills");
		for (const step of form.steps) skills.append(comboCardLink(step, registry, skillLink));
		const effect = comboElement("div", "form-effect");
		effect.append(comboElement("strong", "", form.effectLabel), comboElement("p", "", form.effect));
		panel.append(comboElement("h4", "", form.title), skills, effect);
		cards.append(panel);
	}
	return cards;
}

// Рёбра между соседними колонками задаются парами [из строки, в строку].
// Пропуск в JSON сохраняет место общего удара над развилкой.
function comboPaths(rows) {
	const paths = [[], []];
	rows.forEach(({steps}, row) => {
		for (let column = 0; column < paths.length; column++) {
			if (!steps[column + 1]) continue;
			let from = row;
			while (from > 0 && !rows[from].steps[column]) from--;
			paths[column].push([from, row]);
		}
	});

	// У VPR возможны также переходы между двумя соседними цепочками.
	switch (rows.at(-1).layout) {
		case "viper_inner_04":
			paths[0].push([0, 2], [2, 0]);
			break;
		case "viper_inner_05":
			for (const edges of paths) edges.push([0, 1], [1, 0]);
			break;
	}
	return paths;
}

function comboGraph(rows, stepLink) {
	const grid = comboElement("div", "combo-graph");
	const {branches} = rows[0];
	let paths;
	if (branches) {
		// Обе версии первого удара и последний удар общие для двух веток.
		const {start, end} = rows[0];
		grid.classList.add("combo-dragoon");
		branches.forEach((branch, index) => {
			grid.append(stepLink(start[index]), ...branch.steps.map(stepLink));
			if (!index) grid.append(stepLink(end[0]));
		});
		const parallel = [[0, 0], [1, 1]];
		paths = [[[.5, 0], [.5, 1]], parallel, parallel, [[0, .5], [1, .5]]];
	} else {
		for (const {steps} of rows) {
			for (let i = 0; i < 3; i++) grid.append(steps[i] ? stepLink(steps[i]) : comboElement("span"));
		}
		paths = comboPaths(rows);
	}

	const columns = paths.length + 1;
	const height = (branches || rows).length * 100;
	grid.style.setProperty("--column", 100 / columns + "%");
	paths.forEach((edges, column) => {
		if (!edges.length) return;
		const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
		svg.setAttribute("aria-hidden", "true");
		svg.setAttribute("preserveAspectRatio", "none");
		svg.setAttribute("viewBox", "0 0 100 " + height);
		svg.style.setProperty("--offset", (column + .5) * 100 / columns + "%");
		for (const [from, to] of edges) {
			const path = document.createElementNS(svg.namespaceURI, "path");
			const start = from * 100, end = to * 100;
			path.setAttribute("d", `M0 ${start} C58 ${start} 42 ${end} 100 ${end}`);
			path.setAttribute("vector-effect", "non-scaling-stroke");
			svg.append(path);
		}
		grid.append(svg);
	});
	return grid;
}

function danceCombo(rows, stepLink) {
	const diagram = comboElement("div", "dance-paths");
	const effects = comboElement("div", "combo-effects");
	for (const {sequences, chances, effect} of rows) {
		const group = comboElement("div", chances ? "dance-chances" : "dance-pair");
		if (chances) {
			// Каждый процент относится к двум умениям одной колонки.
			chances.forEach((value, column) => {
				const branch = comboElement("div", "dance-branch");
				branch.append(comboElement("span", "chance", value));
				for (const pair of sequences) branch.append(stepLink(pair[column]));
				group.append(branch);
			});
		} else {
			group.append(...sequences[0].map(stepLink));
		}
		diagram.append(group);
		effects.append(comboEffect(effect));
	}
	return [diagram, effects];
}

function renderComboCards(combos, registry, skillLink) {
	const detail = comboElement("div", "job_combo_detail");
	const stepLink = step => comboCardLink(step, registry, skillLink);

	function chain(steps, followUps) {
		const sequence = comboElement("ol", "combo-steps");
		steps.forEach((step, index) => {
			const item = comboElement("li");
			item.append(stepLink(step));
			if (followUps?.[index]) item.append(stepLink(followUps[index]));
			sequence.append(item);
		});
		return sequence;
	}

	// Все строки раздела используют одни и те же позиции иконок.
	const diagram = combos.some(combo => combo.branches || combo.layout === "viper" ||
		combo.layout === "reaper_01" || combo.steps?.[0] === null);
	for (let i = 0; i < combos.length; i++) {
		const combo = combos[i];
		const row = comboElement("div", "job_combo_root");
		if (combo.layout === "root_dancer") {
			row.append(...danceCombo(combo.rows, stepLink));
		} else if (combo.layout === "root_gunbreaker") {
			row.append(chain(combo.rows[0].steps, combo.rows.at(-1).steps), comboEffect(combo.effect));
		} else if (diagram) {
			const group = [combo];
			while (combos[i + 1]?.steps?.[0] === null) group.push(combos[++i]);
			const effects = comboElement("div", "combo-effects");
			for (const part of combo.branches || group) effects.append(comboEffect(part.effect));
			row.append(comboGraph(combo.rows || group, stepLink), effects);
		} else {
			row.append(chain(combo.steps), comboEffect(combo.effect));
		}
		detail.append(row);
	}
	return detail;
}
