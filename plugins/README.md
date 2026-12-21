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

Plugin capabilities:

The plugin context exposes three capabilities. Everything registered through `intercept` is scoped to the plugin: it is removed automatically when the plugin is disabled, reloaded, or unloaded, and the returned function removes a single registration earlier.

### Intercepting sends and listens

`context.intercept` registers handlers that can observe, rewrite, or cancel outbound sends and inbound listens:

```js
export class Plugin {
  onEnable(context) {
    context.intercept.send(event => {
      if (event.target === 'message' && event.content.includes('secret')) {
        return { cancel: true };
      }
      if (event.target === 'command' && event.content === 'say hi') {
        return { content: 'say hello' };
      }
    });

    context.intercept.listen(event => {
      if (event.source === 'bilibili' && event.event === 'SEND_DANMAKU') {
        return { cancel: true };
      }
    });
  }
}
```

- `context.intercept.send(handler)` receives `{ target, content }`, where `target` is one of `message`, `command`, `actionBar` (Minecraft) or `danmaku` (Bilibili). The handler may return `{ cancel: true }` to stop the send, `{ content }` to replace the content, or nothing to leave it unchanged.
- `context.intercept.listen(handler)` receives `{ source, event, data }`, where `source` is `minecraft`, `bilibili`, or `keyword`. For Minecraft, `event` is `chat` and `data` is `{ message, sender, type }`; for Bilibili, `event` is an `ELiveEvent` name and `data` is the event payload; for keywords, `event` is the configured keyword action name and `data` is `{ keyword, action, danmaku }`. Keyword events fire only after a danmaku passes the blacklist and Bilibili listen interception, and only when the danmaku matches a configured keyword. The handler may return `{ cancel: true }` to stop the event, `{ data }` to replace the payload, or nothing to leave it unchanged.
- Handlers run in registration order. A handler that throws is logged and skipped.

### Sending and listening to danmaku

`context.danmaku` sends danmaku to the live room and listens to incoming danmaku:

```js
export class Plugin {
  onEnable(context) {
    context.danmaku.on(danmaku => {
      context.logger.info(`${danmaku.uname}: ${danmaku.danmu}`);
    });
    void context.danmaku.send('hello from plugin');
  }
}
```

- `context.danmaku.send(message)` returns `Promise<boolean>` and passes through send interceptors with `target: 'danmaku'`. It resolves to `false` when an interceptor cancels the send.
- `context.danmaku.on(listener)` receives incoming danmaku after listen interception, with `{ danmu, uname, medalStatus, medalLevel, medalName }`.

### Reading and updating configuration

`context.configs` exposes the active configuration and the blacklist settings managed by the `$config` command. Plugins can use it directly in lifecycle hooks and capture it in tool `execute` closures:

```js
export class Plugin {
  onLoad(context) {
    context.configs.danmaku.add('blocked word');
    context.configs.user.add('spammer');
    context.tools.register({
      name: 'demo.room',
      description: 'Read the configured room id',
      execute() {
        return context.configs.get('bilibili', 'roomid');
      }
    });
  }
}
```

- `context.configs.get(root, key)` reads a value from the active profile configuration (for example `get('bilibili', 'roomid')`).
- `context.configs.danmaku.list()` / `add(content)` / `remove(content)` manage danmaku keywords; `isBlocked(content)` checks whether a danmaku would be filtered.
- `context.configs.user.list()` / `add(name)` / `remove(name)` manage blocked users; `isBlocked(name)` checks whether a user would be filtered.
- Changes are persisted to `config/blacklist.json` and take effect immediately.

Chat commands:

- `$plugin reload`: rescan manifests, unload current plugins, and reload enabled plugins.
- `$plugin list`: list discovered plugins with their version and status.
- `$plugin disabled <name>` (or `disable`): disable a plugin and persist the choice in `config/plugins.json`.
- `$plugin enabled <name>` (or `enable`): enable a plugin and load it immediately.
