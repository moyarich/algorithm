import type { RegistryConfiguration } from "@moyarich/moyaforge-mdx/vite";

/** Content belongs to the generated application, not to the MoyaForge repository. */
export default {
  sources: {
    docs: {
      base: "../../docs",
      include: ["**/page.{md,mdx}"],
      pageFiles: "all",
      exclude: ["**/{README,readme}.{md,mdx}"],
      navigation: { label: "Course", order: 1 },
    },
  },
} as const satisfies RegistryConfiguration;
