/** Everything the demo keeps about one Help Center on the page. */
export interface PanelConfig {
	/** Local id, never sent to the SDK. */
	id: string;
	/** The title of the panel in this demo. Never sent to the SDK. */
	label: string;
	treeId: string;
	/** Empty means "use the tenant from the Server card". */
	tenantSlug: string;
	/** Empty means "use the portal from the Server card". */
	portalId: string;
	/** Comma-separated in the form; split into an array before it reaches the SDK. */
	filterTags: string;
	categoryTags: string;
	/** `false` takes it off the screen without forgetting its settings (`unmount()`). */
	visible: boolean;
}

/** What `new Actimo360()` needs, plus the ids every Help Center inherits. */
export interface ServerConfig {
	/** `prod` is the live server, `dev` the test server. Both addresses are built into the SDK. */
	env: 'prod' | 'dev';
	debug: boolean;
	tenantSlug: string;
	portalId: string;
}

/** The customer, applied to every Help Center at once. */
export interface Customer {
	signedIn: boolean;
	name: string;
	email: string;
	phone: string;
	externalId: string;
	/** JSON, or empty. */
	metadata: string;
	token: string;
	refreshToken: string;
	/** Answer the Help Center's "my token expired" with a new one. */
	handleRefresh: boolean;
}

export interface DemoState {
	server: ServerConfig;
	customer: Customer;
	/** JSON of the ticket fields to prefill, or empty. */
	formInitializers: string;
	panels: PanelConfig[];
}

export type LogTone = 'info' | 'good' | 'bad';

export interface LogEntry {
	id: number;
	time: string;
	source: string;
	message: string;
	tone: LogTone;
}
