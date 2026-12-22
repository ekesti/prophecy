+++
cover = "/relay.webp"
title = "Lineform Diagrams"
nav_title = "Lineform"
description = "14 live Lineform schematics and a DSL quick reference for layouts, shapes, themes, and walkthroughs."
badge = "Interactive"
+++

# Lineform Diagrams

Author interactive, SSR-complete technical schematics in fenced ` ```lineform ` (or ` ```lf `) blocks. Hover any node or wire to trace paths, click to pin (:kbd[Esc] clears), step walkthroughs with :kbd[←] / :kbd[→], toggle layers, or open fullscreen pan/zoom.

::inline-toc{depth=2}
::

## DSL Quick Reference

Use the tabs below as a concise cheatsheet when authoring Lineform diagrams. Every directive is validated statically during `prophecy check --strict`.

:::tabs{group="lf-ref" label="Lineform DSL reference"}
::tab{label="Containers & Layouts" value="containers" badge="10"}

| Container  | Key attributes                                    | Purpose                                                                                                      |
| ---------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `row`      | `gap`, `align`, `justify`, `wrap`                 | Horizontal flexbox-like layout (`align`: `start`, `center`, `end`, `stretch`)                                |
| `col`      | `gap`, `align`, `justify`                         | Vertical column stack                                                                                        |
| `grid`     | `cols`, `gap`, `col_gap`, `row_gap`, `align`      | Multi-column grid; children accept `col_span` and `row_span`                                                 |
| `group`    | `id: group "Label"`, `badge`, `border`, `padding` | Framed subsystem box (`border`: `dashed`, `solid`, `none`); prefixes child IDs as `group.child`              |
| `auto`     | `dir` (`lr`, `tb`, `rl`, `bt`), `gap`             | Layered DAG auto-layout for graphs and state machines                                                        |
| `manual`   | —                                                 | Coordinate canvas with `at=[x, y]` and relative anchors (`right_of`, `left_of`, `above`, `below`, `between`) |
| `stack`    | `dz`                                              | Isometric elevation stack (`@projection iso`) projecting nested `plate` planes                               |
| `lanes`    | `ticks=[...]`                                     | Calibrated horizontal timeline hosting `lane "Name" { bar ... }` spans and `region` bands                    |
| `sequence` | —                                                 | Sequence diagram with `box` lifelines and structured `alt` / `else` / `loop` / `opt` frames                  |

::

::tab{label="Shapes & Fills" value="shapes" badge="13"}

Declare named shapes and containers with `id: kind "Label" ...attrs` (or omit `id:` for anonymous elements):

- **Core nodes**: `box`, `store` (cylinder/database), `bus` (queue/channel), `chip` (compact pill), `circle`, `diamond`, `cards`, `label`, `region`
- **State markers**: `start` (filled initial dot) and `end` (terminal double ring) — unlabeled; use `chip` for a labeled terminator
- **Structured nodes**: `record` (`{ id: "uuid" badge="PK" color=yellow ... }`, auto per-field ports) and `packet` (`{ magic: 16 color=cyan ... }`, proportional bitfield header)
- **Specialized**: `plate` (isometric slab with optional nested children, scoped wires & `size=[w, h]`), `bar` (`from=0 to=25` inside `lane`), `region` (`from` / `to` & optional `lanes=[...]` inside `lanes`)
- **Fill patterns**: `fill=none | hatch | dots | grid | solid | accent`
- **Common metadata**: `sub="Subtitle"`, `detail="Inspector copy"`, `href="/docs/path"`, `badge="TAG"`, `layer=id`, `use=preset`, `ports=[in, out]`

::

::tab{label="Wires, Ports & Annotations" value="wires"}

```text
# Wires: solid (->) or dashed (-->), orthogonal (default) or smooth Bézier curves
a -> b "HTTPS" curve=ortho color=cyan
b --> c "async" curve=smooth
a -> [b, c] "fan-out"
top.web -> bottom.pg at=[2.0, 3.0] style=signal   # Isometric vertical riser

# Hierarchy & named ports use `.`; geometric sides (n, e, s, w) use `::`
api: box "API" ports=[in, db, err]
edge.auth -> api.in "JWT"
hdr::s -> scene::n "payload"
scene.draws::e -> stats.compile_ns::w

# Callout notes, engineering dimensions, and construction marks (top-level or scoped)
note api side=n "Primary handler" n=1
dim client::w .. api::e "request path" offset=1.2
mark target api
```

