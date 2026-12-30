import { useCallback, useMemo } from 'react';
import type { Actimo360, HelpCenterIds } from '@actimo360/web-sdk';
import { serverLabel } from '../server';
import { idsOf, toTags } from '../state';
import type { PanelConfig, ServerConfig } from '../types';
import { describeError, useHelpCenter, type HelpCenterActivity } from '../useHelpCenter';
import type { HelpCenterSettings } from '../useHelpCenter';
import { StateBadge } from './ui';

export function HelpCenterPanel({
	actimo360,
	panel,
	server,
	settings,
	duplicate,
	onEvent,
	onToggleVisible
}: {
	actimo360: Actimo360;
	panel: PanelConfig;
	server: ServerConfig;
	/** True when another panel resolves to the same Help Center, which would leave this one blank. */
	duplicate: boolean;
	/** Customer, tokens and ticket fields, shared by every Help Center in the demo. */
	settings: HelpCenterSettings;
	onEvent: (source: string, event: HelpCenterActivity) => void;
	onToggleVisible: () => void;
}) {
	const resolved = idsOf(panel, server);
	const missing = (['tenantSlug', 'portalId', 'treeId'] as const).filter(
		(key) => !resolved[key]
	);
	const title = panel.label.trim() || resolved.treeId || 'Help Center';

	const ids = useMemo<HelpCenterIds>(
		() =>
			resolved.name
				? {
						tenantSlug: resolved.tenantSlug,
						portalId: resolved.portalId,
						treeId: resolved.treeId,
						name: resolved.name
					}
				: {
						tenantSlug: resolved.tenantSlug,
						portalId: resolved.portalId,
						treeId: resolved.treeId
					},
		[resolved.tenantSlug, resolved.portalId, resolved.treeId, resolved.name]
	);

	const notify = useCallback(
		(event: HelpCenterActivity) => onEvent(title, event),
		[onEvent, title]
	);

	const categoryTags = useMemo(() => toTags(panel.categoryTags), [panel.categoryTags]);
	const filterTags = useMemo(() => toTags(panel.filterTags), [panel.filterTags]);

	const { ref, state, error, slow, reset } = useHelpCenter({
		...settings,
		actimo360,
		ids,
		visible: panel.visible && missing.length === 0,
		categoryTags,
		filterTags,
		onEvent: notify
	});

	const overlay =
		missing.length > 0
			? { strong: 'Not enough ids yet', detail: `Fill in ${missing.join(', ')} on the left.` }
			: !panel.visible
				? { strong: 'Off the screen', detail: 'unmount() was called; the settings are kept.' }
				: error
					? { strong: error.code ?? 'Error', detail: describeError(error) }
					: duplicate
						? {
								strong: 'Shared with another panel',
								detail:
									'Same tenant, portal, tree and label, so the SDK hands both panels one Help Center and only the last one to mount shows it. Change the Label on the left.'
							}
						: state !== 'ready'
							? slow
								? {
										strong: 'Still not open',
										detail: `${serverLabel(server)} has not answered. Check the ids, and that this website is on the portal’s allowed list.`
									}
								: { strong: 'Loading…', detail: serverLabel(server) }
							: null;

	return (
		<section className="card panel">
			<header>
				<h3>{title}</h3>
				<span className="chip" title={resolved.treeId}>
					{resolved.treeId || 'no tree id'}
				</span>
				<span className="spacer" />
				<StateBadge state={state} failed={Boolean(error) && missing.length === 0} />
			</header>
			<div className="frame">
				<div ref={ref} />
				{overlay ? (
					<div className={error || (slow && state !== 'ready') ? 'overlay failed' : 'overlay'}>
						<strong>{overlay.strong}</strong>
						<span>{overlay.detail}</span>
						{!error && slow && state !== 'ready' ? (
							<span>This website is {window.location.origin}</span>
						) : null}
					</div>
				) : null}
			</div>
			<footer>
				<button className="small" onClick={onToggleVisible}>
					{panel.visible ? 'Unmount' : 'Render'}
				</button>
				<button
					className="small"
					onClick={reset}
					title="destroy() this Help Center and ask the SDK for a new one"
				>
					Destroy and rebuild
				</button>
				<span className="spacer" />
				{filterTags.length ? (
					<span className="chip">topics: {filterTags.join(', ')}</span>
				) : null}
				{categoryTags.length ? (
					<span className="chip">tickets: {categoryTags.join(', ')}</span>
				) : null}
			</footer>
		</section>
	);
}
