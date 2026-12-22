# Orbit Playground IDE

A small browser-based coding playground with an Express API for JavaScript and Python. It accepts source code and stdin at `POST /api/run` and returns stdout, stderr, exit code, or timeout status.

## Run locally

1. Install Node.js and Python 3.
2. Run `npm install`.
3. Run `npm start`.
4. Open <http://localhost:3000>.

The UI includes language selection, editable starter snippets, stdin, output, keyboard execution (`Ctrl/⌘ + Enter`), and output copy/clear controls.

## API

```http
POST /api/run
Content-Type: application/json
```

```json
{"language":"javascript","code":"console.log('hello')","input":""}
```

Supported languages are `javascript` and `python`. Responses include `stdout`, `stderr`, and `exitCode`; timed out runs also include `timedOut: true`.

## Execution note

This starter uses temporary files, a five-second timeout, output caps, input limits, and cleans up run directories. Child processes still run with the operating-system permissions of the server. Do not expose this endpoint to untrusted users on a public network without adding OS-level sandboxing, per-user quotas, isolation, and abuse controls.
