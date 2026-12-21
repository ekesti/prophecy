+++
cover = "/relay.webp"
title = "Blueprint Diagrams"
nav_title = "Blueprint"
description = "Live interactive showcase of 14 Blueprint technical schematics plus a complete DSL quick reference for layouts, shapes, wires, themes, walkthroughs, and diagnostics."
badge = "Interactive"
+++

# Blueprint Diagrams

Write interactive, SSR-complete technical schematics directly in Markdown using fenced ` ```blueprint ` (or ` ```bp `) code blocks. Every diagram below is live: hover any part or wire to preview connections, click a part to pin and inspect its upstream/downstream trace (:kbd[Esc] clears), step through walkthroughs with :kbd[←] / :kbd[→], toggle architecture layers, or open the fullscreen pan/zoom modal.

::inline-toc{depth=2}
::

## DSL Quick Reference

Use the tabs below as a concise cheatsheet when authoring Blueprint diagrams. Every directive is validated statically during `prophecy check --strict`.

:::tabs{group="bp-ref" label="Blueprint DSL reference"}
::tab{label="Containers & Layouts" value="containers" badge="10"}

| Container  | Key attributes                                | Purpose                                                                                                      |
| ---------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `row`      | `gap`, `align`, `justify`, `wrap`             | Horizontal flexbox-like layout (`align`: `start`, `center`, `end`, `stretch`)                                |
| `col`      | `gap`, `align`, `justify`                     | Vertical column stack                                                                                        |
| `grid`     | `cols`, `gap`, `align`                        | Multi-column grid; children accept `colSpan` and `rowSpan`                                                   |
| `group`    | `id`, `"Label"`, `badge`, `border`, `padding` | Framed subsystem box (`border`: `dashed`, `solid`, `none`); prefixes child IDs as `group.child`              |
| `auto`     | `dir` (`lr`, `tb`, `rl`, `bt`), `gap`         | Layered DAG auto-layout for graphs and state machines                                                        |
| `manual`   | —                                             | Coordinate canvas with `at=[x, y]` and relative anchors (`right_of`, `left_of`, `above`, `below`, `between`) |
| `stack`    | `dz`                                          | Isometric elevation stack (`projection iso`) projecting nested `plate` planes                                |
| `lanes`    | `ticks=[...]`                                 | Calibrated horizontal timeline hosting `lane "Name" { bar ... }` spans                                       |
| `sequence` | —                                             | Sequence diagram with `participant` lifelines and `alt` / `else` / `loop` / `opt` frames                     |

::

::tab{label="Shapes & Fills" value="shapes" badge="13"}

Declare shapes with `id: kind "Label" ...attrs`:

- **Core nodes**: `box`, `store` (cylinder/database), `bus` (queue/channel), `chip` (compact pill), `circle`, `diamond`, `cards`, `label`, `region`
- **State markers**: `start` (filled initial dot) and `end` (terminal double ring)
- **Structured nodes**: `record` (`fields=["col: type", ...]`, auto per-field ports) and `packet` (`fields=["magic:16", "len:32", ...]`, proportional bitfield header)
- **Specialized**: `plate` (isometric slab with optional nested children & `size=[w, h]`), `bar` (`from=0 to=25` inside `lane`), `participant` (lifeline inside `sequence`)
- **Fill patterns**: `fill=none | hatch | dots | grid | solid | accent`
- **Common metadata**: `detail="Inspector copy"`, `href="/docs/path"`, `badge="TAG"`, `layer=id`, `ports=[in, out]`

::

::tab{label="Wires, Ports & Annotations" value="wires"}

```text
# Wires: orthogonal (default) or smooth Bézier curves
a -> b "HTTPS" style=line curve=ortho arrow=end color=cyan
b -> c "async" style=dashed curve=smooth
top.web -> bottom.pg at=[2.0, 3.0] style=signal   # Isometric vertical riser

# Named ports & explicit side anchors (n, e, s, w)
api: box "API" ports=[in, db, err]
edge.auth -> api.in "JWT"
hdr.s -> scene.n "payload"

# Callout notes, engineering dimensions, and construction marks
note api side=n "Primary handler" n=1
dim client.w .. api.e "request path" offset=1.2
mark target at=api
```

