import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { useMessages } from "@earendil-works/pi-roam/v1/web";
import { entryRenderer, type EntryRendererProps } from "@earendil-works/pi-roam/v1/web/transcript";
import { type TurnStats, TurnStatsEntry, turnstats } from "./plugin.ts";
import styles from "./web.module.css";

const messages = turnstats.messages({ en: {
	label: "Turn stats",
	duration: "Elapsed time, including tools and waits",
	tokens: (count: string) => `${count} output tokens`,
	rate: (rate: string) => `${rate} tok/s`,
	rateHelp: (measured: string, total: string) => `Output tokens divided by total model response time, including time to first output, across ${measured} of ${total} responses with timing. Excludes tools and time between requests.`,
	cost: "Estimated model cost for this turn, including input, output and cache usage",
	clock: "Turn finished at",
} });

const number = new Intl.NumberFormat();
const decimal = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const dollars = new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", minimumFractionDigits: 4, maximumFractionDigits: 4 });
const clock = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });

function duration(ms: number): string {
	if (ms < 1000) return `${number.format(ms)} ms`;
	if (ms < 60_000) return `${decimal.format(ms / 1000)} s`;
	const seconds = Math.round(ms / 1000);
	return `${number.format(Math.floor(seconds / 60))}m ${number.format(seconds % 60)}s`;
}

function Summary({ entry }: EntryRendererProps<TurnStats>) {
	const { t } = useMessages(messages);
	const s = entry.data;
	if (!s) return null;
	return (
		<div className={styles.summary} data-turn-stats="" role="group" aria-label={t("label")}>
			{s.durationMs === null ? null : <span title={t("duration")}>{duration(s.durationMs)}</span>}
			<span>{t("tokens", number.format(s.outputTokens))}</span>
			{s.averageTokensPerSecond === null ? null : (
				<span title={t("rateHelp", number.format(s.measuredResponses), number.format(s.modelResponses))}>
					{t("rate", decimal.format(s.averageTokensPerSecond))}
				</span>
			)}
			<span title={t("cost")}>
				{s.costUsd > 0 && s.costUsd < 0.0001 ? `<${dollars.format(0.0001)}` : dollars.format(s.costUsd)}
			</span>
			<time dateTime={new Date(s.endedAt).toISOString()} title={t("clock")}>{clock.format(s.endedAt)}</time>
		</div>
	);
}

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	entryRenderer(self, TurnStatsEntry, Summary);
});
