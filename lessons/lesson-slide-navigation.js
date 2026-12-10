(() => {
  const jumpMenu = document.querySelector("lesson-jump-menu");
  const pagination = document.querySelector("lesson-pagination");
  const counter = document.getElementById("count");
  if (!jumpMenu || !pagination || !counter || typeof go !== "function") return;

  const headingText = (slide) => slide.querySelector("h1, h2, h3")?.textContent.trim();
  const titles =
    typeof slideEls !== "undefined"
      ? slideEls.map(headingText)
      : typeof CONTENT !== "undefined"
        ? CONTENT.map((slide) => slide.title)
        : Array.from(document.querySelectorAll("#slides > .slide"), headingText);
  if (!titles.length) return;

  jumpMenu.configure(titles, go);
  pagination.configure((page) => go(page - 1));

  function updateNavigation() {
    const page = Number.parseInt(counter.textContent, 10);
    pagination.setPage(page, titles.length);
    jumpMenu.setPage(page - 1);
  }

  updateNavigation();
  new MutationObserver(updateNavigation).observe(counter, {
    childList: true,
    subtree: true,
    characterData: true,
  });
})();
