# Mcbbsmis Plugins

Put each plugin in its own directory under `plugins/`. Nested directories are supported, and `node_modules` directories are ignored.

Each plugin directory contains a `package.json`:

```json
{
  "name": "example-plugin",
  "version": "1.0.0",
  "description": "Example plugin",
  "main": "index.js"
}
```

`name` is required. `version` defaults to `0.0.0`, `main` defaults to `index.js`, and the entry file must stay inside the plugin directory.

The entry module can be CommonJS or ESM. It exports an object (or a single function used as `onLoad`):

```js
module.exports = {
  onLoad(context) {
    context.logger.info('loaded');
  },
  onEnable(context) {
    context.tools.register({
      name: 'example.ping',
      description: 'Return pong',
      execute: () => 'pong'
    });
  },
  onDisable(context) {},
  onUnload(context) {}
};
```

Tools can also be declared with a top-level `tools` array. Tools are removed automatically when a plugin is disabled, reloaded, or unloaded.

Chat commands:

- `$plugin reload`: rescan manifests, unload current plugins, and reload enabled plugins.
- `$plugin list`: list discovered plugins with their version and status.
- `$plugin disabled <name>` (or `disable`): disable a plugin and persist the choice in `config/plugins.json`.
- `$plugin enabled <name>` (or `enable`): enable a plugin and load it immediately.
