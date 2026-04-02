# FourProof

Creator trust oracle for Four.Meme on BNB Chain. Scores token creator wallets across 7 on-chain signals with a penalty registry hard-floor and wash trade detection.

## Why

Meme coin creators on Four.Meme launch tokens with zero accountability. FourProof scores creator wallets so buyers can assess risk before aping in. A creator who has graduated 8/10 tokens is a different risk profile than one who has rugged 4/5.

## Architecture

```
Creator Wallet ──→ FourProof ──→ Trust Score (AAA/AA/A/BBB/C)
                      │
                      ├── Four.Meme API (launch history, graduation rate, creator fees)
                      ├── BscScan API (wallet age, tx history, holder distribution)
                      ├── AgentProof Oracle (cross-chain EVM reputation)
                      ├── Wash Trade Detection (rapid reversal pattern matching)
                      └── Penalty Registry (known ruggers, OFAC → hard floor to C)
```

## Scoring — 7 Signals, 100 Points

| Signal | Points | Source | Notes |
|---|---|---|---|
| Graduation Rate | 25 | Four.Meme launch history | % tokens that graduated vs rugged |
| Rug History | 20 | BscScan + Four.Meme | Previous launches abandoned |
| Holder Distribution | 15 | BscScan token holders | Concentration risk |
| Lifetime Fees | 15 | Four.Meme creator earnings | Legitimate revenue signal |
| Wallet Age | 10 | BscScan first tx | Newness penalty |
| Volume Consistency | 10 | BscScan tx history | Wash trade detection |
| Cross-chain Reputation | 5 | AgentProof oracle | EVM history |

### Zero Not Penalty

New creators with no graduation history default to neutral (12/25), not zero. Cross-chain reputation absent defaults to 2/5. Absence of data is never punished.

## Trust Tiers

| Tier | Score | Meaning |
|---|---|---|
| AAA | 80-100 | Highly trusted creator |
| AA | 60-79 | Good track record |
| A | 40-59 | Average, proceed with caution |
| BBB | 20-39 | Below average, elevated risk |
| C | 0-19 | HIGH RISK |

## Penalty Registry

Known malicious addresses (OFAC SDN list, confirmed BNB Chain ruggers, Four.Meme banned creators) are **hard-floored** to C (HIGH RISK) regardless of composite score. This runs after all scoring and cannot be overridden by good signals.

```javascript
const PENALTY_REGISTRY = [
  // Known BNB Chain ruggers
  // OFAC addresses
  // Four.Meme banned creators
]

if (PENALTY_REGISTRY.includes(address.toLowerCase())) {
  return { ...score, totalScore: 5, tier: 'C', hardFloored: true }
}
```

The seed list is small in v1. It grows as confirmed exploits are reported.

## Wash Trade Detection

BNB Chain has significant wash trading. FourProof detects:

- **Same wallet pairs** — repeated transactions between the same two addresses
- **Identical amounts** — buy/sell with matching values
- **Rapid reversals** — back-and-forth within 5-minute windows
- **Volume inflation** — counterparties with >10 rapid reversal patterns

Wallets flagged for wash trading score 0/10 on Volume Consistency and receive a `WASH_TRADE_DETECTED` risk flag.

## API

```bash
# Score a creator wallet
curl https://fourproof.sh/api/score/0xYOUR_ADDRESS

# Leaderboard — top 10 creators
curl https://fourproof.sh/api/leaderboard

# Health check — BNB RPC + Four.Meme API + AgentProof status
curl https://fourproof.sh/api/health
```

### Example response

```json
{
  "address": "0x9A3f...7f8",
  "totalScore": 72,
  "tier": { "label": "AA", "color": "#7fffb0" },
  "hardFloored": false,
  "signals": {
    "graduationRate": { "score": 20, "max": 25, "value": "8/12 graduated (67%)", "source": "Four.Meme" },
    "rugHistory": { "score": 16, "max": 20, "value": "1 confirmed rug across 12 launches", "source": "BscScan + Four.Meme" },
    "holderDistribution": { "score": 12, "max": 15, "value": "Top 10 hold 42%", "source": "BscScan" },
    "lifetimeFees": { "score": 9, "max": 15, "value": "$2,340 earned", "source": "Four.Meme" },
    "walletAge": { "score": 8, "max": 10, "value": "7m 12d", "source": "BscScan" },
    "volumeConsistency": { "score": 8, "max": 10, "value": "847 transactions", "source": "BscScan" },
    "crossChainReputation": { "score": 3, "max": 5, "value": "45/100 (Silver)", "source": "AgentProof Oracle" }
  },
  "anomalyDetected": false,
  "riskFlags": [],
  "bscscanUrl": "https://bscscan.com/address/0x9A3f...",
  "fourMemeUrl": "https://four.meme/creator/0x9A3f..."
}
```

## Quick Start

```bash
cp .env.example .env.local
npm install
npm run dev
```

## Deploy

Deploy to Vercel — connect the GitHub repo and it auto-deploys.

## Known Limitations (v1)

- **Four.Meme API availability** — API endpoints may change. Falls back to deterministic scoring when live data is unavailable.
- **Penalty registry seed list is small** — grows as confirmed exploits are reported and verified.
- **Wash trade detection is heuristic** — catches common patterns but sophisticated wash traders can evade.
- **Holder distribution** samples the creator's most recent token. Multi-token creators may have varied distributions.
- **Cross-chain reputation** defaults to neutral (2/5) when AgentProof has no data for the address.
- **No community review system** — planned for v2. Scores are purely on-chain in v1.

## Four.Meme AI Sprint

This project was built for the Four.Meme AI Sprint on BNB Chain. FourProof brings creator accountability to BNB Chain's meme coin launchpad — the same trust oracle architecture proven on Solana (BagsProof) and Celo (CeloProof), now adapted for Four.Meme's graduation mechanics and BNB Chain's wash trading landscape.

## Links

- [Four.Meme](https://four.meme)
- [BNB Chain](https://www.bnbchain.org)
- [BscScan](https://bscscan.com)
- [AgentProof Oracle](https://oracle.agentproof.sh)

## License

MIT
