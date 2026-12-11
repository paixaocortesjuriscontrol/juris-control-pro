# Shared helpers

- Single-occurrence rescheduling lives in `reagendarOcorrencia.ts`: preserve the recurring parent, validate and copy its people before hiding the original date, and remove an incomplete copy on failure to prevent silent loss or duplicate retries.