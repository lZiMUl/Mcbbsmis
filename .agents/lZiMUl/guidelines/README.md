<!-- split: none -->

# Guidelines

Process standards that apply while work is produced: code quality, test obligations, and context budget discipline.

## Files

| File | Covers | Open when |
| --- | --- | --- |
| [`code-quality.md`](code-quality.md) | Quality standards reviewers apply to every change, with security requirements split out | Before writing or reviewing code |
| [`testing.md`](testing.md) | Test types that must actually run before any result may be reported | Before claiming a change works |
| [`token-and-context.md`](token-and-context.md) | Context management, output compression, and information integrity under token limits | Before loading large material or writing a long report |

## Reading order

1. [`code-quality.md`](code-quality.md)
2. [`testing.md`](testing.md)
3. [`token-and-context.md`](token-and-context.md)

No hard dependency: the order follows the moment each one applies.

## Related

- [`../policies/security.md`](../policies/security.md) — the security rules the code-quality file defers to.
- [`../../../.opencode/orchestration/final-integration.md`](../../../.opencode/orchestration/final-integration.md) — where quality and test results are verified before delivery.
