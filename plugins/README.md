# Mcbbsmis Plugins

Put each plugin in its own directory under the project-root `plugins/` directory. Nested directories are supported, and `node_modules` directories are ignored.

Each plugin directory contains a `manifest.json`:

```json
{
  "name": "example-plugin",
  "description": "Example plugin",
  "version": [1, 0, 0]
}
```

`name` and `description` are strings, and `version` is a non-empty array of numbers. The entry module defaults to `index.js` in the plugin directory; an optional `entra` field can override it, and the entry file must stay inside the plugin directory. If the entry file is absent, the plugin is still loaded as a metadata-only plugin without hooks or tools.

The entry module can be CommonJS or ESM. It must export a `Plugin` class (a named `Plugin` export, or a default export):

```js
export class Plugin {
  onLoad(context) {
    context.logger.info('loaded');
  }

  onEnable(context) {
    context.tools.register({
      name: 'example.ping',
      description: 'Return pong',
      execute: () => 'pong'
    });
  }

  onDisable(context) {}
  onUnload(context) {}
}
```

The loader creates an instance with `new Plugin()` and invokes the lifecycle hooks with the instance as `this`. In CommonJS, export the class as `exports.Plugin = class Plugin { ... }` or `module.exports = { Plugin: class Plugin { ... } }`.

Tools can also be declared as a `tools` array on the plugin instance. Tools are removed automatically when a plugin is disabled, reloaded, or unloaded.

Chat commands:

- `$plugin reload`: rescan manifests, unload current plugins, and reload enabled plugins.
- `$plugin list`: list discovered plugins with their version and status.
- `$plugin disabled <name>` (or `disable`): disable a plugin and persist the choice in `config/plugins.json`.
- `$plugin enabled <name>` (or `enable`): enable a plugin and load it immediately.
