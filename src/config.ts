// @ts-ignore -- js-yaml does not ship with TypeScript declarations
import { load } from "js-yaml";

export interface WeightedEntry {
  identifier: string;
  chance: number;
}

export interface CommandEntry {
  block: string;
  command: string;
}

export interface CustomGenerator {
  dimension: string[];
  left_block: string[];
  right_block: string[];
  under_block: string[];
  commands: CommandEntry[];
  tags: string[];
  players: string[];
  particle: string | false;
  sound: string | false;
  events: { player: boolean; explosion: boolean; piston: boolean };
  tools: string[];
  mobs: WeightedEntry[];
  blocks: WeightedEntry[];
}

export interface CcbgConfig {
  debug?: boolean;
  cobblestone: boolean;
  basalt: boolean;
  disableGeneratorTag: string;
  player: boolean;
  explosion: boolean;
  piston: boolean;
  tools: string[];
  delay: number;
  teleportItemAndXP: boolean;
  enableParticle: boolean;
  particle: string;
  enableSound: boolean;
  sound: string;
  noPermissionSound: string;
  tags: string[];
  players: string[];
  cobblestoneGeneratorblocks: WeightedEntry[];
  basaltGeneratorblocks: WeightedEntry[];
  enableSummonMobs: boolean;
  mobs: WeightedEntry[];
  enableCommands: boolean;
  commands: CommandEntry[];
  enablePerDimensionGenerator: boolean;
  overworld: WeightedEntry[];
  nether: WeightedEntry[];
  the_end: WeightedEntry[];
  custom: { enable: boolean; generators: CustomGenerator[] };
}

const pickaxeSet = [
  "minecraft:wooden_pickaxe",
  "minecraft:stone_pickaxe",
  "minecraft:copper_pickaxe",
  "minecraft:iron_pickaxe",
  "minecraft:golden_pickaxe",
  "minecraft:diamond_pickaxe",
  "minecraft:netherite_pickaxe",
];
const advancedPickaxes = [
  "minecraft:iron_pickaxe",
  "minecraft:golden_pickaxe",
  "minecraft:diamond_pickaxe",
  "minecraft:netherite_pickaxe",
];
const defaultOres: WeightedEntry[] = [
  { identifier: "cobblestone", chance: 14 },
  { identifier: "coal_ore", chance: 13 },
  { identifier: "iron_ore", chance: 13 },
  { identifier: "copper_ore", chance: 12 },
  { identifier: "gold_ore", chance: 11 },
  { identifier: "redstone_ore", chance: 11 },
  { identifier: "lapis_ore", chance: 11 },
  { identifier: "diamond_ore", chance: 10 },
  { identifier: "emerald_ore", chance: 4 },
  { identifier: "ancient_debris", chance: 1 },
];
const netherBlocks: WeightedEntry[] = [
  { identifier: "basalt", chance: 40 },
  { identifier: "quartz_ore", chance: 30 },
  { identifier: "nether_gold_ore", chance: 20 },
  { identifier: "ancient_debris", chance: 10 },
];

