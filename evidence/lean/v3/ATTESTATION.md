# Witness v3 evidence commitment

The receipt is authenticated historical compiled-process evidence, not a Solana program correctness certificate. The issuer's Ed25519 evidence key is not a wallet or on-chain authority.

The candidate is network-neutral. The proposed Memo v2 instruction contains only the exact UTF-8 string:

    clawd:lean:witness:v3:61d87956c811e2f0f0680d5d2e507392a03155cf993f27c42f74ec8e871464b8

The offline builder returns data only; it never signs, submits, spends, or builds an executable transaction. Select an approved network and separate authorized fee payer before publication. A future finalized readback must check the expected genesis hash, transaction signature, successful execution, finalized commitment and exact Memo program/data, through independently trusted RPC sources. A memo proves publication of a digest, not issuer identity or correctness; the full signed evidence chain must be verified separately. No admission or execution permission follows from this commitment.

Run node --test scripts/lean-attestation.test.mjs. HADES may import the exact public evidence files and display authenticated historical evidence separately from unsubmitted on-chain status. No HADES deployment is claimed.
