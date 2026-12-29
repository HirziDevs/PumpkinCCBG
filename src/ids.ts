/** Bedrock identifiers that differ from Java Edition or Pumpkin enum names. */
const BLOCK_IDS: Record<string, string> = {
  quartz_ore: "nether_quartz_ore",
  "minecraft:quartz_ore": "minecraft:nether_quartz_ore",
  "minecraft:flowing_water": "minecraft:water",
  "minecraft:flowing_lava": "minecraft:lava",
};

const ITEM_IDS: Record<string, string> = {};

const PARTICLE_IDS: Record<string, string> = {
  "minecraft:villager_happy": "happy-villager",
  "minecraft:endrod": "end-rod",
};

const SOUND_IDS: Record<string, string> = {
  "block.lava.extinguish": "block-lava-extinguish",
  "random.levelup": "entity-player-levelup",
  "random.orb": "entity-experience-orb-pickup",
  "random.break": "block-wood-break",
};

export function javaBlockId(id: string): string {
  const normalized = id.includes(":")
    ? id.toLowerCase()
    : `minecraft:${id.toLowerCase()}`;
  return BLOCK_IDS[normalized] ?? normalized;
}

export function javaItemId(id: string): string | undefined {
  const lower = id.toLowerCase();
  const normalized = lower.includes(":") ? lower : `minecraft:${lower}`;
  const mapped = ITEM_IDS[normalized] ?? ITEM_IDS[lower];
  return mapped ?? normalized;
}

export function javaParticleId(id: string): string | undefined {
  return PARTICLE_IDS[id.toLowerCase()];
}

export function javaSoundId(id: string): string | undefined {
  return SOUND_IDS[id.toLowerCase()];
}

export const UNMAPPED_BEDROCK_IDS: readonly string[] = [];
