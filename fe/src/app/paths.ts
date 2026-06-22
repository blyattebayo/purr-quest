/**
 * mountPath плагина в SPA хоста. Единый источник — plugin.json → frontend.mountPath,
 * инжектится vite-пресетом как __PLUGIN_MOUNT_PATH__ (см. fe/sdk/src/vite.ts).
 * typeof-guard — на случай контекста без define.
 */
export const PLUGIN_MOUNT_PATH =
  typeof __PLUGIN_MOUNT_PATH__ !== 'undefined' ? __PLUGIN_MOUNT_PATH__ : '/plugins/purr_quest';
