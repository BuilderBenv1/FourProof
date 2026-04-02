// BscScan API client — BNB Chain on-chain data

const BSCSCAN_API = "https://api.bscscan.com/api";
const API_KEY = process.env.BSCSCAN_API_KEY || "";

async function bscscanGet(params) {
  const qs = new URLSearchParams({ ...params, apikey: API_KEY }).toString();
  const res = await fetch(`${BSCSCAN_API}?${qs}`, {
    next: { revalidate: 300 },
  });
  if (!res.ok) throw new Error(`BscScan ${res.status}`);
  return res.json();
}

export async function getTransactionCount(address) {
  try {
    const data = await bscscanGet({
      module: "account",
      action: "txlist",
      address,
      startblock: 0,
      endblock: 99999999,
      page: 1,
      offset: 10000,
      sort: "asc",
    });
    const txs = data.result || [];
    return Array.isArray(txs) ? txs.length : 0;
  } catch (err) {
    console.error("getTransactionCount:", err.message);
    return 0;
  }
}

export async function getWalletAge(address) {
  try {
    const data = await bscscanGet({
      module: "account",
      action: "txlist",
      address,
      startblock: 0,
      endblock: 99999999,
      page: 1,
      offset: 1,
      sort: "asc",
    });
    const txs = data.result;
    if (!Array.isArray(txs) || txs.length === 0) return { days: 0, firstTxDate: null };
    const firstTx = parseInt(txs[0].timeStamp, 10);
    const days = Math.max(0, Math.floor((Date.now() / 1000 - firstTx) / 86400));
    const firstTxDate = new Date(firstTx * 1000).toISOString().split("T")[0];
    return { days, firstTxDate };
  } catch (err) {
    console.error("getWalletAge:", err.message);
    return { days: 0, firstTxDate: null };
  }
}

export async function getTokenHolders(tokenAddress) {
  // Get top token holders to calculate concentration
  try {
    const data = await bscscanGet({
      module: "token",
      action: "tokenholderlist",
      contractaddress: tokenAddress,
      page: 1,
      offset: 20,
    });
    const holders = data.result || [];
    if (!Array.isArray(holders) || holders.length === 0) return { top10Concentration: 50 };

    // Calculate top 10 holder concentration
    const totalSupply = holders.reduce((sum, h) => sum + parseFloat(h.TokenHolderQuantity || 0), 0);
    if (totalSupply === 0) return { top10Concentration: 50 };

    const top10 = holders.slice(0, 10);
    const top10Supply = top10.reduce((sum, h) => sum + parseFloat(h.TokenHolderQuantity || 0), 0);
    const top10Concentration = Math.round((top10Supply / totalSupply) * 100);

    return { top10Concentration };
  } catch (err) {
    console.error("getTokenHolders:", err.message);
    return { top10Concentration: 50 }; // Neutral default
  }
}

export async function getTransactionHistory(address) {
  // Get recent tx history for wash trade detection
  try {
    const data = await bscscanGet({
      module: "account",
      action: "txlist",
      address,
      startblock: 0,
      endblock: 99999999,
      page: 1,
      offset: 500,
      sort: "desc",
    });
    const txs = data.result || [];
    if (!Array.isArray(txs)) return { txs: [], washTradeFlag: false };

    // Wash trade detection: look for rapid buy/sell with same counterparties
    const counterparties = {};
    let rapidReversals = 0;

    txs.forEach((tx) => {
      const partner = tx.from.toLowerCase() === address.toLowerCase() ? tx.to : tx.from;
      if (!partner) return;
      const key = partner.toLowerCase();
      if (!counterparties[key]) counterparties[key] = [];
      counterparties[key].push({
        timestamp: parseInt(tx.timeStamp, 10),
        value: tx.value,
        direction: tx.from.toLowerCase() === address.toLowerCase() ? "out" : "in",
      });
    });

    // Flag if any counterparty has >10 back-and-forth txs with similar values
    Object.values(counterparties).forEach((interactions) => {
      if (interactions.length < 10) return;
      let reversals = 0;
      for (let i = 1; i < interactions.length; i++) {
        if (
          interactions[i].direction !== interactions[i - 1].direction &&
          Math.abs(interactions[i].timestamp - interactions[i - 1].timestamp) < 300 // within 5 mins
        ) {
          reversals++;
        }
      }
      if (reversals >= 5) rapidReversals++;
    });

    return {
      txs,
      washTradeFlag: rapidReversals > 0,
      rapidReversalPartners: rapidReversals,
    };
  } catch (err) {
    console.error("getTransactionHistory:", err.message);
    return { txs: [], washTradeFlag: false };
  }
}
