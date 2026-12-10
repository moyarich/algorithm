(() => {
  class LessonPagination extends HTMLElement {
    configure(onNavigate) {
      this.onNavigate = onNavigate;
    }

    setPage(current, total) {
      if (!Number.isInteger(current) || !Number.isInteger(total) || current < 1 || current > total) return;
      if (this.current === current && this.total === total) return;
      this.current = current;
      this.total = total;

      const restoreFocus = this.contains(this.ownerDocument.activeElement);
      const nav = document.createElement("nav");
      nav.setAttribute("aria-label", "Lesson pagination");
      const start = Math.max(1, Math.min(current - 1, total - 4));
      const end = Math.min(total, Math.max(current + 1, 5));
      const pages = new Set([1, total]);
      for (let page = start; page <= end; page++) pages.add(page);

      let previous = 0;
      let selected;
      for (const page of [...pages].sort((a, b) => a - b)) {
        if (page - previous > 1) {
          const gap = document.createElement("span");
          gap.className = "lesson-page-gap";
          gap.textContent = "…";
          gap.setAttribute("aria-hidden", "true");
          nav.append(gap);
        }

        const button = document.createElement("button");
        button.type = "button";
        button.textContent = String(page);
        button.setAttribute("aria-label", `Lesson ${page}`);
        if (page === current) {
          button.setAttribute("aria-current", "page");
          selected = button;
        }
        button.addEventListener("click", () => {
          if (page !== this.current) this.onNavigate?.(page);
        });
        nav.append(button);
        previous = page;
      }
      this.replaceChildren(nav);
      if (restoreFocus) selected?.focus({ preventScroll: true });
    }
  }

  if (!customElements.get("lesson-pagination")) {
    customElements.define("lesson-pagination", LessonPagination);
  }
})();