export const DEFAULT_CONFIG: CcbgConfig = {
  debug: false,
  cobblestone: true,
  basalt: true,
  disableGeneratorTag: "disableGenerator",
  player: true,
  explosion: true,
  piston: true,
  tools: [...pickaxeSet.slice(1)],
  delay: 0.5,
  teleportItemAndXP: false,
  enableParticle: false,
  particle: "minecraft:villager_happy",
  enableSound: false,
  sound: "random.orb",
  noPermissionSound: "random.break",
  tags: [],
  players: [],
  cobblestoneGeneratorblocks: defaultOres,
  basaltGeneratorblocks: netherBlocks,
  enableSummonMobs: false,
  mobs: [
    { identifier: "nothing", chance: 50 },
    { identifier: "minecraft:cow", chance: 30 },
    { identifier: "minecraft:sheep", chance: 20 },
  ],
  enableCommands: false,
  commands: [
    {
      block: "*",
      command: 'tellraw @a {"text":"Hey! someone is using custom generator!"}',
    },
    {
      block: "minecraft:ancient_debris",
      command:
        'tellraw @a {"text":"((PLAYER)) just found an ancient debris in custom generator!"}',
    },
  ],
  enablePerDimensionGenerator: false,
  overworld: [
    { identifier: "cobblestone", chance: 14 },
    { identifier: "coal_ore", chance: 13 },
    { identifier: "iron_ore", chance: 13 },
    { identifier: "copper_ore", chance: 12 },
    { identifier: "gold_ore", chance: 11 },
    { identifier: "redstone_ore", chance: 11 },
    { identifier: "lapis_ore", chance: 11 },
    { identifier: "diamond_ore", chance: 10 },
    { identifier: "emerald_ore", chance: 5 },
  ],
  nether: netherBlocks,
  the_end: [
    { identifier: "end_stone", chance: 20 },
    { identifier: "deepslate_iron_ore", chance: 20 },
    { identifier: "deepslate_gold_ore", chance: 17.5 },
    { identifier: "deepslate_diamond_ore", chance: 17.5 },
    { identifier: "deepslate_emerald_ore", chance: 15 },
    { identifier: "ancient_debris", chance: 10 },
  ],
  custom: {
    enable: false,
    generators: [
      {
        dimension: [
          "minecraft:overworld",
          "minecraft:nether",
          "minecraft:the_end",
        ],
        left_block: ["minecraft:stone"],
        right_block: ["minecraft:dripstone_block"],
        under_block: [],
        commands: [],
        tags: [],
        players: [],
        particle: false,
        sound: false,
        events: { player: true, explosion: true, piston: true },
        tools: [...advancedPickaxes],
        mobs: [],
        blocks: [
          { identifier: "stone", chance: 14 },
          { identifier: "coal_block", chance: 13 },
          { identifier: "iron_block", chance: 13 },
          { identifier: "copper_block", chance: 12 },
          { identifier: "gold_block", chance: 11 },
          { identifier: "redstone_block", chance: 11 },
          { identifier: "lapis_block", chance: 11 },
          { identifier: "diamond_block", chance: 10 },
          { identifier: "emerald_block", chance: 5 },
        ],
      },
      {
        dimension: [
          "minecraft:overworld",
          "minecraft:nether",
          "minecraft:the_end",
        ],
        left_block: [
          "minecraft:flowing_water",
          "minecraft:water",
          "WATERLOGGED",
        ],
        right_block: ["minecraft:flowing_lava", "minecraft:lava"],
        under_block: ["minecraft:netherite_block"],
        commands: [],
        tags: ["donator"],
        players: [],
        particle: "minecraft:endrod",
        sound: "random.levelup",
        events: { player: true, explosion: true, piston: true },
        tools: [...advancedPickaxes],
        mobs: [],
        blocks: [
          { identifier: "stone", chance: 30 },
          { identifier: "iron_block", chance: 22.5 },
          { identifier: "gold_block", chance: 15 },
          { identifier: "diamond_block", chance: 12.5 },
          { identifier: "emerald_block", chance: 12.5 },
          { identifier: "netherite_block", chance: 7.5 },
        ],
      },
      {
        dimension: [
          "minecraft:overworld",
          "minecraft:nether",
          "minecraft:the_end",
        ],
        left_block: [
          "minecraft:flowing_water",
          "minecraft:water",
          "WATERLOGGED",
        ],
        right_block: ["minecraft:flowing_lava", "minecraft:lava"],
        under_block: ["minecraft:grass_block"],
        commands: [
          {
            block: "minecraft:netherite_block",
            command:
              'tellraw @a {"text":"((PLAYER)) just found a netherite block in custom generator!"}',
          },
        ],
        tags: [],
        players: [],
        particle: false,
        sound: false,
        events: { player: true, explosion: true, piston: true },
        tools: [...pickaxeSet],
        mobs: [
          { identifier: "nothing", chance: 50 },
          { identifier: "minecraft:cow", chance: 20 },
          { identifier: "minecraft:sheep", chance: 15 },
          { identifier: "minecraft:pig", chance: 10 },
          { identifier: "minecraft:chicken", chance: 5 },
        ],
        blocks: [
          { identifier: "dirt", chance: 20 },
          { identifier: "grass_block", chance: 20 },
          { identifier: "podzol", chance: 17.5 },
          { identifier: "mycelium", chance: 17.5 },
          { identifier: "stone", chance: 15 },
          { identifier: "deepslate", chance: 10 },
        ],
      },
    ],
  },
};

