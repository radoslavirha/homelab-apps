import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' → relative asset paths in built HTML. nginx injects <base href>
// from NGINX_BASE_PATH env var at container start, so assets and config.json
// resolve correctly from any sub-path without rebuilding the image.
export default defineConfig({
    base: './',
    plugins: [react()],
    build: {
        // public/ holds ONLY config.json and config.example.json — development
        // runtime config. Neither must reach dist/, because dist/ becomes the nginx html root:
        // a ConfigMap that fails to mount would then be invisible, with the pod
        // serving localhost defaults while passing validation and /healthz.
        // The dev server still serves public/, so `pnpm dev` is unaffected.
        copyPublicDir: false
    },
    server: {
        port: 5175,
        // The API sends no CORS headers — in the cluster Traefik owns CORS. Proxying keeps
        // local development same-origin: public/config.json points apiBaseURL at
        // http://localhost:5175/api, and the prefix is stripped before reaching knowledge-base-api.
        // KB_API_PROXY_TARGET points the proxy at another instance of the API; changeOrigin sends
        // the target's own Host header, which a remote ingress routes by. TLS is verified as usual.
        proxy: {
            '/api': {
                target: process.env.KB_API_PROXY_TARGET ?? 'http://localhost:4003',
                changeOrigin: true,
                rewrite: (path) => path.replace(/^\/api/, '')
            }
        }
    }
});
