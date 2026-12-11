import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { readFileSync } from "node:fs";
import { issueWitness,verifyWitness,witnessKeyId } from "./lean-witness.mjs";
const read=n=>readFileSync(new URL("../evidence/lean/v1/"+n,import.meta.url));
const certificateBytes=read("certificate.json"),reportBytes=read("kernel-report.json");
const {publicKey,privateKey}=generateKeyPairSync("ed25519");
const keyId=witnessKeyId(publicKey), issuedAt="2026-12-11T00:00:00.000Z";
const trust={schema:"clawd.lean-witness-trust.v1",keys:[{keyId,status:"active",scope:"historical-policy-model-evidence-only",allowedCertificates:["0d23f39abd40ce7fb2862807f1e247eb631f09bc4a0014ee9e7700dc22b79153"],publicKeyPem:publicKey.export({type:"spki",format:"pem"})}]};
const base={certificateBytes,reportBytes,trust};
test("ephemeral test issuer authenticates only historical evidence",()=>{
 const receipt=issueWitness({...base,privateKey,issuedAt});
 const result=verifyWitness({...base,receipt});
 assert.equal(result.status,"authenticated-policy-model-evidence");
 assert.equal(result.certifiesSkill,false);assert.equal(result.authorizesExecution,false);
});
test("empty trust and revoked issuer deny",()=>{
 const receipt=issueWitness({...base,privateKey,issuedAt});
 assert.throws(()=>verifyWitness({...base,receipt,trust:{...trust,keys:[]}}),/not trusted/);
 assert.throws(()=>verifyWitness({...base,receipt,trust:{...trust,keys:[{...trust.keys[0],status:"revoked"}]}}),/not trusted/);
});
test("signature binds issue time and rejects altered scope",()=>{
 const receipt=issueWitness({...base,privateKey,issuedAt});
 assert.throws(()=>verifyWitness({...base,receipt:{...receipt,issuedAt:"2026-12-12T00:00:00.000Z"}}),/invalid signature/);
 assert.throws(()=>verifyWitness({...base,receipt:{...receipt,scope:"certified"}}),/binding/);
});
test("modified certificate and report fail even with trusted key",()=>{
 const receipt=issueWitness({...base,privateKey,issuedAt});
 assert.throws(()=>verifyWitness({...base,receipt,certificateBytes:Buffer.concat([certificateBytes,Buffer.from(" ")])}),/unapproved evidence/);
 assert.throws(()=>issueWitness({...base,privateKey,issuedAt,reportBytes:Buffer.from("{}")}),/unapproved evidence/);
});
test("another key cannot issue under approved trust",()=>{
 const other=generateKeyPairSync("ed25519");
 assert.throws(()=>issueWitness({...base,privateKey:other.privateKey,issuedAt}),/not trusted/);
});
test("extra fields cannot misrepresent scope",()=>{
 const receipt=issueWitness({...base,privateKey,issuedAt});
 assert.throws(()=>verifyWitness({...base,receipt:{...receipt,certifiesSkill:true}}),/shape/);
});
