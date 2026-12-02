import {
	CANVAS,
	SPRITE_SIZE,
	PLAYER_SPEED,
	ASSETS,
} from "./config.js";
import { clamp, pick, randomBetween, distanceBetween } from "./utils.js";
import { botSays, playerSays, setBotPicture } from "./ui.js";

const MAX_X = CANVAS.width - SPRITE_SIZE;
const MAX_Y = CANVAS.height - SPRITE_SIZE;

// Draws an image inside the sprite box without stretching it.
export function drawSprite(ctx, img, x, y) {
	const ratio = Math.min(SPRITE_SIZE / img.width, SPRITE_SIZE / img.height);
	const w = img.width * ratio;
	const h = img.height * ratio;
	ctx.drawImage(img, x + (SPRITE_SIZE - w) / 2, y + (SPRITE_SIZE - h) / 2, w, h);
}

/* ---------- OBJECTIVE ANIMATIONS ---------- */

export const EFFECT_DURATION = 1.2; // seconds
const BADGE_POP = 0.45; // seconds for the check badge to pop in
const NEON_PINK = "#ff3df0";
const NEON_CYAN = "#00e5ff";
const NEON_YELLOW = "#ffe600";

const easeOut = (t) => 1 - (1 - t) ** 3;
// Overshoots past 1 then settles: the "pop".
const easeOutBack = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

// A reached place stays on the map, faded, with a green check badge that pops in.
export function drawPlace(ctx, place, now = Infinity) {
	if (!place.done) {
		drawSprite(ctx, place.img, place.x, place.y);
		return;
	}

	const age = Math.max(0, now - (place.doneAt ?? -Infinity));
	const t = Math.min(1, age / BADGE_POP);

	ctx.save();
	ctx.globalAlpha = 1 - 0.55 * easeOut(t);
	drawSprite(ctx, place.img, place.x, place.y);
	ctx.restore();

	const r = 15;
	const cx = place.x + SPRITE_SIZE - r;
	const cy = place.y + r;
	ctx.save();
	ctx.translate(cx, cy);
	ctx.scale(easeOutBack(t), easeOutBack(t));
	ctx.translate(-cx, -cy);
	ctx.beginPath();
	ctx.arc(cx, cy, r, 0, Math.PI * 2);
	ctx.fillStyle = "rgb(40, 170, 60)";
	ctx.fill();
	ctx.lineWidth = 3;
	ctx.strokeStyle = "white";
	ctx.stroke();

	ctx.beginPath();
	ctx.moveTo(cx - 7, cy);
	ctx.lineTo(cx - 2, cy + 6);
	ctx.lineTo(cx + 8, cy - 6);
	ctx.lineWidth = 4;
	ctx.lineCap = "round";
	ctx.lineJoin = "round";
	ctx.stroke();
	ctx.restore();
}

// Burst played where an objective was reached: two neon shock rings, pixel sparks
// flying out, and the step's name rising above the place.
export function drawEffect(ctx, { x, y, label }, age) {
	const t = Math.min(1, age / EFFECT_DURATION);
	const fade = 1 - t;

	ctx.save();
	ctx.globalAlpha = fade;

	[NEON_PINK, NEON_CYAN].forEach((color, i) => {
		const ringT = Math.max(0, Math.min(1, t * 1.4 - i * 0.15));
		ctx.beginPath();
		ctx.arc(x, y, 20 + easeOut(ringT) * 90, 0, Math.PI * 2);
		ctx.lineWidth = 6 * (1 - ringT) + 1;
		ctx.strokeStyle = color;
		ctx.shadowColor = color;
		ctx.shadowBlur = 16;
		ctx.stroke();
	});

	ctx.shadowBlur = 0;
	for (let i = 0; i < 12; i++) {
		const angle = (i / 12) * Math.PI * 2;
		const dist = 18 + easeOut(t) * 80;
		const size = 6 * fade + 2;
		ctx.fillStyle = i % 2 ? NEON_YELLOW : NEON_PINK;
		ctx.fillRect(
			x + Math.cos(angle) * dist - size / 2,
			y + Math.sin(angle) * dist - size / 2,
			size,
			size
		);
	}

	ctx.font = "16px 'Press Start 2P', monospace";
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	// Kept inside the board: above the place, or below it when the place is at the top.
	const half = ctx.measureText(label).width / 2 + 6;
	const textX = clamp(x, half, CANVAS.width - half);
	const rise = easeOut(t) * 36;
	const above = y - SPRITE_SIZE / 2 - 16 - rise;
	const textY = above > 14 ? above : y + SPRITE_SIZE / 2 + 16 + rise;
	ctx.lineWidth = 5;
	ctx.strokeStyle = "#000";
	ctx.strokeText(label, textX, textY);
	ctx.fillStyle = NEON_YELLOW;
	ctx.fillText(label, textX, textY);
	ctx.restore();
}

