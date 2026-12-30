import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// Nothing here is needed to use the SDK: `@actimo360/web-sdk` comes from node_modules through its
// own `exports` map, exactly as it does in a project that installed it from npm.
//
// The proxy is for local work. An Actimo360 server only lets websites on its allowed list show the
// Help Center, and localhost ports are usually not on it. With HELP_CENTER_PROXY set and "Base URL"
// left empty, the demo passes this app's own address as `baseUrl`, so it opens on any port.
// Only `npm run dev` does this; a build talks to the server directly, like a real website.
// The server still checks the address of this app before it verifies a signed-in customer.
export default defineConfig(({ command, mode }) => {
	const target = loadEnv(mode, '.', 'HELP_CENTER_').HELP_CENTER_PROXY;
	const proxy = target
		? Object.fromEntries(
				// The page, its scripts and styles, and the public API it calls.
				['/embed/', '/_app/', '/pb/'].map((path) => [path, { target, changeOrigin: true }])
			)
		: undefined;
	return {
		plugins: [react()],
		define: { __HELP_CENTER_PROXY__: JSON.stringify(command === 'serve' ? (target ?? '') : '') },
		server: { port: 5173, proxy },
		preview: { port: 5173 }
	};
});
