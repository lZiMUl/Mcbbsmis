<!-- split: none -->

# Type, Interface and Enum Extraction

Extraction directories, kind-prefixed file and export names, import rules, and migration for every interface, type alias and enum in the project.

All interfaces, type aliases and enums are extracted from source code into dedicated directories. The export name carries a kind prefix and always matches the file name.

## Layout

The directories sit under the web workspace's `src/` (`apps/client/src/`)

| Kind       | Directory                  | File name  | Export  | Examples                                                 |
| ---------- | -------------------------- | ---------- | ------- | -------------------------------------------------------- |
| Interface  | `apps/client/src/interfaces/` | `IXxxx.ts` | `IXxxx` | `ISession`, `IAuthResult`, `IPortalLoginProps`           |
| Type alias | `apps/client/src/types/`      | `TXxxx.ts` | `TXxxx` | `TAuthResponse`, `TStatusResponse`, `TAdminLoginRequest` |
| Enum       | `apps/client/src/enums/`      | `EXxxx.ts` | `EXxxx` | `EAuthMode`                                              |

## Naming Rules

- The prefix is `I` for interfaces, `T` for type aliases and `E` for enums, followed by a PascalCase name.
- The file name equals the export name: `ISession.ts` exports `ISession`.
- One declaration per file, as a named export. Do not use default exports.
- Component props are interfaces and follow the same rule (`IPortalLoginProps`).
- A type inferred from a Zod schema (`z.infer<typeof schema>`) is exported from `apps/client/src/types/` with the `T` prefix.
- Declare regular enums; do not use `const enum`.

## Import Rules

- Always import and reference the prefixed export name. Do not fall back to a bare name, do not alias to one (`import { ISession as Session }`), and do not declare a bare-named duplicate.
- Use `import type` for interfaces and type aliases. Enums are runtime values and use a normal import.
- A directory may contain an `index.ts` that re-exports its files; it must re-export the names unchanged and must not rename or alias them.

## Placement Rules

- No interface, type alias or enum declaration stays inline in an implementation file (component, route, service, hook, script).
- Ambient declaration files that tooling expects in place, such as `next-env.d.ts` (Next.js only), stay where the tool puts them.

## Migration

- Code a task touches follows this convention in the same task: a bare-named declaration it touches is extracted and renamed, and every reference is updated.
- Bulk migration of code the task does not otherwise touch is its own task with its own Task ID.

## Enforcement

- Enforce the prefixes with the `@typescript-eslint/naming-convention` rule once it is added to the ESLint configuration. Until then, reviewers check names and placement against this file.
