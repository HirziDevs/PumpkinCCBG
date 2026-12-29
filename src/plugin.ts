import { Plugin, registerPlugin } from "@pumpkinmc/pumpkin-api-ts";
import type { Context } from "pumpkin:plugin/context@0.2.1";
import type { Event } from "pumpkin:plugin/event@0.2.1";
import type { PluginMetadata } from "pumpkin:plugin/metadata@0.2.1";
import type { Server } from "pumpkin:plugin/server@0.2.1";
import type {
  BlockPos,
  EntityType,
  Particle,
  SoundCategory,
  World,
} from "pumpkin:plugin/world@0.2.1";
import * as logging from "pumpkin:plugin/logging@0.2.1";
import packageMetadata from "../package.json";
import { DEFAULT_CONFIG, documentDefaultConfig } from "./config.js";
import type { CcbgConfig, CustomGenerator } from "./config.js";
import { parseConfig } from "./config.js";
import {
  matchGenerator,
  pickWeighted,
  selectBlocks,
  sourceBlockMatches,
  toolAllowed,
} from "./generator.js";
import {
  javaBlockId,
  javaParticleId,
  javaSoundId,
  UNMAPPED_BEDROCK_IDS,
} from "./ids.js";
// @ts-ignore -- provided by Pumpkin's composed WASI filesystem imports
import { getDirectories } from "wasi:filesystem/preopens@0.3.0";
// @ts-ignore -- js-yaml does not ship with TypeScript declarations
import { dump } from "js-yaml";

let CONFIG: CcbgConfig = DEFAULT_CONFIG;
const NO_UPDATE_FLAGS = { notifyNeighbors: true, notifyListeners: true };
const SOUND_CATEGORY: SoundCategory = "blocks";

function encode(text: string): Uint8Array {
  const bytes: number[] = [];
  const encoded = encodeURIComponent(text);
  for (let i = 0; i < encoded.length; i++) {
    if (encoded[i] === "%") {
      bytes.push(parseInt(encoded.slice(i + 1, i + 3), 16));
      i += 2;
    } else bytes.push(encoded.charCodeAt(i));
  }
  return new Uint8Array(bytes);
}

function decode(bytes: number[]): string {
  return decodeURIComponent(
    bytes.map((byte) => `%${byte.toString(16).padStart(2, "0")}`).join(""),
  );
}

async function dataDirectory(): Promise<any> {
  const preopen = getDirectories().find(
    ([, path]: [unknown, string]) => path === "data",
  );
  if (!preopen)
    throw new Error(
      "Pumpkin did not grant a plugin data directory (check fs.read.data and fs.write.data)",
    );
  return preopen[0];
}

async function readDataFile(
  dir: any,
  name: string,
): Promise<string | undefined> {
  try {
    const file = await dir.openAt({}, name, {}, { read: true });
    const [stream, done] = file.readViaStream(0n);
    const bytes: number[] = [];
    for await (const chunk of stream)
      for (const byte of chunk) bytes.push(byte);
    await done.read();
    return decode(bytes);
  } catch (error) {
    if (
      JSON.stringify(
        (error as { payload?: unknown })?.payload ?? error,
      ).includes("no-entry")
    )
      return undefined;
    throw error;
  }
}

async function createDataFile(
  dir: any,
  name: string,
  contents: string,
): Promise<void> {
  const file = await dir.openAt(
    {},
    name,
    { create: true, exclusive: true },
    { write: true },
  );
  await file.writeViaStream([encode(contents)], 0n).read();
}

async function loadConfig(): Promise<CcbgConfig> {
  const dir = await dataDirectory();
  let yamlText = await readDataFile(dir, "config.yml");
  if (yamlText === undefined) {
    yamlText = documentDefaultConfig(
      dump(DEFAULT_CONFIG, { noRefs: true, lineWidth: -1 }),
    );
    await createDataFile(dir, "config.yml", yamlText);
    logging.log(
      "info",
      "Created default config.yml in the CCBG plugin data folder",
    );
  }
  const result = parseConfig(yamlText);
  if (!result.config) {
    for (const issue of result.issues)
      logging.log("error", `config.yml ${issue.path}: ${issue.message}`);
    throw new Error("invalid config.yml; built-in defaults will be used");
  }
  return result.config;
}

