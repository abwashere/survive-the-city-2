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
	ui.setLevel(LEVELS[key]);
}

// Arcade menu: ↑ / ↓ move the ▶ cursor between levels.
function onMenuKey(event) {
	if (event.code !== "ArrowUp" && event.code !== "ArrowDown") return;
	event.preventDefault();
	const buttons = [...levelButtons];
	const current = buttons.findIndex((btn) => btn.dataset.level === selectedLevel);
	const step = event.code === "ArrowDown" ? 1 : -1;
	const next = buttons[(current + step + buttons.length) % buttons.length];
	selectLevel(next.dataset.level);
	next.focus();
}

/* ---------- REMEMBERED NAME ---------- */
// Kept in this browser only (localStorage), so RESET or a new visit does not ask again.
// Storage can be unavailable (private browsing, blocked site data): the game then just
// works without remembering. The stored value is filtered again when read back, and only
// ever written into the field's value or textContent, never parsed as HTML.

const NAME_KEY = "survive-the-city-2:player-name";

function loadSavedName() {
	try {
		return localStorage.getItem(NAME_KEY) ?? "";
	} catch {
		return "";
	}
}

function saveName(raw) {
	try {
		if (raw.trim()) localStorage.setItem(NAME_KEY, sanitizeName(raw));
		else localStorage.removeItem(NAME_KEY); // field emptied: forget the name
	} catch {
		// Not saved: the player types it again next time.
	}
}

function updateName() {
	ui.setPlayerNames(sanitizeName(nameInput.value));
	saveName(nameInput.value);
}

function restoreName() {
	const saved = loadSavedName();
	if (!saved) return;
	nameInput.value = sanitizeName(saved);
	ui.setPlayerNames(nameInput.value);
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
	saveName(nameInput.value);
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
	enablePause(game);
}

/* ---------- PAUSE: button, P or Escape, and automatically when the page is hidden ---------- */

function enablePause(game) {
	const pauseButton = document.getElementById("pause-button");
	pauseButton.addEventListener("click", () => game.togglePause());

	window.addEventListener("keydown", (event) => {
		if (event.repeat) return;
		if (event.code === "KeyP" || event.code === "Escape") {
			event.preventDefault();
			game.togglePause();
		}
	});

	// Switching app or tab on a phone pauses the game instead of resuming mid-action later.
	document.addEventListener("visibilitychange", () => {
		if (document.hidden) game.pause();
	});
}

nameInput.addEventListener("input", updateName);
levelButtons.forEach((btn) =>
	btn.addEventListener("click", () => selectLevel(btn.dataset.level))
);
document.getElementById("landing-levels").addEventListener("keydown", onMenuKey);
startButton.addEventListener("click", startGame);
resetButton.addEventListener("click", () => window.location.reload());

selectLevel(DEFAULT_LEVEL);
restoreName();