::

::tab{label="Themes & Variants" value="themes"}

Select style variants and ANSI color palettes either on the opening code fence or inside the DSL:

- **Fence options**: ` ```blueprint sketch `, ` ```blueprint variant=technical theme=nord accent=cyan `
- **DSL directives**: `variant draft | sketch | technical | minimal`, `theme <name>`, `accent <color>`, `seed <n>` (deterministic hand-drawn wobble for `sketch`)
- **8 built-in ANSI themes**: `cosmofi` (default adaptive Daybreak/Starfield), `catppuccin`, `tokyo-night`, `nord`, `gruvbox`, `rose-pine`, `dracula`, `solarized`
- **Color values**: 8 ANSI names (`black`, `red`, `green`, `yellow`, `blue`, `magenta`, `cyan`, `white`), `accent` (or bare flag `accent`), friendly aliases (`orange`, `teal`, `purple`, `emerald`, `crimson`, `slate`), or safe CSS literals (`#hex`, `rgb()`, `oklch()`, `var(--token)`)

::

::tab{label="Steps, Layers & Diagnostics" value="interactive"}

```text
# Toggleable visibility layers (visible=false starts hidden)
layer control "Control Plane"
layer telemetry "Telemetry" visible=false

# Guided walkthrough stepper (keyboard ← / → supported)
step "Ingress" focus=[client, waf] wires=[client->waf] caption="TLS termination at edge"
step "Telemetry" layers=[telemetry] focus=[traces] caption="Enable OTLP spans"
```

- **Build-time validation**: `prophecy check --strict` runs `compileBlueprint` on every fenced `blueprint` / `bp` block and `::blueprint` component.
- **Caret diagnostics**: unknown node IDs, undefined layers, invalid color literals, or malformed syntax report exact line/column spans with caret underlines and fix suggestions instead of broken SVGs in production.

::
:::

## 1. Request Lifecycle & Walkthrough

Nested `auto` DAG layout inside a framed `group`, composed inside a top-level `row` alongside a vertical `col`. Demonstrates named ports (`ports=[in, db, err]`), inspector metadata (`detail`), clickable links (`href`), dimension lines (`dim`), callout annotations (`note`), and an interactive 3-step walkthrough.

```blueprint
title "Request Lifecycle"
variant draft

row gap=2 align=center {
  client: box "Client" color=blue href="/reference/components" detail="Browser or CLI issuing TLS 1.3 requests"
  group edge "Edge Layer" badge="TLS" {
    auto dir=tb gap=1 {
      waf: box "WAF" detail="Rate limits and signature filtering"
      cdn: box "CDN" color=cyan detail="Edge cache for static & ISR responses"
      auth: box "Auth" color=green detail="Verifies JWT bearer tokens"
      waf -> cdn
      cdn -> auth
    }
  }
  col gap=1.5 align=center {
    api: box "API" ports=[in, db, err] accent detail="REST gateway routing authenticated traffic"
    db: store "Postgres" fill=hatch badge="PG16" detail="Primary transactional ledger"
  }
}

client -> edge.waf "HTTPS"
edge.auth -> api.in "JWT"
api.db -> db "SQL"

dim client.w .. api.e "request path"
note api side=n "Primary handler" n=1

step "Ingress" focus=[client, edge.waf] wires=[client->edge.waf] caption="Client terminates TLS at the edge WAF"
step "Auth & Routing" focus=[edge.cdn, edge.auth, api] wires=[edge.waf->edge.cdn, edge.cdn->edge.auth, edge.auth->api.in] caption="Edge validates session tokens and forwards to the API"
step "Persistence" focus=[api, db] wires=[api.db->db] caption="Gateway executes parameterized queries on Postgres"
```

## 2. Manual Canvas & Relative Anchors

A `manual` coordinate canvas combined with a nested `auto` worker pool inside a `group`, positioned via relative anchors (`right_of`, `below`, `align=center`) and connected with obstacle-avoiding orthogonal wires.

