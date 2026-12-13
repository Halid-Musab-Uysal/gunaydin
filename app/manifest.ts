import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sistem Uyarısı",
    short_name: "Sistem",
    description: "Kritik güvenlik bildirimi",
    start_url: "/",
    display: "fullscreen",
    orientation: "portrait",
    background_color: "#000000",
    theme_color: "#000000",
  };
}
