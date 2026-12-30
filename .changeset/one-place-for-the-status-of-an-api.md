---
"@radoslavirha/ui-runtime": minor
"knowledge-base-ui": patch
"qr-manager-ui": patch
---

`useApiStatus` counts how often the API came back (`recoveryCount`) and can be switched off with `enabled`, for an app where nobody is signed in. `ApiStatusProvider` with `useReportApiOutcome` and `useApiRecoveryCount`, and `RuntimeConfigProvider` with `useRuntimeConfig`, come from the package. After signing out, the QR manager shows no status of the last session and asks its API nothing.
