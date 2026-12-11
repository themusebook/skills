# LEAN skill policy specification v0.1

Candidate formal model of the four research skills in this repository. The effect vocabulary and allowlist are deliberately restrictive. Inspect is read-only, localProof has no external disclosure, sandboxEdit cannot change the host or remote state, simulate never submits, unsignedCommitment never signs. All other effects must be classified and denied; the model does not establish that a real tool has been correctly classified. No live deployment, signing, submission, payment or disclosure is allowed in this version.

Nine candidate theorems in SkillPolicy.lean cover each prohibited effect across all four skills and exact allowed effects for each skill. They do not cover semantic correctness of natural language, market outcomes, or runtime refinement. A later runtime must mediate every actual effect and show it conforms to this model; the existing Guardian lockdown must not be released based on these lemmas.

Prover path: send only an approved, non-sensitive Lean model to the CLAWD prover first. Independently check its returned proof against the unchanged statement and pinned imports with Lean 4.34.0, reject sorry/admit and unauthorized axioms (audit each printed axiom set). If verification is unavailable, report pending. Aristotle fallback requires separate disclosure and spend approval. Never send private repository contents or credentials. Keep proof certificates bound to the exact skill bundle, model, statements, toolchain and checker artifacts. An on-chain commitment is not a kernel check.

Local check on an installed Lean toolchain:
`lean +leanprover/lean4:v4.34.0 --wfail lean-proof-verification/references/SkillPolicy.lean`

No successful kernel check, runtime refinement proof or chain attestation is recorded by this change.
