/**
 * What the first load waits for before the plate expands: the faces the
 * page's own text is set in, the images its scene shows, and a little time
 * for the loader, so a fast load does not flash it. None of this needs
 * GSAP: it runs while the controller's chunk is still on its way.
 */

/**
 * The loader stays up at least this long after the page first paints, in
 * milliseconds, however fast everything arrives.
 */
const HOLD = 1000

/**
 * The faces the page sets its text in, by weight. Each is asked for with
 * the page's own text, so the browser fetches exactly the subsets this
 * language needs and no others.
 */
const FACES = [
  '500 1em "Archivo Variable"',
  '700 1em "Archivo Variable"',
  '900 1em "Archivo Variable"',
]

/**
 * Settles once the page under `root` is ready to be shown: its faces loaded
 * for its text, `images` decoded, and the loader held for its minimum.
 * Never rejects: a face or an image that fails is let go, as the page reads
 * without it.
 */
export async function ready(
  root: HTMLElement,
  images: readonly string[],
): Promise<void> {
  const text = root.textContent ?? ''
  const urls = new Set(images)
  for (const image of root.querySelectorAll('svg image')) {
    const href = image.getAttribute('href')
    if (href) {
      urls.add(href)
    }
  }
  await Promise.allSettled([
    ...FACES.map((face) => document.fonts.load(face, text)),
    ...[...urls].map(decode),
    held(),
  ])
  await document.fonts.ready
}

/**
 * Settles once the image at `src` is fetched and decoded.
 */
async function decode(src: string): Promise<void> {
  const image = new Image()
  image.decoding = 'async'
  image.src = src
  await image.decode()
}

/**
 * Settles once the loader has been up for HOLD: counted from the first
 * paint, when the server's page, and the loader on it, came into view.
 */
function held(): Promise<void> {
  const [paint] = performance.getEntriesByName('first-contentful-paint')
  // No paint yet: the loader has not been seen, so the hold starts now.
  const now = performance.now()
  const left = (paint?.startTime ?? now) + HOLD - now
  return new Promise((resolve) => setTimeout(resolve, Math.max(0, left)))
}
