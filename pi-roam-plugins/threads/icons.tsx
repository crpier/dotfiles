// Icons Pi Roam has none for, drawn as its own are: the text's colour, the size of their box.
import type { ReactNode } from "react";

const icon = (paths: ReactNode) =>
	function Icon() {
		return (
			<svg
				aria-hidden="true"
				fill="none"
				height="1em"
				stroke="currentColor"
				strokeLinecap="round"
				strokeLinejoin="round"
				strokeWidth="1.8"
				viewBox="0 0 24 24"
				width="1em"
			>
				{paths}
			</svg>
		);
	};

export const LaptopIcon = icon(
	<>
		<rect height="11" rx="1.5" width="16" x="4" y="5" />
		<path d="M2.5 19h19" />
	</>,
);

export const ServerIcon = icon(
	<>
		<rect height="7" rx="1.5" width="18" x="3" y="4" />
		<rect height="7" rx="1.5" width="18" x="3" y="13" />
		<path d="M7 7.5h.01M7 16.5h.01" />
	</>,
);

export const PullIcon = icon(
	<>
		<circle cx="6" cy="5.5" r="2.5" />
		<circle cx="18" cy="18.5" r="2.5" />
		<path d="M6 8v13M6 9c0 6 4 9.5 9.5 9.5" />
	</>,
);

export const ClockIcon = icon(
	<>
		<circle cx="12" cy="12" r="9" />
		<path d="M12 7v5l3 2" />
	</>,
);
