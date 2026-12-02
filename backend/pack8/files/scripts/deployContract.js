// Compiles PaperRegistry.sol and deploys it to your local blockchain (Ganache).
//   node scripts\deployContract.js            (first time)
//   node scripts\deployContract.js --force    (deploy a NEW contract; old records stay on the old one)
// Needs a running blockchain at CHAIN_RPC_URL (default http://127.0.0.1:8545).
require("dotenv").config();
const fs = require("fs");
const path = require("path");

// Ganache's first account when it is started with --wallet.deterministic.
// This key is public knowledge: use it ONLY on your own local test chain.
const DEV_KEY = "0x4f3edf983ac636a65a842ce7c78d9aa706d3b113bce9c46f30d7d21715b23b1d";
const RPC = process.env.CHAIN_RPC_URL || "http://127.0.0.1:8545";
const KEY = process.env.CHAIN_PRIVATE_KEY || DEV_KEY;
const infoFile = path.join(__dirname, "..", "blockchain", "PaperRegistry.json");

async function main() {
    if (fs.existsSync(infoFile) && !process.argv.includes("--force")) {
        console.log("A contract is already deployed (" + JSON.parse(fs.readFileSync(infoFile, "utf8")).address + ").");
        console.log("Use --force only if you really want a new, empty one.");
        return;
    }
    const solc = require("solc");
    const { ethers } = require("ethers");
    const db = require("../config/db");

    // 1) compile (evmVersion paris so that Ganache understands the code)
    console.log("1) Compiling PaperRegistry.sol ...");
    const source = fs.readFileSync(path.join(__dirname, "..", "contracts", "PaperRegistry.sol"), "utf8");
    const input = {
        language: "Solidity",
        sources: { "PaperRegistry.sol": { content: source } },
        settings: { evmVersion: "paris", optimizer: { enabled: true, runs: 200 },
                    outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } } },
    };
    const out = JSON.parse(solc.compile(JSON.stringify(input)));
    const errors = (out.errors || []).filter(e => e.severity === "error");
    if (errors.length) { errors.forEach(e => console.log(e.formattedMessage)); throw new Error("Compile failed"); }
    const compiled = out.contracts["PaperRegistry.sol"].PaperRegistry;
    console.log("   compiled OK");

    // 2) deploy
    console.log("2) Deploying to " + RPC + " ...");
    const provider = new ethers.JsonRpcProvider(RPC);
    const network = await provider.getNetwork().catch(() => {
        throw new Error("Cannot reach the blockchain at " + RPC + ". Start Ganache first (see the steps).");
    });
    const wallet = new ethers.Wallet(KEY, provider);
    const factory = new ethers.ContractFactory(compiled.abi, "0x" + compiled.evm.bytecode.object, wallet);
    const contract = await factory.deploy();
    await contract.waitForDeployment();
    const address = await contract.getAddress();
    console.log("   contract address: " + address);

    // 3) remember it. Local ledger blocks newer than first_tx_id must also be on the blockchain.
    const [[row]] = await db.query("SELECT COALESCE(MAX(tx_id), 0) AS last FROM blockchain_transactions");
    fs.mkdirSync(path.dirname(infoFile), { recursive: true });
    fs.writeFileSync(infoFile, JSON.stringify({
        address, abi: compiled.abi, chainId: Number(network.chainId), first_tx_id: Number(row.last),
        deployer: wallet.address, deployed_at: new Date().toISOString(),
    }, null, 2));
    console.log("3) Saved blockchain\\PaperRegistry.json (first_tx_id " + row.last + ")");

    // 4) .env settings (added only if missing)
    const envFile = path.join(__dirname, "..", ".env");
    let env = fs.existsSync(envFile) ? fs.readFileSync(envFile, "utf8") : "";
    const add = [];
    if (!/^CHAIN_ENABLED=/m.test(env)) add.push("CHAIN_ENABLED=true");
    if (!/^CHAIN_RPC_URL=/m.test(env)) add.push("CHAIN_RPC_URL=" + RPC);
    if (!/^CHAIN_PRIVATE_KEY=/m.test(env)) add.push("CHAIN_PRIVATE_KEY=" + KEY);
    if (add.length) {
        if (env.length && !env.endsWith("\n")) env += "\n";
        fs.writeFileSync(envFile, env + add.join("\n") + "\n");
        console.log("4) Added to .env: " + add.map(a => a.split("=")[0]).join(", "));
    } else console.log("4) .env already has the CHAIN settings");
    console.log("\nDone. Restart the server so it reads the new .env.");
    await db.end();
}
main().catch(e => { console.error("\nDeploy failed: " + e.message); process.exit(1); });
