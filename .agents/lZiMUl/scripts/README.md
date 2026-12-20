<!-- split: none -->

# Scripts

Placeholder: no scripts are archived, and the one procedure that would be a script is documented as a policy instead.

The baseline defines no executable script to keep in the repository, and nothing here is invoked by a hook or a build.

## Files

| File | Covers | Open when |
| --- | --- | --- |
| [`../policies/project-snapshots.md`](../policies/project-snapshots.md) | `git add -- <owned paths>` and `git commit -m "<TaskID>: <summary>" -- <owned paths>` from the repository root, with the retry and prohibition rules | A task is done and must be snapshotted |

One-off generators stay outside the repository.