```blueprint
title "Worker Pool Topology"

manual {
  host: box "Host" at=[0, 0] detail="Schedules inbound jobs onto the pool"
  group pool "Worker Pool" right_of=host badge="AUTO" {
    auto dir=lr gap=1.5 {
      q: bus "Queue" detail="Bounded work-stealing channel"
      w1: box "Worker 1" detail="Handles CPU-bound transforms"
      w2: box "Worker 2" detail="Handles I/O-bound fan-out"
      q -> w1
      q -> w2
    }
  }
  mon: box "Monitor" below=pool align=center detail="Collects heartbeats and backpressure metrics"
}

host -> pool.q "dispatch"
mon -> host "health"
```

## 3. Exploded Isometric Stack

Set `projection iso` with a `stack` container to project nested 2D `row` layouts onto elevated `plate` surfaces, joined by z-ordered vertical risers that interleave cleanly between planes.

```blueprint
title "Exploded Compute & Storage Stack"
projection iso

stack {
  plate bottom "Storage Plane" {
    row gap=1 {
      pg: store "Postgres" fill=hatch detail="Primary relational store"
      s3: store "Object Store" detail="Immutable media & snapshots"
    }
  }
  plate top "Compute Plane" {
    row gap=1 {
      web: box "Web SSR" accent detail="SvelteKit edge renderer"
      jobs: box "Jobs" detail="Async indexing & media workers"
      web -> jobs
    }
  }
}

top.web -> bottom.pg
top.jobs -> bottom.s3
```

## 4. Timeline Lanes

Use `lanes` with calibrated `ticks` and stacked `bar` spans (`from` / `to`) to illustrate latency budgets, build stages, or protocol handshakes.

```blueprint
title "Request Latency Budget (ms)"

lanes ticks=[0, 20, 40, 60, 80, 100] {
  lane "Client" {
    dns: bar "DNS" from=0 to=15 color=cyan detail="Recursive resolver lookup"
    tls: bar "TLS" from=15 to=35 color=blue detail="TLS 1.3 1-RTT handshake"
  }
  lane "Edge" {
    auth: bar "JWT" from=35 to=48 color=green detail="Ed25519 JWT signature check"
    route: bar "Proxy" from=48 to=62 color=yellow detail="Upstream connection pool"
  }
  lane "Origin" {
    exec: bar "Execute" from=62 to=85 accent detail="Handler + Postgres query"
    flush: bar "Stream" from=85 to=100 color="#7c6f9f" detail="Chunked response flush"
  }
}
```

## 5. Multi-Layer Architecture

Declare named `layer` groups to render live visibility toggle chips below the diagram. Toggle **Control Plane**, **Data Plane**, and **Telemetry** to isolate cross-cutting concerns.

```blueprint
title "Multi-Layer Service Mesh"

layer control "Control Plane"
layer data "Data Plane"
layer telemetry "Telemetry" visible=false

row gap=2 align=center {
  ctrl: box "Controller" layer=control accent detail="Distributes routing config and mTLS certs"
  col gap=1.5 align=center {
    proxy: box "Envoy Proxy" layer=data detail="L7 traffic router with circuit breaking"
    svc: box "Service" layer=data detail="Application container"
  }
  col gap=1.5 align=center {
    traces: store "Traces" fill=hatch layer=telemetry detail="Distributed OpenTelemetry spans"
    metrics: chip "Metrics" layer=telemetry detail="Prometheus scrape counters"
  }
}

ctrl -> proxy "xDS config" layer=control
proxy -> svc "gRPC" layer=data
proxy -> traces "OTLP" layer=telemetry
svc -> metrics "scrape" layer=telemetry
```

## 6. Style Variants & Color Themes

Pass a variant directly on the opening code fence — either bare (` ```blueprint sketch `) or key-value (` ```blueprint variant=technical `) — or via the `variant` directive inside the DSL. You can also switch between 8 built-in ANSI color themes (`cosmofi`, `catppuccin`, `tokyo-night`, `nord`, `gruvbox`, `rose-pine`, `dracula`, `solarized`) using `theme=<name>` on the fence or `theme <name>` inside the DSL. Below is the same schematic rendered in **`sketch`**, **`technical`**, **`minimal`**, and alternate color themes.

### Sketch (Hand-Drawn)

Seed-reproducible organic ink strokes and hand-drawn hatching, declared with ` ```blueprint sketch `:

```blueprint sketch
title "Sync Pipeline — Sketch"
seed 7

