# Workflow task summaries

- Lists and task forms use `WorkflowEtapasDoItem` with the raw item ID; its shared read-only hook batches item links and caches by execution to avoid per-row repeated reads without advancing workflows.
- Compose summaries with `comporEtapasWorkflow` so completed execution steps and unstarted model steps remain visible; invalidate the shared workflow query prefixes after item saves to refresh status.