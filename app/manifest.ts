import type { MetadataRoute } from "next"

/**
 * The web app manifest. Its practical job is push on iOS: Safari delivers web
 * push only to a site added to the Home Screen, and "Add to Home Screen" reads
 * its name, icons and start page from here. The theme colour is from
 * the brand: Zoomie Blue for the installed app's title bar, the same blue as
 * the dog in the app icon.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pet10x — Pet Governance & Community",
    short_name: "Pet10x",
    description: "Pet governance, risk management & community for multi-unit residential buildings.",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#0033FF",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  }
}
