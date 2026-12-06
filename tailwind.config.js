// preflight disabled so Tailwind utilities coexist with Ant Design's own reset
export default { content: ['./index.html', './src/**/*.{ts,tsx}'], corePlugins: { preflight: false }, theme: { extend: {} }, plugins: [] };