::

::tab{label="Themes & Variants" value="themes"}

Select style variants and ANSI color palettes either on the opening code fence or inside the DSL:

- **Fence options**: ` ```lineform sketch `, ` ```lineform variant=technical theme=nord accent=cyan `
- **DSL directives**: `@variant draft | sketch | technical | minimal`, `@theme <name>`, `@accent <color>`, `@seed <n>` (deterministic hand-drawn wobble for `sketch`), `@style <name> { ... }` presets applied via `use=<name>` or `use=[a, b]`
- **8 built-in ANSI themes**: `cosmofi` (default adaptive Daybreak/Starfield), `catppuccin`, `tokyo-night`, `nord`, `gruvbox`, `rose-pine`, `dracula`, `solarized`
- **Color values**: 8 ANSI names (`black`, `red`, `green`, `yellow`, `blue`, `magenta`, `cyan`, `white`), `accent` (or bare flag `accent`), or safe CSS literals (`#hex`, `rgb()`, `oklch()`, `var(--token)`). Common aliases such as `orange`, `teal`, `purple`, `emerald`, `crimson`, and `slate` emit `LF1012` with auto-fix suggestions to the closest ANSI color.

::

::tab{label="Steps, Layers & Diagnostics" value="interactive"}

```text
# Reusable style presets (applied via use=<name> or use=[a, b])
@style service { color=cyan badge="SVC" }

# Toggleable visibility layers (visible=false starts hidden)
@layer control "Control Plane"
@layer telemetry "Telemetry" visible=false

# Guided walkthrough stepper (keyboard ← / → supported)
@step "Ingress" focus=[client, waf] wires=[client->waf] caption="TLS termination at edge"
@step "Telemetry" layers=[telemetry] focus=[traces] caption="Enable OTLP spans"
```

- **Build-time validation**: `prophecy check --strict` runs `compileLineform` on every fenced `lineform` / `lf` block and `::lineform` component.
- **Caret diagnostics**: unknown node IDs, undefined layers, invalid color literals, or malformed syntax report exact line/column spans with caret underlines and fix suggestions instead of broken SVGs in production.

::
:::

## 1. Request Lifecycle & Walkthrough

Nested `auto` DAG layout inside a framed `group`, composed inside a top-level `row` alongside a vertical `col`. Demonstrates named ports (`ports=[in, db, err]`), inspector metadata (`detail`), clickable links (`href`), dimension lines (`dim`), callout annotations (`note`), and an interactive 3-step walkthrough.

```lineform
@title "Request Lifecycle"
@variant draft

row gap=2 align=center {
  client: box "Client" color=blue href="/reference/components" detail="Browser or CLI issuing TLS 1.3 requests"
  edge: group "Edge Layer" badge="TLS" {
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

dim client::w .. api::e "request path"
note api side=n "Primary handler" n=1

@step "Ingress" focus=[client, edge.waf] wires=[client->edge.waf] caption="Client terminates TLS at the edge WAF"
@step "Auth & Routing" focus=[edge.cdn, edge.auth, api] wires=[edge.waf->edge.cdn, edge.cdn->edge.auth, edge.auth->api.in] caption="Edge validates session tokens and forwards to the API"
@step "Persistence" focus=[api, db] wires=[api.db->db] caption="Gateway executes parameterized queries on Postgres"
```

## 2. Manual Canvas & Relative Anchors

A `manual` coordinate canvas combined with a nested `auto` worker pool inside a `group`, positioned via relative anchors (`right_of`, `below`, `align=center`) and connected with obstacle-avoiding orthogonal wires and fan-out (`q -> [w1, w2]`).

```lineform
@title "Worker Pool Topology"

manual {
  host: box "Host" at=[0, 0] detail="Schedules inbound jobs onto the pool"
  pool: group "Worker Pool" right_of=host badge="AUTO" {
    auto dir=lr gap=1.5 {
      q: bus "Queue" detail="Bounded work-stealing channel"
      w1: box "Worker 1" detail="Handles CPU-bound transforms"
      w2: box "Worker 2" detail="Handles I/O-bound fan-out"
      q -> [w1, w2]
    }
  }
  mon: box "Monitor" below=pool align=center detail="Collects heartbeats and backpressure metrics"
}

host -> pool.q "dispatch"
mon -> host "health"
```

