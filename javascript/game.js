import {
	ASSETS,
	CANVAS,
	HIT_DISTANCE,
	INVULNERABILITY_MS,
	LEVELS,
	LOW_TIME_WARNING,
	PLACE_REACH,
	SPRITE_SIZE,
} from "./config.js";
import { isClose, pick } from "./utils.js";
import {
	Player,
	ExLover,
	MotherInLaw,
	spawnBots,
	createPlaces,
	drawPlace,
	drawEffect,
	EFFECT_DURATION,
} from "./entities.js";
import * as ui from "./ui.js";
import * as input from "./input.js";
import { playOnce, stopMusic, pauseMusic, resumeMusic } from "./audio.js";

// Longest step simulated in one frame. When the tab is hidden the browser stops
// requestAnimationFrame, so the clock is frozen instead of running out in the background.
const MAX_FRAME_SECONDS = 0.1;

const STEPS = [
	{
		place: "university",
		gif: ASSETS.gifs.graduated,
		line: "I'm going to college ! Told ya !",
		cheer: "UNI CLEAR!",
	},
	{
		place: "office",
		gif: ASSETS.gifs.job,
		line: "This job sucks ...",
		cheer: "JOB CLEAR!",
	},
	{ place: "home", gif: null, line: "FINALLY HOME !", cheer: "HOME!" },
];

export class Game {
	constructor({ canvas, name, levelKey, images }) {
		this.ctx = canvas.getContext("2d");
		canvas.width = CANVAS.width;
		canvas.height = CANVAS.height;

		const level = LEVELS[levelKey] ?? LEVELS.chill;
		this.player = new Player(name, images.player, level.maxStress);
		this.places = createPlaces(images);
		this.bots = [
			...spawnBots(ExLover, level.exLovers, images.exLover),
			...spawnBots(MotherInLaw, level.mothersInLaw, images.motherInLaw),
		];

		this.timeLeft = level.duration;
		this.elapsed = 0;
		this.effects = [];
		// ready -> playing <-> paused -> celebrating (home reached) -> won | lost
		this.status = "ready";
		this.frameId = 0;
		this.lastTimestamp = null;
		this.warnedLowTime = false;
		this.winAt = null;
		this.tick = this.tick.bind(this);
	}

	get isRunning() {
		return this.status === "playing" || this.status === "celebrating";
	}

	start() {
		if (this.status !== "ready") return;
		this.status = "playing";
		input.startListening();
		ui.setQuest(0);
		ui.updateStats(this.timeLeft, this.player);
		this.render();
		this.frameId = requestAnimationFrame(this.tick);
	}

	/* ---------- PAUSE ---------- */

	pause() {
		if (this.status !== "playing") return;
		this.status = "paused";
		cancelAnimationFrame(this.frameId);
		input.releaseAll();
		pauseMusic();
		ui.setPaused(true);
	}

	resume() {
		if (this.status !== "paused") return;
		this.status = "playing";
		this.lastTimestamp = null; // the paused time must not count as one long frame
		resumeMusic();
		ui.setPaused(false);
		this.frameId = requestAnimationFrame(this.tick);
	}

	togglePause() {
		if (this.status === "paused") this.resume();
		else this.pause();
	}

	/* ---------- LOOP ---------- */

	tick(timestamp) {
		if (!this.isRunning) return;
		const dt =
			this.lastTimestamp === null
				? 0
				: Math.min((timestamp - this.lastTimestamp) / 1000, MAX_FRAME_SECONDS);
		this.lastTimestamp = timestamp;

		this.update(dt);
		if (!this.isRunning) return; // the game ended during this update
		this.render();
		this.frameId = requestAnimationFrame(this.tick);
	}

	update(dt) {
		this.elapsed += dt;
		this.effects = this.effects.filter(
			(effect) => this.elapsed - effect.start < EFFECT_DURATION
		);

		// Home reached: everything freezes while the last celebration plays, then the win screen.
		if (this.status === "celebrating") {
			if (this.elapsed >= this.winAt) this.win();
			return;
		}

		this.timeLeft -= dt;
		this.player.move(input.getDirection(), dt);
		this.bots.forEach((bot) => bot.update(dt));

		this.checkEncounters();
		this.checkProgress();
		if (this.status !== "playing") return;

		if (this.player.stress >= this.player.maxStress) return this.lose("stress");
		if (this.timeLeft <= 0) return this.lose("time");
		if (this.timeLeft < LOW_TIME_WARNING && !this.warnedLowTime) {
			this.warnedLowTime = true;
			ui.playerSays("Oh sh*t !");
		}

		ui.updateStats(this.timeLeft, this.player);
	}

	checkEncounters() {
		const player = this.player;
		if (this.elapsed * 1000 < player.invulnerableUntil) return;

		const bot = this.bots.find((b) => isClose(player, b, HIT_DISTANCE));
		if (!bot) return;

		// Short invulnerability, otherwise one contact would count on every frame.
		player.invulnerableUntil = this.elapsed * 1000 + INVULNERABILITY_MS;
		player.addStress(bot.stress);
		this.timeLeft -= bot.timeCost;

		ui.setPlayerMood(player);
		ui.showGif(pick(ASSETS.gifs.shady));
		bot.meet(player);
		if (player.stress >= player.maxStress) ui.playerSays("I CAN'T !");
	}

	checkProgress() {
		const step = STEPS[this.player.accomplishment];
		const place = step && this.places[step.place];
		if (!place || !isClose(this.player, place, PLACE_REACH)) return;

		this.player.accomplishment += 1;
		place.done = true;
		place.doneAt = this.elapsed;
		this.effects.push({
			x: place.x + SPRITE_SIZE / 2,
			y: place.y + SPRITE_SIZE / 2,
			start: this.elapsed,
			label: step.cheer,
		});

		ui.setQuest(this.player.accomplishment, true);
		ui.playerSays(step.line);
		if (step.gif) ui.showGif(step.gif);

		if (this.player.accomplishment === STEPS.length) {
			this.status = "celebrating";
			this.winAt = this.elapsed + EFFECT_DURATION;
			input.releaseAll();
			ui.updateStats(this.timeLeft, this.player);
		}
	}

	render() {
		const { ctx } = this;
		ctx.clearRect(0, 0, CANVAS.width, CANVAS.height);
		Object.values(this.places).forEach((place) =>
			drawPlace(ctx, place, this.elapsed)
		);
		this.bots.forEach((bot) => bot.draw(ctx));
		this.player.draw(ctx);
		this.effects.forEach((effect) =>
			drawEffect(ctx, effect, this.elapsed - effect.start)
		);
	}

	/* ---------- END ---------- */

	end(status) {
		this.status = status;
		cancelAnimationFrame(this.frameId);
		input.stopListening();
		ui.updateStats(this.timeLeft, this.player);
	}

	win() {
		this.end("won");
		stopMusic();
		ui.showEndScreen(["NAILED IT !!!!!!"], pick(ASSETS.gifs.win));
	}

	lose(reason) {
		this.end("lost");
		playOnce(ASSETS.failSound);
		if (reason === "stress") {
			ui.showEndScreen(
				["GAME OVER", "YOU HAD A NERVOUS BREAKDOWN !"],
				pick(ASSETS.gifs.breakdown)
			);
		} else {
			ui.showEndScreen(
				["GAME OVER", "YOU NEED TO IMPROVE TIME MANAGEMENT !"],
				pick(ASSETS.gifs.timeOut)
			);
		}
	}
}
