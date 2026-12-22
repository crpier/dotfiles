// "Snooze until": the choices for the session a row's menu asked about, one list at a time, and a time of one's own.
import { Button } from "@earendil-works/elanor-react";
import { MyMarks } from "@earendil-works/pi-roam/v1";
import {
	ActionRow,
	ArrowBackIcon,
	ChevronRightIcon,
	ErrorLine,
	RowList,
	RowSheet,
	useAction,
	useHeld,
	useMessages,
} from "@earendil-works/pi-roam/v1/web";
import { type ReactNode, useId, useState } from "react";
import { type Asking, ask, useAsking } from "./asking.ts";
import { snooze } from "./filing.ts";
import { ClockIcon } from "./icons.tsx";
import { messages } from "./messages.ts";
import { endOf, fieldValue, presetsAt, type Time } from "./presets.ts";
import { type Branch, type Choice, useSnoozeChoices } from "./snooze-choices.ts";
import styles from "./snooze-sheet.module.css";

export function SnoozeSheet() {
	const asking = useAsking();
	return asking === undefined ? null : <Sheet asking={asking} key={asking.session} />;
}

const NO_READ = [] as const;

function Sheet({ asking }: { readonly asking: Asking }) {
	const { t } = useMessages(messages);
	const hold = useHeld(MyMarks, {}, NO_READ);
	const marks = hold.kind === "ready" ? hold.held : undefined;
	const action = useAction(marks);
	const choose = async (time: Time, close: () => void) => {
		if (marks === undefined) return;
		const until = endOf(time, Date.now());
		const done = await action.run((ctx) =>
			snooze((args, each) => marks.plain.set(args, each), asking.session, asking.failed, until, ctx),
		);
		if (done.kind === "done") close();
	};
	return (
		<RowSheet
			data={{ "data-threads-snooze": asking.session }}
			Icon={ClockIcon}
			line={t("snoozeUntil")}
			onClose={() => ask(undefined)}
			title={asking.name}
		>
			{({ close }) => (
				<>
					<Steps
						busy={marks === undefined || action.pending}
						choose={(time) => void choose(time, close)}
						custom={asking.custom === true}
					/>
					<ErrorLine text={action.error ?? (hold.kind === "failed" ? hold.error : undefined)} />
				</>
			)}
		</RowSheet>
	);
}

type StepProps = { readonly busy: boolean; readonly choose: (time: Time) => void };

function Steps({ custom, ...props }: StepProps & { readonly custom: boolean }) {
	const { t } = useMessages(messages);
	const { quick, drill } = useSnoozeChoices();
	/** The lists drilled into, the shown one last. */
	const [path, setPath] = useState<readonly Branch[]>([]);
	const [own, setOwn] = useState(custom);
	const shown = path.at(-1);
	if (own) return <OwnTime {...props} back={() => setOwn(false)} />;
	return (
		// A list of its own per step, so each starts at its top.
		<div className={styles.steps} key={path.map(({ label }) => label).join("/")}>
			<RowList>
				{shown === undefined ? null : (
					<ActionRow Icon={ArrowBackIcon} label={shown.label} onChoose={() => setPath(path.slice(0, -1))} plain />
				)}
				{(shown?.choices ?? [...quick, ...drill]).map((choice) => (
					<ActionRow
						disabled={props.busy}
						key={choice.label}
						label={<Line choice={choice} />}
						onChoose={() => ("choices" in choice ? setPath([...path, choice]) : props.choose(choice.time))}
						plain
					/>
				))}
				{shown === undefined ? <ActionRow label={t("custom")} onChoose={() => setOwn(true)} plain /> : null}
			</RowList>
		</div>
	);
}

function Line({ choice }: { readonly choice: Choice }): ReactNode {
	return (
		<>
			{choice.label}
			<span className={styles.detail}>{"choices" in choice ? <ChevronRightIcon /> : choice.detail}</span>
		</>
	);
}

/** Any time ahead, tomorrow morning at first. */
function OwnTime({ busy, choose, back }: StepProps & { readonly back: () => void }) {
	const { t } = useMessages(messages);
	const field = useId();
	const [now] = useState(Date.now);
	const [value, setValue] = useState(() => {
		const tomorrow = presetsAt(now).find(({ id }) => id === "tomorrow");
		return fieldValue(tomorrow === undefined ? now : endOf(tomorrow.time, now));
	});
	// An empty or half-typed field is `NaN`, which is after nothing.
	const at = new Date(value).getTime();
	return (
		<form
			className={styles.own}
			onSubmit={(event) => {
				event.preventDefault();
				if (at > Date.now()) choose({ at });
			}}
		>
			<label htmlFor={field}>{t("customTime")}</label>
			<input
				className={styles.field}
				id={field}
				min={fieldValue(now)}
				onChange={(event) => setValue(event.currentTarget.value)}
				required
				type="datetime-local"
				value={value}
			/>
			<div className={styles.buttons}>
				<Button hierarchy="tertiary" onClick={back} type="button">
					{t("back")}
				</Button>
				<Button disabled={busy || !(at > now)} type="submit">
					{t("snoozeIt")}
				</Button>
			</div>
		</form>
	);
}