function pos(x: number, y: number, z: number): BlockPos {
  return { x: Math.floor(x), y: Math.floor(y), z: Math.floor(z) };
}

function sixNeighbors(
  center: BlockPos,
): Record<"east" | "west" | "south" | "north" | "above" | "below", BlockPos> {
  return {
    east: pos(center.x + 1, center.y, center.z),
    west: pos(center.x - 1, center.y, center.z),
    south: pos(center.x, center.y, center.z + 1),
    north: pos(center.x, center.y, center.z - 1),
    above: pos(center.x, center.y + 1, center.z),
    below: pos(center.x, center.y - 1, center.z),
  };
}

function snapshot(world: World, center: BlockPos) {
  const slots = sixNeighbors(center);
  const blocks = Object.fromEntries(
    Object.entries(slots).map(([key, p]) => {
      const state = world.getBlockState(p);
      return [
        key,
        {
          id: state.blockName,
          waterlogged: state.properties.some(
            ([name, value]) => name === "waterlogged" && value === "true",
          ),
        },
      ];
    }),
  ) as ReturnType<typeof neighborSlots>;
  const centerState = world.getBlockState(center);
  return {
    ...blocks,
    centerIsAir: centerState.isAir,
    centerId: centerState.blockName,
  };
}

function neighborSlots() {
  return {
    east: { id: "", waterlogged: false },
    west: { id: "", waterlogged: false },
    south: { id: "", waterlogged: false },
    north: { id: "", waterlogged: false },
    above: { id: "", waterlogged: false },
    below: { id: "", waterlogged: false },
  };
}

function asEntityType(identifier: string): EntityType | undefined {
  if (!identifier.startsWith("minecraft:")) return undefined;
  return identifier
    .slice("minecraft:".length)
    .replaceAll("_", "-") as EntityType;
}

function allowedByPlayer(
  player: import("pumpkin:plugin/player@0.2.1").Player,
  tags: string[],
  players: string[],
): boolean {
  const entity = player.asEntity();
  if (
    tags.length &&
    (!entity || !tags.some((tag) => entity.hasScoreboardTag(tag)))
  )
    return false;
  if (players.length && !players.includes(player.getName())) return false;
  return true;
}

class CcbgPlugin extends Plugin {
  metadata(): PluginMetadata {
    return {
      name: packageMetadata.name,
      version: packageMetadata.version,
      authors: [packageMetadata.author],
      description: packageMetadata.description,
      dependencies: [],
      permissions: ["fs.read.data", "fs.write.data"],
    };
  }

  async onLoad(ctx: Context): Promise<void> {
    await super.onLoad(ctx);
    try {
      CONFIG = await loadConfig();
    } catch (error) {
      CONFIG = DEFAULT_CONFIG;
      logging.log(
        "error",
        `Could not load config.yml: ${String(error)}; using built-in defaults`,
      );
    }
    if (CONFIG.player)
      this.registerEvent(ctx, "block-break", (server, event) =>
        this.onPlayerBreak(server, event),
      );
    if (CONFIG.explosion)
      this.registerEvent(ctx, "block-explode", (server, event) =>
        this.onExplosion(server, event),
      );
    if (CONFIG.piston) {
      this.registerEvent(ctx, "block-piston-extend", (server, event) => {
        const data = event.getBlockPistonExtend();
        this.onPiston(server, data.targetWorld, data.blockPos);
      });
      this.registerEvent(ctx, "block-piston-retract", (server, event) => {
        const data = event.getBlockPistonRetract();
        this.onPiston(server, data.targetWorld, data.blockPos);
      });
    }
    logging.log(
      "info",
      `CCBG loaded. Unmapped Bedrock IDs: ${UNMAPPED_BEDROCK_IDS.length ? UNMAPPED_BEDROCK_IDS.join(", ") : "none in the v1.3.0 default lists"}`,
    );
  }

