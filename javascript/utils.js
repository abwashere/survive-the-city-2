import { PLAYER_NAME } from "./config.js";

export const randomInt = (max) => Math.floor(Math.random() * max);

export const randomBetween = (min, max) => min + Math.random() * (max - min);

export const pick = (list) => list[randomInt(list.length)];

export const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

// Centre-to-centre test on both axes, for two sprites of the same size.
export const isClose = (a, b, distance) =>
	Math.abs(a.x - b.x) <= distance && Math.abs(a.y - b.y) <= distance;

export const distanceBetween = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Keeps only safe characters and caps the length, whatever the input field allowed.
export function sanitizeName(raw) {
	const cleaned = String(raw ?? "")
		.normalize("NFC")
		.replace(PLAYER_NAME.allowed, "")
		.replace(/\s+/g, " ")
		.trim()
		.slice(0, PLAYER_NAME.maxLength)
		.trim();
	return cleaned || PLAYER_NAME.fallback;
}

export function loadImage(src) {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.onload = () => resolve(img);
		img.onerror = () => reject(new Error(`Image failed to load: ${src}`));
		img.src = src;
	});
}
