<!--
  @component
  Kinetic Lissajous oscilloscope card driven by GSAP: continuously drifts
  through phase space while periodically morphing between closed integer
  harmonic ratios via coordinate-space blending, keeping the loop closed,
  rotation monotonic, and the tracer locked onto the curve with zero jumps.
-->
<script lang="ts">
  import { interaction } from './motion'

  import './presets.css'

  interface _Props {
    label?: string
  }

  let { label = 'Lissajous' }: _Props = $props()

  const CX = 60
  const CY = 110
  const RX = 40
  const RY = 54
  const SAMPLES = 180
  const TWO_PI = Math.PI * 2

  const RATIOS: readonly (readonly [number, number])[] = [
    [3, 4],
    [2, 3],
    [3, 5],
    [4, 5],
    [1, 2],
  ]

  interface _Blend {
    a0: number
    b0: number
    a1: number
    b1: number
    w: number
  }

  function point(
    blend: _Blend,
    t: number,
    phase: number,
  ): readonly [number, number] {
    const k0 = 1 - blend.w
    const k1 = blend.w
    const x =
      CX +
      RX *
        (k0 * Math.sin(blend.a0 * t + phase) +
          k1 * Math.sin(blend.a1 * t + phase))
    const y =
      CY + RY * (k0 * Math.sin(blend.b0 * t) + k1 * Math.sin(blend.b1 * t))
    return [x, y]
  }

  function lissajous_path(blend: _Blend, phase: number): string {
    let d = ''
    for (let i = 0; i < SAMPLES; i += 1) {
      const t = (i / SAMPLES) * TWO_PI
      const [x, y] = point(blend, t, phase)
      d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
    }
    return `${d}Z`
  }

  const STATIC_BLEND: _Blend = { a0: 3, b0: 4, a1: 3, b1: 4, w: 0 }
  const STATIC_MAIN = lissajous_path(STATIC_BLEND, Math.PI / 4)
  const STATIC_GHOST = lissajous_path(STATIC_BLEND, Math.PI / 4 - 0.18)

  let main: SVGPathElement
  let ghost: SVGPathElement
  let dot: SVGCircleElement
  let ring: SVGCircleElement

  const animate = interaction<HTMLDivElement>((gsap) => {
    let index = 0
    const blend: _Blend = {
      a0: RATIOS[0][0],
      b0: RATIOS[0][1],
      a1: RATIOS[1][0],
      b1: RATIOS[1][1],
      w: 0,
    }
    let phase = Math.PI / 4
    let u = 0

    let morph: gsap.core.Tween | undefined
    const schedule = (): void => {
      morph = gsap.to(blend, {
        w: 1,
        delay: 4.2,
        duration: 2.6,
        ease: 'sine.inOut',
        onComplete: () => {
          index = (index + 1) % RATIOS.length
          const [a0, b0] = RATIOS[index]
          const [a1, b1] = RATIOS[(index + 1) % RATIOS.length]
          Object.assign(blend, { a0, b0, a1, b1, w: 0 })
          schedule()
        },
      })
    }
    schedule()

    const draw = (_time: number, delta: number): void => {
      const dt = Math.min(delta, 50) / 1000
      phase = (phase + dt * 0.34) % TWO_PI
      u = (u + dt * 0.72) % TWO_PI
      main.setAttribute('d', lissajous_path(blend, phase))
      ghost.setAttribute('d', lissajous_path(blend, phase - 0.18))
      const [px, py] = point(blend, u, phase)
      const tx = px.toFixed(1)
      const ty = py.toFixed(1)
      dot.setAttribute('cx', tx)
      dot.setAttribute('cy', ty)
      ring.setAttribute('cx', tx)
      ring.setAttribute('cy', ty)
    }

    gsap.ticker.add(draw)
    return () => {
      morph?.kill()
      gsap.ticker.remove(draw)
    }
  })
</script>

<figure class="preset geometry" aria-label={label}>
  <div class="field" aria-hidden="true" {@attach animate}>
    <svg
      class="scope"
      viewBox="0 0 120 220"
      preserveAspectRatio="xMidYMid meet"
    >
      <line class="axis" x1="60" y1="38" x2="60" y2="182" />
      <line class="axis" x1="12" y1="110" x2="108" y2="110" />
      <path class="ghost" bind:this={ghost} d={STATIC_GHOST} />
      <path class="curve" bind:this={main} d={STATIC_MAIN} />
      <circle class="halo" bind:this={ring} cx="88.3" cy="110" r="6" />
      <circle class="tracer" bind:this={dot} cx="88.3" cy="110" r="2.2" />
    </svg>
  </div>
</figure>

<style>
  .geometry {
    padding: var(--pad);
    background: var(--panel);
    box-shadow: inset 0 0 0 1px var(--line);
  }

  .field {
    position: relative;
    flex: 1;
    min-height: 0;
  }

  .scope {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }

  .axis {
    stroke: color-mix(in oklab, var(--paper) 12%, transparent);
    stroke-width: 1;
    stroke-dasharray: 2 5;
  }

  .ghost {
    fill: none;
    stroke: color-mix(in oklab, var(--paper) 16%, transparent);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }

  .curve {
    fill: none;
    stroke: color-mix(in oklab, var(--paper) 54%, transparent);
    stroke-width: 1.25;
    vector-effect: non-scaling-stroke;
  }

  .halo {
    fill: none;
    stroke: color-mix(in oklab, var(--accent) 42%, transparent);
    stroke-width: 1;
  }

  .tracer {
    fill: var(--accent);
  }
</style>
