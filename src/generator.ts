import type { CcbgConfig, CustomGenerator, WeightedEntry } from "./config.js";
import { javaBlockId, javaItemId } from "./ids.js";

export interface NeighborSnapshot {
  east?: { id: string; waterlogged?: boolean };
  west?: { id: string; waterlogged?: boolean };
  south?: { id: string; waterlogged?: boolean };
  north?: { id: string; waterlogged?: boolean };
  above?: { id: string; waterlogged?: boolean };
  below?: { id: string; waterlogged?: boolean };
  centerIsAir: boolean;
  centerId?: string;
}

export interface MatchResult {
  kind: "custom" | "cobblestone" | "basalt";
  custom?: CustomGenerator;
}

const WATER = new Set(["minecraft:water", "minecraft:flowing_water"]);
const LAVA = new Set(["minecraft:lava", "minecraft:flowing_lava"]);

function isWater(id: string): boolean {
  return WATER.has(javaBlockId(id));
}

function isLava(id: string): boolean {
  return LAVA.has(javaBlockId(id));
}

function idMatches(configured: string, actual: string): boolean {
  if (configured === "WATERLOGGED") return false;
  return javaBlockId(configured) === javaBlockId(actual);
}

function slotMatches(list: string[], block: NeighborSnapshot["east"]): boolean {
  if (!block) return false;
  return list.some((id) =>
    id === "WATERLOGGED" ? block.waterlogged === true : idMatches(id, block.id),
  );
}

function horizontalPairMatches(
  left: string[],
  right: string[],
  a: NeighborSnapshot["east"],
  b: NeighborSnapshot["west"],
): boolean {
  return (
    (slotMatches(left, a) && slotMatches(right, b)) ||
    (slotMatches(left, b) && slotMatches(right, a))
  );
}

export function matchGenerator(
  neighbors: NeighborSnapshot,
  dimension: string,
  config: CcbgConfig,
): MatchResult | undefined {
  // Do not compact or shift missing neighbor slots. Each axis remains tied to its original direction.
  if (
    !neighbors.east ||
    !neighbors.west ||
    !neighbors.north ||
    !neighbors.south ||
    !neighbors.above ||
    !neighbors.below
  )
    return undefined;

  const cobblePair = (
    a: NeighborSnapshot["east"],
    b: NeighborSnapshot["west"],
  ): boolean =>
    !!a &&
    !!b &&
    (((isWater(a.id) || a.waterlogged === true) && isLava(b.id)) ||
      ((isWater(b.id) || b.waterlogged === true) && isLava(a.id)));
  const hasCobblePattern =
    cobblePair(neighbors.east, neighbors.west) ||
    cobblePair(neighbors.south, neighbors.north);
  const basaltPair = (
    a: NeighborSnapshot["east"],
    b: NeighborSnapshot["west"],
  ): boolean =>
    !!a &&
    !!b &&
    ((javaBlockId(a.id) === "minecraft:blue_ice" && isLava(b.id)) ||
      (javaBlockId(b.id) === "minecraft:blue_ice" && isLava(a.id)));
  const hasBasaltPattern =
    javaBlockId(neighbors.below.id) === "minecraft:soul_soil" &&
    (basaltPair(neighbors.east, neighbors.west) ||
      basaltPair(neighbors.south, neighbors.north));
  const expectedVanillaResult =
    (neighbors.centerId === "minecraft:cobblestone" && hasCobblePattern) ||
    (neighbors.centerId === "minecraft:basalt" && hasBasaltPattern);
  if (!neighbors.centerIsAir && !expectedVanillaResult) return undefined;

  if (config.custom.enable) {
    for (const custom of config.custom.generators) {
      if (!custom.left_block.length || !custom.right_block.length) continue;
      if (custom.dimension.length && !custom.dimension.includes(dimension))
        continue;
      const horizontal =
        horizontalPairMatches(
          custom.left_block,
          custom.right_block,
          neighbors.east,
          neighbors.west,
        ) ||
        horizontalPairMatches(
          custom.left_block,
          custom.right_block,
          neighbors.south,
          neighbors.north,
        );
      if (!horizontal) continue;
      if (
        custom.under_block.length &&
        !custom.under_block.some(
          (id) => id !== "WATERLOGGED" && idMatches(id, neighbors.below!.id),
        )
      )
        continue;
      return { kind: "custom", custom };
    }
  }

  if (hasCobblePattern) return { kind: "cobblestone" };
  if (hasBasaltPattern) return { kind: "basalt" };
  return undefined;
}

export function pickWeighted(
  entries: readonly WeightedEntry[],
  random: () => number = Math.random,
): string | undefined {
  const total = entries.reduce((sum, entry) => sum + entry.chance, 0);
  if (entries.length === 0 || total <= 0) return undefined;
  let roll = Math.min(Math.max(random(), 0), 1 - Number.EPSILON) * total;
  for (const entry of entries) {
    roll -= entry.chance;
    if (roll < 0) return entry.identifier.toLowerCase();
  }
  return entries[entries.length - 1]?.identifier.toLowerCase();
}

export function toolAllowed(
  gameMode: string,
  heldItem: string | undefined,
  tools: readonly string[],
): boolean {
  return (
    gameMode !== "survival" ||
    tools.length === 0 ||
    (heldItem !== undefined &&
      tools.some((id) => javaItemId(id) === javaItemId(heldItem)))
  );
}

export function selectBlocks(
  match: MatchResult,
  dimension: string,
  config: CcbgConfig,
): WeightedEntry[] {
  if (match.kind === "custom" && match.custom) return match.custom.blocks;
  if (config.enablePerDimensionGenerator) {
    if (dimension === "minecraft:overworld") return config.overworld;
    if (dimension === "minecraft:nether") return config.nether;
    if (dimension === "minecraft:the_end") return config.the_end;
  }
  return match.kind === "cobblestone"
    ? config.cobblestoneGeneratorblocks
    : config.basaltGeneratorblocks;
}

export function sourceBlockMatches(
  selector: string,
  previousBlock: string | undefined,
): boolean {
  if (selector === "*") return true;
  return (
    previousBlock !== undefined &&
    javaBlockId(selector) === javaBlockId(previousBlock)
  );
}
