# Mcbbsmis Plugin SDK Workspace

`apps/plugin-sdk` is the workspace for the shared Mcbbsmis plugin SDK package (`@lzimul/mcbbsmis-plugin-sdk`). It contains the plugin contracts and runtime base class used by Mcbbsmis plugins, along with SDK tests and the example plugin.

The package documentation lives in [`templates/productions/plugin-sdk/README.md`](../../templates/productions/plugin-sdk/README.md), and plugin authoring guidance lives in [`example/README.md`](example/README.md).

A plugin directory pairs a `manifest.json` with an entry module. The manifest requires `id` and `name` (each unique among installed plugins, compared case-insensitively), `description` and `version`; `name` is the host-side identity and display name, while `id` only detects duplicate plugins.
