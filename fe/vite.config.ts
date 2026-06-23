import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { mergeConfig } from 'vite';
import { defineFePluginConfig } from '@polymorph/plugin-sdk/vite';

// Весь конфиг (base, outDir, __PLUGIN_VERSION__, __PLUGIN_MOUNT_PATH__) собирается
// пресетом из ../plugin.json. SDK подключён как file:-зависимость (@polymorph/plugin-sdk).
const feDir = path.dirname(fileURLToPath(import.meta.url));
const pluginConfig = defineFePluginConfig({
  dirname: feDir,
});

// Standalone-страницу для всех клиентских путей отдаёт единый коровой web-роут
// plugins/{plugin} (PluginStandaloneShellController → shell + plugin.js mount).
// Плагин собирается в plugin.js (lib-mode), свой index.html не нужен.
export default (env: { command: string }) =>
  mergeConfig(pluginConfig(env), {
    // Tailwind v4 без preflight (см. src/styles.css) — стили плагина scoped
    // под .pq-root и не протекают в antd/Tailwind хоста.
    plugins: [tailwindcss()],
    optimizeDeps: {
      include: ['@rc-component/util/es/ref', 'react-is'],
    },
  });
