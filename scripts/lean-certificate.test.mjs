import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { validatePolicyEvidence } from "./lean-certificate.mjs";

const root = new URL("../",import.meta.url);
const read = p => readFileSync(new URL(p,root));
const payloadBytes = read("evidence/lean/v1/certificate.json");
const reportBytes = read("evidence/lean/v1/kernel-report.json");
const envelopeBytes = read("evidence/lean/v1/envelope.json");
const p = JSON.parse(payloadBytes);
function fixture() {
  const files = new Map(), verifications = [];
  for (const s of p.skills) {
    const h = createHash("sha256").update("skill-bundle-v1\0");
    for (const f of [...s.files,...s.excludedFiles]) {
      files.set("api/skills/"+s.slug+"/"+f.path,read("skills/"+s.slug+"/"+f.path));
    }
    for (const f of [...s.files].sort((a,b)=>a.path.localeCompare(b.path))) {
      h.update(f.path).update("\0").update(files.get("api/skills/"+s.slug+"/"+f.path)).update("\0");
    }
    verifications.push({slug:s.slug,bundleHash:"sha256-"+h.digest("hex"),fileCount:s.files.length});
  }
  return {payloadBytes,reportBytes,envelopeBytes,verifications,files};
}
test("actual source bytes reproduce the historical bundle commitments",()=>{
  const result=validatePolicyEvidence(fixture());
  assert.equal(result.status,"policy-model-evidence-only");
  assert.equal(result.certifiesSkill,false);
  assert.equal(result.authorizesExecution,false);
});
test("changed bundle is excluded",()=>{
  const f=fixture();f.verifications[0].bundleHash="sha256-"+"0".repeat(64);
  assert.throws(()=>validatePolicyEvidence(f),/stale or missing bundle/);
});
test("changed report is rejected",()=>{
  const f=fixture();f.reportBytes=Buffer.concat([f.reportBytes,Buffer.from(" ")]);
  assert.throws(()=>validatePolicyEvidence(f),/report binding/);
});
test("changed source file is rejected even with old bundle metadata",()=>{
  const f=fixture();f.files.set("api/skills/solana/lean-proof-verification/SKILL.md","changed");
  assert.throws(()=>validatePolicyEvidence(f),/file changed/);
});
test("changed payload is rejected",()=>{
  const f=fixture();f.payloadBytes=Buffer.concat([f.payloadBytes,Buffer.from(" ")]);
  assert.throws(()=>validatePolicyEvidence(f),/payload integrity/);
});
