// FourProof trust tiers — AAA/AA/A/BBB/C

export function getTierInfo(totalScore) {
  if (totalScore >= 80)
    return { label: "AAA", color: "#00ff88", bg: "rgba(0,255,136,0.08)" };
  if (totalScore >= 60)
    return { label: "AA", color: "#7fffb0", bg: "rgba(127,255,176,0.08)" };
  if (totalScore >= 40)
    return { label: "A", color: "#f0e060", bg: "rgba(240,224,96,0.08)" };
  if (totalScore >= 20)
    return { label: "BBB", color: "#ffa040", bg: "rgba(255,160,64,0.08)" };
  return { label: "C", color: "#ff4444", bg: "rgba(255,68,68,0.08)" };
}
