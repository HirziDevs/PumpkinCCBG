import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG, parseConfig, validateConfig } from "../src/config.js";
import {
  matchGenerator,
  pickWeighted,
  sourceBlockMatches,
  toolAllowed,
} from "../src/generator.js";
// @ts-ignore -- js-yaml does not ship with TypeScript declarations
import { dump } from "js-yaml";

describe("weighted selection", () => {
  const entries = [
    { identifier: "first", chance: 1 },
    { identifier: "second", chance: 3 },
  ];
  it("uses configured cumulative weights", () => {
    expect(pickWeighted(entries, () => 0)).toBe("first");
    expect(pickWeighted(entries, () => 0.249)).toBe("first");
    expect(pickWeighted(entries, () => 0.25)).toBe("second");
    expect(pickWeighted(entries, () => 0.999)).toBe("second");
  });
  it("returns no selection for empty or zero-total entries", () => {
    expect(pickWeighted([])).toBeUndefined();
    expect(pickWeighted([{ identifier: "none", chance: 0 }])).toBeUndefined();
  });
});

describe("generator pattern matching", () => {
  const blank = {
    east: { id: "minecraft:air" },
    west: { id: "minecraft:air" },
    north: { id: "minecraft:air" },
    south: { id: "minecraft:air" },
    above: { id: "minecraft:stone" },
    below: { id: "minecraft:stone" },
    centerIsAir: true,
  };
  it("matches water and lava in either horizontal order", () => {
    expect(
      matchGenerator(
        {
          ...blank,
          east: { id: "minecraft:water" },
          west: { id: "minecraft:lava" },
        },
        "minecraft:overworld",
        DEFAULT_CONFIG,
      )?.kind,
    ).toBe("cobblestone");
    expect(
      matchGenerator(
        {
          ...blank,
          east: { id: "minecraft:lava" },
          west: { id: "minecraft:water" },
        },
        "minecraft:overworld",
        DEFAULT_CONFIG,
      )?.kind,
    ).toBe("cobblestone");
  });
  it("accepts vanilla cobblestone already formed at the center after a break event", () => {
    const formed = {
      ...blank,
      centerIsAir: false,
      centerId: "minecraft:cobblestone",
      east: { id: "minecraft:water" },
      west: { id: "minecraft:lava" },
    };
    expect(
      matchGenerator(formed, "minecraft:overworld", DEFAULT_CONFIG)?.kind,
    ).toBe("cobblestone");
    expect(
      matchGenerator(
        { ...formed, centerId: "minecraft:stone" },
        "minecraft:overworld",
        DEFAULT_CONFIG,
      ),
    ).toBeUndefined();
  });
  it("normalizes unnamespaced block names returned by Pumpkin", () => {
    expect(
      matchGenerator(
        { ...blank, east: { id: "water" }, west: { id: "lava" } },
        "minecraft:overworld",
        DEFAULT_CONFIG,
      )?.kind,
    ).toBe("cobblestone");
  });
  it("does not shift directional checks when a neighbor is absent", () => {
    const missing = {
      ...blank,
      east: undefined,
      west: { id: "minecraft:water" },
      south: { id: "minecraft:lava" },
      north: { id: "minecraft:stone" },
    };
    expect(
      matchGenerator(missing, "minecraft:overworld", DEFAULT_CONFIG),
    ).toBeUndefined();
  });
  it("ignores custom patterns when custom generators are disabled", () => {
    const config = structuredClone(DEFAULT_CONFIG);
    config.custom.generators = [
      {
        ...config.custom.generators[0]!,
        left_block: ["minecraft:stone"],
        right_block: ["minecraft:dripstone_block"],
      },
    ];
    expect(
      matchGenerator(
        {
          ...blank,
          east: { id: "minecraft:stone" },
          west: { id: "minecraft:dripstone_block" },
        },
        "minecraft:overworld",
        config,
      ),
    ).toBeUndefined();
  });
  it("matches enabled custom patterns without changing neighbor positions", () => {
    const config = structuredClone(DEFAULT_CONFIG);
    config.custom.enable = true;
    config.custom.generators = [
      {
        ...config.custom.generators[0]!,
        left_block: ["minecraft:stone"],
        right_block: ["minecraft:dripstone_block"],
      },
    ];
    expect(
      matchGenerator(
        {
          ...blank,
          east: { id: "minecraft:stone" },
          west: { id: "minecraft:dripstone_block" },
        },
        "minecraft:overworld",
        config,
      )?.kind,
    ).toBe("custom");
  });
  it("matches waterlogged custom sides and enforces an under-block", () => {
    const config = structuredClone(DEFAULT_CONFIG);
    config.custom.enable = true;
    config.custom.generators = [
      {
        ...config.custom.generators[0]!,
        left_block: ["WATERLOGGED"],
        right_block: ["minecraft:lava"],
        under_block: ["minecraft:soul_soil"],
      },
    ];
    const pattern = {
      ...blank,
      east: { id: "minecraft:oak_fence", waterlogged: true },
      west: { id: "minecraft:lava" },
      below: { id: "minecraft:soul_soil" },
    };
    expect(matchGenerator(pattern, "minecraft:overworld", config)?.kind).toBe(
      "custom",
    );
    expect(
      matchGenerator(
        { ...pattern, below: { id: "minecraft:stone" } },
        "minecraft:overworld",
        config,
      )?.kind,
    ).toBe("cobblestone");
  });
  it("matches basalt only above soul soil", () => {
    const pattern = {
      ...blank,
      east: { id: "minecraft:blue_ice" },
      west: { id: "minecraft:lava" },
      below: { id: "minecraft:soul_soil" },
    };
    expect(
      matchGenerator(pattern, "minecraft:overworld", DEFAULT_CONFIG)?.kind,
    ).toBe("basalt");
    expect(
      matchGenerator(
        { ...pattern, below: { id: "minecraft:netherrack" } },
        "minecraft:overworld",
        DEFAULT_CONFIG,
      ),
    ).toBeUndefined();
  });
});

