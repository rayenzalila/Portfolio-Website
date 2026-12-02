import type { MetadataRoute } from "next";

/** /manifest.webmanifest — install name, Ink colours and the <rz/> icon set. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Rayen Zalila — Software Engineer",
    short_name: "rayen.zl",
    description: "Rayen Zalila, software engineer in Sousse, Tunisia.",
    start_url: "/",
    display: "standalone",
    background_color: "#0C0C0E",
    theme_color: "#0C0C0E",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