## 3. Exploded Isometric Stack

Set `@projection iso` with a `stack` container to project nested 2D `row` layouts onto elevated `plate` surfaces, joined by z-ordered vertical risers that interleave cleanly between planes.

```lineform
@title "Exploded Compute & Storage Stack"
@projection iso

stack {
  bottom: plate "Storage Plane" {
    row gap=1 {
      pg: store "Postgres" fill=hatch detail="Primary relational store"
      s3: store "Object Store" detail="Immutable media & snapshots"
    }
  }
  top: plate "Compute Plane" {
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

```lineform
@title "Request Latency Budget (ms)"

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

Declare named `@layer` groups to render live visibility toggle chips below the diagram. Toggle **Control Plane**, **Data Plane**, and **Telemetry** to isolate cross-cutting concerns.

```lineform
@title "Multi-Layer Service Mesh"

@layer control "Control Plane"
@layer data "Data Plane"
@layer telemetry "Telemetry" visible=false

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

Pass a variant directly on the opening code fence — either bare (` ```lineform sketch `) or key-value (` ```lineform variant=technical `) — or via the `@variant` directive inside the DSL. You can also switch between 8 built-in ANSI color themes (`cosmofi`, `catppuccin`, `tokyo-night`, `nord`, `gruvbox`, `rose-pine`, `dracula`, `solarized`) using `theme=<name>` on the fence or `@theme <name>` inside the DSL. Below is the same schematic rendered in **`sketch`**, **`technical`**, **`minimal`**, and alternate color themes.

### Sketch (Hand-Drawn)

Seed-reproducible organic ink strokes and hand-drawn hatching, declared with ` ```lineform sketch `:

```lineform sketch
@title "Sync Pipeline — Sketch"
@seed 7

row gap=2 align=center {
  edit: box "Editor"
  sync: box "CRDT Sync" accent
  disk: store "Local DB" fill=hatch
}

edit -> sync "ops"
sync -> disk "snapshot"
```

### Technical (CAD)

Monospace CAD precision with perimeter ruler ticks and sharp corners, declared with ` ```lineform variant=technical `:

```lineform variant=technical
@title "Sync Pipeline — Technical"

row gap=2 align=center {
  edit: box "Editor"
  sync: box "CRDT Sync" accent
  disk: store "Local DB" fill=hatch
}

edit -> sync "ops"
sync -> disk "snapshot"
```

### Minimal (Editorial)

Paperless editorial diagramming with quiet hairlines, declared with ` ```lineform minimal `:

```lineform minimal
@title "Sync Pipeline — Minimal"

row gap=2 align=center {
  edit: box "Editor"
  sync: box "CRDT Sync" accent
  disk: store "Local DB" fill=hatch
}

edit -> sync "ops"
sync -> disk "snapshot"
```

### Built-In ANSI Themes (`catppuccin` & `nord`)

Diagrams default to the adaptive **Cosmofi** palette (Daybreak light / Starfield dark). Override the palette per diagram on the fence (` ```lineform theme=catppuccin `) or inside the DSL (`@theme nord`), combining standard ANSI names (`blue`, `cyan`, `green`, `yellow`, `red`, `magenta`, `accent`) with custom CSS colors:

```lineform theme=catppuccin
@title "Edge Sync — Catppuccin Theme"

row gap=2 align=center {
  client: box "Editor" color=blue detail="Local CRDT document state"
  relay: box "Sync Relay" accent detail="Broadcasts delta frames"
  store: store "Snapshot" fill=hatch color=green detail="Compacted checkpoint store"
}

client -> relay "deltas" color=cyan
relay -> store "commit" color=magenta
```

```lineform
@title "Edge Sync — Nord Theme"
@theme nord

row gap=2 align=center {
  client: box "Editor" color=blue detail="Local CRDT document state"
  relay: box "Sync Relay" accent detail="Broadcasts delta frames"
  store: store "Snapshot" fill=hatch color=green detail="Compacted checkpoint store"
}

client -> relay "deltas" color=cyan
relay -> store "commit" color=yellow
```

## 7. Sequence Diagram (Lifelines, Self-Calls & `alt`/`else` Frames)

First-class `sequence` containers lay out horizontal `box` lifelines, chronological messages, self-calls, dashed replies (`-->`), and structured `alt` / `else` / `loop` / `opt` fragment frames — with full hover, click-to-pin tracing, and inspector support.

```lineform
@title "Frame Render Pipeline"

sequence {
  os: box "OS / VSync" color=cyan detail="Delivers input events and display refresh ticks"
  l1: box "L1 Surface" color=accent detail="Compositor runtime driving springs and damage rects"
  l2: box "L2 ui.Root" color=green detail="Retained UI arena and fine-grained reactive scopes"
  rdg: box "RDG Compiler" color=yellow detail="Render dependency graph pass compiler"
  gpu: box "GPU Backend" color=blue detail="Metal / Vulkan / D3D12 / Software command encoder"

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
    l1 --> os "IdleSkip"
  } else "Dirty" {
    l1 -> rdg "Damage & cull"
    rdg -> rdg "Compile plan"
    rdg -> gpu "Render"
    gpu --> os "Present"
  }
}
```

## 8. State Machine (Smooth Curves, Self-Loop & `@style` Presets)

Combine `start` / `end` state markers, reusable `@style` presets (`use=ok`, `use=fail`), `curve=smooth` cubic Bézier edges, automatic self-loops, and ANSI `color` tokens (`blue`, `green`, `yellow`, `red`, `magenta`, `cyan`, `accent`) — or any custom CSS color — to model lifecycle and failover state machines.

```lineform
@title "GPU Backend Fallback"

@style ok { curve=smooth color=green }
@style fail { curve=smooth color=red }

auto dir=lr gap=3 {
  init: start
  startup: box "StartupGPU" color=blue detail="Initializes hardware graphics adapter"
  active: box "ActiveGPU" color=green badge="HW" detail="Steady-state hardware frame presentation"
  retry: box "SingleGPURetry" color=yellow detail="One-shot device recreation after ErrDeviceLost"
  sw: box "Software" color=red badge="SW" detail="Permanent deterministic CPU fallback renderer"
  done: end

  init -> startup curve=smooth
  startup -> active "Init OK" use=ok
  startup -> sw "Init failed" use=fail
  active -> active "Present" use=ok
  active -> retry "ErrDeviceLost" curve=smooth color=yellow
  retry -> active "Recreate OK" use=ok
  active -> sw "Early error" use=fail
  retry -> sw "Retry failed" use=fail
  sw -> done curve=smooth
}
```

## 9. Data Schemas (`record`) & Protocol Frames (`packet`)

Model binary wire headers with structured proportional bitfield blocks (`packet`) and relational or struct schemas (`record`) with per-field colors, badges, and row-aligned field-side attachments (`scene.draws::e -> stats.compile_ns::w`).

```lineform
@title "Wire Frame & GPUScene Schema"

col gap=2.5 align=center {
  hdr: packet "ETCHFRM2 Frame Header" color=accent detail="12-byte framed binary transport header" {
    magic: 16 color=cyan
    ver: 8
    flags: 8 color=yellow
    len: 32 color=blue
    crc: 32 color=green
  }
  row gap=4 align=start {
    scene: record "GPUScene" color=blue badge="SoA" detail="Flat Structure-of-Arrays GPU draw table" {
      draws: "u32" badge="HOT" color=magenta
      instances: "u32"
      damage: "rect[]"
      blur_passes: "u16" color=cyan
    }
    stats: record "FrameStats" color=green badge="120Hz" detail="Per-frame compositor telemetry counters" {
      compile_ns: "u64" color=magenta
      encode_ns: "u64"
      present_ns: "u64"
      uploaded: "u64" color=cyan
    }
  }
}

hdr::s -> scene::n "payload"
scene.draws::e -> stats.compile_ns::w "draw count" color=magenta
scene.blur_passes::e -> stats.uploaded::w "staged bytes" color="#6c8ea4"
```

## 10. Etch-Style 6-Tier Isometric Stack

Six elevated isometric slabs (`z=0..16`) with distinct architectural fills, z-ordered vertical `signal` risers, an auto-aligned right callout note rail anchored directly to diamond corners, and a verbatim `offset=0` vertical dimension bar.

```lineform
@title "Six-Tier Architecture Stack"
@projection iso
@origin [11, 17]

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