row gap=2 align=center {
  edit: box "Editor"
  sync: box "CRDT Sync" accent
  disk: store "Local DB" fill=hatch
}

edit -> sync "ops"
sync -> disk "snapshot"
```

### Technical (CAD)

Monospace CAD precision with perimeter ruler ticks and sharp corners, declared with ` ```blueprint variant=technical `:

```blueprint variant=technical
title "Sync Pipeline — Technical"

row gap=2 align=center {
  edit: box "Editor"
  sync: box "CRDT Sync" accent
  disk: store "Local DB" fill=hatch
}

edit -> sync "ops"
sync -> disk "snapshot"
```

### Minimal (Editorial)

Paperless editorial diagramming with quiet hairlines, declared with ` ```blueprint minimal `:

```blueprint minimal
title "Sync Pipeline — Minimal"

row gap=2 align=center {
  edit: box "Editor"
  sync: box "CRDT Sync" accent
  disk: store "Local DB" fill=hatch
}

edit -> sync "ops"
sync -> disk "snapshot"
```

### Built-In ANSI Themes (`catppuccin` & `nord`)

Diagrams default to the adaptive **Cosmofi** palette (Daybreak light / Starfield dark). Override the palette per diagram on the fence (` ```blueprint theme=catppuccin `) or inside the DSL (`theme nord`), combining standard ANSI names (`blue`, `cyan`, `green`, `yellow`, `red`, `magenta`, `accent`) with custom CSS colors:

```blueprint theme=catppuccin
title "Edge Sync — Catppuccin Theme"

row gap=2 align=center {
  client: box "Editor" color=blue detail="Local CRDT document state"
  relay: box "Sync Relay" accent detail="Broadcasts delta frames"
  store: store "Snapshot" fill=hatch color=green detail="Compacted checkpoint store"
}

client -> relay "deltas" color=cyan
relay -> store "commit" color=magenta
```

```blueprint
title "Edge Sync — Nord Theme"
theme nord

row gap=2 align=center {
  client: box "Editor" color=blue detail="Local CRDT document state"
  relay: box "Sync Relay" accent detail="Broadcasts delta frames"
  store: store "Snapshot" fill=hatch color=green detail="Compacted checkpoint store"
}

client -> relay "deltas" color=cyan
relay -> store "commit" color=yellow
```

## 7. Sequence Diagram (Lifelines, Self-Calls & `alt`/`else` Frames)

First-class `sequence` containers lay out horizontal `participant` lifelines, chronological messages, self-calls, dashed replies, and combined `alt` / `else` / `loop` / `opt` fragment frames — with full hover, click-to-pin tracing, and inspector support.

```blueprint
title "Frame Render Pipeline"

sequence {
  os: participant "OS / VSync" color=cyan detail="Delivers input events and display refresh ticks"
  l1: participant "L1 Surface" color=accent detail="Compositor runtime driving springs and damage rects"
  l2: participant "L2 ui.Root" color=green detail="Retained UI arena and fine-grained reactive scopes"
  rdg: participant "RDG Compiler" color=yellow detail="Render dependency graph pass compiler"
  gpu: participant "GPU Backend" color=blue detail="Metal / Vulkan / D3D12 / Software command encoder"

  os -> l1 "SurfaceEvent"
  alt "L1-only interaction" {
    l1 -> l1 "Step channels"
    l1 -> l1 "Patch scene"
  } else "State change" {
    l1 -> l2 "Deliver event"
    l2 -> l2 "Rebuild & layout"
    l2 -> l1 "CommitScene"
  }
  alt "Idle" {
    l1 -> os "IdleSkip" style=dashed
  } else "Dirty" {
    l1 -> rdg "Damage & cull"
    rdg -> rdg "Compile plan"
    rdg -> gpu "Render"
    gpu -> os "Present" style=dashed
  }
}
```

## 8. State Machine (Smooth Curves, Self-Loop & ANSI Colors)

Combine `start` / `end` state markers, `curve=smooth` cubic Bézier edges, automatic self-loops, and ANSI `color` tokens (`blue`, `green`, `yellow`, `red`, `magenta`, `cyan`, `accent`) — or any custom CSS color — to model lifecycle and failover state machines.

