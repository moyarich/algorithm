import { HashRouter, Navigate, useLocation } from "react-router-dom";
import { RegistryRoutes } from "@moyarich/moyaforge/registry-routes";
import { Loading } from "./Loading.js";
import { PlaygroundShell } from "./PlaygroundShell.js";
import { PlaygroundMdxProvider } from "./mdx-provider.js";

const legacyChapterRoutes: Readonly<Record<string, string>> = {
  "/docs/algorithm-design/two-pointers-sliding-windows-and-prefix-sums":
    "/docs/algorithm-design",
  "/docs/lessons/week-1-big-o-notation": "/docs/foundations/big-o-notation",
  "/docs/lessons/week-2-recursion": "/docs/foundations/recursion",
  "/docs/lessons/week-3-linked-lists":
    "/docs/core-data-structures/linked-lists",
  "/docs/lessons/week-4-stacks-and-queues":
    "/docs/core-data-structures/stacks-and-queues",
  "/docs/lessons/week-12-heaps-priority-queues":
    "/docs/core-data-structures/heaps-and-priority-queues",
  "/docs/lessons/week-5-trees-i":
    "/docs/trees-and-graphs/tree-fundamentals-and-dfs",
  "/docs/lessons/week-6-trees-ii":
    "/docs/trees-and-graphs/tree-bfs-and-binary-search-trees",
  "/docs/lessons/week-7-graphs-i":
    "/docs/trees-and-graphs/graph-representation-and-traversal",
  "/docs/lessons/week-8-graphs-ii": "/docs/trees-and-graphs/graph-algorithms",
  "/docs/lessons/week-11-greedy-algorithms":
    "/docs/algorithm-design/greedy-algorithms",
  "/docs/lessons/week-9-dynamic-programming-i":
    "/docs/algorithm-design/backtracking-and-memoization",
  "/docs/lessons/week-10-dynamic-programming-ii":
    "/docs/algorithm-design/tabulation-and-two-dimensional-dp",
};

function Pages() {
  const { pathname, search, hash } = useLocation();
  if (pathname === "/") return <Navigate to="/docs" replace />;
  const destination = legacyChapterRoutes[pathname];
  if (destination)
    return <Navigate to={{ pathname: destination, search, hash }} replace />;
  return (
    <RegistryRoutes
      fallback={<Loading label="Loading documentation…" />}
      notFound={
        <PlaygroundShell>
          <h1>Page not found</h1>
        </PlaygroundShell>
      }
      renderPage={(page, content) => (
        <PlaygroundShell page={page}>{content}</PlaygroundShell>
      )}
    />
  );
}

export function App() {
  return (
    <PlaygroundMdxProvider>
      <HashRouter>
        <Pages />
      </HashRouter>
    </PlaygroundMdxProvider>
  );
}