/* ---------- PLAYER ---------- */

export const PLAYER_START = Object.freeze({ x: 100, y: 90 });

export class Player {
	constructor(name, img, maxStress) {
		this.name = name;
		this.maxStress = maxStress;
		this.img = img;
		this.x = PLAYER_START.x;
		this.y = PLAYER_START.y;
		this.stress = 0;
		this.accomplishment = 0;
		this.invulnerableUntil = 0;
	}

	move(direction, dt) {
		this.x = clamp(this.x + direction.x * PLAYER_SPEED * dt, 0, MAX_X);
		this.y = clamp(this.y + direction.y * PLAYER_SPEED * dt, 0, MAX_Y);
	}

	addStress(amount) {
		this.stress = clamp(this.stress + amount, 0, this.maxStress);
	}

	answerTo(bot) {
		playerSays("Heeeeeey!", pick(bot.answers));
	}

	draw(ctx) {
		drawSprite(ctx, this.img, this.x, this.y);
	}
}

/* ---------- BOTS ---------- */

class Bot {
	constructor({ x, y, speed, img }) {
		this.x = x;
		this.y = y;
		this.vx = speed * (Math.random() < 0.5 ? -1 : 1);
		this.vy = speed * (Math.random() < 0.5 ? -1 : 1);
		this.img = img;
	}

	update(dt) {
		this.x += this.vx * dt;
		this.y += this.vy * dt;
		// Bounce off the edges, keeping the whole sprite inside the canvas.
		if (this.x <= 0 || this.x >= MAX_X) {
			this.x = clamp(this.x, 0, MAX_X);
			this.vx = -this.vx;
		}
		if (this.y <= 0 || this.y >= MAX_Y) {
			this.y = clamp(this.y, 0, MAX_Y);
			this.vy = -this.vy;
		}
	}

	meet(player) {
		setBotPicture(pick(this.pictures));
		botSays(this.displayName, this.greeting(player), pick(this.talks));
		player.answerTo(this);
	}

	draw(ctx) {
		drawSprite(ctx, this.img, this.x, this.y);
	}
}

export class ExLover extends Bot {
	displayName = "YOUR EX";
	stress = 10;
	timeCost = 20;
	pictures = ASSETS.exLoverPictures;
	talks = [
		"I think I made a mistake!",
		"I'm married. I have 2 kids and a dog now.",
		"I've changed you know...",
	];
	answers = [
		"I don't have time for that !",
		"Hmmm... I'm kind of in a rush...",
		"It was nice to see ya! Bye!",
		"Oh! That's my bus there ! Gotta go !",
		"I'm late, ok ?!!",
	];

	greeting() {
		return "Girl! It's been a long time...";
	}
}

export class MotherInLaw extends Bot {
	displayName = "MOTHER-IN-LAW";
	stress = 30;
	timeCost = 10;
	pictures = ASSETS.motherInLawPictures;
	talks = [
		"Aren't you at school ???",
		"When am I going to have grandchildren ?",
		"You look tired.",
		"Your hair is a mess!",
	];
	answers = [
		"I don't know what you're talking about ^^",
		"Oh! That's my bus there ! Gotta go !",
		"See you on Sunday ?",
	];

	greeting(player) {
		return `Hi ${player.name.toUpperCase()}!`;
	}
}

// Spawns bots far enough from the player so the game never starts with a hit.
export function spawnBots(BotType, { amount, speed }, img) {
	const safeDistance = SPRITE_SIZE * 3;
	return Array.from({ length: amount }, () => {
		let position;
		do {
			position = { x: randomBetween(0, MAX_X), y: randomBetween(0, MAX_Y) };
		} while (distanceBetween(position, PLAYER_START) < safeDistance);
		return new BotType({ ...position, speed, img });
	});
}

/* ---------- PLACES ---------- */

// University on the right, office on the left, home at the top, as in the original,
// but placed so that no two places (nor the player's start) overlap.
export function createPlaces(images) {
	const minGap = SPRITE_SIZE * 2;
	const randomLayout = () => ({
		university: { x: MAX_X - 10, y: randomBetween(0, MAX_Y) },
		office: { x: 30, y: randomBetween(0, MAX_Y) },
		home: { x: randomBetween(0, MAX_X), y: 20 },
	});
	const isValid = (layout) => {
		const points = [PLAYER_START, ...Object.values(layout)];
		return points.every((a, i) =>
			points.slice(i + 1).every((b) => distanceBetween(a, b) >= minGap)
		);
	};

	let layout = randomLayout();
	for (let tries = 0; tries < 200 && !isValid(layout); tries++) {
		layout = randomLayout();
	}

	return {
		university: { ...layout.university, img: images.university },
		office: { ...layout.office, img: images.office },
		home: { ...layout.home, img: images.home },
	};
}