const CONFIG_DOCUMENTATION: ReadonlyArray<readonly [string, string]> = [
  [
    "debug",
    `# --- Diagnostics ---------------------------------
# Logs generator matching and selection details. Turn this on while troubleshooting.`,
  ],
  [
    "cobblestone",
    `# --- Generator types and events ------------------
# Enable standard water/lava cobblestone and blue-ice/lava basalt generators.
# disableGeneratorTag suppresses player-triggered generation for tagged players.
# player, explosion, and piston control which event types can trigger generation.`,
  ],
  [
    "tools",
    `# --- Timing and tool restrictions ----------------
# In survival, only these held items can trigger player generation.
# An empty list allows any item or an empty hand. Creative bypasses this check.
# delay is measured in seconds; negative values use a short fallback delay.`,
  ],
  [
    "teleportItemAndXP",
    `# --- Generated block feedback --------------------
# Move nearby drops and XP toward the player after a survival break.
# Every successful generation emits smoke and a lava-extinguish sound.
# enableParticle/enableSound turn on additional configurable feedback below.`,
  ],
  [
    "enableParticle",
    `# Extra particle effect. Bedrock particle names are mapped where supported.
# The built-in smoke effect still plays when this is false.`,
  ],
  [
    "enableSound",
    `# Extra sound effect. Bedrock sound names are mapped where supported.
# The built-in lava-extinguish sound still plays when this is false.`,
  ],
  [
    "tags",
    `# --- Player filters --------------------------------
# Optional allowlists for player-triggered generation.
# If both lists are populated, the player must pass both filters.
# Any matching tag is sufficient; players must match their exact name.
# noPermissionSound plays when a player fails either allowlist.`,
  ],
  [
    "cobblestoneGeneratorblocks",
    `# --- Weighted outputs -----------------------------
# Each chance is a relative weight, not a percentage. Prefer Java IDs; known Bedrock IDs are mapped.
# The cobblestone and basalt lists are used unless per-dimension lists are enabled.`,
  ],
  [
    "enableSummonMobs",
    `# Optional weighted mob spawning. Use "nothing" for a no-mob result.
# Mob identifiers use namespaced Java entity IDs, such as minecraft:cow.`,
  ],
  [
    "enableCommands",
    `# --- Commands --------------------------------------
# Commands run as console after generation. "*" matches any generated block.
# For player breaks, ((PLAYER)) is replaced with the player's name.`,
  ],
  [
    "enablePerDimensionGenerator",
    `# --- Per-dimension outputs ------------------------
# When enabled, use overworld, nether, or the_end for the matching dimension.`,
  ],
  [
    "custom",
    `# --- Custom generators ----------------------------
# Set enable to true to use the generators list.
# Each entry has dimension, left_block, right_block, under_block, events,
# tools, tags, players, blocks, mobs, commands, particle, and sound fields.
# left_block/right_block match horizontally in either order; empty under_block
# allows any block below. Put WATERLOGGED in a side list to match waterlogged blocks.
# Empty dimension, tags, or players lists do not restrict that field.
# events independently enables player, explosion, and piston triggers.
# Custom blocks/mobs use the same weighted-entry format as the lists above.
# particle/sound false uses the global setting; a string selects a custom effect.`,
  ],
];

export function documentDefaultConfig(yaml: string): string {
  const documentation = new Map(CONFIG_DOCUMENTATION);
  const lines = yaml.split("\n").flatMap((line) => {
    const key = line.match(/^([A-Za-z_][A-Za-z0-9_]*):/)?.[1];
    const comment = key ? documentation.get(key) : undefined;
    if (key) documentation.delete(key);
    return comment
      ? [
          ...(comment.startsWith("# ---") ? [""] : []),
          ...comment.split("\n"),
          line,
        ]
      : [line];
  });

  return [
    "# ==================================================",
    "#  PumpkinCCBG - config.yml",
    "#  Restart the server to apply changes",
    "# ==================================================",
    "# Chance values are relative weights. Prefer Java IDs; known Bedrock IDs are mapped where supported.",
    ...lines,
  ].join("\n");
}

