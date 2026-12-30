import { customerBaseUrl } from '../server';
import { idsOf, parseJsonObject, toTags } from '../state';
import type { Customer, DemoState } from '../types';

/** Single-quoted, to match the rest of the snippet. */
const quote = (value: string): string => `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

const objectLiteral = (entries: [string, string][]): string =>
	`{ ${entries.map(([key, value]) => `${key}: ${value}`).join(', ')} }`;

function userLiteral(customer: Customer): string | null {
	if (!customer.signedIn) return 'null';
	const entries: [string, string][] = [];
	if (customer.name.trim()) entries.push(['name', quote(customer.name.trim())]);
	if (customer.email.trim()) entries.push(['email', quote(customer.email.trim())]);
	if (customer.phone.trim()) entries.push(['phone', quote(customer.phone.trim())]);
	if (customer.externalId.trim()) entries.push(['externalId', quote(customer.externalId.trim())]);
	const metadata = parseJsonObject(customer.metadata);
	if (metadata.ok && metadata.value) entries.push(['metadata', JSON.stringify(metadata.value)]);
	return entries.length ? objectLiteral(entries) : '{}';
}

/** Writes out the SDK calls the demo is making right now, ready to paste into an app. */
export function buildCode(state: DemoState): string {
	const { server, customer, panels } = state;
	const lines: string[] = ["import { Actimo360 } from '@actimo360/web-sdk';", ''];

	const options: [string, string][] = [];
	const baseUrl = customerBaseUrl(server);
	if (baseUrl) options.push(['baseUrl', quote(baseUrl)]);
	if (server.debug) options.push(['debug', 'true']);
	lines.push('// Once per app, at module scope. Nothing touches the page until render().');
	if (!baseUrl) lines.push('// No baseUrl: the SDK uses the live Actimo360 server.');
	lines.push(
		options.length
			? `export const actimo360 = new Actimo360(${objectLiteral(options)});`
			: 'export const actimo360 = new Actimo360();'
	);

	for (const panel of panels) {
		const ids = idsOf(panel, server);
		if (!ids.tenantSlug || !ids.portalId || !ids.treeId) continue;
		const idEntries: [string, string][] = [
			['tenantSlug', quote(ids.tenantSlug)],
			['portalId', quote(ids.portalId)],
			['treeId', quote(ids.treeId)]
		];
		if (ids.name) idEntries.push(['name', quote(ids.name)]);

		const calls = [`.helpCenter(${objectLiteral(idEntries)})`];
		const user = userLiteral(customer);
		if (user) calls.push(`.user(${user})`);
		if (customer.signedIn && customer.token.trim()) {
			calls.push('.token(() => auth.accessToken())');
		}
		if (customer.signedIn && customer.refreshToken.trim()) {
			calls.push('.refreshToken(() => auth.refreshToken())');
		}
		if (customer.signedIn && customer.handleRefresh) {
			calls.push('.onRefreshToken(() => auth.renewAccessToken())');
		}
		const category = toTags(panel.categoryTags);
		if (category.length) calls.push(`.addCategoryTags(${category.map(quote).join(', ')})`);
		const filter = toTags(panel.filterTags);
		if (filter.length) calls.push(`.addFilterTags(${filter.map(quote).join(', ')})`);
		const initializers = parseJsonObject(state.formInitializers);
		if (initializers.ok && initializers.value) {
			calls.push(`.formInitializers(${JSON.stringify(initializers.value)})`);
		}
		calls.push(`.mount('#${slug(ids.name ?? ids.treeId)}')`);
		calls.push('.render();');

		lines.push('');
		lines.push(`// ${panel.label.trim() || ids.treeId}`);
		lines.push(`actimo360\n\t${calls.join('\n\t')}`);
	}

	lines.push('');
	lines.push('// In React, see src/useHelpCenter.ts in this repository: it does the same thing');
	lines.push('// inside an effect and calls unmount() when the component goes away.');
	return lines.join('\n');
}

const slug = (value: string): string =>
	`help-center-${value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'portal'}`;

export function CodePreview({ code }: { code: string }) {
	return <pre className="code">{code}</pre>;
}
