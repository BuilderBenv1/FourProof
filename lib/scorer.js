// FourProof composite scorer — 7 signals, 100 points total.
// Creator trust oracle for Four.Meme / BNB Chain.
// Includes penalty registry hard-floor and wash trade detection.

import { getTierInfo } from "./tiers";
import { detectAnomalies } from "./anomaly";

// ─── PENALTY REGISTRY ────────────────────────────────────────────────────────
// Known malicious addresses hard-floored to C regardless of score.
// Seed list — grows as confirmed exploits are reported.
const PENALTY_REGISTRY = [
  // OFAC SDN list addresses (Tornado Cash deployer, etc.)
  "0xd90e2f925da726b50c4ed8d0fb90ad053324f31b",
  "0x7f367cc41522ce07553e823bf3be79a889debe1b",
  // Known BNB Chain ruggers — add as confirmed
  // Four.Meme banned creators — add as confirmed
].map((a) => a.toLowerCase());

// ─── SCORING FUNCTIONS ───────────────────────────────────────────────────────

function scoreGraduationRate(totalLaunches, graduated) {
  // 25 points max — % tokens that graduated vs rugged
  // Zero not penalty: new creators with no launches default to neutral 12.5
  if (totalLaunches === 0) return 12; // Neutral, not zero
  const rate = graduated / totalLaunches;
  if (rate >= 0.8) return 25;
  if (rate >= 0.6) return 20;
  if (rate >= 0.4) return 15;
  if (rate >= 0.2) return 10;
  if (rate > 0) return 5;
  return 0;
}

function scoreRugHistory(totalLaunches, confirmedRugs) {
  // 20 points max — inverse of rug ratio
  if (totalLaunches === 0) return 10; // Neutral default
  const rugRate = confirmedRugs / totalLaunches;
  if (rugRate === 0) return 20;
  if (rugRate <= 0.1) return 16;
  if (rugRate <= 0.25) return 12;
  if (rugRate <= 0.5) return 6;
  if (rugRate <= 0.75) return 3;
  return 0;
}

function scoreHolderDistribution(top10Concentration) {
  // 15 points max — lower concentration = better
  if (top10Concentration === null || top10Concentration === undefined) return 7; // Neutral
  if (top10Concentration < 30) return 15;
  if (top10Concentration < 50) return 12;
  if (top10Concentration < 70) return 8;
  if (top10Concentration < 85) return 4;
  return 0;
}

function scoreLifetimeFees(totalFeesUSD) {
  // 15 points max — legitimate revenue signal
  if (totalFeesUSD === 0) return 0;
  if (totalFeesUSD >= 10000) return 15;
  if (totalFeesUSD >= 5000) return 12;
  if (totalFeesUSD >= 1000) return 9;
  if (totalFeesUSD >= 100) return 6;
  if (totalFeesUSD > 0) return 3;
  return 0;
}

function scoreWalletAge(days) {
  // 10 points max — newness penalty
  if (days >= 365) return 10;
  if (days >= 180) return 8;
  if (days >= 90) return 6;
  if (days >= 30) return 4;
  if (days >= 7) return 2;
  if (days > 0) return 1;
  return 0;
}

function scoreVolumeConsistency(washTradeFlag, txCount) {
  // 10 points max — penalize wash trading
  if (washTradeFlag) return 0;
  if (txCount >= 500) return 10;
  if (txCount >= 200) return 8;
  if (txCount >= 50) return 6;
  if (txCount >= 10) return 4;
  if (txCount > 0) return 2;
  return 0;
}

function scoreCrossChainReputation(agentproofData) {
  // 5 points max — default 2.5 (neutral) if no data
  if (!agentproofData) return 2; // Neutral, not zero
  const composite = agentproofData.composite_score ?? agentproofData.score ?? 0;
  if (composite >= 80) return 5;
  if (composite >= 60) return 4;
  if (composite >= 40) return 3;
  if (composite >= 20) return 2;
  return 1;
}

// ─── COMPOSITE SCORER ────────────────────────────────────────────────────────