export type ConfigIssue = { path: string; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateWeighted(
  value: unknown,
  path: string,
  issues: ConfigIssue[],
): value is WeightedEntry[] {
  if (!Array.isArray(value)) {
    issues.push({ path, message: "must be an array" });
    return false;
  }
  value.forEach((entry, index) => {
    const item = `${path}[${index}]`;
    if (!isRecord(entry)) {
      issues.push({ path: item, message: "must be an object" });
      return;
    }
    if (typeof entry.identifier !== "string" || entry.identifier.trim() === "")
      issues.push({
        path: `${item}.identifier`,
        message: "must be a non-empty string",
      });
    if (
      typeof entry.chance !== "number" ||
      !Number.isFinite(entry.chance) ||
      entry.chance < 0
    )
      issues.push({
        path: `${item}.chance`,
        message: "must be a finite number greater than or equal to zero",
      });
  });
  if (
    value.length &&
    value.every(
      (entry) =>
        isRecord(entry) &&
        typeof entry.chance === "number" &&
        Number.isFinite(entry.chance) &&
        entry.chance >= 0,
    )
  ) {
    if (
      value.reduce((sum, entry) => sum + (entry as WeightedEntry).chance, 0) <=
      0
    )
      issues.push({ path, message: "total chance must be greater than zero" });
  }
  return true;
}

/** Validates user JSON without server imports; invalid JSON is never partially applied. */
export function validateConfig(input: unknown): {
  config?: CcbgConfig;
  issues: ConfigIssue[];
} {
  const issues: ConfigIssue[] = [];
  if (!isRecord(input))
    return { issues: [{ path: "$", message: "must be a JSON object" }] };
  const boolKeys = [
    "cobblestone",
    "basalt",
    "player",
    "explosion",
    "piston",
    "teleportItemAndXP",
    "enableParticle",
    "enableSound",
    "enableSummonMobs",
    "enableCommands",
    "enablePerDimensionGenerator",
  ] as const;
  for (const key of boolKeys)
    if (typeof input[key] !== "boolean")
      issues.push({ path: key, message: "must be boolean" });
  if (input.debug !== undefined && typeof input.debug !== "boolean")
    issues.push({ path: "debug", message: "must be boolean" });
  for (const key of ["tools", "tags", "players"] as const) {
    if (
      !Array.isArray(input[key]) ||
      input[key]?.some((v) => typeof v !== "string")
    )
      issues.push({ path: key, message: "must be an array of strings" });
  }
  for (const key of [
    "particle",
    "sound",
    "noPermissionSound",
    "disableGeneratorTag",
  ] as const)
    if (typeof input[key] !== "string")
      issues.push({ path: key, message: "must be a string" });
  if (typeof input.delay !== "number" || !Number.isFinite(input.delay))
    issues.push({ path: "delay", message: "must be a finite number" });
  for (const key of [
    "cobblestoneGeneratorblocks",
    "basaltGeneratorblocks",
    "mobs",
    "overworld",
    "nether",
    "the_end",
  ] as const)
    validateWeighted(input[key], key, issues);
  if (!Array.isArray(input.commands))
    issues.push({ path: "commands", message: "must be an array" });
  else
    input.commands.forEach((c, i) => {
      if (
        !isRecord(c) ||
        typeof c.block !== "string" ||
        typeof c.command !== "string"
      )
        issues.push({
          path: `commands[${i}]`,
          message: "must contain string block and command fields",
        });
    });
  if (
    !isRecord(input.custom) ||
    typeof input.custom.enable !== "boolean" ||
    !Array.isArray(input.custom.generators)
  ) {
    issues.push({
      path: "custom",
      message: "must contain boolean enable and a generators array",
    });
  } else
    input.custom.generators.forEach((g, i) => {
      const path = `custom.generators[${i}]`;
      if (!isRecord(g)) {
        issues.push({ path, message: "must be an object" });
        return;
      }
      for (const key of [
        "dimension",
        "left_block",
        "right_block",
        "under_block",
        "tags",
        "players",
        "tools",
      ] as const) {
        if (
          !Array.isArray(g[key]) ||
          g[key]?.some((v) => typeof v !== "string")
        )
          issues.push({
            path: `${path}.${key}`,
            message: "must be an array of strings",
          });
      }
      for (const key of ["blocks", "mobs"] as const)
        validateWeighted(g[key], `${path}.${key}`, issues);
      if (!Array.isArray(g.commands))
        issues.push({ path: `${path}.commands`, message: "must be an array" });
      if (!(g.particle === false || typeof g.particle === "string"))
        issues.push({
          path: `${path}.particle`,
          message: "must be false or a string",
        });
      if (!(g.sound === false || typeof g.sound === "string"))
        issues.push({
          path: `${path}.sound`,
          message: "must be false or a string",
        });
      const events = g.events;
      if (!isRecord(events))
        issues.push({
          path: `${path}.events`,
          message: "must contain boolean player, explosion, and piston fields",
        });
      else if (
        ["player", "explosion", "piston"].some(
          (k) => typeof events[k] !== "boolean",
        )
      )
        issues.push({
          path: `${path}.events`,
          message: "must contain boolean player, explosion, and piston fields",
        });
    });
  return issues.length
    ? { issues }
    : { config: input as unknown as CcbgConfig, issues };
}

export function parseConfig(yamlText: string): {
  config?: CcbgConfig;
  issues: ConfigIssue[];
} {
  try {
    return validateConfig(load(yamlText));
  } catch (error) {
    return {
      issues: [{ path: "$", message: `invalid YAML: ${String(error)}` }],
    };
  }
}
