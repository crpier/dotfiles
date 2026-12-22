import { method, obj, Session, SessionId, str } from "@earendil-works/pi-roam/v1";
import { naming } from "./plugin.ts";

export const SessionTitle = naming.remote("title", {
	version: 1,
	params: { session: SessionId },
	hostAddress: ({ session }) => Session({ session }),
	admission: obj({}),
	state: {},
	methods: { generate: method(obj({}), str({ min: 1, max: 100 })) },
	ticks: { configure: { gives: ["generate"] } },
});
