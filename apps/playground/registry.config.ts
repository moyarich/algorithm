import type { RegistryConfiguration } from "@moyarich/moyaforge-mdx/vite";

/** Content belongs to the generated application, not to the MoyaForge repository. */
export default {
  sources: {
    games: {
      base: "../../games",
      include: ["**/*.{md,mdx}"],
      pageFiles: "all",
      navigation: { label: "Games", order: 2 },
    },
    docs: {
      base: "../../docs",
      include: ["**/*.{md,mdx}"],
      pageFiles: "all",
      exclude: ["**/{README,readme}.{md,mdx}"],
      navigation: { label: "Course", order: 1 },
    },
  },
} as const satisfies RegistryConfiguration;
