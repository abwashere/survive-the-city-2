import { ASSETS, DEFAULT_LEVEL, LEVELS } from "./config.js";
import { loadImage, sanitizeName } from "./utils.js";
import * as ui from "./ui.js";
import { startMusic } from "./audio.js";
import { Game } from "./game.js";

const nameInput = document.getElementById("landing-player-name");
const levelButtons = document.querySelectorAll("#landing-levels [data-level]");
const startButton = document.getElementById("landing-button-ok");
const resetButton = document.getElementById("reset-button");
const startError = document.getElementById("start-error");

let selectedLevel = DEFAULT_LEVEL;
let starting = false;

function selectLevel(key) {
	if (!Object.hasOwn(LEVELS, key)) return;
	selectedLevel = key;
	levelButtons.forEach((btn) =>
		btn.setAttribute("aria-pressed", String(btn.dataset.level === key))
	);
	ui.setLevel(LEVELS[key].label);
}

function updateName() {
	ui.setPlayerNames(sanitizeName(nameInput.value));
}

async function loadSprites() {
	const entries = Object.entries({
		player: ASSETS.playerAvatar,
		exLover: ASSETS.exLoverAvatar,
		motherInLaw: ASSETS.motherInLawAvatar,
		university: ASSETS.university,
		office: ASSETS.office,
		home: ASSETS.home,
	});
	const images = await Promise.all(entries.map(([, src]) => loadImage(src)));
	return Object.fromEntries(entries.map(([key], i) => [key, images[i]]));
}

async function startGame() {
	if (starting) return; // ignore double clicks
	starting = true;
	startButton.disabled = true;
	startError.hidden = true;

	const name = sanitizeName(nameInput.value);
	ui.setPlayerNames(name);
	startMusic(); // inside the click handler, so the browser allows it

	let images;
	try {
		images = await loadSprites();
	} catch (err) {
		console.error(err);
		startError.hidden = false;
		startButton.disabled = false;
		starting = false;
		return;
	}

	document.body.classList.remove("cleaned");
	document.getElementById("landing-page-instructions").hidden = true;
	document.getElementById("header-main").hidden = false;
	document.getElementById("wrap-main").hidden = false;
	nameInput.blur();

	const game = new Game({
		canvas: document.getElementById("canvas"),
		name,
		levelKey: selectedLevel,
		images,
	});
	game.start();
}

nameInput.addEventListener("input", updateName);
levelButtons.forEach((btn) =>
	btn.addEventListener("click", () => selectLevel(btn.dataset.level))
);
startButton.addEventListener("click", startGame);
resetButton.addEventListener("click", () => window.location.reload());

selectLevel(DEFAULT_LEVEL);
