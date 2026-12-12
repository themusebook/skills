import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {validateGuardianEvidence} from "./lean-certificate-v2.mjs";
const read=p=>readFileSync(new URL("../evidence/lean/"+p,import.meta.url));
const inputs={payloadBytes:read("v2/certificate.json"),envelopeBytes:read("v2/envelope.json"),logBytes:read("v2/guardian-log.txt"),certificateBytes:read("v1/certificate.json"),reportBytes:read("v1/kernel-report.json"),witnessBytes:read("v1/witness-receipt.json"),trust:JSON.parse(read("v1/witness-trust.json"))};
test("v2 binds successful Guardian log and authenticated v1 receipt",()=> {
 const s=validateGuardianEvidence(inputs);
 assert.equal(s.status,"unsigned-restricted-dispatcher-evidence");
 assert.equal(s.certifiesSkill,false);assert.equal(s.authorizesExecution,false);
});
test("altered Guardian log is rejected",()=>assert.throws(()=>validateGuardianEvidence({...inputs,logBytes:Buffer.concat([inputs.logBytes,Buffer.from(" ")])}),/log integrity/));
test("altered v2 payload is rejected",()=>assert.throws(()=>validateGuardianEvidence({...inputs,payloadBytes:Buffer.concat([inputs.payloadBytes,Buffer.from(" ")])}),/payload integrity/));
test("revoked prior witness is rejected",()=>assert.throws(()=>validateGuardianEvidence({...inputs,trust:{...inputs.trust,keys:[]}}),/not trusted/));
