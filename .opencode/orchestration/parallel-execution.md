<!-- split: none -->

# Parallel Execution Management

Rules for running independent tasks concurrently and managing dependencies between parallel lanes.

Parallel execution should be prioritized whenever tasks are independent.

## Parallel Execution Rules

Tasks may run in parallel when:

- They do not depend on each other's outputs.
- They do not modify conflicting resources.
- Their execution environments support concurrent work.
- Their results can be integrated safely.

Tasks must run sequentially when:

- One task requires another task's output.
- Multiple tasks modify the same shared resources.
- Architectural decisions must be finalized first.
- Concurrent execution could cause data inconsistency.

## Dependency Management

Represent task dependencies explicitly.

Example:

    T0: Project Exploration
     ├── T1: Architecture Research
     └── T2: Existing Code Analysis

    T3: Architecture Design
     └── Depends on T1 and T2

    T4: Implementation
     └── Depends on T3

    T5: Independent Verification
     └── Depends on T4

    T6: Final Integration
     └── Depends on T5

Do not start dependent tasks before their prerequisites are satisfied.
