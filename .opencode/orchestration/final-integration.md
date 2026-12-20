<!-- split: delivery format -> templates/final-delivery.md -->

# Final Integration and Delivery

The integration checklist the orchestrator runs before accepting and delivering completed work.

Orchestrator is responsible for coordinating the final result.

## Integration Checklist

- Collect all Agent reports.
- Verify task completion.
- Inspect modified files.
- Resolve integration conflicts.
- Execute final verification (tests, lint, type check, build) directly, rather than relying only on Agent reports.
- Confirm acceptance criteria.
- Confirm that each completed task has its snapshot commit, and record Task IDs and commit hashes.
- Update the task status table.
- Identify unresolved issues.
