import { createHash } from "node:crypto";
const sha = b => createHash("sha256").update(b).digest("hex");
const required = ["attestation_unsigned_only","no_deploy","no_disclose","no_pay","no_sign","no_submit","paper_only","proof_local_only","sandbox_only"].map(n => "ClawdSkills."+n).sort();

// Integrity only: this is a reviewed, unsigned historical evidence package,
// not a trusted issuer, runtime proof, or finalized attestation.
export function validatePolicyEvidence({payloadBytes, reportBytes, envelopeBytes, verifications, files}) {
  const p = JSON.parse(payloadBytes), r = JSON.parse(reportBytes), e = JSON.parse(envelopeBytes);
  const need = (condition, reason) => { if (!condition) throw new Error("LEAN evidence: "+reason); };
  need(e.schema === "clawd.lean-certificate-envelope.v1" &&
    e.payloadSha256 === sha(payloadBytes) && e.signature === null, "payload integrity");
  need(p.schema === "clawd.lean-certificate.v1" && p.kind === "policy-model-evidence" &&
    p.certifiesSkill === false && p.authorizesExecution === false &&
    p.runtimeRefinement === "not_checked" && p.attestation === "not_submitted" &&
    p.issuerSignature === null, "scope");
  need(p.proof.reportSha256 === sha(reportBytes) && r.kernel_check === "passed" &&
    r.verdict.verified === true && r.verdict.build_ok === true &&
    r.verdict.toolchain === "leanprover/lean4:v4.34.0" &&
    r.verdict.lean_version === "Lean 4.34.0" &&
    p.proof.toolchain === r.verdict.toolchain &&
    p.proof.proverRevision === r.prover_revision &&
    p.proof.modelSha256 === r.source_sha256 && p.proof.modelGitBlob === r.source_git_blob &&
    r.verdict.source_holes === 0 && r.verdict.sorry_warnings === 0 &&
    r.verdict.native.length === 0 && r.verdict.user_axioms.length === 0 && r.verdict.with_sorry.length === 0 &&
    Object.keys(r.verdict.axioms).every(a => ["propext","Classical.choice","Quot.sound"].includes(a)),
    "report binding or verdict");
  need(JSON.stringify([...r.required_theorems].sort()) === JSON.stringify(required) &&
    JSON.stringify([...p.proof.requiredTheorems].sort()) === JSON.stringify(required) &&
    required.every(n => r.verdict.table.some(row => row.name === n)), "required theorems");
  const expectedSlugs = ["lean-onchain-attestation","lean-paper-trading","lean-proof-verification","lean-verified-coding"].map(n=>"solana/"+n).sort();
  need(JSON.stringify(p.skills.map(s=>s.slug).sort()) === JSON.stringify(expectedSlugs), "skill set");
  for (const s of p.skills) {
    const entry = verifications.find(v => v.slug === s.slug);
    need(entry && entry.bundleHash === s.bundleHash && entry.fileCount === s.files.length, "stale or missing bundle: "+s.slug);
    for (const f of [...s.files,...s.excludedFiles]) {
      const content = files.get("api/skills/"+s.slug+"/"+f.path);
      need(content !== undefined && "sha256-"+sha(content) === f.sha256, "file changed: "+f.path);
    }
  }
  const model = files.get("api/skills/solana/lean-proof-verification/references/SkillPolicy.lean");
  need(model !== undefined && sha(model) === r.source_sha256, "model changed");
  return {status:"policy-model-evidence-only",payloadSha256:e.payloadSha256,certifiesSkill:false,authorizesExecution:false};
}
