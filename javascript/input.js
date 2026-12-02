// Tracks which directions are held, so movement is smooth and frame-rate independent.
// Keyboard: event.code is the physical key, so ZQSD on AZERTY and WASD on QWERTY are the same keys.
// Touch: the on-screen pad, held with pointer events (finger, pen or mouse).

const KEY_TO_DIRECTION = {
	KeyW: "up",
	KeyS: "down",
	KeyA: "left",
	KeyD: "right",
	ArrowUp: "up",
	ArrowDown: "down",
	ArrowLeft: "left",
	ArrowRight: "right",
};

const DIRECTIONS = new Set(["up", "down", "left", "right"]);

// Kept apart so releasing a key never cancels a finger still on the pad, and vice versa.
const heldKeys = new Set();
const heldPads = new Map(); // pointerId -> direction
let listening = false;

const padButtons = document.querySelectorAll("#touch-pad [data-direction]");

function onKeyDown(event) {
	const direction = KEY_TO_DIRECTION[event.code];
	if (!direction) return;
	event.preventDefault(); // arrows would otherwise scroll the page
	heldKeys.add(direction);
}

function onKeyUp(event) {
	const direction = KEY_TO_DIRECTION[event.code];
	if (direction) heldKeys.delete(direction);
}

function onPadDown(event) {
	const direction = event.currentTarget.dataset.direction;
	if (!DIRECTIONS.has(direction)) return;
	event.preventDefault(); // no focus ring, no text selection, no double-tap zoom
	// Capture, so lifting the finger outside the button still releases it.
	try {
		event.currentTarget.setPointerCapture(event.pointerId);
	} catch {
		// The pointer is already gone: pointerup will still clear it.
	}
	heldPads.set(event.pointerId, direction);
	event.currentTarget.classList.add("is-pressed");
}

function onPadUp(event) {
	heldPads.delete(event.pointerId);
	event.currentTarget.classList.remove("is-pressed");
}

// Long press opens a menu on mobile; on iOS it also starts text selection with a magnifier.
// Pointer events cannot stop those: only cancelling the touch events themselves does.
const preventMenu = (event) => event.preventDefault();
const preventTouch = (event) => {
	if (event.cancelable) event.preventDefault();
};
const TOUCH_EVENTS = ["touchstart", "touchmove", "touchend"];

export function releaseAll() {
	heldKeys.clear();
	heldPads.clear();
	padButtons.forEach((btn) => btn.classList.remove("is-pressed"));
}

export function startListening() {
	if (listening) return;
	listening = true;
	window.addEventListener("keydown", onKeyDown);
	window.addEventListener("keyup", onKeyUp);
	window.addEventListener("blur", releaseAll); // no stuck keys after alt-tab
	padButtons.forEach((btn) => {
		btn.addEventListener("pointerdown", onPadDown);
		btn.addEventListener("pointerup", onPadUp);
		btn.addEventListener("pointercancel", onPadUp);
		btn.addEventListener("lostpointercapture", onPadUp);
		btn.addEventListener("contextmenu", preventMenu);
		TOUCH_EVENTS.forEach((type) =>
			btn.addEventListener(type, preventTouch, { passive: false })
		);
	});
}

export function stopListening() {
	listening = false;
	releaseAll();
	window.removeEventListener("keydown", onKeyDown);
	window.removeEventListener("keyup", onKeyUp);
	window.removeEventListener("blur", releaseAll);
	padButtons.forEach((btn) => {
		btn.removeEventListener("pointerdown", onPadDown);
		btn.removeEventListener("pointerup", onPadUp);
		btn.removeEventListener("pointercancel", onPadUp);
		btn.removeEventListener("lostpointercapture", onPadUp);
		btn.removeEventListener("contextmenu", preventMenu);
		TOUCH_EVENTS.forEach((type) => btn.removeEventListener(type, preventTouch));
		btn.disabled = true;
	});
}

// Returns a unit-length vector of the held directions.
export function getDirection() {
	const held = new Set([...heldKeys, ...heldPads.values()]);
	const x = (held.has("right") ? 1 : 0) - (held.has("left") ? 1 : 0);
	const y = (held.has("down") ? 1 : 0) - (held.has("up") ? 1 : 0);
	if (x && y) return { x: x * Math.SQRT1_2, y: y * Math.SQRT1_2 };
	return { x, y };
}
