import { AssistantMessageComponent, CustomEditor, type ExtensionAPI, UserMessageComponent } from "@earendil-works/pi-coding-agent";
import { Markdown, MouseRegion, Spacer, Text, truncateToWidth } from "@earendil-works/pi-tui";

// --- Shimmer Configuration Constants ---
type ShimmerTheme = "claude" | "codex";
const THEME: ShimmerTheme = "claude";
const INTERVAL_MS = 55;
const WAVE_RADIUS = 2.5;
const WAVE_STEP = 0.6;
const PAUSE_STEPS = Math.round(1000 / INTERVAL_MS); // ~1s pause (18 steps = 990ms)
const PULSE_STEPS = 14;                              // ~770ms smooth global pulse
const PULSE_MAX_FACTOR = 0.45;                       // Subtle global shimmer peak factor
const VERB_INTERVAL_MS = 9000;

interface RGB {
	r: number;
	g: number;
	b: number;
}

const THEMES: Record<ShimmerTheme, { base: RGB; highlight: RGB }> = {
	claude: {
		base: { r: 217, g: 119, b: 87 },       // Terracotta / coral orange (#D97757)
		highlight: { r: 255, g: 250, b: 242 }, // Bright ivory
	},
	codex: {
		base: { r: 140, g: 140, b: 140 },      // Muted gray
		highlight: { r: 255, g: 255, b: 255 }, // Pure white
	},
};

function stripAnsi(text: string): string {
	return text.replace(/\x1b\[[0-9;]*[a-zA-Z]/g, "").replace(/\x1b\][^\x07]*\x07/g, "");
}

function renderShimmer(text: string, wavePos: number | null, uniformFactor = 0): string {
	const plain = stripAnsi(text);
	const chars = Array.from(plain);
	const themeColors = THEMES[THEME] ?? THEMES.claude;
	const { base, highlight } = themeColors;

	return chars
		.map((char, i) => {
			if (char === " ") return " ";
			let factor = uniformFactor;
			if (wavePos !== null) {
				const dist = Math.abs(i - wavePos);
				if (dist < WAVE_RADIUS) {
					const waveFactor = 0.5 * (1 + Math.cos((dist / WAVE_RADIUS) * Math.PI));
					factor = Math.max(factor, waveFactor);
				}
			}
			factor = Math.min(1, Math.max(0, factor));
			const r = Math.round(base.r + (highlight.r - base.r) * factor);
			const g = Math.round(base.g + (highlight.g - base.g) * factor);
			const b = Math.round(base.b + (highlight.b - base.b) * factor);
			return `\x1b[38;2;${r};${g};${b}m${char}\x1b[39m`;
		})
		.join("");
}

