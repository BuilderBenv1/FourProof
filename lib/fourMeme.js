// Four.Meme API client — token launch data on BNB Chain

const FOUR_MEME_API = process.env.FOUR_MEME_API_URL || "https://four.meme";

async function fourMemeGet(endpoint) {
  try {
    const res = await fetch(`${FOUR_MEME_API}${endpoint}`, {
      next: { revalidate: 300 },
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function getCreatorLaunches(address) {
  // Get all token launches by this creator
  const data = await fourMemeGet(`/api/v1/creator/${address}/launches`);
  if (!data || !Array.isArray(data.launches)) {
    return { totalLaunches: 0, graduated: 0, rugged: 0, launches: [] };
  }

  const launches = data.launches;
  const graduated = launches.filter((l) => l.status === "graduated" || l.graduated).length;
  const rugged = launches.filter((l) => l.status === "rugged" || l.rugged || l.status === "abandoned").length;

  return {
    totalLaunches: launches.length,
    graduated,
    rugged,
    launches: launches.slice(0, 10), // First 10 for display
  };
}

export async function getCreatorFees(address) {
  // Get lifetime fees earned by creator
  const data = await fourMemeGet(`/api/v1/creator/${address}/fees`);
  if (!data) return { totalFeesUSD: 0, totalFeesBNB: 0 };

  return {
    totalFeesUSD: data.totalFeesUSD || data.total_fees_usd || 0,
    totalFeesBNB: data.totalFeesBNB || data.total_fees_bnb || 0,
  };
}

export async function getCreatorTokens(address) {
  // Get tokens created by this address for holder analysis
  const data = await fourMemeGet(`/api/v1/creator/${address}/tokens`);
  if (!data || !Array.isArray(data.tokens)) return [];
  return data.tokens.slice(0, 8); // Sample first 8
}

export async function checkFourMemeHealth() {
  try {
    const res = await fetch(`${FOUR_MEME_API}/api/v1/health`, {
      signal: AbortSignal.timeout(5000),
    });
    return { reachable: res.ok, status: res.status };
  } catch {
    return { reachable: false, status: 0 };
  }
}
