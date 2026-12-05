---
name: lean-prover-service
description: Use the Lean prover service at prover.clawdcompute.us (open access) and the lean-prover CLI — POST /v1/verify to kernel-check Lean statements and whole files under the pinned v4.36.0 toolchain with a kernel axiom audit, POST /v1/prove to fill sorry holes through the verify-gated prover loop, and report verdicts under the claim ceiling "formally verified under documented assumptions".
---

# Lean Prover Service

## Know what the service is, and what a verdict means

- Treat the service as two things sharing one kernel discipline: a verifier that builds Lean under a pinned toolchain and audits every theorem's axioms at kernel level, and a prover loop that fills `sorry` holes and writes nothing back unless the verifier accepts the result.

- Hold the claim ceiling exactly. The strongest claim the service ever supports is "formally verified under documented assumptions", with the assumptions listed: the kernel and toolchain, the axioms used, any native trust if it was allowed, and that the statements checked are the spec the reader meant. Never shorten a verdict to "verified" without its assumptions.

- Remember that a proved statement is a proof about a Lean model, not about a deployed binary. A spec model of a Solana program — however completely proved — says nothing by itself about the compiled artefact on chain. Tying a verdict to deployed bytes is separate work (artifact dumps, rebuild comparison), and this service does not do it.

- Note the access posture plainly. The hosted service at prover.clawdcompute.us is open access: no auth token is read or required by the server. Anyone can submit Lean jobs to it, so never put anything in a submission that would be a disclosure problem, and never treat the endpoint as a private resource.

## Call the HTTP API

- Verify with `POST https://prover.clawdcompute.us/v1/verify`. The JSON body carries `source` (the Lean source), and optionally `original` (the source whose theorem statements the submission must match), `project` (the project flavour, e.g. `core`), and `allow_native` (whether `native_decide` trust is permitted). The response is the verdict object: whether the build succeeded, the errors if not, the hole count, and the axiom audit.

- Prove with `POST https://prover.clawdcompute.us/v1/prove`. The body carries `source` plus optional `project`, `model`, and `hole_seconds` budget fields, and the response is an NDJSON event stream of the prover loop's attempts, ending in the verified candidate or the failure. A prove result counts only when the stream's final verdict is the verifier's acceptance — a filled file the verifier rejected is a failure, not a partial success.

- Expect one job at a time and slow cold starts. The service runs jobs serially and scales to zero when idle, so a first call after idle time can take minutes, and a 429 or a busy response means retry later, not that the statement is wrong. Distinguish transport failure from a negative verdict in every report.

- Send statements that fit the pinned project. The hosted verifier checks against Lean toolchain v4.36.0 and a core project with no Mathlib unless the request's project says otherwise; a statement that needs Mathlib will fail to elaborate there even if it is true and provable elsewhere.

## Apply the verifier's rules when reading any verdict

- Trust the axiom audit over the source text. The verifier runs `collectAxioms` on every theorem at kernel level, so it sees through tactics and macros. The only axioms allowed are `propext`, `Classical.choice`, and `Quot.sound`. A theorem whose axioms include `sorryAx` is unproved however clean the file looks, and any user-declared `axiom` in the source fails the audit.

- Read native trust separately. `native_decide` (the `Lean.ofReduceBool` and native-code axioms) is reported on its own line and fails the verdict unless native trust was explicitly allowed for that run. Never let a verdict that rests on native code be reported as a pure kernel proof.

- Rely on statement hashing when an original is supplied. The verifier hashes each theorem's elaborated kernel type and compares before and after, so a prover cannot weaken a spec, drop a theorem, or rename one and still pass. When no original is supplied, the verdict covers only the statements as submitted — say which mode a verdict used.

- Count holes the way the verifier does: `sorry` and `admit` in source (comments and strings ignored), "declaration uses sorry" warnings, and theorems whose axiom set includes `sorryAx`. A file with zero textual sorries can still fail on the axiom check.

## Use the CLI locally when the work is on this machine

- Run the same engine locally as `lean-prover verify <path>` for a Lake project or a single file, adding `--original <file>` for statement comparison and `--json <file>` for a machine-readable verdict. Exit status is 0 for verified and 1 for not verified; read the JSON rather than parsing the human output.

- Run `lean-prover prove <file>` to fill holes locally. The loop tries cheap automation first, then a configured model with whole-proof attempts and best-first tactic search, and writes back only a candidate that compiles with unchanged statements and no new axioms. `sorry`, `admit`, and (without the allow-native flag) `native_decide` are rejected in every model proposal.

- Keep model keys in the environment only. The prover takes its backend, base URL, model, and the *name* of the API-key environment variable from flags or `LEAN_PROVER_*` environment variables; a key value never goes in a file, a repo, or a report.

## Report verdicts honestly

- State, for every verdict you relay: the exact source checked (file or submission), the toolchain (v4.36.0), whether statement comparison against an original ran, the axioms found, whether native trust was involved, and the assumptions list. A verdict missing any of those is a claim the reader cannot audit.

- Treat a failed build, an elaboration error, and an unproved theorem as three different outcomes and name which one occurred. None of them is evidence about the underlying mathematical claim in the other direction.

- Pair this service with the neighbouring skills rather than stretching it. Drafting the spec is the spec-gen skill's job; verifying Rust with a hosted prover under credit discipline is the harmonic-aristotle skill's job; CVLR suites are the certora-solana-fv skill's job. This service is the Lean kernel gate all three can check statements against.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with the custom connector setup skill, or build a custom connector.

## Websites

- [Prover service](https://prover.clawdcompute.us) for the hosted API and web UI: paste a theorem, watch the prover loop's attempts stream, and read the kernel-checked verdict. Open access; the service's internal model is a prover model behind the loop, not a general chat endpoint.
