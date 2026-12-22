import { defineFacet } from "@earendil-works/pi-roam/v1";
import { serveMarks, serveSelections } from "@earendil-works/pi-roam/v1/server";
import { MARKS, SELECTIONS } from "./contract.ts";
export default defineFacet((host) => {
	serveMarks(host, MARKS);
	serveSelections(host, SELECTIONS);
});
