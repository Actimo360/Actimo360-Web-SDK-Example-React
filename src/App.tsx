import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Actimo360, isHelpCenterError, type User } from '@actimo360/web-sdk';
import { buildCode, CodePreview } from './components/CodePreview';
import { EventLog } from './components/EventLog';
import { HelpCenterPanel } from './components/HelpCenterPanel';
import { Sidebar } from './components/Sidebar';
import { Message } from './components/ui';
import {
	duplicateKeys,
	forgetSavedState,
	loadState,
	newPanel,
	parseJsonObject,
	saveState
} from './state';
import { sdkBaseUrl } from './server';
import type { Customer, DemoState, LogEntry, PanelConfig, ServerConfig } from './types';
import { describeError, type HelpCenterActivity, type HelpCenterSettings } from './useHelpCenter';

const MAX_LOG = 200;

function buildUser(customer: Customer): User {
	const user: User = {};
	if (customer.name.trim()) user.name = customer.name.trim();
	if (customer.email.trim()) user.email = customer.email.trim();
	if (customer.phone.trim()) user.phone = customer.phone.trim();
	if (customer.externalId.trim()) user.externalId = customer.externalId.trim();
	const metadata = parseJsonObject(customer.metadata);
	if (metadata.ok && metadata.value) user.metadata = metadata.value;
	return user;
}

export function App() {
	const [state, setState] = useState<DemoState>(loadState);
	const [log, setLog] = useState<LogEntry[]>([]);
	const [tab, setTab] = useState<'events' | 'code'>('events');
	const logId = useRef(0);

	const { server, customer, panels, formInitializers } = state;

	useEffect(() => saveState(state), [state]);

	const addLog = useCallback((source: string, event: HelpCenterActivity) => {
		setLog((previous) =>
			[
				{
					id: ++logId.current,
					time: new Date().toLocaleTimeString(),
					source,
					message: event.message,
					tone: event.kind === 'error' ? 'bad' : event.kind === 'ready' ? 'good' : 'info'
				} as LogEntry,
				...previous
			].slice(0, MAX_LOG)
		);
	}, []);

	// One per app, rebuilt only when the server address or the debug flag changes.
	const baseUrl = sdkBaseUrl(server);
	const actimo360 = useMemo(() => {
		try {
			return {
				client: new Actimo360({
					baseUrl,
					debug: server.debug
				}),
				problem: null as string | null
			};
		} catch (thrown) {
			return {
				client: null,
				problem: isHelpCenterError(thrown) ? describeError(thrown) : String(thrown)
			};
		}
	}, [baseUrl, server.debug]);

	// A stable handler that always reads the token field as it is right now.
	const customerRef = useRef(customer);
	customerRef.current = customer;
	const renewToken = useMemo(() => () => customerRef.current.token.trim() || null, []);

	const settings = useMemo<HelpCenterSettings>(() => {
		const initializers = parseJsonObject(formInitializers);
		return {
			user: customer.signedIn ? buildUser(customer) : null,
			token: customer.signedIn ? customer.token.trim() || null : null,
			refreshToken: customer.signedIn ? customer.refreshToken.trim() || null : null,
			onRefreshToken: customer.signedIn && customer.handleRefresh ? renewToken : null,
			formInitializers: initializers.ok ? initializers.value : null
		};
	}, [customer, formInitializers, renewToken]);

	const duplicates = useMemo(() => duplicateKeys(panels, server), [panels, server]);
	const code = useMemo(() => buildCode(state), [state]);

	const patchServer = useCallback(
		(patch: Partial<ServerConfig>) =>
			setState((previous) => ({ ...previous, server: { ...previous.server, ...patch } })),
		[]
	);
	const patchCustomer = useCallback(
		(patch: Partial<Customer>) =>
			setState((previous) => ({ ...previous, customer: { ...previous.customer, ...patch } })),
		[]
	);
	const patchPanel = useCallback(
		(id: string, patch: Partial<PanelConfig>) =>
			setState((previous) => ({
				...previous,
				panels: previous.panels.map((panel) =>
					panel.id === id ? { ...panel, ...patch } : panel
				)
			})),
		[]
	);
	const addPanel = useCallback(
		() =>
			setState((previous) => ({
				...previous,
				panels: [...previous.panels, newPanel({ label: `Help Center ${previous.panels.length + 1}` })]
			})),
		[]
	);
	const removePanel = useCallback(
		(id: string) =>
			setState((previous) => ({
				...previous,
				panels: previous.panels.filter((panel) => panel.id !== id)
			})),
		[]
	);
	const resetAll = useCallback(() => {
		forgetSavedState();
		setState(loadState());
		setLog([]);
	}, []);

	return (
		<div className="app">
			<header className="topbar">
				<h1>Actimo360 Help Center</h1>
				<span className="pkg">@actimo360/web-sdk</span>
				<span className="spacer" />
				<span className="chip">
					{panels.filter((panel) => panel.visible).length} of {panels.length} on the screen
				</span>
			</header>

			<div className="layout">
				<Sidebar
					server={server}
					customer={customer}
					formInitializers={formInitializers}
					panels={panels}
					duplicates={duplicates}
					serverProblem={actimo360.problem}
					onServer={patchServer}
					onCustomer={patchCustomer}
					onFormInitializers={(value) =>
						setState((previous) => ({ ...previous, formInitializers: value }))
					}
					onPanel={patchPanel}
					onAddPanel={addPanel}
					onRemovePanel={removePanel}
					onReset={resetAll}
				/>

				<main className="stage">
					{actimo360.client === null ? (
						<Message tone="bad">{actimo360.problem}</Message>
					) : panels.length === 0 ? (
						<div className="empty">
							<strong>No Help Centers</strong>
							<span>Add one on the left to see it here.</span>
						</div>
					) : (
						<div className="panels">
							{panels.map((panel) => (
								<HelpCenterPanel
									key={panel.id}
									actimo360={actimo360.client}
									panel={panel}
									server={server}
									settings={settings}
									duplicate={duplicates.has(panel.id)}
									onEvent={addLog}
									onToggleVisible={() => patchPanel(panel.id, { visible: !panel.visible })}
								/>
							))}
						</div>
					)}

					<section className="card">
						<header>
							<div className="tabs" role="tablist">
								<button
									role="tab"
									aria-selected={tab === 'events'}
									onClick={() => setTab('events')}
								>
									Events
								</button>
								<button role="tab" aria-selected={tab === 'code'} onClick={() => setTab('code')}>
									Code
								</button>
							</div>
							<span className="spacer" />
							{tab === 'events' ? (
								<button className="ghost small" onClick={() => setLog([])} disabled={!log.length}>
									Clear
								</button>
							) : (
								<button
									className="ghost small"
									onClick={() => void navigator.clipboard?.writeText(code)}
								>
									Copy
								</button>
							)}
						</header>
						{tab === 'events' ? <EventLog entries={log} /> : <CodePreview code={code} />}
					</section>
				</main>
			</div>
		</div>
	);
}
