/**
 * The whole React integration, in one hook. Nothing here is specific to this demo: copy the
 * file into your own app, give it an `Actimo360` and the three ids, and put `ref` on an
 * element that has a height.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
	isHelpCenterError,
	type Actimo360,
	type HelpCenter,
	type HelpCenterError,
	type HelpCenterIds,
	type HelpCenterState,
	type TokenProvider,
	type User
} from '@actimo360/web-sdk';

/** Everything that can change while a Help Center is on the screen. */
export interface HelpCenterSettings {
	/** The customer, or `null` for "logged out". */
	user?: User | null;
	token?: string | TokenProvider | null;
	refreshToken?: string | TokenProvider | null;
	/** Called when the Help Center says its token stopped working. Return a fresh one. */
	onRefreshToken?: TokenProvider | null;
	/** Tags put on the tickets the customer creates. */
	categoryTags?: readonly string[];
	/** Tags that choose which topics are shown. Changing them reloads the Help Center. */
	filterTags?: readonly string[];
	/** Ticket fields to fill in advance. */
	formInitializers?: Record<string, unknown> | null;
}

export interface UseHelpCenterOptions extends HelpCenterSettings {
	/** Created once per app, at module scope. */
	actimo360: Actimo360;
	ids: HelpCenterIds;
	/** `false` takes it off the screen but keeps its settings. Default: `true`. */
	visible?: boolean;
	/** How long to wait before `slow` turns true. The SDK itself sets no limit. Default: 15 s. */
	slowAfterMs?: number;
	/** Told about everything the Help Center does, for a log or your own telemetry. */
	onEvent?: (event: HelpCenterActivity) => void;
}

export interface HelpCenterActivity {
	kind: 'ready' | 'error' | 'call';
	message: string;
}

export interface UseHelpCenterResult {
	/** Put this on the element that should hold the Help Center. Give that element a height. */
	ref: (element: HTMLDivElement | null) => void;
	/** `null` while the ids are incomplete or wrong; `error` then says why. */
	helpCenter: HelpCenter | null;
	state: HelpCenterState;
	/** The last failure, cleared when the Help Center becomes ready. */
	error: HelpCenterError | null;
	/**
	 * `true` when it has not opened within `slowAfterMs`. A browser does not say why a frame stays
	 * empty, so the SDK reports nothing. It may still open later, which turns this off again.
	 */
	slow: boolean;
	/** Throw this Help Center away and ask the SDK for a brand new one. */
	reset: () => void;
}

const asHelpCenterError = (value: unknown): HelpCenterError =>
	isHelpCenterError(value) ? value : (new Error(String(value)) as unknown as HelpCenterError);

export const describeError = (error: HelpCenterError): string =>
	`${error.code ?? 'ERROR'}: ${error.message}${error.hint ? ` — ${error.hint}` : ''}`;

/** Runs `apply` whenever `key` changes, reporting a rejected value instead of crashing. */
function useApply(
	helpCenter: HelpCenter | null,
	key: string,
	apply: (helpCenter: HelpCenter) => void,
	report: (error: HelpCenterError) => void
): void {
	const latest = useRef({ apply, report });
	latest.current = { apply, report };
	useEffect(() => {
		if (!helpCenter) return;
		try {
			latest.current.apply(helpCenter);
		} catch (thrown) {
			latest.current.report(asHelpCenterError(thrown));
		}
		// `key` stands for the value; `apply` always reads the newest one.
	}, [helpCenter, key]);
}

/** The SDK adds and removes tags one by one, so each change is sent as a difference. */
function useTags(
	helpCenter: HelpCenter | null,
	kind: 'categoryTags' | 'filterTags',
	tags: readonly string[],
	report: (error: HelpCenterError) => void
): void {
	const applied = useRef<{ owner: HelpCenter | null; tags: string[] }>({ owner: null, tags: [] });
	useApply(
		helpCenter,
		tags.join(', '),
		(target) => {
			const previous = applied.current.owner === target ? applied.current.tags : [];
			const added = tags.filter((tag) => !previous.includes(tag));
			const removed = previous.filter((tag) => !tags.includes(tag));
			if (kind === 'categoryTags') {
				if (added.length) target.addCategoryTags(...added);
				if (removed.length) target.removeCategoryTags(...removed);
			} else {
				if (added.length) target.addFilterTags(...added);
				if (removed.length) target.removeFilterTags(...removed);
			}
			applied.current = { owner: target, tags: [...tags] };
		},
		report
	);
}

