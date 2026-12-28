import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const EPROC_DATA_CANDIDATES = [
	path.resolve(process.cwd(), '../E-procurement Organization/e-procurement-svelte/src/lib/data/eprocData.js'),
	path.resolve(process.cwd(), '../Test 1/e-procurement-svelte/src/lib/data/eprocData.js'),
	'C:/Users/rafi/OneDrive - Akij Venture Ltd/Desktop/Test 1/e-procurement-svelte/src/lib/data/eprocData.js'
];
const EPROC_DATA_PATH =
	EPROC_DATA_CANDIDATES.find((p) => fs.existsSync(p)) || EPROC_DATA_CANDIDATES[0];

const PORTAL_ACCESS_CANDIDATES = [
	path.resolve(process.cwd(), '../portal-access-shared.json'),
	'C:/Users/rafi/OneDrive - Akij Venture Ltd/Desktop/portal-access-shared.json'
];
const PORTAL_ACCESS_PATH =
	PORTAL_ACCESS_CANDIDATES.find((p) => fs.existsSync(p)) || PORTAL_ACCESS_CANDIDATES[0];

function readJsonBody(req) {
	return new Promise((resolve, reject) => {
		let data = '';
		req.on('data', (chunk) => (data += chunk));
		req.on('end', () => {
			try {
				resolve(data ? JSON.parse(data) : {});
			} catch (err) {
				reject(err);
			}
		});
		req.on('error', reject);
	});
}

function eprocBridgePlugin() {
	const readEprocSnapshot = () => {
		if (!fs.existsSync(EPROC_DATA_PATH)) return null;
		const raw = fs.readFileSync(EPROC_DATA_PATH, 'utf-8');
		const stripped = raw.replace(/export\s+const\s+EPROC_DATA\s*=/, 'EPROC_DATA =');
		const sandbox = { EPROC_DATA: null };
		vm.createContext(sandbox);
		vm.runInContext(stripped, sandbox, { timeout: 1000 });
		const data = sandbox.EPROC_DATA;
		if (!data) return null;
		return {
			syncedAt: new Date().toISOString(),
			source: 'e-procurement-svelte/src/lib/data/eprocData.js',
			entities: data.entities || [],
			rfqs: data.rfqs || [],
			awards: data.awards || [],
			vendorRequests: data.vendorRequests || [],
			orders: data.orders || []
		};
	};

	return {
		name: 'eproc-live-bridge',
		configureServer(server) {
			server.middlewares.use('/api/eproc-sync', (_req, res) => {
				try {
					const payload = readEprocSnapshot();
					if (!payload) {
						res.statusCode = 404;
						res.setHeader('Content-Type', 'application/json');
						res.end(JSON.stringify({ ok: false, error: 'E-Procurement data file not found' }));
						return;
					}
					res.statusCode = 200;
					res.setHeader('Content-Type', 'application/json');
					res.setHeader('Cache-Control', 'no-store');
					res.end(JSON.stringify({ ok: true, ...payload }));
				} catch (err) {
					res.statusCode = 500;
					res.setHeader('Content-Type', 'application/json');
					res.end(JSON.stringify({ ok: false, error: String(err?.message || err) }));
				}
			});

			server.middlewares.use('/api/portal-access', async (req, res) => {
				res.setHeader('Content-Type', 'application/json');
				res.setHeader('Cache-Control', 'no-store');
				try {
					if (req.method === 'POST') {
						const body = await readJsonBody(req);
						if (Array.isArray(body?.accounts)) {
							fs.writeFileSync(
								PORTAL_ACCESS_PATH,
								JSON.stringify({ updatedAt: new Date().toISOString(), accounts: body.accounts }, null, 2),
								'utf-8'
							);
							res.statusCode = 200;
							res.end(JSON.stringify({ ok: true, accounts: body.accounts }));
							return;
						}
						res.statusCode = 400;
						res.end(JSON.stringify({ ok: false, error: 'Invalid accounts payload' }));
						return;
					}
					if (fs.existsSync(PORTAL_ACCESS_PATH)) {
						const parsed = JSON.parse(fs.readFileSync(PORTAL_ACCESS_PATH, 'utf-8'));
						res.statusCode = 200;
						res.end(JSON.stringify({ ok: true, ...parsed }));
					} else {
						res.statusCode = 200;
						res.end(JSON.stringify({ ok: true, accounts: null }));
					}
				} catch (err) {
					res.statusCode = 500;
					res.end(JSON.stringify({ ok: false, error: String(err?.message || err) }));
				}
			});
		}
	};
}

export default defineConfig({
	plugins: [sveltekit(), eprocBridgePlugin()],
	server: {
		port: 5174
	}
});
