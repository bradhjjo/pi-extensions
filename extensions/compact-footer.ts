import { basename } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { truncateToWidth } from "@earendil-works/pi-tui";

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
	let redraw: (() => void) | undefined;
	pi.on("model_select", () => redraw?.());
	pi.on("thinking_level_select", () => redraw?.());
	pi.on("session_start", (_event, ctx) => {
		if (ctx.mode !== "tui") return;
		ctx.ui.setFooter((tui, theme, footerData) => {
			redraw = () => tui.requestRender();
			return {
				invalidate() {},
				dispose() {
					redraw = undefined;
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
					const modelLabel = model?.id.replace(/^claude-opus-(\d+)[.-](\d+)(?:-\d{8})?$/, "Opus $1.$2") ?? "no model";
					const thinking = pi.getThinkingLevel();
					const summary = [
						theme.style(basename(ctx.cwd) || ctx.cwd, { fg: "accent", bold: true }),
						context,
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
