+++
cover = "/relay.webp"
title = "Blueprint Diagrams"
nav_title = "Blueprint"
description = "Live interactive showcase of Blueprint technical schematics: composable layouts, isometric stacks, timelines, layers, walkthroughs, and style variants."
badge = "Interactive"
+++

# Blueprint Diagrams

Write interactive, SSR-complete technical schematics directly in Markdown using fenced ` ```blueprint ` (or ` ```bp `) code blocks. Every diagram below is live: hover any part or wire to preview connections, click a part to pin and inspect its upstream/downstream trace (`Esc` clears), step through walkthroughs with `←`/`→`, toggle architecture layers, or open the fullscreen pan/zoom modal.

## 1. Request Lifecycle & Walkthrough

Nested `auto` DAG layout inside a framed `group`, composed inside a top-level `row` alongside a vertical `col`. Demonstrates named ports (`ports=[in, db, err]`), inspector metadata (`detail`), clickable links (`href`), dimension lines (`dim`), callout annotations (`note`), and an interactive 3-step walkthrough.

```blueprint
title "Request Lifecycle"
variant draft

row gap=2 align=center {
  client: box "Client" href="/reference/components" detail="Browser or CLI issuing TLS 1.3 requests"
  group edge "Edge Layer" badge="TLS" {
    auto dir=tb gap=1 {
      waf: box "WAF" detail="Rate limits and signature filtering"
      cdn: box "CDN" detail="Edge cache for static & ISR responses"
      auth: box "Auth" detail="Verifies JWT bearer tokens"
      waf -> cdn
      cdn -> auth
    }
  }
  col gap=1.5 align=center {
    api: box "API" ports=[in, db, err] accent detail="REST gateway routing authenticated traffic"
    db: store "Postgres" fill=hatch detail="Primary transactional ledger"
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

stack dz=3 {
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
    dns: bar "DNS" from=0 to=15 detail="Recursive resolver lookup"
    tls: bar "TLS" from=15 to=35 detail="TLS 1.3 1-RTT handshake"
  }
  lane "Edge" {
    auth: bar "Verify JWT" from=35 to=45 detail="Ed25519 signature check"
    route: bar "Proxy" from=45 to=55 detail="Upstream connection pool"
  }
  lane "Origin" {
    exec: bar "Execute" from=55 to=85 accent detail="Handler + Postgres query"
    flush: bar "Stream" from=85 to=100 detail="Chunked response flush"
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

## 6. Style Variants Gallery

Pass a variant directly on the opening code fence — either bare (` ```blueprint sketch `) or key-value (` ```blueprint variant=technical `) — or via the `variant` directive inside the DSL. Below is the same schematic rendered in **`sketch`**, **`technical`**, and **`minimal`**.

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
