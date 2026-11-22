export interface GradientStop {
  colors: string[];
  start?: { x: number; y: number };
  end?: { x: number; y: number };
}

export const gradients = {
  primary: {
    colors: ["#1D4ED8", "#2563EB"],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  primarySoft: {
    colors: ["#2563EB", "#3B82F6"],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  accent: {
    colors: ["#0284C7", "#38BDF8"],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  plum: {
    colors: ["#4338CA", "#6366F1"],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  cyan: {
    colors: ["#0284C7", "#06B6D4"],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  warm: {
    colors: ["#D97706", "#F59E0B"],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  cool: {
    colors: ["#1E40AF", "#0284C7"],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  success: {
    colors: ["#059669", "#10B981"],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  hero: {
    colors: ["#1E3A8A", "#2563EB", "#3B82F6"],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  dark: {
    colors: ["#0B0F17", "#1E293B"],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  shimmer: {
    colors: ["#E2E8F0", "#F1F5F9", "#E2E8F0"],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 0 },
  },
  shimmerDark: {
    colors: ["#1E293B", "#334155", "#1E293B"],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 0 },
  },
} as const;

export const categoryGradients: Record<string, { colors: string[] }> = {
  development: { colors: ["#1D4ED8", "#2563EB"] },
  ai: { colors: ["#4F46E5", "#6366F1"] },
  music: { colors: ["#0284C7", "#0EA5E9"] },
  fitness: { colors: ["#059669", "#10B981"] },
  design: { colors: ["#2563EB", "#38BDF8"] },
  business: { colors: ["#0F172A", "#1E40AF"] },
  photography: { colors: ["#0891B2", "#06B6D4"] },
  cooking: { colors: ["#D97706", "#F59E0B"] },
  languages: { colors: ["#2563EB", "#4F46E5"] },
};
