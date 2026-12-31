import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Nothing here is needed to use the SDK: `@actimo360/web-sdk` comes from node_modules through its
// own `exports` map, exactly as it does in a project that installed it from npm.
//
// The port matters. An Actimo360 server only lets websites on a portal's allowed list show the
// Help Center, and that list names the exact address, port included. http://localhost:8765 is the
// localhost address the live server allows; on another port the panel stays empty.
const PORT = 8765;

export default defineConfig({
	plugins: [react()],
	server: { port: PORT, strictPort: true },
	preview: { port: PORT, strictPort: true }
});
