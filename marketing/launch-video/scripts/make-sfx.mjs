/**
 * Synthesizes the trailer's sound effects from scratch (no samples, no
 * licensing), as 44.1 kHz mono 16-bit WAVs in public/sfx/.
 *
 *   node scripts/make-sfx.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SR = 44100;
const OUT = join(
	dirname(fileURLToPath(import.meta.url)),
	"..",
	"public",
	"sfx",
);

// Deterministic noise so every run produces identical files.
let seed = 0x2f5bd3;
const rnd = () => {
	seed = (seed * 1664525 + 1013904223) >>> 0;
	return seed / 0xffffffff;
};
const noise = () => rnd() * 2 - 1;

const buf = (sec) => new Float32Array(Math.round(sec * SR));
const env = (t, attack, decay) =>
	t < attack ? t / attack : Math.exp(-(t - attack) / decay);

/** Chamberlin state-variable filter; `fc` may change per sample. */
const svf = () => {
	let low = 0;
	let band = 0;
	return (x, fc, q = 0.5, mode = "band") => {
		const f = 2 * Math.sin((Math.PI * Math.min(fc, SR / 6)) / SR);
		low += f * band;
		const high = x - low - q * band;
		band += f * high;
		return mode === "low" ? low : mode === "high" ? high : band;
	};
};

const sweep = (t, dur, from, to) => from * (to / from) ** Math.min(1, t / dur);

const write = (name, data, gain = 0.9) => {
	let peak = 0;
	for (const v of data) peak = Math.max(peak, Math.abs(v));
	const k = peak > 0 ? gain / peak : 0;
	const out = Buffer.alloc(44 + data.length * 2);
	out.write("RIFF", 0);
	out.writeUInt32LE(36 + data.length * 2, 4);
	out.write("WAVEfmt ", 8);
	out.writeUInt32LE(16, 16);
	out.writeUInt16LE(1, 20);
	out.writeUInt16LE(1, 22);
	out.writeUInt32LE(SR, 24);
	out.writeUInt32LE(SR * 2, 28);
	out.writeUInt16LE(2, 32);
	out.writeUInt16LE(16, 34);
	out.write("data", 36);
	out.writeUInt32LE(data.length * 2, 40);
	// 3 ms fade out so nothing clicks at the end.
	const fade = Math.round(0.003 * SR);
	data.forEach((v, i) => {
		const tail = Math.min(1, (data.length - 1 - i) / fade);
		out.writeInt16LE(
			Math.round(Math.max(-1, Math.min(1, v * k * tail)) * 32767),
			44 + i * 2,
		);
	});
	writeFileSync(join(OUT, `${name}.wav`), out);
	console.log(`sfx/${name}.wav  ${(data.length / SR).toFixed(2)}s`);
};

mkdirSync(OUT, { recursive: true });

// Impact: pitched sub thump + noise crack, a bit of saturation.
{
	const d = buf(0.9);
	const lp = svf();
	let ph = 0;
	for (let i = 0; i < d.length; i++) {
		const t = i / SR;
		ph += (2 * Math.PI * sweep(t, 0.25, 120, 40)) / SR;
		const body = Math.sin(ph) * env(t, 0.002, 0.22);
		const crack = lp(noise(), 2500, 0.6, "low") * env(t, 0.001, 0.035);
		d[i] = Math.tanh(1.8 * (body + 0.9 * crack));
	}
	write("impact", d);
}

// Boom: bigger, longer impact with a filtered noise tail.
{
	const d = buf(1.8);
	const lp = svf();
	let ph = 0;
	for (let i = 0; i < d.length; i++) {
		const t = i / SR;
		ph += (2 * Math.PI * sweep(t, 0.5, 90, 30)) / SR;
		const body = Math.sin(ph) * env(t, 0.003, 0.45);
		const tail =
			lp(noise(), sweep(t, 1.2, 3000, 300), 0.7, "low") * env(t, 0.002, 0.35);
		const crack = noise() * env(t, 0.0005, 0.012);
		d[i] = Math.tanh(2.2 * (body + 0.55 * tail + 0.4 * crack));
	}
	write("boom", d);
}

// Whoosh: band-passed noise sweeping up then down.
{
	const d = buf(0.5);
	const bp = svf();
	for (let i = 0; i < d.length; i++) {
		const t = i / SR;
		const p = t / 0.5;
		const fc = 300 + 5200 * Math.sin(Math.PI * Math.min(1, p * 1.1)) ** 2;
		const a = Math.sin(Math.PI * Math.min(1, p)) ** 1.5;
		d[i] = bp(noise(), fc, 0.35) * a;
	}
	write("whoosh", d, 0.8);
}

