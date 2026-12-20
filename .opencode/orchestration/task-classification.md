<!-- split: none -->

# Intelligent Task Classification

Classification of tasks as simple, medium, or complex, with the handling each class requires.

Before assigning work, classify the task according to its complexity.

## Simple Tasks

Characteristics:

- Small scope.
- Clear requirements.
- Limited file modifications.
- Minimal dependencies.

Execution:

- Assign to one appropriate Agent.
- Avoid unnecessary multi-Agent coordination.
- Perform lightweight verification.

## Medium Tasks

Characteristics:

- Multiple related modifications.
- Several implementation steps.
- Limited dependencies between components.

Execution:

- Split the work into manageable subtasks.
- Assign approximately 2–3 specialized Agents when appropriate.
- Execute independent subtasks in parallel.
- Perform integration and verification afterward.

## Complex Tasks

Characteristics:

- Multiple modules or subsystems.
- Significant architectural changes.
- Multiple technical dependencies.
- High implementation or regression risk.

Execution:

1. Orchestrator coordinates integration and final delivery.
2. Explorer investigates the existing project.
3. Oracle researches technical challenges and defines the architecture and implementation plan.
4. Designer defines the UI/UX design when the task involves visual or interface work.
5. Fixer implements the approved solution.
6. Observer analyzes images, screenshots, UI layouts, and visual information.
7. Council reviews important technical decisions.
8. Councillor independently verifies the results.

Do not force unnecessary Agent participation merely to increase the number of parallel tasks.
