// Effets sonores synthétisés (Web Audio) : aucun fichier à télécharger.
// Désactivés par défaut ; le choix est gardé sur l'appareil (localStorage).

const KEY = 'orbite-son';
let ctx: AudioContext | null = null;

export const soundEnabled = () => typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === 'on';
export const setSoundEnabled = (on: boolean) => localStorage.setItem(KEY, on ? 'on' : 'off');

function audio() {
	if (!soundEnabled() || typeof window === 'undefined') return null;
	ctx ??= new AudioContext();
	if (ctx.state === 'suspended') void ctx.resume();
	return ctx;
}

/** Une note : fréquence de départ, glissement éventuel, forme d'onde, enveloppe courte. */
function tone(a: AudioContext, at: number, f: number, dur: number, type: OscillatorType = 'sine', vol = 0.15, to?: number) {
	const o = a.createOscillator();
	const g = a.createGain();
	o.type = type;
	o.frequency.setValueAtTime(f, a.currentTime + at);
	if (to) o.frequency.exponentialRampToValueAtTime(to, a.currentTime + at + dur);
	g.gain.setValueAtTime(0.0001, a.currentTime + at);
	g.gain.exponentialRampToValueAtTime(vol, a.currentTime + at + 0.01);
	g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + at + dur);
	o.connect(g).connect(a.destination);
	o.start(a.currentTime + at);
	o.stop(a.currentTime + at + dur + 0.02);
}

/** Bruit filtré (explosions, impacts). */
function noise(a: AudioContext, at: number, dur: number, vol = 0.2, freq = 1200) {
	const len = Math.floor(a.sampleRate * dur);
	const buf = a.createBuffer(1, len, a.sampleRate);
	const d = buf.getChannelData(0);
	for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
	const src = a.createBufferSource();
	const filter = a.createBiquadFilter();
	const g = a.createGain();
	src.buffer = buf;
	filter.type = 'lowpass';
	filter.frequency.setValueAtTime(freq, a.currentTime + at);
	filter.frequency.exponentialRampToValueAtTime(80, a.currentTime + at + dur);
	g.gain.value = vol;
	src.connect(filter).connect(g).connect(a.destination);
	src.start(a.currentTime + at);
}

const SOUNDS = {
	pop: (a: AudioContext) => { tone(a, 0, 520, 0.08, 'triangle', 0.18, 880); tone(a, 0.06, 1040, 0.1, 'sine', 0.1); },
	zap: (a: AudioContext) => tone(a, 0, 1400, 0.16, 'sawtooth', 0.06, 220),
	hit: (a: AudioContext) => { noise(a, 0, 0.12, 0.18, 2500); tone(a, 0, 180, 0.1, 'square', 0.05, 90); },
	final: (a: AudioContext) => { tone(a, 0, 1800, 0.3, 'sawtooth', 0.08, 120); noise(a, 0.12, 0.35, 0.3, 3000); },
	boom: (a: AudioContext) => { noise(a, 0, 0.6, 0.35, 900); tone(a, 0, 120, 0.5, 'sine', 0.2, 40); },
	shake: (a: AudioContext) => { for (let i = 0; i < 6; i++) tone(a, i * 0.15, 300 + (i % 2) * 60, 0.08, 'triangle', 0.06); },
	reveal: (a: AudioContext) => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(a, i * 0.07, f, 0.35, 'triangle', 0.1)),
	levelup: (a: AudioContext) => [392, 523, 659, 784, 1047].forEach((f, i) => tone(a, i * 0.09, f, i === 4 ? 0.6 : 0.2, 'square', 0.07)),
	achievement: (a: AudioContext) => { tone(a, 0, 1319, 0.5, 'sine', 0.12); tone(a, 0.12, 1760, 0.7, 'sine', 0.1); tone(a, 0.24, 2637, 0.6, 'sine', 0.05); }
};
export type SoundName = keyof typeof SOUNDS;

export function play(name: SoundName) {
	const a = audio();
	if (!a) return;
	try {
		SOUNDS[name](a);
	} catch {
		/* le son n'est jamais bloquant */
	}
}
