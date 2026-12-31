import { isEnv } from './server';
import type { Customer, DemoState, PanelConfig, ServerConfig } from './types';

const STORAGE_KEY = 'actimo360-sdk-demo/v3';

const env = import.meta.env;
const text = (value: unknown): string => (typeof value === 'string' ? value : '');

let counter = 0;
export const newId = (): string => `hc${++counter}_${Math.random().toString(36).slice(2, 7)}`;

export function newPanel(overrides: Partial<PanelConfig> = {}): PanelConfig {
	return {
		id: newId(),
		label: '',
		treeId: '',
		tenantSlug: '',
		portalId: '',
		filterTags: '',
		categoryTags: '',
		visible: true,
		...overrides
	};
}

function emptyCustomer(): Customer {
	return {
		signedIn: false,
		name: '',
		email: '',
		phone: '',
		externalId: '',
		metadata: '',
		token: '',
		refreshToken: '',
		handleRefresh: false
	};
}

function defaultState(): DemoState {
	const panels = [newPanel({ label: 'Main', treeId: text(env.VITE_TREE_ID) })];
	if (text(env.VITE_TREE_ID_2)) {
		panels.push(newPanel({ label: 'Second', treeId: text(env.VITE_TREE_ID_2) }));
	}
	return {
		server: {
			env: isEnv(env.VITE_ENV) ? env.VITE_ENV : 'prod',
			debug: Boolean(env.DEV),
			tenantSlug: text(env.VITE_TENANT_SLUG),
			portalId: text(env.VITE_PORTAL_ID)
		},
		customer: emptyCustomer(),
		formInitializers: '',
		panels
	};
}

/**
 * Restores the last session from this browser, so a demo survives a page reload.
 * Tokens are deliberately never written to storage.
 */
export function loadState(): DemoState {
	const fallback = defaultState();
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return fallback;
		const saved = JSON.parse(raw) as Partial<DemoState>;
		const panels = Array.isArray(saved.panels) && saved.panels.length ? saved.panels : null;
		const server = { ...fallback.server, ...saved.server };
		if (!isEnv(server.env)) server.env = fallback.server.env;
		return {
			server,
			customer: { ...emptyCustomer(), ...saved.customer, token: '', refreshToken: '' },
			formInitializers: text(saved.formInitializers),
			panels: panels ? panels.map((panel) => newPanel(panel)) : fallback.panels
		};
	} catch {
		return fallback;
	}
}

export function saveState(state: DemoState): void {
	try {
		const { token: _t, refreshToken: _r, ...customer } = state.customer;
		localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, customer }));
	} catch {
		// A browser with storage turned off only loses the convenience.
	}
}

export function forgetSavedState(): void {
	try {
		localStorage.removeItem(STORAGE_KEY);
	} catch {
		// nothing to do
	}
}

/** `"vip, web portal"` becomes `['vip', 'web portal']`. Blank entries are dropped. */
export const toTags = (value: string): string[] =>
	value
		.split(',')
		.map((tag) => tag.trim())
		.filter(Boolean);

/** Parses a JSON object field of the form. Returns the problem instead of throwing. */
export function parseJsonObject(
	value: string
): { ok: true; value: Record<string, unknown> | null } | { ok: false; problem: string } {
	if (!value.trim()) return { ok: true, value: null };
	let parsed: unknown;
	try {
		parsed = JSON.parse(value);
	} catch (error) {
		return { ok: false, problem: (error as Error).message };
	}
	if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
		return { ok: false, problem: 'must be a JSON object, for example {"plan":"pro"}' };
	}
	return { ok: true, value: parsed as Record<string, unknown> };
}

/** The three ids this panel actually uses: its own, or the ones from the Server card. */
export function idsOf(
	panel: PanelConfig,
	server: ServerConfig
): { tenantSlug: string; portalId: string; treeId: string } {
	return {
		tenantSlug: panel.tenantSlug.trim() || server.tenantSlug.trim(),
		portalId: panel.portalId.trim() || server.portalId.trim(),
		treeId: panel.treeId.trim()
	};
}

/**
 * Two panels with the same three ids are one Help Center to the SDK, so the demo warns instead
 * of quietly leaving one of them empty.
 */
export function duplicateKeys(panels: PanelConfig[], server: ServerConfig): Set<string> {
	const seen = new Map<string, string>();
	const clashes = new Set<string>();
	for (const panel of panels) {
		const ids = idsOf(panel, server);
		if (!ids.tenantSlug || !ids.portalId || !ids.treeId) continue;
		const key = JSON.stringify([ids.tenantSlug, ids.portalId, ids.treeId]);
		const first = seen.get(key);
		if (first === undefined) seen.set(key, panel.id);
		else {
			clashes.add(first);
			clashes.add(panel.id);
		}
	}
	return clashes;
}