export function useHelpCenter(options: UseHelpCenterOptions): UseHelpCenterResult {
	const { actimo360, ids, visible = true, slowAfterMs = 15_000 } = options;
	const { tenantSlug, portalId, treeId, name } = ids;

	const [generation, setGeneration] = useState(0);
	const [element, setElement] = useState<HTMLDivElement | null>(null);
	const [state, setState] = useState<HelpCenterState>('idle');
	const [error, setError] = useState<HelpCenterError | null>(null);

	const [slow, setSlow] = useState(false);

	const notify = useRef(options.onEvent);
	notify.current = options.onEvent;

	const report = useCallback((failure: HelpCenterError) => {
		setError(failure);
		notify.current?.({ kind: 'error', message: describeError(failure) });
	}, []);

	// The SDK hands back the same Help Center for the same ids and name, so a re-render — or
	// React Strict Mode's second effect — continues with the one that already exists.
	const resolved = useMemo(() => {
		try {
			const helpCenter = actimo360.helpCenter(
				name ? { tenantSlug, portalId, treeId, name } : { tenantSlug, portalId, treeId }
			);
			return { helpCenter, failure: null as HelpCenterError | null };
		} catch (thrown) {
			return { helpCenter: null, failure: asHelpCenterError(thrown) };
		}
		// `generation` lets reset() ask for a new one after destroy().
	}, [actimo360, tenantSlug, portalId, treeId, name, generation]);

	const { helpCenter, failure } = resolved;

	useEffect(() => {
		setError(failure);
		if (!helpCenter) setState('idle');
	}, [helpCenter, failure]);

	useEffect(() => {
		if (!helpCenter) return;
		const onReady = ({ readyAfterMs }: { readyAfterMs: number }) => {
			setError(null);
			setState(helpCenter.state);
			notify.current?.({ kind: 'ready', message: `ready after ${readyAfterMs} ms` });
		};
		const onError = (thrown: HelpCenterError) => {
			setState(helpCenter.state);
			report(thrown);
		};
		helpCenter.on('ready', onReady).on('error', onError);
		return () => {
			helpCenter.off('ready', onReady).off('error', onError);
		};
	}, [helpCenter, report]);

	// Settings first, so the Help Center already has them when it asks for its context.
	const { user = null, token = null, refreshToken = null, onRefreshToken = null } = options;
	const formInitializers = options.formInitializers ?? null;

	useApply(helpCenter, JSON.stringify(user), (target) => target.user(user), report);
	useApply(
		helpCenter,
		typeof token === 'function' ? 'fn' : String(token),
		(target) => target.token(token),
		report
	);
	useApply(
		helpCenter,
		typeof refreshToken === 'function' ? 'fn' : String(refreshToken),
		(target) => target.refreshToken(refreshToken),
		report
	);
	useApply(
		helpCenter,
		onRefreshToken ? 'on' : 'off',
		(target) =>
			target.onRefreshToken(
				onRefreshToken === null
					? null
					: () => {
							notify.current?.({ kind: 'call', message: 'the page asked for a new token' });
							return onRefreshToken();
						}
			),
		report
	);
	useApply(
		helpCenter,
		JSON.stringify(formInitializers),
		(target) => target.formInitializers(formInitializers),
		report
	);
	useTags(helpCenter, 'categoryTags', options.categoryTags ?? [], report);
	useTags(helpCenter, 'filterTags', options.filterTags ?? [], report);

	// Then put it on the screen, and take it off again when the component goes away.
	useEffect(() => {
		if (!helpCenter || !element || !visible) return;
		try {
			helpCenter.mount(element).render();
			setError(null);
			notify.current?.({ kind: 'call', message: 'mount().render()' });
		} catch (thrown) {
			report(asHelpCenterError(thrown));
		}
		setState(helpCenter.state);
		return () => {
			try {
				helpCenter.unmount();
				setState(helpCenter.state);
			} catch {
				// Already destroyed: there is nothing left to take off the screen.
			}
		};
	}, [helpCenter, element, visible, report]);

	useEffect(() => {
		setSlow(false);
		if (!helpCenter || !element || !visible || state !== 'loading') return;
		const timer = setTimeout(() => {
			setSlow(true);
			notify.current?.({ kind: 'error', message: `not open after ${slowAfterMs} ms` });
		}, slowAfterMs);
		return () => clearTimeout(timer);
	}, [helpCenter, element, visible, state, slowAfterMs]);

	const reset = useCallback(() => {
		try {
			helpCenter?.destroy();
			notify.current?.({ kind: 'call', message: 'destroy()' });
		} catch {
			// Destroying twice is allowed.
		}
		setGeneration((value) => value + 1);
	}, [helpCenter]);

	return { ref: setElement, helpCenter, state, error, slow, reset };
}
