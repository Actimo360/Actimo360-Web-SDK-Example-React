import { serverLabel } from '../server';
import type { Customer, PanelConfig, ServerConfig } from '../types';
import { parseJsonObject } from '../state';
import { Card, Check, Choice, JsonField, Message, TextField } from './ui';

export function Sidebar({
	server,
	customer,
	formInitializers,
	panels,
	duplicates,
	serverProblem,
	onServer,
	onCustomer,
	onFormInitializers,
	onPanel,
	onAddPanel,
	onRemovePanel,
	onReset
}: {
	server: ServerConfig;
	customer: Customer;
	formInitializers: string;
	panels: PanelConfig[];
	duplicates: Set<string>;
	serverProblem: string | null;
	onServer: (patch: Partial<ServerConfig>) => void;
	onCustomer: (patch: Partial<Customer>) => void;
	onFormInitializers: (value: string) => void;
	onPanel: (id: string, patch: Partial<PanelConfig>) => void;
	onAddPanel: () => void;
	onRemovePanel: (id: string) => void;
	onReset: () => void;
}) {
	const metadata = parseJsonObject(customer.metadata);
	const initializers = parseJsonObject(formInitializers);

	return (
		<aside className="sidebar">
			<Card
				title="Server"
				actions={
					<button className="ghost small" onClick={onReset} title="Clear every field">
						Reset
					</button>
				}
			>
				<Choice
					label="Server (env)"
					value={server.env}
					options={[
						{ value: 'prod', label: 'prod — the live server' },
						{ value: 'dev', label: 'dev — the test server' }
					]}
					onChange={(env) => onServer({ env })}
					hint={`${serverLabel(server)}. The ids belong to one server.`}
				/>
				<div className="row">
					<TextField
						label="Tenant slug"
						value={server.tenantSlug}
						onCommit={(tenantSlug) => onServer({ tenantSlug })}
						placeholder="acme"
					/>
					<TextField
						label="Portal id"
						value={server.portalId}
						onCommit={(portalId) => onServer({ portalId })}
						placeholder="support"
					/>
				</div>
				<Check
					label="Log what the SDK does to the console"
					checked={server.debug}
					onChange={(debug) => onServer({ debug })}
				/>
				{serverProblem ? <Message tone="bad">{serverProblem}</Message> : null}
			</Card>

			<Card
				title={`Help Centers (${panels.length})`}
				actions={
					<button className="small" onClick={onAddPanel}>
						Add
					</button>
				}
			>
				<p className="note">
					Each one is a separate Help Center with its own tree and tags. Press Enter or click
					away to apply a change.
				</p>
				{panels.map((panel, index) => (
					<PanelFields
						key={panel.id}
						panel={panel}
						index={index}
						duplicate={duplicates.has(panel.id)}
						canRemove={panels.length > 1}
						onChange={(patch) => onPanel(panel.id, patch)}
						onRemove={() => onRemovePanel(panel.id)}
					/>
				))}
			</Card>

			<Card title="Customer">
				<Check
					label="Signed in"
					checked={customer.signedIn}
					onChange={(signedIn) => onCustomer({ signedIn })}
				/>
				<p className="note">
					Applied to every Help Center at once. Signing in or out reloads them, which is what the
					SDK does in a real app on login and logout.
				</p>
				{customer.signedIn ? (
					<>
						<div className="row">
							<TextField
								label="Name"
								value={customer.name}
								onCommit={(name) => onCustomer({ name })}
								placeholder="Alex Doe"
							/>
							<TextField
								label="Email"
								value={customer.email}
								onCommit={(email) => onCustomer({ email })}
								placeholder="alex@example.com"
							/>
						</div>
						<div className="row">
							<TextField
								label="Phone"
								value={customer.phone}
								onCommit={(phone) => onCustomer({ phone })}
								placeholder="+1 555 0100"
							/>
							<TextField
								label="External id"
								value={customer.externalId}
								onCommit={(externalId) => onCustomer({ externalId })}
								placeholder="user_1842"
							/>
						</div>
						<TextField
							label="Token"
							value={customer.token}
							onCommit={(token) => onCustomer({ token })}
							placeholder="the customer's access token"
							secret
							hint="Never stored in this browser. Sent only to the server above."
						/>
						<details className="advanced">
							<summary>More</summary>
							<div>
								<TextField
									label="Refresh token"
									value={customer.refreshToken}
									onCommit={(refreshToken) => onCustomer({ refreshToken })}
									secret
								/>
								<Check
									label="Answer the Help Center when its token expires"
									checked={customer.handleRefresh}
									onChange={(handleRefresh) => onCustomer({ handleRefresh })}
								/>
								<JsonField
									label="Metadata (JSON)"
									value={customer.metadata}
									onCommit={(value) => onCustomer({ metadata: value })}
									placeholder={'{ "plan": "pro" }'}
									problem={metadata.ok ? undefined : metadata.problem}
								/>
							</div>
						</details>
					</>
				) : null}
			</Card>

			<Card title="Ticket form">
				<JsonField
					label="Fields to fill in advance (JSON)"
					value={formInitializers}
					onCommit={onFormInitializers}
					placeholder={'{ "subject": "Order #1842" }'}
					problem={initializers.ok ? undefined : initializers.problem}
				/>
			</Card>
		</aside>
	);
}

