import { Button } from "@earendil-works/elanor-react";
import { bool, defineFacet, PI_WORKSPACE, reportError, Translations, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import {
	ChatBubbleIcon, ErrorLine, pageHold, plugin, RowList, RowNote, SwitchRow, useLinks, useMe,
	useMessages, usePageSlot, useSelection, ValueRow,
} from "@earendil-works/pi-roam/v1/web";
import { preferenceSection } from "@earendil-works/pi-roam/v1/web/preferences";
import { useEffect, useRef, useState } from "react";
import { Completions, type Snapshot } from "./completions.ts";
import { Recent } from "./contract.ts";
import { oncePerAnswer, permission } from "./desktop.ts";
import { bell } from "./plugin.ts";

const Enabled = plugin("crpier.turnbell").pageSlot<boolean>("enabled", {
	initial: false, stored: { version: 1, schema: bool() },
});
const messages = bell.messages({ en: {
	section: "Notifications",
	title: "Turn completion",
	about: "Notify when a recent session finishes answering while Roam is in the background. Keep a Roam tab open.",
	test: "Send test notification",
	testBody: "Pi Roam notifications are working in this browser.",
	ready: "Pi Roam · Ready for input",
	denied: "Notifications are blocked. Allow them for this site in your browser’s settings, then try again.",
	unavailable: "This browser or address doesn’t support desktop notifications. Try a desktop browser at localhost or over HTTPS.",
	failure: "This browser couldn’t show a desktop notification.",
} });

function Settings() {
	const { t } = useMessages(messages);
	const [enabled, setEnabled] = usePageSlot(Enabled);
	const [allowed, setAllowed] = useState(permission);
	const [pending, setPending] = useState(false);
	const [failed, setFailed] = useState(false);
	useEffect(() => {
		const refresh = () => setAllowed(permission());
		window.addEventListener("focus", refresh);
		return () => window.removeEventListener("focus", refresh);
	}, []);
	async function toggle(next: boolean) {
		setFailed(false);
		if (!next) return setEnabled(false);
		setPending(true);
		try {
			let state = permission();
			if (state === "default") state = await Notification.requestPermission();
			setAllowed(state);
			setEnabled(state === "granted");
		} catch {
			setFailed(true);
		} finally { setPending(false); }
	}
	return (
		<RowList>
			<SwitchRow label={t("title")} description={t("about")} checked={enabled && allowed === "granted"}
				disabled={pending || allowed === "unavailable"} onChange={(on) => void toggle(on)} />
			{allowed === "denied" ? <RowNote>{t("denied")}</RowNote> : null}
			{allowed === "unavailable" ? <RowNote>{t("unavailable")}</RowNote> : null}
			{enabled && allowed === "granted" ? (
				<ValueRow label={t("test")} control={<Button onClick={() => {
					try {
						new Notification(t("section"), { body: t("testBody"), tag: "crpier.turnbell.test" });
						setFailed(false);
					} catch { setFailed(true); }
				}}>{t("test")}</Button>} />
			) : null}
			<ErrorLine text={failed ? t("failure") : undefined} />
		</RowList>
	);
}

const SCREEN = { workspace: PI_WORKSPACE, screen: bell.id("listener") };

function Watch({ person }: { readonly person: string }) {
	const list = useSelection(Recent, SCREEN);
	const links = useLinks();
	const { t } = useMessages(messages);
	const tracker = useRef(new Completions<WorkspaceId>());
	const open = useRef(links);
	const live = useRef(false);
	useEffect(() => { open.current = links; }, [links]);
	useEffect(() => {
		live.current = true;
		return () => { live.current = false; };
	}, []);
	useEffect(() => {
		if (list.kind !== "ready") {
			tracker.current = new Completions();
			return;
		}
		const rows: Snapshot<WorkspaceId>[] = [];
		for (const row of list.rows) {
			const { answeredAt, run, busy } = row.summary ?? {};
			if (typeof answeredAt === "number" && typeof run === "string" && typeof busy === "number") {
				rows.push({ id: row.row, name: row.name, answeredAt, run, busy });
			}
		}
		const completions = tracker.current.observe(rows);
		if (document.visibilityState !== "hidden" || permission() !== "granted") return;
		for (const { id, name, answeredAt } of completions) {
			void oncePerAnswer(person, id, answeredAt, () => {
				if (!live.current || document.visibilityState !== "hidden" || permission() !== "granted") return false;
				const notification = new Notification(t("ready"), { body: name, tag: `crpier.turnbell:${person}:${id}` });
				notification.onclick = () => {
					window.focus();
					open.current.open({ kind: "workspace", workspace: id });
					notification.close();
				};
				return true;
			}).catch((error: unknown) => reportError("Turn bell: could not deliver a notification", error));
		}
	}, [list, person, t]);
	return null;
}

function Listener() {
	const [enabled] = usePageSlot(Enabled);
	const me = useMe();
	return enabled && me?.kind === "person" ? <Watch person={me.person} key={me.person} /> : null;
}

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	pageHold(self, Listener);
	preferenceSection(self, { name: "notifications", title: messages.message("section"), icon: ChatBubbleIcon, component: Settings });
});
