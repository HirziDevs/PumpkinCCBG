<div align="center">

# PumpkinCCBG

**Custom Cobblestone and Basalt Generator for PumpkinMC.**

Replace standard generator output with configurable weighted blocks and custom patterns.

[![PumpkinMC](https://img.shields.io/badge/PumpkinMC-plugin-67B7D1?style=for-the-badge)](https://github.com/Pumpkin-MC/Pumpkin)
[![TypeScript](https://img.shields.io/badge/TypeScript-WASI-3178C6?style=for-the-badge&logo=typescript&logoColor=FFFFFF)](https://www.typescriptlang.org/)
![Version](https://img.shields.io/badge/version-1.0.0-blue?style=for-the-badge)
![PumpkinMC%20API](https://img.shields.io/badge/PumpkinMC%20API-0.2.1-67B7D1?style=for-the-badge)

</div>

---

## About the project

PumpkinCCBG is a PumpkinMC plugin for configuring cobblestone, basalt, and custom block generators. It provides weighted block and mob outputs, player filters, per-dimension settings, commands, particles, and sounds through Pumpkin's TypeScript plugin API.

## Features

- **Weighted block and mob selection** with the original default chance weights.
- **Custom generator patterns** using left, right, and optional under-block checks.
- **Per-dimension output lists** for the Overworld, Nether, and End.
- **Player restrictions** for held tools, game mode, names, scoreboard tags, and the disable-generator tag.
- **Multiple trigger types** from player breaks, explosions, and pistons.
- **Commands and feedback** with configurable particles and sounds, plus smoke and lava-extinguish feedback on successful generation.
- **Item and XP handling** that can move nearby drops toward the player.
- **Waterlogged block matching** for custom patterns.

## Getting started

You need a PumpkinMC server that supports plugin API 0.2.1 and WASI 0.3.

### Download a release

Download the latest `pumpkinccbg.wasm` release and continue with the installation steps below.

### Build it yourself

Building requires Node.js 18 or newer, npm, and `wasm-tools` on your `PATH`. From the project directory, run:

```bash
npm install
npm run build
```

The built component is `build/pumpkinccbg.wasm`.

### Install and configure

1. Put `pumpkinccbg.wasm` in the Pumpkin server's `plugins/` directory and start or restart the server.
2. PumpkinCCBG creates `plugins/data/pumpkinccbg/config.yml` on first load.
3. If Pumpkin asks to grant `fs.read.data` and `fs.write.data`, allow those permissions so CCBG can read and create its configuration.
4. Edit `config.yml`, then restart the server to apply the changes.

## Available scripts

| Command | Description |
| --- | --- |
| `npm run build` | Build `build/pumpkinccbg.wasm` |
| `npm run typecheck` | Check TypeScript types without emitting files |
| `npm test` | Run the unit tests for generator matching, selection, tool checks, and config validation |

## Configuration

PumpkinCCBG writes a commented `config.yml` with defaults on first load. The file includes section notes for generator patterns, weighted lists, filters, commands, dimensions, and custom generators. Changes take effect after a server restart. The defaults and YAML validator are in `src/config.ts`.

### Main settings

| Setting | Description |
| --- | --- |
| `cobblestone`, `basalt` | Enable the standard water/lava cobblestone pattern and blue-ice/lava-over-soul-soil basalt pattern. |
| `player`, `explosion`, `piston` | Enable generation checks from player breaks, explosions, and piston movement. |
| `tools` | Items allowed for player-triggered generation in survival. An empty list removes the tool restriction; creative bypasses it. |
| `delay` | Generation delay in seconds. Negative values use a short fallback delay. |
| `disableGeneratorTag` | Players with this scoreboard tag cannot trigger generation by breaking blocks. |
| `tags`, `players` | Optional player allowlists. If both are set, both filters must pass. Any matching tag is sufficient. |
| `enablePerDimensionGenerator`, `overworld`, `nether`, `the_end` | Enable and configure separate weighted block lists for each dimension. |
| `enableSummonMobs`, `mobs` | Enable weighted mob spawning. Use `nothing` as an outcome that spawns no mob. |
| `enableCommands`, `commands` | Run commands after generation. `*` matches any generated block; `((PLAYER))` is replaced for player breaks. |
| `teleportItemAndXP` | Move nearby item drops and XP toward the player after a survival break. Hopper protections are applied to item drops. |
| `debug` | Log event, matching, filtering, selection, and block-placement details for troubleshooting. |

### Weighted outputs

Each entry has an `identifier` and a relative `chance`. Chance values are weights, not percentages. For example, with weights `14` and `6`, the first result is selected about 70% of the time.

```yaml
cobblestoneGeneratorblocks:
  - identifier: cobblestone
    chance: 14
  - identifier: coal_ore
    chance: 13
```

Prefer Java identifiers. Known Bedrock identifiers are mapped where supported; unsupported identifiers are reported instead of being silently discarded.

### Particles and sounds

Every successful generated block emits smoke and plays the lava-extinguish sound. `enableParticle` and `enableSound` control additional configured feedback using `particle` and `sound`. `noPermissionSound` plays when a player fails the configured name or tag filters. Known Bedrock effect identifiers are mapped to Pumpkin's Java sound and particle enums.

### Custom generators

Set `custom.enable: true` to activate `custom.generators`. Each generator supports `dimension`, `left_block`, `right_block`, `under_block`, `events`, `tools`, `tags`, `players`, `blocks`, `mobs`, `commands`, `particle`, and `sound`.

The left and right block lists match either horizontal order. An empty `under_block` list allows any block below; include `WATERLOGGED` in a side list to match waterlogged blocks. Empty dimension and player-filter lists do not restrict those fields. The `events` values independently enable player, explosion, and piston triggers. Custom block and mob lists use the same weighted-entry format shown above.

### Troubleshooting

Set `debug: true`, restart the server, and break one generator block. Check the `[CCBG debug]` messages to see the neighbor IDs, pattern match, filters, selected output, and placement result. Invalid YAML or values are logged with their config path, and CCBG falls back to built-in defaults.