export function computeScore({
  address,
  totalLaunches,
  graduated,
  confirmedRugs,
  top10Concentration,
  totalFeesUSD,
  walletAgeDays,
  firstTxDate,
  txCount,
  washTradeFlag,
  crossChain,
}) {
  const signals = {
    graduationRate: {
      label: "Graduation Rate",
      score: scoreGraduationRate(totalLaunches, graduated),
      max: 25,
      value: totalLaunches > 0
        ? `${graduated}/${totalLaunches} graduated (${Math.round((graduated / totalLaunches) * 100)}%)`
        : "No launches yet (neutral)",
      detail: "% of tokens that graduated vs rugged",
      source: "Four.Meme",
    },
    rugHistory: {
      label: "Rug History",
      score: scoreRugHistory(totalLaunches, confirmedRugs),
      max: 20,
      value: totalLaunches > 0
        ? `${confirmedRugs} confirmed rug${confirmedRugs !== 1 ? "s" : ""} across ${totalLaunches} launch${totalLaunches !== 1 ? "es" : ""}`
        : "No launches yet (neutral)",
      detail: "Previous launches abandoned or rugged",
      source: "BscScan + Four.Meme",
    },
    holderDistribution: {
      label: "Holder Distribution",
      score: scoreHolderDistribution(top10Concentration),
      max: 15,
      value: top10Concentration !== null && top10Concentration !== undefined
        ? `Top 10 hold ${top10Concentration}%`
        : "No holder data (neutral)",
      detail: "Token holder concentration risk",
      source: "BscScan",
    },
    lifetimeFees: {
      label: "Lifetime Fees",
      score: scoreLifetimeFees(totalFeesUSD),
      max: 15,
      value: totalFeesUSD > 0
        ? `$${totalFeesUSD.toLocaleString()} earned`
        : "No fees recorded",
      detail: "Legitimate creator revenue signal",
      source: "Four.Meme",
    },
    walletAge: {
      label: "Wallet Age",
      score: scoreWalletAge(walletAgeDays),
      max: 10,
      value:
        walletAgeDays >= 365
          ? `${Math.floor(walletAgeDays / 365)}y ${Math.floor((walletAgeDays % 365) / 30)}m`
          : walletAgeDays > 0
            ? `${Math.floor(walletAgeDays / 30)}m ${walletAgeDays % 30}d`
            : "Unknown",
      detail: "First transaction date on BNB Chain",
      source: "BscScan",
    },
    volumeConsistency: {
      label: "Volume Consistency",
      score: scoreVolumeConsistency(washTradeFlag, txCount),
      max: 10,
      value: washTradeFlag
        ? "Wash trade detected"
        : `${txCount} transactions`,
      detail: "Trading volume stability + wash trade detection",
      source: "BscScan",
    },
    crossChainReputation: {
      label: "Cross-chain Reputation",
      score: scoreCrossChainReputation(crossChain),
      max: 5,
      value: crossChain
        ? `${crossChain.composite_score ?? crossChain.score ?? 0}/100 (${crossChain.trust_tier || "Unknown"})`
        : "No cross-chain data (neutral)",
      detail: "AgentProof EVM history across chains",
      source: "AgentProof Oracle",
    },
  };

  let totalScore = Object.values(signals).reduce((a, s) => a + s.score, 0);
  let tier = getTierInfo(totalScore);
  let hardFloored = false;

  // Anomaly detection
  const anomaly = detectAnomalies({
    txCount: txCount || 0,
    walletAgeDays: walletAgeDays || 0,
    totalLaunches: totalLaunches || 0,
    confirmedRugs: confirmedRugs || 0,
    washTradeFlag: washTradeFlag || false,
    top10Concentration: top10Concentration || 0,
  });

  // Penalty registry — runs LAST, overrides everything
  if (PENALTY_REGISTRY.includes(address.toLowerCase())) {
    totalScore = 5;
    tier = getTierInfo(5);
    hardFloored = true;
    anomaly.riskFlags.push({
      flag: "PENALTY_REGISTRY",
      detail: "Address is on the penalty registry — hard-floored to C (HIGH RISK)",
      severity: "critical",
    });
  }

  return {
    address,
    totalScore,
    tier,
    hardFloored,
    signals,
    ...anomaly,
    bscscanUrl: `https://bscscan.com/address/${address}`,
    fourMemeUrl: `https://four.meme/creator/${address}`,
    scoredAt: new Date().toISOString(),
  };
}

// ─── DEMO / DETERMINISTIC SCORING ────────────────────────────────────────────

function hashCode(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function generateDemoProfile(address) {
  const seed = hashCode(address);
  const rand = (min, max, offset = 0) => min + ((seed + offset) % (max - min + 1));
  const totalLaunches = rand(0, 20, 1);
  const graduated = Math.min(totalLaunches, rand(0, totalLaunches, 2));
  const confirmedRugs = Math.min(totalLaunches - graduated, rand(0, 5, 3));
  return {
    address,
    totalLaunches,
    graduated,
    confirmedRugs,
    top10Concentration: rand(15, 95, 4),
    totalFeesUSD: rand(0, 15000, 5),
    walletAgeDays: rand(1, 900, 6),
    firstTxDate: null,
    txCount: rand(5, 2000, 7),
    washTradeFlag: rand(0, 9, 8) === 0, // 10% chance
    crossChain: rand(0, 1, 9) === 1
      ? { composite_score: rand(10, 90, 10), trust_tier: "Silver" }
      : null,
  };
}

export function scoreDemoWallet(address) {
  const profile = generateDemoProfile(address);
  return computeScore(profile);
}

export const DEMO_WALLETS = [
  { label: "0x9A3f...8dE1", address: "0x9A3f7c2B1d4E5F6a0b8C9d0E1f2A3b4C5d6E7f8", name: "Top Creator" },
  { label: "0xBe4c...2aF5", address: "0xBe4c3D2E1F0a9B8c7D6e5F4a3B2c1D0e9F8a7B6", name: "Serial Launcher" },
  { label: "0x1234...aBcD", address: "0x1234567890aBcDeF1234567890aBcDeF12345678", name: "New Creator" },
  { label: "0xdEaD...bEeF", address: "0xdEaDbEeF00000000000000000000000000bEeF01", name: "Flagged Wallet" },
];

export function generateLeaderboard(count = 10) {
  const HEX = "0123456789abcdef";
  const entries = [];
  for (let i = 0; i < count * 3; i++) {
    const seed = hashCode(`fourmeme-leaderboard-${i}`);
    let address = "0x";
    for (let j = 0; j < 40; j++) {
      address += HEX[(seed * (j + 1) + j * 7 + i * 13) % HEX.length];
    }
    const result = scoreDemoWallet(address);
    entries.push(result);
  }
  entries.sort((a, b) => b.totalScore - a.totalScore);
  return entries.slice(0, count).map((e, i) => ({ rank: i + 1, ...e }));
}
