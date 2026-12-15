"use client"

import dynamic from "next/dynamic"
import Image from "next/image"
import { useCallback, useEffect, useState } from "react"
import { Box } from "lucide-react"
import { cn } from "@/lib/utils"

const loadScene = () => import("@/components/product/township-scene").then((m) => m.TownshipScene)
const TownshipScene = dynamic(loadScene, { ssr: false })

/** Screens that start the 3D scene on their own. Everything else waits for a tap. */
const AUTO_START_MQ = "(min-width: 1024px) and (pointer: fine)"

type Phase = "poster" | "loading" | "live" | "failed"

/**
 * Server-rendered still of the 3D layout, swapped for the live scene on demand.
 * Three.js plus the models cost ~500 KB and seconds of main-thread time on a phone, so
 * touch / small screens only pay for it when the visitor asks to explore.
 *
 * The poster is the scene's opening camera frame. Re-capture it if the models or camera change.
 */
export function HeroScene({ exploreLabel }: { exploreLabel: string }) {
  const [phase, setPhase] = useState<Phase>("poster")

  useEffect(() => {
    if (!window.matchMedia(AUTO_START_MQ).matches) return
    let timer = 0
    let frame = 0
    // Wait for load, then for a frame to be painted, before WebGL takes the main thread.
    const start = () => {
      frame = requestAnimationFrame(() => {
        timer = window.setTimeout(() => setPhase((p) => (p === "poster" ? "loading" : p)), 1000)
      })
    }
    if (document.readyState === "complete") start()
    else window.addEventListener("load", start, { once: true })
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
      window.removeEventListener("load", start)
    }
  }, [])

  const onReady = useCallback(() => setPhase("live"), [])
  const onFail = useCallback(() => setPhase("failed"), [])

  return (
    <div className="relative h-full min-h-[20rem] w-full bg-[#141414]">
      {phase === "loading" || phase === "live" ? (
        <TownshipScene className="h-full w-full rounded-none border-0" onReady={onReady} onFail={onFail} />
      ) : null}

      <div
        className={cn(
          "absolute inset-0 z-30 transition-opacity duration-700",
          phase === "live" && "pointer-events-none opacity-0",
        )}
        aria-hidden={phase === "live"}
      >
        <Image
          src="/images/marketing/hero-3d-layout-poster.webp"
          alt="3D view of a plotted layout with numbered plots, internal roads, trees and a garden"
          fill
          priority
          sizes="(min-width: 1088px) 1024px, 100vw"
          className="object-cover"
        />
        {phase === "poster" ? (
          <button
            type="button"
            data-load-3d
            onClick={() => setPhase("loading")}
            className="absolute inset-0 flex items-end justify-center pb-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white [@media(min-width:1024px)_and_(pointer:fine)]:hidden"
          >
            <span className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-slate-900 shadow-lg">
              <Box className="h-4 w-4" aria-hidden />
              {exploreLabel}
            </span>
          </button>
        ) : null}
        {phase === "loading" ? (
          <p
            role="status"
            className="absolute bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/70 px-4 py-2 text-sm font-medium text-white"
          >
            Loading 3D layout…
          </p>
        ) : null}
      </div>
    </div>
  )
}