```blueprint
title "GPU Backend Fallback"

auto dir=lr gap=3 {
  init: start
  startup: box "StartupGPU" color=blue detail="Initializes hardware graphics adapter"
  active: box "ActiveGPU" color=green badge="HW" detail="Steady-state hardware frame presentation"
  retry: box "SingleGPURetry" color=yellow detail="One-shot device recreation after ErrDeviceLost"
  sw: box "Software" color=red badge="SW" detail="Permanent deterministic CPU fallback renderer"
  done: end

  init -> startup curve=smooth
  startup -> active "Init OK" curve=smooth color=green
  startup -> sw "Init failed" curve=smooth color=red
  active -> active "Present" curve=smooth color=green
  active -> retry "ErrDeviceLost" curve=smooth color=yellow
  retry -> active "Recreate OK" curve=smooth color=green
  active -> sw "Early error" curve=smooth color=red
  retry -> sw "Retry failed" curve=smooth color=red
  sw -> done curve=smooth
}
```

## 9. Data Schemas (`record`) & Protocol Frames (`packet`)

Model binary wire headers with proportional bitfield cells (`packet`) and relational or struct schemas (`record`) with automatic row-aligned per-field ports (`scene.draws -> stats.encode_ns`).

```blueprint
title "Wire Frame & GPUScene Schema"

col gap=2.5 align=center {
  hdr: packet "ETCHFRM2 Frame Header" fields=["magic:16", "ver:8", "flags:8", "len:32", "crc:32"] color=accent detail="12-byte framed binary transport header"
  row gap=4 align=start {
    scene: record "GPUScene" color=blue badge="SoA" fields=["draws: u32", "instances: u32", "damage: rect[]", "blur_passes: u16"] detail="Flat Structure-of-Arrays GPU draw table"
    stats: record "FrameStats" color=green badge="120Hz" fields=["compile_ns: u64", "encode_ns: u64", "present_ns: u64", "uploaded: u64"] detail="Per-frame compositor telemetry counters"
  }
}

hdr.s -> scene.n "payload"
scene.draws -> stats.compile_ns "draw count" color=magenta
scene.blur_passes -> stats.uploaded "staged bytes" color="#6c8ea4"
```

## 10. Etch-Style 6-Tier Isometric Stack

Six elevated isometric slabs (`z=0..16`) with distinct architectural fills, z-ordered vertical `signal` risers, an auto-aligned right callout note rail anchored directly to diamond corners, and a verbatim `offset=0` vertical dimension bar.

```blueprint
title "Six-Tier Architecture Stack"
projection iso
origin [11, 17]

stack dz=3.2 {
  os: plate "OS · sys/* · native/*" size=[9, 7] fill=solid detail="OS bindings, menus, dialogs, and native hooks"
  l0: plate "L0 · gfx/* · gpu/*" size=[9, 7] fill=hatch detail="GPUScene, RDGCompiler, and hardware/SW backends"
  l1: plate "L1 · motion · internal/rt" size=[9, 7] accent detail="ChannelBank, HitIndex, DirtyGrid, and 120Hz pacer"
  l2: plate "L2 · ui · ui/uitest" size=[9, 7] fill=grid detail="Retained arena, scopes, layout, and segments"
  l3: plate "L3 · kit/*" size=[9, 7] fill=dots detail="Public widget kit with zero internal/* imports"
  app: plate "Application" size=[9, 7] detail="User application composing any public layer"
}

app -> l3 at=[1.2, 5.4] style=signal
l3 -> l1 at=[8.2, 2.2] style=signal
l3 -> l0 at=[8.2, 4.0] style=signal
l3 -> os at=[8.2, 5.8] style=signal
l2 -> l1 at=[1.2, 2.4] style=signal

note app "Composes any public layer" side=e
note l3 "Public imports only — zero internal/*" side=e
note l2 "Retained arena, scopes, layout, segments" side=e
note l1 "ChannelBank, HitIndex, DirtyGrid, Pacer" side=e
note l0 "GPUScene, RDGCompiler, Metal/VK/D3D12/SW" side=e
note os "etch, sys/*, native/*, i18n" side=e

dim [1.5, 7] .. [1.5, 22] "imports only point down" offset=0
```
