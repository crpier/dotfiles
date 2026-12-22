export type Status = { readonly answeredAt: number; readonly run: string; readonly busy: number };
export type Snapshot<K> = Status & { readonly id: K; readonly name: string };

/** Observes new answers only, and waits for queued work to finish before ringing. */
export class Completions<K> {
	#settled = new Map<K, number>();

	observe(rows: readonly Snapshot<K>[]): readonly Snapshot<K>[] {
		const complete: Snapshot<K>[] = [];
		const visible = new Set<K>();
		for (const row of rows) {
			visible.add(row.id);
			const previous = this.#settled.get(row.id);
			const isBusy = row.run === "busy" || row.busy > 0;
			// The initial snapshot and old sessions entering the head page aren't notifications.
			if (previous === undefined) {
				this.#settled.set(row.id, row.answeredAt);
			} else if (!isBusy) {
				if (row.run === "idle" && row.answeredAt > previous) complete.push(row);
				// A failed/stopped run consumes pending answers without ringing.
				this.#settled.set(row.id, Math.max(previous, row.answeredAt));
			}
		}
		for (const key of this.#settled.keys()) if (!visible.has(key)) this.#settled.delete(key);
		return complete;
	}
}
