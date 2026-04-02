import { NextResponse } from "next/server";
import { checkOracleHealth } from "../../../lib/agentproof";
import { checkFourMemeHealth } from "../../../lib/fourMeme";

export async function GET() {
  const [oracle, fourMeme] = await Promise.all([
    checkOracleHealth(),
    checkFourMemeHealth(),
  ]);

  // Quick BNB RPC check
  let bnbRpc = { reachable: false };
  try {
    const res = await fetch(process.env.BNB_RPC_URL || "https://bsc-dataseed.binance.org", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", method: "eth_blockNumber", params: [], id: 1 }),
      signal: AbortSignal.timeout(5000),
    });
    bnbRpc = { reachable: res.ok };
  } catch {}

  return NextResponse.json({
    status: "ok",
    service: "fourproof",
    version: "1.0.0",
    oracle,
    fourMeme,
    bnbRpc,
  });
}
