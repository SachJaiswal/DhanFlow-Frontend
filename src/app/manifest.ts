import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DhanFlow",
    short_name: "DhanFlow",
    description: "DhanFlow — Smart Money Management for LIC, Rent & Loans",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#09090b",
  };
}
