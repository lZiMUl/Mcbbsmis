# Mcbbsmis Plugin SDK

Shared plugin contracts for Mcbbsmis plugins (`@lzimul/mcbbsmis-plugin-sdk`).

## Installation

```bash
npm install @lzimul/mcbbsmis-plugin-sdk
```

## Usage

```ts
import type { IPluginContext, Plugin } from '@lzimul/mcbbsmis-plugin-sdk';

export default class MyPlugin implements Plugin {
  onLoad(context: IPluginContext): void {
    context.logger.info(`[${context.name}] loaded`);
  }
}
```

## Exports

The package exports the `Plugin` interface together with every plugin-facing interface, type alias and enum (`IPluginContext`, `IPluginTool`, `ISendDanmaku`, `ELanguage`, and so on). See `example/README.md` for the full plugin authoring guide and `apps/server/README.md` for how plugins are loaded.

## Workspace scripts

- `npm run build --workspace @lzimul/mcbbsmis-plugin-sdk`: compile to `build/` and emit declarations to `lib/`.
- `npm run test --workspace @lzimul/mcbbsmis-plugin-sdk`: run Vitest tests.
- `npm run typecheck --workspace @lzimul/mcbbsmis-plugin-sdk`: run the TypeScript type checker.
- `npm run typedoc --workspace @lzimul/mcbbsmis-plugin-sdk`: generate TypeDoc documentation.
