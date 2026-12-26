---
"@radoslavirha/tsed-http-provider": patch
"qr-manager-api": patch
---

An error answer no longer holds the message of the error that caused it, such as `connect ECONNREFUSED` with an internal host and port. The cause of a failed upstream call is in its `Upstream HTTP request failed` log line and still on the exception as `origin`. A failed QR code lookup logs its cause as `QR_LOOKUP_FAILED`.