  private onPlayerBreak(server: Server, event: Event): void {
    const data = event.getBlockBreak();
    if (!data.player) return;
    const player = data.player;
    const world = data.targetWorld;
    const blockPos = data.blockPos;
    const previousBlock = data.block;
    if (CONFIG.debug)
      logging.log(
        "info",
        `[CCBG debug] break event: block=${previousBlock} pos=${blockPos.x},${blockPos.y},${blockPos.z} world=${world.getId()}`,
      );
    this.scheduleDelayedTask(1, async () => {
      const held = player.getItemInHand("right");
      const heldId = held ? await held.getRegistryKey() : undefined;
      if (CONFIG.debug)
        logging.log(
          "info",
          `[CCBG debug] delayed check: player=${player.getName()} gamemode=${player.getGamemode()} held=${heldId ?? "empty"}`,
        );
      await this.generate(server, world, blockPos, {
        kind: "player",
        player,
        heldId,
        previousBlock,
      });
    });
  }

  private onExplosion(server: Server, event: Event): void {
    const data = event.getBlockExplode();
    for (const blockPos of data.affectedBlocks) {
      this.scheduleDelayedTask(1, async () => {
        await this.generate(server, data.targetWorld, blockPos, {
          kind: "explosion",
        });
      });
    }
  }

  private onPiston(
    server: Server,
    world: import("pumpkin:plugin/world@0.2.1").World,
    pistonPos: BlockPos,
  ): void {
    const candidates = Object.values(sixNeighbors(pistonPos));
    for (const blockPos of candidates) {
      this.scheduleDelayedTask(1, async () => {
        await this.generate(server, world, blockPos, { kind: "piston" });
      });
    }
  }

