# image-lab

A small React image-loading system: register your images by name, preload
and decode them behind a progress bar, then render them without layout shift.

Built on native browser APIs only — no npm dependencies beyond React.

## The problem

A plain `<img src="...">` hides four separate phases, and the browser
decides when each one runs:

1. **Download** — bytes come over the network.
2. **Decode** — compressed bytes (PNG/JPEG/WebP) get turned into an actual
   bitmap. This is real CPU work, and by default the browser does it lazily,
   right before paint.
3. **Layout** — if the browser didn't know the image's dimensions in
   advance, everything around it reflows once they're known. That's
   Cumulative Layout Shift (CLS).
4. **Paint** — the bitmap finally appears.

Which produces the three symptoms this solves:

- **Pop-in** — the image appears abruptly with nothing holding its place.
- **Layout jump / CLS** — text and content shift as images finish loading.
- **Decode jank** — a frame stutters right as an image appears, because
  the decode ran on the main thread at the worst possible moment.

## Structure

```
src/
  assets/              the actual image files
  image-loader/
    registry.ts        every image, registered by name
    useAssetLoader.ts  preloads the registry, reports progress
    Image.tsx          renders a registered image, no layout shift
    index.ts           exports all three
```

## Adding an image

Two lines in [src/image-loader/registry.ts](src/image-loader/registry.ts):

```ts
import sunset from "../assets/sunset.jpg";

export const assets = {
  hero,
  sunset,   // <- added
} as const;
```

It's now preloaded by `useAssetLoader` and available as
`<Image name={ASSET.sunset} />`. Nothing else to update — `AssetName`,
`assetNames`, and `ASSET` are all derived from this object.

## API

### `assets` / `ASSET` / `AssetName`

| Export | Type | What it's for |
|---|---|---|
| `assets` | `{ [name]: url }` | Maps a name to its bundled URL. |
| `ASSET` | `{ hero: "hero", ... }` | Named constants, so you write `ASSET.hero` instead of a bare `"hero"` string. |
| `AssetName` | union of the keys | The type `Image`'s `name` prop is checked against — a typo is a compile error. |
| `assetNames` | `AssetName[]` | Every registered name, used by the loader. |

### `useAssetLoader()`

Preloads **every** asset in the registry. Returns:

| Field | Type | Description |
|---|---|---|
| `ready` | `boolean` | `true` once all assets have settled. |
| `progress` | `number` | 0–100, as `completed / total` (3 assets → 0, 33, 66, 100). |

Progress counts **completed images**, not bytes. Byte-level progress would
require downloading each file through `fetch()` purely to measure it, which
brings in CORS restrictions and a second request per image. Counting
completions needs neither.

The bar isn't really the point though — the `.decode()` call is. It forces
each image from compressed bytes into a finished bitmap while the loading
screen is still up, so nothing has to decode later, mid-render.

### `<Image />`

| Prop | Type | Required | Description |
|---|---|---|---|
| `name` | `AssetName` | yes | Key from the registry. |
| `alt` | `string` | yes | Accessible description. |
| `width` | `number` | yes | Intrinsic width — reserves layout space. |
| `height` | `number` | yes | Intrinsic height — reserves layout space. |
| `priority` | `boolean` | no | Above-the-fold: `loading="eager"` + `fetchpriority="high"`. Default `false` → `loading="lazy"`. |
| `className` | `string` | no | Pass-through. |
| `style` | `CSSProperties` | no | Merged over the defaults. |

`width`/`height` are required on purpose: together with the `aspect-ratio`
the component sets, they give the browser the image's shape before a single
byte arrives, so the layout is final from the first paint.

## Usage

```jsx
import { Image, ASSET, useAssetLoader } from "./image-loader";

export default function App() {
  const { ready, progress } = useAssetLoader();

  if (!ready) {
    return (
      <div style={{ height: 6, background: "#eee" }}>
        <div style={{ width: `${progress}%`, height: "100%", background: "#3b82f6" }} />
      </div>
    );
  }

  return (
    <>
      <Image name={ASSET.hero} alt="Hero" width={343} height={361} priority />
      <Image name={ASSET.react} alt="React logo" width={200} height={200} />
    </>
  );
}
```

## How to see the difference

- **Network throttling** — DevTools → Network → "Slow 3G". The bar steps
  forward as each image finishes, and images appear fully formed rather
  than painting in top-to-bottom.
- **CLS** — DevTools → Lighthouse → run a report. "Avoid large layout
  shifts" should be clean, because every `<Image />` reserves its box up front.
- **Decode jank** — DevTools → Performance → record a reload. Look for
  "Decode Image" tasks on the main thread. Preloaded assets decode during
  the loading screen, not inside a frame that's busy rendering.

## Gotchas

**CORS — not an issue.** The loader uses `<img>` rather than `fetch()`, and
`<img>` doesn't enforce CORS. Remote URLs that `fetch()` would refuse
(`picsum.photos`, for one) load fine here. This is a deliberate reason to
count images instead of bytes.

**`.decode()`.** Supported in all current browsers (Safari 15.4+). Where
it's missing, or where an image is broken, the `await` is caught and the
loader moves on — one bad asset never blocks the app.

**Everything is gated.** `useAssetLoader` waits on the whole registry, so a
large file holds up the splash screen for all of them. Keep the registry to
images you genuinely want up front.

## Running it

```bash
npm install
npm run dev
```

## Deploying to Netlify

One-time setup — authenticate and connect this folder to a Netlify site:

```bash
npx netlify-cli login          # opens the browser
npx netlify-cli init           # create a new site, or `link` to an existing one
```

Then deploy:

```bash
npm run deploy:preview   # build + upload to a temporary preview URL
npm run deploy           # build + publish to the live site
```

Both scripts run `npm run build` first and upload `dist/`.
[netlify.toml](netlify.toml) holds the build settings, the SPA redirect, and
the cache headers — long `immutable` caching for the fingerprinted files in
`/assets/*`, no caching for `index.html`.

Prefer not to deploy from your machine? `netlify init` can instead connect
the repo so every push builds automatically; the same `netlify.toml` drives
that build.
