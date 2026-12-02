// All DOM writes go through here. Text is always set with textContent, never innerHTML,
// so nothing typed by the player (or anything else) can ever be parsed as HTML.

import { ASSETS } from "./config.js";

const $ = (id) => document.getElementById(id);

const els = {
	playerAnswers: $("player-answers"),
	botSpeech: $("bot-speech"),
	playerPicture: $("picture-player"),
	botPicture: $("picture-bot"),
	gif: $("gif-reaction"),
	time: $("time"),
	stress: $("stress"),
	level: $("level-display"),
	canvas: $("canvas"),
	endPopup: $("end-game-popup"),
	botTalks: $("bot-talks"),
};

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

export const botSays = (first, second, delay = 1500) =>
	say(els.botSpeech, first, second, delay);

export function setPlayerNames(name) {
	document.querySelectorAll(".player-name").forEach((el) => {
		el.textContent = name;
	});
}

export const setLevel = (label) => {
	els.level.textContent = label;
};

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

export function updateStats(secondsLeft, { stress, maxStress }) {
	els.time.textContent = String(Math.max(0, Math.ceil(secondsLeft)));
	els.stress.textContent =
		stress >= maxStress ? "I CAN'T !" : `${stress} / ${maxStress}`;
}

export function showEndScreen(lines, gif) {
	cancelPendingTalks();
	els.canvas.hidden = true;
	els.endPopup.replaceChildren(
		...lines.flatMap((line, i) =>
			i === 0 ? [line] : [document.createElement("br"), line]
		)
	);
	els.endPopup.hidden = false;
	els.botTalks.hidden = true;
	els.playerAnswers.replaceChildren();
	els.playerPicture.src = ASSETS.playerMoods.normal;
	showGif(gif);
}
