// Talks to the PaperRegistry smart contract (a real EVM blockchain such as Ganache).
// Turn it on with CHAIN_ENABLED=true in .env. Setup: node scripts\deployContract.js
const fs = require("fs");
const path = require("path");

const INFO_FILE = process.env.CHAIN_INFO_FILE || path.join(__dirname, "..", "blockchain", "PaperRegistry.json");
const ACTIONS = { Submitted: 1, Approved: 2, Rejected: 3 };
const NAMES = { 1: "Submitted", 2: "Approved", 3: "Rejected" };
const WAIT_MS = 15000;

const isEnabled = () => String(process.env.CHAIN_ENABLED || "").toLowerCase() === "true";

let cached = null;
function load() {
    if (cached) return cached;
    if (!fs.existsSync(INFO_FILE)) throw new Error("The contract is not deployed yet. Run: node scripts\\deployContract.js");
    if (!process.env.CHAIN_PRIVATE_KEY) throw new Error("CHAIN_PRIVATE_KEY is missing in .env");
    const info = JSON.parse(fs.readFileSync(INFO_FILE, "utf8"));
    const { ethers } = require("ethers");
    // we know the chain id, so ethers does not need to ask the node for it
    const network = ethers.Network.from(info.chainId);
    const provider = new ethers.JsonRpcProvider(process.env.CHAIN_RPC_URL || "http://127.0.0.1:8545", network, { staticNetwork: network, batchMaxCount: 1 });
    const wallet = new ethers.Wallet(process.env.CHAIN_PRIVATE_KEY, provider);
    cached = { info, contract: new ethers.Contract(info.address, info.abi, wallet), provider };
    return cached;
}

// Give up instead of hanging when the blockchain is off
const withTimeout = (promise, what) => Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error("Blockchain timeout while " + what)), WAIT_MS)),
]);

// Transactions go one at a time (the same account must not send two at once)
let queue = Promise.resolve();
const oneAtATime = (job) => { const p = queue.then(job); queue = p.catch(() => {}); return p; };

const toBytes32 = (hex) => {
    if (!/^[0-9a-f]{64}$/i.test(String(hex))) throw new Error("Expected 64 hex characters for the blockchain");
    return "0x" + String(hex).toLowerCase();
};
const fromBytes32 = (b) => String(b).slice(2).toLowerCase();

// Writes one record. Throws if the chain is down or the contract refuses it.
function record(paperId, docHash, sigHash, keyFp, action) {
    return oneAtATime(async () => {
        const { contract, info } = load();
        const tx = await withTimeout(
            contract.record(paperId, toBytes32(docHash), toBytes32(sigHash), toBytes32(keyFp), ACTIONS[action]), "sending");
        const receipt = await withTimeout(tx.wait(), "waiting for the block");
        return { txHash: receipt.hash, blockNumber: Number(receipt.blockNumber), contract: info.address };
    });
}

// Reads every record of one paper, oldest first
async function getRecords(paperId) {
    const { contract } = load();
    const n = Number(await withTimeout(contract.recordCount(paperId), "reading"));
    const list = [];
    for (let i = 0; i < n; i++) {
        const r = await withTimeout(contract.recordAt(paperId, i), "reading");
        list.push({
            action: NAMES[Number(r.action)], docHash: fromBytes32(r.docHash), sigHash: fromBytes32(r.sigHash),
            keyFp: fromBytes32(r.keyFp), time: new Date(Number(r.time) * 1000).toISOString(), by: r.by,
        });
    }
    return list;
}

// Local ledger blocks with a tx_id above this must also exist on the blockchain
const firstTxId = () => (isEnabled() ? Number(load().info.first_tx_id || 0) : 0);
const contractAddress = () => (isEnabled() ? load().info.address : null);

module.exports = { isEnabled, record, getRecords, firstTxId, contractAddress, ACTIONS };