  private async generate(
    server: Server | undefined,
    world: World,
    blockPos: BlockPos,
    cause:
      | {
          kind: "player";
          player: import("pumpkin:plugin/player@0.2.1").Player;
          heldId?: string;
          previousBlock: string;
        }
      | { kind: "explosion" | "piston" },
  ): Promise<void> {
    const neighbors = snapshot(world, blockPos);
    const dimension = world.getId();
    if (CONFIG.debug) {
      const parts = [
        "east",
        "west",
        "south",
        "north",
        "above",
        "below",
      ] as const;
      const nearby = parts
        .map(
          (key) =>
            `${key}=${neighbors[key]?.id ?? "missing"}${neighbors[key]?.waterlogged ? ":waterlogged" : ""}`,
        )
        .join(" ");
      logging.log(
        "info",
        `[CCBG debug] candidate center=${neighbors.centerId ?? "unknown"}${neighbors.centerIsAir ? " (air)" : ""}; ${nearby}`,
      );
    }
    const match = matchGenerator(neighbors, dimension, CONFIG);
    if (!match) {
      if (CONFIG.debug)
        logging.log("info", "[CCBG debug] no generator pattern matched");
      return;
    }
    if (
      cause.kind === "player" &&
      CONFIG.disableGeneratorTag &&
      cause.player.asEntity().hasScoreboardTag(CONFIG.disableGeneratorTag)
    ) {
      if (CONFIG.debug)
        logging.log(
          "info",
          `[CCBG debug] skipped: player has ${CONFIG.disableGeneratorTag} tag`,
        );
      return;
    }
    if (match.kind === "cobblestone" && !CONFIG.cobblestone) {
      if (CONFIG.debug)
        logging.log("info", "[CCBG debug] cobblestone generator disabled");
      return;
    }
    if (match.kind === "basalt" && !CONFIG.basalt) {
      if (CONFIG.debug)
        logging.log("info", "[CCBG debug] basalt generator disabled");
      return;
    }
    if (
      match.kind === "custom" &&
      match.custom &&
      !this.customEnabledForCause(match.custom, cause.kind)
    ) {
      if (CONFIG.debug)
        logging.log(
          "info",
          `[CCBG debug] custom generator disabled for ${cause.kind} event`,
        );
      return;
    }

    const custom = match.kind === "custom" ? match.custom : undefined;
    const blocks = selectBlocks(match, dimension, CONFIG);
    if (cause.kind === "player") {
      const tools = custom?.tools ?? CONFIG.tools;
      if (!toolAllowed(cause.player.getGamemode(), cause.heldId, tools)) {
        if (CONFIG.debug)
          logging.log(
            "info",
            `[CCBG debug] skipped: tool ${cause.heldId ?? "empty"} not allowed; tools=${tools.join(",")}`,
          );
        return;
      }
      const tags = custom?.tags ?? CONFIG.tags;
      const players = custom?.players ?? CONFIG.players;
      if (!allowedByPlayer(cause.player, tags, players)) {
        if (CONFIG.debug)
          logging.log(
            "info",
            `[CCBG debug] skipped: player filters failed; tags=${tags.join(",")} players=${players.join(",")}`,
          );
        if (CONFIG.enableSound)
          this.playPlayerSound(cause.player, CONFIG.noPermissionSound);
        return;
      }
    }

    const blockId = pickWeighted(blocks);
    if (!blockId) {
      if (CONFIG.debug)
        logging.log(
          "info",
          "[CCBG debug] no block selected: weighted list is empty or has zero total chance",
        );
      return;
    }
    if (CONFIG.debug)
      logging.log(
        "info",
        `[CCBG debug] matched ${match.kind}; selected ${blockId}`,
      );
    const effectiveDelay = CONFIG.delay < 0 ? 0.1 : CONFIG.delay;
    const delayTicks = Math.max(0, Math.ceil(effectiveDelay * 20));
    const itemY = world.getBlockState(sixNeighbors(blockPos).below).isAir
      ? blockPos.y - 1
      : world.getBlockState(sixNeighbors(blockPos).above).isAir
        ? blockPos.y + 1
        : blockPos.y;
    this.scheduleDelayedTask(delayTicks, async (taskServer) => {
      if (
        CONFIG.teleportItemAndXP &&
        cause.kind === "player" &&
        cause.player.getGamemode() === "survival"
      ) {
        const near = world.getEntities().filter((entity) => {
          const p = entity.getPosition();
          const dx = p[0] - blockPos.x,
            dy = p[1] - blockPos.y,
            dz = p[2] - blockPos.z;
          return dx * dx + dy * dy + dz * dz <= 9;
        });
        const hasHopperMinecart = near.some(
          (e) => e.getType() === "hopper-minecart",
        );
        const belowIsHopper =
          world.getBlockState(sixNeighbors(blockPos).below).blockName ===
          "minecraft:hopper";
        const destination: [number, number, number] = [
          blockPos.x + 0.5,
          itemY + 0.1,
          blockPos.z + 0.5,
        ];
        for (const entity of near) {
          if (
            entity.getType() === "item" &&
            !hasHopperMinecart &&
            !belowIsHopper
          )
            await entity.teleport(destination, world);
          if (entity.getType() === "experience-orb")
            await entity.teleport(cause.player.getPosition(), world);
        }
      }

      const commands = custom ? custom.commands : CONFIG.commands;
      const commandsEnabled = custom ? true : CONFIG.enableCommands;
      if (commandsEnabled && server) {
        for (const command of commands) {
          if (
            !sourceBlockMatches(
              command.block,
              cause.kind === "player" ? cause.previousBlock : undefined,
            )
          )
            continue;
          const withPlayer =
            cause.kind === "player"
              ? command.command.replaceAll("((PLAYER))", cause.player.getName())
              : command.command;
          try {
            await taskServer.executeCommand(withPlayer, { tag: "console" });
          } catch (error) {
            logging.log("error", `CCBG command failed: ${String(error)}`);
          }
        }
      }

      const particle = custom?.particle
        ? javaParticleId(custom.particle)
        : CONFIG.enableParticle
          ? javaParticleId(CONFIG.particle)
          : undefined;
      const particleConfigured =
        custom?.particle || (CONFIG.enableParticle ? CONFIG.particle : false);
      if (particleConfigured && !particle)
        logging.log(
          "error",
          `CCBG particle ID has no Java mapping: ${particleConfigured}`,
        );
      const sound = custom?.sound
        ? javaSoundId(custom.sound)
        : CONFIG.enableSound
          ? javaSoundId(CONFIG.sound)
          : undefined;
      const soundConfigured =
        custom?.sound || (CONFIG.enableSound ? CONFIG.sound : false);
      if (soundConfigured && !sound)
        logging.log(
          "error",
          `CCBG sound ID has no Java mapping: ${soundConfigured}`,
        );
      const javaId = javaBlockId(blockId);
      const placed = await world.setBlockByName(
        blockPos,
        javaId,
        NO_UPDATE_FLAGS,
      );
      if (CONFIG.debug)
        logging.log(
          "info",
          `[CCBG debug] set block ${javaId}: ${placed ? "success" : "Pumpkin returned false"}`,
        );
      if (!placed) {
        logging.log(
          "error",
          `CCBG block ID is not recognized by Pumpkin: ${javaId}`,
        );
        return;
      }
      if (particle) {
        for (const [dx, dz] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ]) {
          world.spawnParticle(
            particle as Particle,
            [blockPos.x + dx!, blockPos.y + 1.5, blockPos.z + dz!],
            [0, 0, 0],
            0,
            1,
          );
        }
      }
      // Show smoke at the generated block.
      world.spawnParticle(
        "smoke",
        [blockPos.x + 0.5, blockPos.y + 0.8, blockPos.z + 0.5],
        [0.25, 0.2, 0.25],
        0.05,
        8,
      );
      this.playSound(world, "block.lava.extinguish", blockPos);
      if (sound) this.playSound(world, sound, blockPos);
    });

