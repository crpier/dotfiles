import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { useMessages, WarningIcon } from "@earendil-works/pi-roam/v1/web";
import { entryRenderer, type EntryRendererProps } from "@earendil-works/pi-roam/v1/web/transcript";
import { IDLE_MS, type Miss } from "./detection.ts";
import { cachemiss, CacheWarning } from "./plugin.ts";
import styles from "./web.module.css";

const messages = cachemiss.messages({ en: {
	miss: (tokens: string) => `Cache miss: ${tokens} tokens re-billed`,
	idleMiss: (minutes: string, tokens: string) => `Cache miss after ${minutes}m idle: ${tokens} tokens re-billed`,
	cost: (usd: string) => ` (~${usd} extra)`,
	help: "Estimated from prompt size and cache reads on consecutive requests to the same model. A changed prompt prefix can also cause a miss.",
} });
const compact = new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 });
const number = new Intl.NumberFormat();
const currency = new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" });

function Warning({ entry: { data } }: EntryRendererProps<Miss>) {
	const { t } = useMessages(messages);
	if (!data) return null;
	const tokens = compact.format(data.tokens);
	return (
		<div className={styles.warning} data-cache-miss="" title={t("help")}>
			<span aria-hidden="true"><WarningIcon /></span>
			<span>
				{data.idleMs >= IDLE_MS ? t("idleMiss", number.format(Math.round(data.idleMs / 60_000)), tokens) : t("miss", tokens)}
				{data.extraUsd !== null && data.extraUsd >= 0.01 ? t("cost", currency.format(data.extraUsd)) : null}
			</span>
		</div>
	);
}

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	entryRenderer(self, CacheWarning, Warning);
});
