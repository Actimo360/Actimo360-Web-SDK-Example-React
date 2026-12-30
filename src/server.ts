import type { ServerConfig } from './types';

/** Where the SDK looks when it gets no `baseUrl`. Only used here to describe that in the demo. */
export const LIVE_SERVER = 'https://dash.actimo360.com';

/** The server behind the local proxy (vite.config.ts), or empty. Always empty in a build. */
const PROXY_TARGET = __HELP_CENTER_PROXY__;

/**
 * The `baseUrl` this demo gives the SDK. While the local proxy is on, an empty field means this
 * app's own address, because that is where the proxy serves the Help Center. Otherwise it stays
 * `undefined` and the SDK uses the live server, as it does in a customer's app.
 */
export const sdkBaseUrl = (server: ServerConfig): string | undefined =>
	server.baseUrl.trim() || (PROXY_TARGET ? window.location.origin : undefined);

/** The `baseUrl` a real app would pass for the same server; `undefined` for the live one. */
export function customerBaseUrl(server: ServerConfig): string | undefined {
	const url = server.baseUrl.trim() || PROXY_TARGET;
	return url && url.replace(/\/+$/, '') !== LIVE_SERVER ? url : undefined;
}

/** The server that ends up answering, for the screen. */
export const serverLabel = (server: ServerConfig): string => {
	if (server.baseUrl.trim()) return server.baseUrl.trim();
	return PROXY_TARGET ? `${PROXY_TARGET} (through the local proxy)` : LIVE_SERVER;
};
