"use client"

import createCache from "@emotion/cache"
import { CacheProvider } from "@emotion/react"
import { useServerInsertedHTML } from "next/navigation"
import { type ReactNode, useState } from "react"

type InsertedStyle = { name: string; isGlobal: boolean }

/**
 * Creates an emotion cache that keeps server styles out of the markup and records each new style.
 *
 * @returns The cache and a function that returns and clears the styles recorded since the last call.
 */
const createRegistry = () => {
  const cache = createCache({ key: "css" })
  cache.compat = true
  const insert = cache.insert
  let inserted: InsertedStyle[] = []
  cache.insert = (...args) => {
    const [selector, serialized] = args
    if (cache.inserted[serialized.name] === undefined) {
      inserted.push({ name: serialized.name, isGlobal: !selector })
    }
    return insert(...args)
  }
  const flush = () => {
    const flushed = inserted
    inserted = []
    return flushed
  }
  return { cache, flush }
}

/**
 * Collects emotion styles during server rendering and streams them into the document head, so the
 * styles never render inline next to the elements React hydrates.
 *
 * @param props The tree whose emotion styles to collect.
 * @returns The tree wrapped in a server-collecting emotion cache.
 */
export const EmotionRegistry = ({ children }: { children: ReactNode }) => {
  const [{ cache, flush }] = useState(createRegistry)

  useServerInsertedHTML(() => {
    const flushed = flush()
    if (flushed.length === 0) return null

    let styles = ""
    let names = ""
    const globals: { name: string; style: string }[] = []

    for (const { name, isGlobal } of flushed) {
      const style = cache.inserted[name]
      if (typeof style !== "string") continue
      if (isGlobal) {
        globals.push({ name, style })
      } else {
        styles += style
        names += ` ${name}`
      }
    }

    return (
      <>
        {globals.map(({ name, style }) => (
          <style
            key={name}
            data-emotion={`${cache.key}-global ${name}`}
            dangerouslySetInnerHTML={{ __html: style }}
          />
        ))}
        {styles && (
          <style
            data-emotion={`${cache.key}${names}`}
            dangerouslySetInnerHTML={{ __html: styles }}
          />
        )}
      </>
    )
  })

  return <CacheProvider value={cache}>{children}</CacheProvider>
}
