// Category-aware anomaly detection for Four.Meme creators on BNB Chain.
// BNB Chain has high base tx volume — active meme creators are NORMAL.
// Wash trade detection: flag self-trading patterns.

export function detectAnomalies(profile) {
  const flags = [];

  // Wash trade flag — detected by volume consistency scorer
  if (profile.washTradeFlag) {
    flags.push({
      flag: "WASH_TRADE_DETECTED",
      detail: "Buy/sell patterns suggest self-trading — same wallet pairs, identical amounts, rapid reversals",
      severity: "warning",
    });
  }

  // New wallet with many launches — possible serial rugger
  if (profile.walletAgeDays < 14 && profile.totalLaunches > 5) {
    flags.push({
      flag: "SERIAL_LAUNCHER",
      detail: `${profile.totalLaunches} launches in ${profile.walletAgeDays} days`,
      severity: "warning",
    });
  }

  // High rug ratio
  if (profile.totalLaunches > 2 && profile.confirmedRugs / profile.totalLaunches > 0.5) {
    flags.push({
      flag: "HIGH_RUG_RATIO",
      detail: `${profile.confirmedRugs}/${profile.totalLaunches} launches rugged`,
      severity: "warning",
    });
  }

  // New wallet with high volume — possible pump and dump
  if (profile.walletAgeDays < 7 && profile.txCount > 500) {
    flags.push({
      flag: "NEW_HIGH_ACTIVITY",
      detail: `${profile.txCount} txs in ${profile.walletAgeDays} days`,
      severity: "info",
    });
  }

  // Extreme holder concentration on creator's tokens
  if (profile.top10Concentration > 90) {
    flags.push({
      flag: "EXTREME_CONCENTRATION",
      detail: `Top 10 holders control ${profile.top10Concentration}% of supply`,
      severity: "warning",
    });
  }

  return {
    anomalyDetected: flags.some((f) => f.severity === "warning"),
    riskFlags: flags,
  };
}