// Swish: short, bright UI slide.
{
	const d = buf(0.22);
	const bp = svf();
	for (let i = 0; i < d.length; i++) {
		const t = i / SR;
		const p = t / 0.22;
		d[i] = bp(noise(), 1500 + 6000 * p, 0.4) * Math.sin(Math.PI * p) ** 2;
	}
	write("swish", d, 0.7);
}

// Click: the BACK YES tap.
{
	const d = buf(0.06);
	for (let i = 0; i < d.length; i++) {
		const t = i / SR;
		d[i] =
			(Math.sin(2 * Math.PI * 2100 * t) * 0.7 + noise() * 0.5) *
			env(t, 0.0005, 0.007);
	}
	write("click", d, 0.8);
}

// Tick: countdown woodblock.
{
	const d = buf(0.08);
	for (let i = 0; i < d.length; i++) {
		const t = i / SR;
		d[i] =
			(Math.sin(2 * Math.PI * 1700 * t) +
				0.5 * Math.sin(2 * Math.PI * 3480 * t)) *
			env(t, 0.0008, 0.016);
	}
	write("tick", d, 0.8);
}

// Pop: a tile or card landing.
{
	const d = buf(0.14);
	let ph = 0;
	for (let i = 0; i < d.length; i++) {
		const t = i / SR;
		ph += (2 * Math.PI * sweep(t, 0.06, 1100, 260)) / SR;
		d[i] = Math.sin(ph) * env(t, 0.001, 0.04);
	}
	write("pop", d, 0.75);
}

// Glitch: sample-and-hold, bit-crushed bursts.
{
	const d = buf(0.3);
	let held = 0;
	let tone = 300;
	for (let i = 0; i < d.length; i++) {
		const t = i / SR;
		const chunk = Math.floor(t / 0.018);
		if (i % Math.round(SR * 0.018) === 0) tone = 120 + rnd() * 2400;
		if (i % (6 + (chunk % 5) * 4) === 0) held = noise();
		const sq = Math.sign(Math.sin(2 * Math.PI * tone * t));
		const gate = (chunk * 7919) % 3 === 0 ? 0.15 : 1;
		const v = (0.6 * held + 0.5 * sq) * gate * env(t, 0.001, 0.12);
		d[i] = Math.round(v * 6) / 6;
	}
	write("glitch", d, 0.6);
}

// Shutter: two mechanical clicks and a low thunk.
{
	const d = buf(0.4);
	const bp = svf();
	for (let i = 0; i < d.length; i++) {
		const t = i / SR;
		const c1 = env(t, 0.0005, 0.01);
		const c2 = t > 0.085 ? env(t - 0.085, 0.0005, 0.014) : 0;
		const thunk = Math.sin(2 * Math.PI * 140 * t) * env(t, 0.001, 0.05);
		d[i] = bp(noise(), 3200, 0.5) * (c1 + 1.2 * c2) * 3 + 0.6 * thunk;
	}
	write("shutter", d);
}

// Chime: confirm, rising perfect fifth.
{
	const d = buf(0.9);
	const notes = [
		[1318.5, 0],
		[1975.5, 0.09],
	];
	for (let i = 0; i < d.length; i++) {
		const t = i / SR;
		let v = 0;
		for (const [f, at] of notes) {
			if (t < at) continue;
			const u = t - at;
			v +=
				(Math.sin(2 * Math.PI * f * u) +
					0.3 * Math.sin(2 * Math.PI * 2 * f * u)) *
				env(u, 0.002, 0.22);
		}
		d[i] = v;
	}
	write("chime", d, 0.7);
}

// Coin: payout counter blip.
{
	const d = buf(0.1);
	for (let i = 0; i < d.length; i++) {
		const t = i / SR;
		const f = t < 0.03 ? 2350 : 3130;
		d[i] =
			Math.sign(Math.sin(2 * Math.PI * f * t)) * 0.4 * env(t, 0.001, 0.035);
	}
	write("coin", d, 0.45);
}

// Scan: the AI reading chat, a warbling data sweep.
{
	const d = buf(1.6);
	const bp = svf();
	let ph = 0;
	for (let i = 0; i < d.length; i++) {
		const t = i / SR;
		ph +=
			(2 *
				Math.PI *
				(900 + 500 * Math.sin(2 * Math.PI * 7 * t) + 600 * (t / 1.6))) /
			SR;
		const blips = Math.sin(2 * Math.PI * 16 * t) > 0.6 ? 1 : 0.25;
		const a = Math.min(1, t / 0.08) * Math.min(1, (1.6 - t) / 0.3);
		d[i] = (0.5 * Math.sin(ph) * blips + 0.35 * bp(noise(), 4000, 0.5)) * a;
	}
	write("scan", d, 0.5);
}