function PanelFields({
	panel,
	index,
	duplicate,
	canRemove,
	onChange,
	onRemove
}: {
	panel: PanelConfig;
	index: number;
	duplicate: boolean;
	canRemove: boolean;
	onChange: (patch: Partial<PanelConfig>) => void;
	onRemove: () => void;
}) {
	return (
		<section className="card">
			<header>
				<h3>{panel.label.trim() || `Help Center ${index + 1}`}</h3>
				<span className="spacer" />
				<button
					className="ghost small"
					onClick={() => onChange({ visible: !panel.visible })}
					title={panel.visible ? 'Take it off the screen' : 'Put it back on the screen'}
				>
					{panel.visible ? 'Hide' : 'Show'}
				</button>
				<button className="ghost small" onClick={onRemove} disabled={!canRemove}>
					Remove
				</button>
			</header>
			<div className="body">
				<div className="row">
					<TextField
						label="Label"
						value={panel.label}
						onCommit={(label) => onChange({ label })}
						placeholder="Main"
						hint="Only a title in this demo."
					/>
					<TextField
						label="Tree id"
						value={panel.treeId}
						onCommit={(treeId) => onChange({ treeId })}
						placeholder="faq"
					/>
				</div>
				<div className="row">
					<TextField
						label="Topic tags"
						value={panel.filterTags}
						onCommit={(filterTags) => onChange({ filterTags })}
						placeholder="billing, shipping"
						hint="Chooses topics. Reloads."
					/>
					<TextField
						label="Ticket tags"
						value={panel.categoryTags}
						onCommit={(categoryTags) => onChange({ categoryTags })}
						placeholder="vip"
						hint="Put on new tickets."
					/>
				</div>
				<details className="advanced">
					<summary>Use a different tenant or portal</summary>
					<div className="row">
						<TextField
							label="Tenant slug"
							value={panel.tenantSlug}
							onCommit={(tenantSlug) => onChange({ tenantSlug })}
							placeholder="inherit"
						/>
						<TextField
							label="Portal id"
							value={panel.portalId}
							onCommit={(portalId) => onChange({ portalId })}
							placeholder="inherit"
						/>
					</div>
				</details>
				{duplicate ? (
					<Message tone="warn">
						Another Help Center has the same tenant, portal and tree, so the SDK treats them
						as one. Give this one a different <code>Tree id</code>.
					</Message>
				) : null}
			</div>
		</section>
	);
}