const PROMPT = "❯";
const REPLY = "●";
const ORANGE = "\x1b[38;2;217;119;87m";
const DIM = "\x1b[2m";
const RESET = "\x1b[0m";
// ✱ rather than ✳, which Windows Terminal draws as a green emoji
const SPINNER = ["·", "✢", "✱", "✶", "✻", "✽", "✻", "✶", "✱", "✢"].map((f) => `${ORANGE}${f}${RESET}`);
const SPINNER_VERBS = [
	"Accomplishing",
	"Actioning",
	"Actualizing",
	"Architecting",
	"Baking",
	"Beaming",
	"Beboppin'",
	"Befuddling",
	"Billowing",
	"Blanching",
	"Bloviating",
	"Boogieing",
	"Boondoggling",
	"Booping",
	"Bootstrapping",
	"Brewing",
	"Bunning",
	"Burrowing",
	"Calculating",
	"Canoodling",
	"Caramelizing",
	"Cascading",
	"Catapulting",
	"Cerebrating",
	"Channeling",
	"Channelling",
	"Choreographing",
	"Churning",
	"Clauding",
	"Coalescing",
	"Cogitating",
	"Combobulating",
	"Composing",
	"Computing",
	"Concocting",
	"Considering",
	"Contemplating",
	"Cooking",
	"Crafting",
	"Creating",
	"Crunching",
	"Crystallizing",
	"Cultivating",
	"Deciphering",
	"Deliberating",
	"Determining",
	"Dilly-dallying",
	"Discombobulating",
	"Doing",
	"Doodling",
	"Drizzling",
	"Ebbing",
	"Effecting",
	"Elucidating",
	"Embellishing",
	"Enchanting",
	"Envisioning",
	"Evaporating",
	"Fermenting",
	"Fiddle-faddling",
	"Finagling",
	"Flambéing",
	"Flibbertigibbeting",
	"Flowing",
	"Flummoxing",
	"Fluttering",
	"Forging",
	"Forming",
	"Frolicking",
	"Frosting",
	"Gallivanting",
	"Galloping",
	"Garnishing",
	"Generating",
	"Gesticulating",
	"Germinating",
	"Gitifying",
	"Grooving",
	"Gusting",
	"Harmonizing",
	"Hashing",
	"Hatching",
	"Herding",
	"Honking",
	"Hullaballooing",
	"Hyperspacing",
	"Ideating",
	"Imagining",
	"Improvising",
	"Incubating",
	"Inferring",
	"Infusing",
	"Ionizing",
	"Jitterbugging",
	"Julienning",
	"Kneading",
	"Leavening",
	"Levitating",
	"Lollygagging",
	"Manifesting",
	"Marinating",
	"Meandering",
	"Metamorphosing",
	"Misting",
	"Moonwalking",
	"Moseying",
	"Mulling",
	"Mustering",
	"Musing",
	"Nebulizing",
	"Nesting",
	"Newspapering",
	"Noodling",
	"Nucleating",
	"Orbiting",
	"Orchestrating",
	"Osmosing",
	"Perambulating",
	"Percolating",
	"Perusing",
	"Philosophising",
	"Photosynthesizing",
	"Pollinating",
	"Pondering",
	"Pontificating",
	"Pouncing",
	"Precipitating",
	"Prestidigitating",
	"Processing",
	"Proofing",
	"Propagating",
	"Puttering",
	"Puzzling",
	"Quantumizing",
	"Razzle-dazzling",
	"Razzmatazzing",
	"Recombobulating",
	"Reticulating",
	"Roosting",
	"Ruminating",
	"Sautéing",
	"Scampering",
	"Schlepping",
	"Scurrying",
	"Seasoning",
	"Shenaniganing",
	"Shimmying",
	"Simmering",
	"Skedaddling",
	"Sketching",
	"Slithering",
	"Smooshing",
	"Sock-hopping",
	"Spelunking",
	"Spinning",
	"Sprouting",
	"Stewing",
	"Sublimating",
	"Swirling",
	"Swooping",
	"Symbioting",
	"Synthesizing",
	"Tempering",
	"Thinking",
	"Thundering",
	"Tinkering",
	"Tomfoolering",
	"Topsy-turvying",
	"Transfiguring",
	"Transmuting",
	"Twisting",
	"Undulating",
	"Unfurling",
	"Unravelling",
	"Vibing",
	"Waddling",
	"Wandering",
	"Warping",
	"Whatchamacalliting",
	"Whirlpooling",
	"Whirring",
	"Whisking",
	"Wibbling",
	"Working",
	"Wrangling",
	"Zesting",
	"Zigzagging",
];

function randomVerb(): string {
	return SPINNER_VERBS[Math.floor(Math.random() * SPINNER_VERBS.length)];
}
const LEADING_ESCAPES = /^((?:\x1b\[[0-9;]*m|\x1b\][^\x07]*\x07)*) {2}/;
const OSC133_START = "\x1b]133;A\x07";
const OSC133_END = "\x1b]133;B\x07\x1b]133;C\x07";
const patched = Symbol.for("pi-polish.patched");

function markFirstLine(line: string, marker: string): string {
	return line.replace(LEADING_ESCAPES, (_m, esc: string) => `${esc}${marker} `);
}

function patchOnce(proto: any, method: string, wrap: (original: (...args: any[]) => any) => (...args: any[]) => any) {
	if (!proto || typeof proto[method] !== "function" || proto[method][patched]) return;
	const replacement: any = wrap(proto[method]);
	replacement[patched] = true;
	proto[method] = replacement;
}