describe("tool restrictions", () => {
  it("requires an allowed held tool in survival, including rejecting an empty hand", () => {
    const tools = ["minecraft:iron_pickaxe"];
    expect(toolAllowed("survival", undefined, tools)).toBe(false);
    expect(toolAllowed("survival", "minecraft:wooden_pickaxe", tools)).toBe(
      false,
    );
    expect(toolAllowed("survival", "minecraft:iron_pickaxe", tools)).toBe(true);
    expect(toolAllowed("survival", "iron_pickaxe", tools)).toBe(true);
  });
  it("does not enforce tool restrictions outside survival or when disabled", () => {
    expect(toolAllowed("creative", undefined, ["minecraft:iron_pickaxe"])).toBe(
      true,
    );
    expect(toolAllowed("survival", undefined, [])).toBe(true);
  });
});

describe("configuration validation", () => {
  it("accepts the shipped defaults", () => {
    expect(validateConfig(structuredClone(DEFAULT_CONFIG)).issues).toEqual([]);
  });
  it("parses YAML defaults through the same config validator", () => {
    expect(parseConfig(dump(DEFAULT_CONFIG, { noRefs: true })).config).toEqual(
      DEFAULT_CONFIG,
    );
  });
  it("reports malformed YAML and invalid values with paths", () => {
    expect(parseConfig("{").issues[0]?.message).toContain("invalid YAML");
    const invalid = structuredClone(DEFAULT_CONFIG) as unknown as Record<
      string,
      unknown
    >;
    invalid.delay = "soon";
    invalid.cobblestoneGeneratorblocks = [{ identifier: "stone", chance: -1 }];
    const issues = validateConfig(invalid).issues;
    expect(issues.some((issue) => issue.path === "delay")).toBe(true);
    expect(
      issues.some(
        (issue) => issue.path === "cobblestoneGeneratorblocks[0].chance",
      ),
    ).toBe(true);
  });
});

describe("command block filters", () => {
  it("matches previous block selectors and wildcard rules", () => {
    expect(sourceBlockMatches("*", undefined)).toBe(true);
    expect(
      sourceBlockMatches("minecraft:quartz_ore", "minecraft:nether_quartz_ore"),
    ).toBe(true);
    expect(sourceBlockMatches("minecraft:diamond_ore", undefined)).toBe(false);
  });
});