    if (CONFIG.enableSummonMobs) {
      const mobs = custom?.mobs.length ? custom.mobs : CONFIG.mobs;
      const mobId = pickWeighted(mobs);
      if (mobId && mobId !== "nothing") {
        const entityType = asEntityType(mobId);
        if (!entityType)
          logging.log(
            "error",
            `CCBG mob ID has no mapped Java entity type: ${mobId}`,
          );
        else
          this.scheduleDelayedTask(delayTicks + 5, async () => {
            await world.spawnEntity(entityType, [
              blockPos.x,
              blockPos.y + 1,
              blockPos.z,
            ]);
          });
      }
    }
  }

  private customEnabledForCause(
    custom: CustomGenerator,
    kind: "player" | "explosion" | "piston",
  ): boolean {
    return custom.events[kind];
  }

  private playSound(world: World, soundId: string, blockPos: BlockPos): void {
    const sound = javaSoundId(soundId);
    if (!sound) {
      logging.log("error", `CCBG sound ID has no Java mapping: ${soundId}`);
      return;
    }
    world.playSound(
      sound as import("pumpkin:plugin/sounds@0.2.1").Sound,
      SOUND_CATEGORY,
      [blockPos.x + 0.5, blockPos.y + 0.5, blockPos.z + 0.5],
      1,
      1,
    );
  }

  private playPlayerSound(
    player: import("pumpkin:plugin/player@0.2.1").Player,
    soundId: string,
  ): void {
    const sound = javaSoundId(soundId);
    if (!sound) {
      logging.log("error", `CCBG sound ID has no Java mapping: ${soundId}`);
      return;
    }
    player.playSound(
      sound as import("pumpkin:plugin/sounds@0.2.1").Sound,
      "players",
      1,
      1,
    );
  }
}

registerPlugin(new CcbgPlugin());

export * from "@pumpkinmc/pumpkin-api-ts";
