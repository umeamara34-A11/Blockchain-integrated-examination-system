// Tests the smart contract rules on the REAL running blockchain.
//   node scripts\chainTest.js
// It uses very large paper ids (9xxxxxxxx) so your real papers are not touched.
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { ethers } = require("ethers");

const info = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "blockchain", "PaperRegistry.json"), "utf8"));
const RPC = process.env.CHAIN_RPC_URL || "http://127.0.0.1:8545";
// second Ganache account (deterministic wallet): NOT the owner, so it must be refused
const OTHER_KEY = "0x6cbed15c793ce57650b9877cf6fa156fbef513c4e6134f022a85b1ffdd59b2a1";

let passed = 0, failed = 0;
const ok = (name, cond, extra) => { cond ? passed++ : failed++; console.log((cond ? "  PASS  " : "  FAIL  ") + name + (cond ? "" : "  -> " + (extra || ""))); };
const h = () => "0x" + crypto.randomBytes(32).toString("hex");

// true when the contract refused the call
const refused = async (job) => { try { await job(); return false; } catch (e) { return e.code === "CALL_EXCEPTION" || /revert/i.test(e.message); } };

(async () => {
    const provider = new ethers.JsonRpcProvider(RPC);
    const owner = new ethers.Wallet(process.env.CHAIN_PRIVATE_KEY, provider);
    const other = new ethers.Wallet(OTHER_KEY, provider);
    const contract = new ethers.Contract(info.address, info.abi, owner);
    const asOther = new ethers.Contract(info.address, info.abi, other);
    const id = 900000000 + Math.floor(Math.random() * 99999999);
    const doc = h(), sig = h(), fp = h();
    const write = async (c, paperId, d, a) => (await c.record(paperId, d, sig, fp, a)).wait();

    console.log("\n== Smart contract rules (contract " + info.address + ") ==");
    ok("a decision before submission is refused", await refused(() => write(contract, id, doc, 2)));
    await write(contract, id, doc, 1);
    ok("a paper can be submitted", Number(await contract.recordCount(id)) === 1);
    ok("submitting the same paper twice is refused", await refused(() => write(contract, id, doc, 1)));
    ok("a decision with a different document hash is refused", await refused(() => write(contract, id, h(), 2)));
    ok("someone who is not the exam system cannot write", await refused(() => write(asOther, id, doc, 2)));
    await write(contract, id, doc, 2);
    ok("the HOD decision (Approved) is recorded", Number(await contract.recordCount(id)) === 2);
    ok("a second decision is refused (no flipping Approved -> Rejected)", await refused(() => write(contract, id, doc, 3)));
    ok("an unknown action is refused", await refused(() => write(contract, id + 1, doc, 9)));
    const r = await contract.recordAt(id, 1);
    ok("the stored record keeps the document hash and key fingerprint", r.docHash === doc && r.keyFp === fp && Number(r.action) === 2);
    ok("there is no function to edit or delete a record", !info.abi.some(f => /update|delete|remove|edit|set/i.test(f.name || "")));
    console.log(`\nResult: ${passed} passed, ${failed} failed\n`);
    process.exit(failed ? 1 : 0);
})().catch(e => { console.error("Test could not run: " + e.message + "\n(Is Ganache running? Did you run node scripts\\deployContract.js?)"); process.exit(1); });
