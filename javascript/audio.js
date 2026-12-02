const audio = document.getElementById("audio");

// Very low by default, as in the original. The player can still raise it with the controls.
audio.volume = 0.005;

// Browsers may refuse to play without a user gesture: that is not an error worth surfacing.
const play = () => audio.play().catch(() => {});

export const startMusic = play;

export function stopMusic() {
	audio.pause();
}

// Pause the game -> pause the music, but only restart it if it was playing before:
// the player may have muted it with the controls.
let resumeAfterPause = false;

export function pauseMusic() {
	resumeAfterPause = !audio.paused;
	audio.pause();
}

export function resumeMusic() {
	if (resumeAfterPause) play();
	resumeAfterPause = false;
}

export function playOnce(src) {
	audio.pause();
	audio.loop = false;
	audio.replaceChildren(); // drop the theme <source> elements
	audio.src = src;
	audio.currentTime = 0;
	play();
}
