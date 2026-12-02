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

// A reached place stays on the map, faded, with a green check badge on its corner.
export function drawPlace(ctx, place) {
	if (!place.done) {
		drawSprite(ctx, place.img, place.x, place.y);
		return;
	}

	ctx.save();
	ctx.globalAlpha = 0.45;
	drawSprite(ctx, place.img, place.x, place.y);
	ctx.restore();

	const r = 15;
	const cx = place.x + SPRITE_SIZE - r;
	const cy = place.y + r;
	ctx.save();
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
		botSays(this.greeting(player), pick(this.talks));
		player.answerTo(this);
	}

	draw(ctx) {
		drawSprite(ctx, this.img, this.x, this.y);
	}
}

export class ExLover extends Bot {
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
