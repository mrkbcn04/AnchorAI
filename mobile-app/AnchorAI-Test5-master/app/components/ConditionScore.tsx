// app/components/conditionScore.tsx
import React from "react";
import { StyleSheet, Text, View } from "react-native";

// 8-10 green | 5-7 yellow-orange | 1-4 red
export const SCORE_COLORS = {
  green: "#10B981",
  yellow: "#F59E0B",
  red: "#EF4444",
} as const;

export const getScoreColor = (score: number): string => {
  if (score >= 8) return SCORE_COLORS.green;
  if (score >= 5) return SCORE_COLORS.yellow;
  return SCORE_COLORS.red;
};

export const formatScore = (score: number): string =>
  Number.isInteger(score) ? String(score) : score.toFixed(1);

export const toScore = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

// ---------------------------------------------------------------------------
// Fallback lookup (used for older saved results that have no stored score).
// The backend is the source of truth for new scans.
// ---------------------------------------------------------------------------
const key = (s: string) => (s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

const STRUCTURAL: Record<string, number> = {
  novisiblesurfaceissues: 10,
  discoloration: 9,
  grainpatterns: 9,
  hairlinecracks: 8.5,
  perfecthole: 8.5,
  plasterirregularity: 9,
  puncturemark: 9,
  wornoutsurfacepaint: 9,
  crustingcracks: 5,
  deterioration: 5,
  mapcracking: 5,
  notpropersegmentation: 5,
  rustysurface: 5,
  splitcracks: 4,
  criticalwooddefect: 4,
  decay: 4,
  exposebeams: 4,
  foundationsettlementdamage: 2,
  glasscracks: 2,
  hole: 4,
  internalreinforcementdamage: 2,
  structuralcrack: 2,
  structuralcrackbricksurface: 2,
};

const ELECTRICAL: Record<string, number> = {
  openflames: 1,
  damagedwires: 2,
  burnedoutlet: 3,
  overloadedoutlets: 5,
  detachedoutlet: 6,
  exposewires: 6,
  damagedplug: 6,
  crackoutlet: 7,
  nocoveroutlet: 7,
  dirtyoutlet: 7,
};

export const lookupConditionScore = (label: string): number | null => {
  let k = key(label);
  if (!k || k.startsWith("notclassified")) return null;
  k = k.replace(
    /^(excellent|good|poor|professional|safe|dangerous|caution|immediatedanger)/,
    "",
  );
  if (k in STRUCTURAL) return STRUCTURAL[k];
  if (k in ELECTRICAL) return ELECTRICAL[k];
  if (k.includes("goodcondition")) return 10;
  return null;
};

// Average of all photos that have a score (invalid / not-classified are skipped).
export const averageScore = (
  scores: Array<number | null | undefined>,
): { average: number | null; count: number; total: number } => {
  const valid = scores.filter(
    (s): s is number => typeof s === "number" && Number.isFinite(s),
  );
  return {
    average: valid.length
      ? Math.round((valid.reduce((a, b) => a + b, 0) / valid.length) * 10) / 10
      : null,
    count: valid.length,
    total: scores.length,
  };
};

// ---------------------------------------------------------------------------
// Badge
// ---------------------------------------------------------------------------
export const ScoreBadge = ({
  score,
  size = "md",
  label = "Condition score",
  mutedColor = "#6E6A74",
}: {
  score: number | null | undefined;
  size?: "sm" | "md" | "lg";
  label?: string | null;
  mutedColor?: string;
}) => {
  if (score === null || score === undefined || !Number.isFinite(score))
    return null;
  const color = getScoreColor(score);
  const big = size === "lg" ? 26 : size === "md" ? 20 : 15;
  const small = size === "lg" ? 14 : size === "md" ? 12 : 10;

  return (
    <View
      style={[
        styles.wrap,
        { backgroundColor: color + "1F", borderColor: color + "55" },
      ]}
    >
      {label ? (
        <Text style={[styles.label, { color: mutedColor }]} numberOfLines={1}>
          {label}
        </Text>
      ) : null}
      <View style={styles.row}>
        <Text style={{ color, fontSize: big, fontWeight: "800" }}>
          {formatScore(score)}
        </Text>
        <Text style={{ color, fontSize: small, fontWeight: "700" }}>/10</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    minWidth: 72,
  },
  label: { fontSize: 9, fontWeight: "600", marginBottom: 1 },
  row: { flexDirection: "row", alignItems: "flex-end" },
});
