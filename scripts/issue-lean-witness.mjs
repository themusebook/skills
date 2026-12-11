// Local operator only: no network, no wallet, no remote signing endpoint.
import { readFileSync,writeFileSync } from "node:fs";
import { issueWitness,verifyWitness } from "./lean-witness.mjs";
const [keyPath,trustPath,outPath]=process.argv.slice(2);
if (!keyPath || !trustPath || !outPath || process.argv.length!==5) {
 console.error("Usage: node scripts/issue-lean-witness.mjs <private-key-pem> <reviewed-trust.json> <new-receipt.json>");
 process.exit(2);
}
const read=n=>readFileSync(new URL("../evidence/lean/v1/"+n,import.meta.url));
const base={certificateBytes:read("certificate.json"),reportBytes:read("kernel-report.json"),trust:JSON.parse(readFileSync(trustPath))};
const receipt=issueWitness({...base,privateKey:readFileSync(keyPath),issuedAt:new Date().toISOString()});
verifyWitness({...base,receipt});
writeFileSync(outPath,JSON.stringify(receipt,null,2)+"\n",{flag:"wx",mode:0o644});
console.log("Signed historical policy-model evidence; not skill certification or on-chain attestation.");
