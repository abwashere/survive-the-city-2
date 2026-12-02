// Every tunable value of the game lives here, frozen so nothing can mutate it at runtime.

export const CANVAS = Object.freeze({ width: 780, height: 415 });

// Size (px) at which every sprite is drawn on the canvas.
export const SPRITE_SIZE = 70;

// Two sprites "touch" when their centres are closer than this on both axes.
export const HIT_DISTANCE = 30;
export const PLACE_REACH = 35;

export const LOW_TIME_WARNING = 15; // seconds
export const INVULNERABILITY_MS = 1300;

// Player speed in px per second (the original moved 7px per key repeat, ~30 repeats/s).
export const PLAYER_SPEED = 210;

// The original moved bots N px per frame at 60 fps: speeds below are N * 60 px/s.
// duration: seconds to finish the day. maxStress: stress that triggers the breakdown.
// (Version 1 gave 90 s and 100 stress at every level, which made it too hard.)
export const LEVELS = Object.freeze({
	chill: Object.freeze({
		label: "CHILL",
		duration: 150,
		maxStress: 200,
		exLovers: { amount: 2, speed: 120 },
		mothersInLaw: { amount: 1, speed: 300 },
	}),
	challenging: Object.freeze({
		label: "CHALLENGING",
		duration: 120,
		maxStress: 160,
		exLovers: { amount: 3, speed: 180 },
		mothersInLaw: { amount: 1, speed: 360 },
	}),
	hard: Object.freeze({
		label: "HAAAARD",
		duration: 100,
		maxStress: 130,
		exLovers: { amount: 4, speed: 180 },
		mothersInLaw: { amount: 2, speed: 360 },
	}),
});

export const DEFAULT_LEVEL = "chill";

export const PLAYER_NAME = Object.freeze({
	maxLength: 15,
	fallback: "JANE DOE",
	// Letters (any language), digits, spaces, dots, apostrophes and hyphens only.
	allowed: /[^\p{L}\p{N} .'-]/gu,
});

const IMG = "./images";
const GIF = `${IMG}/reactions-gif`;

export const ASSETS = Object.freeze({
	playerAvatar: `${IMG}/animated-avatar.gif`,
	exLoverAvatar: `${IMG}/bots-pictures/avatar-ex.svg`,
	motherInLawAvatar: `${IMG}/bots-pictures/avatar-mil-madea.png`,
	unknownBot: `${IMG}/bots-pictures/unknown.svg`,
	university: `${IMG}/places/university.png`,
	office: `${IMG}/places/office2.png`,
	home: `${IMG}/places/home3.png`,
	playerMoods: Object.freeze({
		normal: `${IMG}/pic-tiffany-normal-100.png`,
		mad: `${IMG}/pic-tiffany-mad-100.jpg`,
		stressed: `${IMG}/pic-tiffany-stresses-100.jpg`,
		escaping: `${IMG}/pic-tiffany-escaping-100x150.jpg`,
	}),
	exLoverPictures: Object.freeze([
		`${IMG}/bots-pictures/pic-bot-ex-drake-100.jpg`,
		`${IMG}/bots-pictures/pic-bot-ex-laverne-100.jpg`,
		`${IMG}/bots-pictures/pic-bot-ex-laurence-100.jpg`,
		`${IMG}/bots-pictures/pic-bot-ex-meghan-100.jpg`,
	]),
	motherInLawPictures: Object.freeze([
		`${IMG}/bots-pictures/pic-bot-madea-1-100.jpg`,
		`${IMG}/bots-pictures/pic-bot-madea-2-100.jpg`,
		`${IMG}/bots-pictures/pic-bot-madea-3-100.jpg`,
	]),
	gifs: Object.freeze({
		start: `${GIF}/gif-you-got-this.gif`,
		graduated: `${GIF}/gif-graduated.gif`,
		job: `${GIF}/gif-get-it-girl.gif`,
		shady: Object.freeze([
			`${GIF}/gif-nailed-it-shady-sip.gif`,
			`${GIF}/gif-go-away.gif`,
			`${GIF}/gif-smh-insecure.gif`,
			`${GIF}/gif-nailed-it-laugh.gif`,
		]),
		win: Object.freeze([
			`${GIF}/tiffany-dance-wine-home.gif`,
			`${GIF}/tiffany-made-it.gif`,
			`${GIF}/gif-proud.gif`,
			`${GIF}/gif-nailed-it-done.gif`,
		]),
		timeOut: Object.freeze([`${GIF}/gif-get-out.gif`, `${GIF}/gif-fired.gif`]),
		breakdown: Object.freeze([
			`${GIF}/gif-nailed-it-haaaa.gif`,
			`${GIF}/gif-nailed-it-crazy.gif`,
		]),
	}),
	failSound: "./audio/fail-sound-effect.mp3",
});
