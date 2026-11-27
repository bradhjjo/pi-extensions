import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import { promisify } from "node:util";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { truncateToWidth } from "@earendil-works/pi-tui";

const exec = promisify(execFile);
const quotaMaxAge = 30 * 60_000;
type Quota = { used: number; reset: number; updated: number };

async function readQuota(cwd: string, signal: AbortSignal): Promise<Quota | undefined> {
	const agentDir = process.env.PI_CODING_AGENT_DIR || join(homedir(), ".pi", "agent");
	const credential = JSON.parse(await readFile(join(agentDir, "auth.json"), "utf8"))["openai-codex"];
	if (credential?.type !== "oauth" || !credential.accountId) return;

	const orca = process.env.ORCA_CLI_COMMAND || (process.env.ORCA_DEV_REPO_ROOT ? "orca-dev" : "orca-ide");
	const { stdout } = await exec(orca, ["account", "list", "--json"], {
		cwd, signal, timeout: 5_000,
	});
	const { codex, rateLimits } = JSON.parse(stdout).result;
	const matches = codex.accounts.filter((account: { providerAccountId?: string; workspaceAccountId?: string }) =>
		[account.providerAccountId, account.workspaceAccountId].includes(credential.accountId));
	if (matches.length !== 1) return;

	const { id } = matches[0];
	const active = codex.activeAccountIdsByRuntime ? codex.activeAccountIdsByRuntime.host : codex.activeAccountId;
	const snapshot = active === id
		? (rateLimits.codexTarget?.runtime === "host" ? rateLimits.codex : undefined)
		: rateLimits.inactiveCodexAccounts?.find((account: { accountId: string }) => account.accountId === id)?.rateLimits;
	if (snapshot?.status !== "ok" || snapshot.error || !Number.isFinite(snapshot.updatedAt)) return;
	const window = snapshot.session;
	if (window?.windowMinutes !== 300 || !Number.isFinite(window.usedPercent) || !Number.isFinite(window.resetsAt)) return;
	return { used: window.usedPercent, reset: window.resetsAt, updated: snapshot.updatedAt };
}

function quotaDisplay(quota: Quota | undefined, now = Date.now()) {
	if (!quota || quota.reset <= now || now - quota.updated > quotaMaxAge) return;
	const minutes = Math.ceil((quota.reset - now) / 60_000);
	const hours = Math.floor(minutes / 60);
	return { used: quota.used, remaining: `${hours ? `${hours}h` : ""}${minutes % 60}m` };
}

function usageColor(percent: number | null | undefined) {
	if (percent == null) return "dim";
	if (percent >= 90) return "error";
	if (percent >= 75) return "warning";
	return "success";
}

function tokens(n: number | null | undefined): string {
	if (n == null) return "—";
	if (n >= 1_000_000) return `${Number((n / 1_000_000).toFixed(1))}M`;
	if (n >= 1_000) return `${Number((n / 1_000).toFixed(1))}k`;
	return String(n);
}

export default function (pi: ExtensionAPI) {
	let refresh: (() => void) | undefined;
	let redraw: (() => void) | undefined;
	pi.on("model_select", () => refresh?.());
	pi.on("thinking_level_select", () => redraw?.());
	pi.on("session_start", (_event, ctx) => {
		if (ctx.mode !== "tui") return;
		ctx.ui.setFooter((tui, theme, footerData) => {
			let quota: Quota | undefined;
			let pending: AbortController | undefined;
			redraw = () => tui.requestRender();
			refresh = () => {
				pending?.abort();
				redraw?.();
				if (ctx.model?.provider !== "openai-codex") {
					quota = undefined;
					return;
				}
				const controller = new AbortController();
				pending = controller;
				void readQuota(ctx.cwd, controller.signal).catch(() => undefined).then((result) => {
					if (controller.signal.aborted) return;
					quota = result;
					redraw?.();
				});
			};
			refresh();
			const timer = setInterval(refresh, 60_000);
			return {
				invalidate() {},
				dispose() {
					clearInterval(timer);
					pending?.abort();
					refresh = redraw = undefined;
				},
				render(width) {
					const { model } = ctx;
					const usage = ctx.getContextUsage();
					const dim = (text: string) => theme.fg("dim", text);
					const separator = dim(" · ");
					const usagePercent = (value: number | null | undefined) =>
						theme.fg(usageColor(value), value == null ? "—" : `${Math.round(value)}%`);
					const context = theme.style("ctx", { fg: "accent", italic: true }) + " "
						+ theme.fg(usageColor(usage?.percent), tokens(usage?.tokens))
						+ dim(`/${tokens(usage?.contextWindow ?? model?.contextWindow)} (`)
						+ usagePercent(usage?.percent) + dim(")");
					const limit = quotaDisplay(quota);
					const quotaLabel = theme.style("5h", { fg: "accent", italic: true }) + " "
						+ (limit ? usagePercent(limit.used) + dim(` (${limit.remaining})`) : dim("—"));
					const modelLabel = model?.id.replace(/^claude-opus-(\d+)[.-](\d+)(?:-\d{8})?$/, "Opus $1.$2") ?? "no model";
					const thinking = pi.getThinkingLevel();
					const summary = [
						theme.style(basename(ctx.cwd) || ctx.cwd, { fg: "accent", bold: true }),
						context,
						quotaLabel,
						theme.fg("syntaxKeyword", modelLabel)
							+ (model?.reasoning ? " " + theme.fg(thinking === "off" ? "dim" : "warning", thinking) : ""),
					].join(separator);
					const hint = model?.reasoning ? theme.fg("error", "⏵⏵") + " "
						+ theme.fg("warning", "thinking") + " " + dim("(shift+tab to cycle)") : "";
					const statuses = [...footerData.getExtensionStatuses().values()].map((text) => text.replace(/\s+/g, " ").trim());
					const detail = [hint, ...statuses].filter(Boolean).join(separator);
					return [summary, detail].filter(Boolean).map((line) => truncateToWidth(line, width));
				},
			};
		});
	});
}
