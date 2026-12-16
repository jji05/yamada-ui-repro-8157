"use client"

import type { UIProviderProps } from "@yamada-ui/react"

export const Providers = ({ children }: { children: React.ReactNode }) => {
  const { UIProvider }: { UIProvider: React.FC<UIProviderProps> } = require("@yamada-ui/react")
  return <UIProvider>{children}</UIProvider>
}
