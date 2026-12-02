// Tracks which directions are held, so movement is smooth and frame-rate independent.
// event.code is the physical key: ZQSD on AZERTY and WASD on QWERTY are the same keys.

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

const held = new Set();
let listening = false;

function onKeyDown(event) {
	const direction = KEY_TO_DIRECTION[event.code];
	if (!direction) return;
	event.preventDefault(); // arrows would otherwise scroll the page
	held.add(direction);
}

function onKeyUp(event) {
	const direction = KEY_TO_DIRECTION[event.code];
	if (direction) held.delete(direction);
}

const releaseAll = () => held.clear();

export function startListening() {
	if (listening) return;
	listening = true;
	window.addEventListener("keydown", onKeyDown);
	window.addEventListener("keyup", onKeyUp);
	window.addEventListener("blur", releaseAll); // no stuck keys after alt-tab
}

export function stopListening() {
	listening = false;
	releaseAll();
	window.removeEventListener("keydown", onKeyDown);
	window.removeEventListener("keyup", onKeyUp);
	window.removeEventListener("blur", releaseAll);
}

// Returns a unit-ish vector of the held directions.
export function getDirection() {
	const x = (held.has("right") ? 1 : 0) - (held.has("left") ? 1 : 0);
	const y = (held.has("down") ? 1 : 0) - (held.has("up") ? 1 : 0);
	if (x && y) return { x: x * Math.SQRT1_2, y: y * Math.SQRT1_2 };
	return { x, y };
}
