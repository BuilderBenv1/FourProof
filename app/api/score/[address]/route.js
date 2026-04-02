import { NextResponse } from "next/server";
import { computeScore, scoreDemoWallet } from "../../../../lib/scorer";
import { getTransactionCount, getWalletAge, getTokenHolders, getTransactionHistory } from "../../../../lib/bscscan";
import { getCreatorLaunches, getCreatorFees, getCreatorTokens } from "../../../../lib/fourMeme";
import { getCrossChainReputation } from "../../../../lib/agentproof";

export async function GET(request, { params }) {
  const { address } = await params;

  if (!address || !/^0x[a-fA-F0-9]{40}$/.test(address)) {
    return NextResponse.json({ error: "Invalid BNB Chain address" }, { status: 400 });
  }

  try {
    // Fetch all signals in parallel
    const [
      txCount,
      walletAge,
      launches,
      fees,
      tokens,
      txHistory,
      crossChain,
    ] = await Promise.all([
      getTransactionCount(address),
      getWalletAge(address),
      getCreatorLaunches(address),
      getCreatorFees(address),
      getCreatorTokens(address),
      getTransactionHistory(address),
      getCrossChainReputation(address),
    ]);

    // Get holder distribution from the creator's most recent token
    let holderData = { top10Concentration: null };
    if (tokens.length > 0) {
      holderData = await getTokenHolders(tokens[0].address || tokens[0].contractAddress);
    }

    const result = computeScore({
      address,
      totalLaunches: launches.totalLaunches,
      graduated: launches.graduated,
      confirmedRugs: launches.rugged,
      top10Concentration: holderData.top10Concentration,
      totalFeesUSD: fees.totalFeesUSD,
      walletAgeDays: walletAge.days,
      firstTxDate: walletAge.firstTxDate,
      txCount,
      washTradeFlag: txHistory.washTradeFlag,
      crossChain,
    });

    return NextResponse.json({ ...result, source: "live" });
  } catch (err) {
    console.error("FourProof score error:", err);
    // Fallback to deterministic scoring
    try {
      const fallback = scoreDemoWallet(address);
      return NextResponse.json({ ...fallback, source: "deterministic" });
    } catch {
      return NextResponse.json(
        { error: "Scoring failed", detail: err.message },
        { status: 500 }
      );
    }
  }
}
