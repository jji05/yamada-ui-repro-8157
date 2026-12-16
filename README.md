# yamada-ui-repro-8157

Minimal reproduction of a hydration mismatch between Yamada UI's `UIProvider` and the Next.js App Router.

## Run it

```bash
pnpm install
pnpm dev
```

- Open http://localhost:3000. The console logs `Hydration failed because the server rendered HTML didn't match the client`, and the mismatched node is `<style data-emotion="css-global …" data-s="">`.
- Open http://localhost:3000/fixed. Same app wrapped in an emotion registry, no error.

It fails the same way in a production build (`pnpm build && pnpm start`), where it shows up as React error #418.

## What's going on

Nothing collects emotion's styles during SSR, so `UIProvider`'s global styles are rendered inline as a `<style data-emotion="css-global …">` tag in `<body>`.

On the client, the first `createCache({ key: "css" })` moves every server-rendered `<style data-emotion>` into `<head>`. `@emotion/react` does this as soon as its module is evaluated. That's fine if it happens before hydration starts. If it happens during hydration, React's hydration cursor is already pointing at that `<style>`, the node moves to `<head>` under it, and the next element React tries to hydrate doesn't match.

In a real app this is a race. Next's Flight client evaluates a client component's module the first time React reads it during render (`readChunk` → `requireModule`), so whether emotion is evaluated before or after `hydrateRoot` depends on chunk timing. In my app it failed on roughly 1 in 5 cold loads.

To make it deterministic, [`app/providers.tsx`](app/providers.tsx) `require`s `@yamada-ui/react` inside render. That's the same thing Flight does in the failing case: the module is evaluated synchronously mid-hydration.

## Fix

[`app/emotion-registry.tsx`](app/emotion-registry.tsx) gives emotion a cache with `compat = true` and sends the collected styles into `<head>` through `useServerInsertedHTML`, so nothing is rendered inline in `<body>` for emotion to move. [`app/(fixed)/layout.tsx`](<app/(fixed)/layout.tsx>) wraps the providers with it.

## Versions

- `@yamada-ui/react` 2.3.5
- `next` 16.4.6
- `react` / `react-dom` 19.3.1
- `@emotion/react` / `@emotion/cache` 11.14.0
