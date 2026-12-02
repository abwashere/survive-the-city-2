// All DOM writes go through here. Text is always set with textContent, never innerHTML,
// so nothing typed by the player (or anything else) can ever be parsed as HTML.

import { ASSETS, LOW_TIME_WARNING } from "./config.js";

const $ = (id) => document.getElementById(id);

const els = {
	playerAnswers: $("player-answers"),
	botSpeech: $("bot-speech"),
	botName: $("bot-name"),
	playerPicture: $("picture-player"),
	botPicture: $("picture-bot"),
	gif: $("gif-reaction"),
	time: $("time"),
	timeBox: $("time").closest(".hud-item"),
	stress: $("stress"),
	meter: $("stress-meter"),
	level: $("level-display"),
	canvas: $("canvas"),
	endPopup: $("end-game-popup"),
	pauseOverlay: $("pause-overlay"),
	pauseButton: $("pause-button"),
	questSteps: document.querySelectorAll("#quest [data-place]"),
};

/* ---------- DIALOGS ---------- */

// Pending "second line" timers, cancelled whenever a new conversation starts or the game ends.
const pendingTimers = new Set();

function later(fn, delay) {
	const id = setTimeout(() => {
		pendingTimers.delete(id);
		fn();
	}, delay);
	pendingTimers.add(id);
}

export function cancelPendingTalks() {
	pendingTimers.forEach(clearTimeout);
	pendingTimers.clear();
}

function bubble(text) {
	const p = document.createElement("p");
	p.className = "talks";
	p.textContent = text;
	return p;
}

function say(box, first, second, delay) {
	box.replaceChildren(bubble(first));
	if (second) later(() => box.append(bubble(second)), delay);
}

export const playerSays = (first, second, delay = 3000) =>
	say(els.playerAnswers, first, second, delay);

export function botSays(name, first, second, delay = 1500) {
	els.botName.textContent = name;
	say(els.botSpeech, first, second, delay);
}

export function setPlayerNames(name) {
	document.querySelectorAll(".player-name").forEach((el) => {
		el.textContent = name;
	});
}

export const showGif = (src) => {
	els.gif.src = src;
};

export const setBotPicture = (src) => {
	els.botPicture.src = src;
};

// Thresholds are shares of the level's stress limit (10 %, 40 %, 80 %, as in version 1).
export function setPlayerMood({ stress, maxStress }) {
	const { normal, mad, stressed, escaping } = ASSETS.playerMoods;
	const ratio = stress / maxStress;
	let src = escaping;
	if (ratio <= 0.1) src = normal;
	else if (ratio <= 0.4) src = mad;
	else if (ratio <= 0.8) src = stressed;
	els.playerPicture.src = src;
}

/* ---------- HUD ---------- */

const METER_BLOCKS = 10;
const meterBlocks = Array.from({ length: METER_BLOCKS }, () =>
	document.createElement("i")
);
els.meter.replaceChildren(...meterBlocks);

export function setLevel({ label, maxStress }) {
	els.level.textContent = label;
	els.meter.setAttribute("aria-valuemax", String(maxStress));
}

export function updateStats(secondsLeft, { stress, maxStress }) {
	const seconds = Math.max(0, Math.ceil(secondsLeft));
	els.time.textContent = String(seconds);
	els.timeBox.classList.toggle("low", seconds < LOW_TIME_WARNING);

	// Any stress lights at least one block; the last third of the gauge turns red.
	const lit = stress > 0 ? Math.max(1, Math.round((stress / maxStress) * METER_BLOCKS)) : 0;
	meterBlocks.forEach((block, i) => {
		block.classList.toggle("on", i < lit);
		block.classList.toggle("hot", i < lit && lit > METER_BLOCKS * 0.7);
	});
	els.meter.setAttribute("aria-valuenow", String(stress));
	els.stress.textContent =
		stress >= maxStress ? "I CAN'T !" : `${stress} / ${maxStress}`;
}

// Marks steps before `completed` as done and the next one as the current goal.
// `justDone` replays the "pop" animation on the step that was just completed.
export function setQuest(completed, justDone = false) {
	els.questSteps.forEach((step, i) => {
		step.classList.toggle("done", i < completed);
		step.classList.toggle("next", i === completed);
		step.classList.remove("just-done");
	});
	if (justDone && completed > 0) {
		const step = els.questSteps[completed - 1];
		void step.offsetWidth; // restart the CSS animation
		step.classList.add("just-done");
	}
}

/* ---------- PAUSE & END ---------- */

export function setPaused(paused) {
	els.pauseOverlay.hidden = !paused;
	els.pauseButton.textContent = paused ? "RESUME" : "PAUSE";
	els.pauseButton.setAttribute("aria-pressed", String(paused));
}

export function showEndScreen(lines, gif) {
	cancelPendingTalks();
	setPaused(false);
	els.pauseButton.disabled = true;
	els.canvas.hidden = true;
	els.endPopup.replaceChildren(
		...lines.flatMap((line, i) =>
			i === 0 ? [line] : [document.createElement("br"), line]
		)
	);
	els.endPopup.hidden = false;
	els.botSpeech.replaceChildren();
	els.playerAnswers.replaceChildren();
	els.playerPicture.src = ASSETS.playerMoods.normal;
	showGif(gif);
}
