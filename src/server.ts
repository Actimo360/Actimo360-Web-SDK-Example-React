import type { ServerConfig } from './types';

/**
 * The two servers built into the SDK, only to describe them on the screen. The SDK holds the
 * addresses itself: an app chooses one with `env` and never types an address.
 */
const SERVERS: Record<ServerConfig['env'], string> = {
	prod: 'https://dash.actimo360.com',
	dev: 'https://d-dash.actbee.xyz'
};

export const isEnv = (value: unknown): value is ServerConfig['env'] =>
	value === 'prod' || value === 'dev';

/** The server that answers, for the screen. */
export const serverLabel = (server: ServerConfig): string => SERVERS[server.env];