export default function (pi: ExtensionAPI) {
	try {
		patchOnce(AssistantMessageComponent.prototype, "updateContent", (original) =>
			function (this: any, message: any, ...rest: any[]) {
				// Two columns of padding so reply text lines up behind the ● marker, like tool rows
				this.outputPad = Math.max(this.outputPad ?? 1, 2);
				original.call(this, message, ...rest);
				// Hidden thinking draws nothing instead of a "Thinking..." line plus spacers. Its rows stay in place,
				// so extensions that read pi's layout, like pi-stereo-view, still match it
				// A block collapsed by clicking it while thinking is shown keeps its line, so it can be clicked open again
				const children: any[] = this.hideThinkingBlock ? (this.contentContainer?.children ?? []) : [];
				children.forEach((child, i) => {
					if (!(child instanceof MouseRegion) || !((child as any).child instanceof Text)) return;
					const spacer = [children[i + 1], children[i - 1]].find((c) => c instanceof Spacer);
					for (const row of [child, spacer]) if (row) row.render = () => [];
				});
				// Text blocks are the Markdown children without a default style; thinking blocks carry one
				for (const child of this.contentContainer?.children ?? []) {
					if (!(child instanceof Markdown) || (child as any).defaultTextStyle !== undefined || (child as any)[patched]) continue;
					const render = child.render.bind(child);
					child.render = (width: number) => {
						const lines = [...render(width)];
						const first = lines.findIndex((l) => l.replace(/\x1b\[[0-9;]*m/g, "").trim());
						if (first >= 0) lines[first] = markFirstLine(lines[first], REPLY);
						return lines;
					};
					(child as any)[patched] = true;
				}
			},
		);

		// Past prompts: one highlighted line with the ❯ marker instead of a padded three-line box
		patchOnce(UserMessageComponent.prototype, "rebuild", (original) =>
			function (this: any) {
				this.outputPad = Math.max(this.outputPad ?? 1, 2);
				return original.call(this);
			},
		);
		patchOnce(UserMessageComponent.prototype, "render", (original) =>
			function (this: any, width: number) {
				const lines: string[] = original.call(this, width);
				if (lines.length < 3) return lines;
				const strip = (l: string) => l.replace(OSC133_START, "").replace(OSC133_END, "");
				const body = lines.slice(1, -1).map(strip);
				body[0] = OSC133_START + markFirstLine(body[0], `${DIM}${PROMPT}\x1b[22m`);
				body[body.length - 1] = body[body.length - 1] + OSC133_END;
				return body;
			},
		);
	} catch (err) {
		console.error(`[pi-polish] could not patch message components: ${(err as Error).message}`);
	}

	// Orange working line: what pi is doing now, elapsed time and output tokens for this run
	let started = 0;
	let tokens = 0;
	let streamed = 0;
	let thinkingVerb = randomVerb();
	let currentVerb = thinkingVerb;
	let lastVerbChange = 0;
	type ShimmerPhase =
		| "wave_rtl"
		| "pause_after_rtl"
		| "wave_ltr"
		| "pause_after_ltr"
		| "pulse_all"
		| "pause_after_pulse";
	let shimmerPhase: ShimmerPhase = "wave_rtl";
	let wavePos = 0;
	let pauseCount = 0;
	let pulseStep = 0;
	let shimmerTimer: ReturnType<typeof setInterval> | undefined;
	let verbTimer: ReturnType<typeof setInterval> | undefined;

	const resetShimmer = (text: string) => {
		const plainLength = Array.from(stripAnsi(text)).length;
		shimmerPhase = "wave_rtl";
		wavePos = plainLength + WAVE_RADIUS;
		pauseCount = 0;
		pulseStep = 0;
	};

	const stopTimers = () => {
		if (shimmerTimer) {
			clearInterval(shimmerTimer);
			shimmerTimer = undefined;
		}
		if (verbTimer) {
			clearInterval(verbTimer);
			verbTimer = undefined;
		}
	};

	const fmtTokens = (n: number) => (n < 1000 ? `${n}` : `${(n / 1000).toFixed(1)}k`);
	const fmtDuration = (totalSecs: number) => {
		if (totalSecs < 60) return `${totalSecs}s`;
		const s = totalSecs % 60;
		const m = Math.floor(totalSecs / 60) % 60;
		const h = Math.floor(totalSecs / 3600);
		const pad = (n: number) => String(n).padStart(2, "0");
		if (h > 0) {
			return `${h}h ${pad(m)}m ${pad(s)}s`;
		}
		return `${m}m ${pad(s)}s`;
	};
	const show = (ctx: any) => {
		const secs = Math.round((Date.now() - started) / 1000);
		const stats = `(↓ ${fmtTokens(tokens + Math.round(streamed / 4))} tokens · ${fmtDuration(secs)})`;
		let shimmerText: string;
		if (shimmerPhase === "wave_rtl" || shimmerPhase === "wave_ltr") {
			shimmerText = renderShimmer(`${currentVerb}…`, wavePos);
		} else if (shimmerPhase === "pulse_all") {
			const factor = PULSE_MAX_FACTOR * Math.sin((pulseStep / PULSE_STEPS) * Math.PI);
			shimmerText = renderShimmer(`${currentVerb}…`, null, factor);
		} else {
			shimmerText = renderShimmer(`${currentVerb}…`, null, 0);
		}
		ctx.ui.setWorkingMessage(`${shimmerText} ${DIM}${stats}${RESET}`);
	};

	const setVerb = (verb: string, ctx?: any) => {
		if (currentVerb === verb) return;
		currentVerb = verb;
		lastVerbChange = Date.now();
		if (ctx?.hasUI) show(ctx);
	};

	const advanceShimmer = (ctx: any) => {
		const fullText = `${currentVerb}…`;
		const plainLength = Array.from(stripAnsi(fullText)).length;

		switch (shimmerPhase) {
			case "wave_rtl": {
				wavePos -= WAVE_STEP;
				if (wavePos < -WAVE_RADIUS) {
					shimmerPhase = "pause_after_rtl";
					pauseCount = 0;
				}
				break;
			}
			case "pause_after_rtl": {
				pauseCount++;
				if (pauseCount >= PAUSE_STEPS) {
					shimmerPhase = "wave_ltr";
					wavePos = -WAVE_RADIUS;
				}
				break;
			}
			case "wave_ltr": {
				wavePos += WAVE_STEP;
				if (wavePos > plainLength + WAVE_RADIUS) {
					shimmerPhase = "pause_after_ltr";
					pauseCount = 0;
				}
				break;
			}
			case "pause_after_ltr": {
				pauseCount++;
				if (pauseCount >= PAUSE_STEPS) {
					shimmerPhase = "pulse_all";
					pulseStep = 0;
				}
				break;
			}
			case "pulse_all": {
				pulseStep++;
				if (pulseStep >= PULSE_STEPS) {
					shimmerPhase = "pause_after_pulse";
					pauseCount = 0;
				}
				break;
			}
			case "pause_after_pulse": {
				pauseCount++;
				if (pauseCount >= PAUSE_STEPS) {
					shimmerPhase = "wave_rtl";
					wavePos = plainLength + WAVE_RADIUS;
				}
				break;
			}
		}
		show(ctx);
	};
	// Just the verb for tools that pi-polish draws as live rows, which already show what is running;
	// other extensions' tools keep their name, since their rows may not
	const toolPhase = (name: string) => {
		switch (name) {
			case "bash":
				return "Running";
			case "read":
				return "Reading";
			case "edit":
				return "Editing";
			case "write":
				return "Writing";
			case "grep":
			case "find":
			case "tool_search":
				return "Searching";
			case "bg_run":
				return "Starting a background job";
			case "questionnaire":
				return "Waiting for your answer";
			default:
				return name.startsWith("mcp__") ? "Calling" : `Running ${name}`;
		}
	};
	pi.on("session_start", async (_event, ctx) => {
		if (ctx.hasUI) ctx.ui.setWorkingIndicator({ frames: SPINNER, intervalMs: 120 });
	});
	pi.on("agent_start", async (_event, ctx) => {
		if (!ctx.hasUI) return;
		showTurn(undefined);
		started = Date.now();
		lastVerbChange = started;
		tokens = 0;
		streamed = 0;
		thinkingVerb = randomVerb();
		currentVerb = thinkingVerb;
		resetShimmer(`${currentVerb}…`);
		stopTimers();
		show(ctx);
		shimmerTimer = setInterval(() => advanceShimmer(ctx), INTERVAL_MS);
		verbTimer = setInterval(() => {
			if (currentVerb === thinkingVerb && Date.now() - lastVerbChange >= VERB_INTERVAL_MS) {
				thinkingVerb = randomVerb();
				currentVerb = thinkingVerb;
				lastVerbChange = Date.now();
				show(ctx);
			}
		}, 1000);
	});
	pi.on("message_update", async (event, ctx) => {
		if (!ctx.hasUI || event.message.role !== "assistant") return;
		const parts = (event.message as any).content ?? [];
		const last = parts[parts.length - 1];
		const nextVerb = last?.type === "text" ? "Responding" : last?.type === "toolCall" ? "Preparing a tool call" : thinkingVerb;
		setVerb(nextVerb, ctx);
		streamed = parts.reduce((n: number, c: any) => n + (c.text?.length ?? c.thinking?.length ?? 0), 0);
	});
	pi.on("message_end", async (event) => {
		if (event.message.role !== "assistant") return;
		tokens += (event.message as any).usage?.output ?? 0;
		streamed = 0;
	});
	pi.on("tool_execution_start", async (event, ctx) => {
		if (!ctx.hasUI) return;
		setVerb(toolPhase(event.toolName), ctx);
	});
	pi.on("tool_execution_end", async (_event, ctx) => {
		thinkingVerb = randomVerb();
		setVerb(thinkingVerb, ctx);
	});
	pi.on("agent_end", async (_event, ctx) => {
		stopTimers();
		if (!ctx.hasUI) return;
		ctx.ui.setWorkingMessage();
		// How long the turn took and when it ended, until the next one starts
		const secs = Math.round((Date.now() - started) / 1000);
		const took = secs < 60 ? `${secs}s` : `${Math.floor(secs / 60)}m ${secs % 60}s`;
		const done = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
		showTurn(`✻ Worked for ${took} · done ${done}`);
	});
	// A jump in the session tree leaves the turn behind, so its summary goes too
	pi.on("session_tree", async () => showTurn(undefined));
	// Set once and updated in place: setting a widget again moves it below the ones other extensions added since,
	// while the turn line belongs at the top, where the working line was
	let turnLine: string | undefined;
	let redrawTurn = () => {};
	const showTurn = (line: string | undefined) => {
		turnLine = line;
		redrawTurn();
	};
	pi.on("session_start", async (_event, ctx) => {
		if (!ctx.hasUI) return;
		turnLine = undefined;
		ctx.ui.setWidget("pi-polish-turn", (tui, theme) => {
			redrawTurn = () => tui.requestRender();
			return { invalidate() {}, render: (width: number) => (turnLine ? [truncateToWidth(theme.fg("dim", turnLine), width)] : []) };
		});
	});
	pi.on("session_shutdown", async (_event, ctx) => {
		stopTimers();
		if (ctx?.hasUI) ctx.ui.setWorkingMessage();
	});

	// ❯ before the input: two columns of editor padding, with the marker drawn into the first content line
	pi.on("session_start", async (_event, ctx) => {
		if (!ctx.hasUI) return;
		const previous = ctx.ui.getEditorComponent();
		ctx.ui.setEditorComponent((tui, theme, keybindings) => {
			const editor: any = previous?.(tui, theme, keybindings) ?? new CustomEditor(tui, theme, keybindings);
			const render = editor.render.bind(editor);
			editor.render = (width: number) => {
				// Set on every render because pi may apply its own editor padding setting after creation
				editor.paddingX = 2;
				const lines: string[] = render(width);
				if (lines.length > 1) lines[1] = markFirstLine(lines[1], PROMPT);
				return lines;
			};
			return editor;
		});
	});
}
