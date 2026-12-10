(() => {
  class LessonJumpMenu extends HTMLElement {
    connectedCallback() {
      this.events = new AbortController();
      this.ownerDocument.addEventListener("pointerdown", (event) => {
        if (this.details?.open && !this.contains(event.target)) this.details.open = false;
      }, { signal: this.events.signal });
    }

    disconnectedCallback() {
      this.events?.abort();
    }

    configure(titles, onNavigate) {
      const document = this.ownerDocument;
      const details = document.createElement("details");
      const summary = document.createElement("summary");
      const nav = document.createElement("nav");
      const list = document.createElement("ol");

      summary.textContent = "Jump to lesson";
      nav.setAttribute("aria-label", "Jump to a lesson");
      list.className = "lesson-slide-list";
      list.setAttribute("aria-label", "Lessons");
      this.buttons = titles.map((title, index) => {
        const row = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = title || `Lesson ${index + 1}`;
        button.addEventListener("click", () => {
          onNavigate(index);
          details.open = false;
          summary.focus();
        });
        row.append(button);
        list.append(row);
        return button;
      });

      details.addEventListener("toggle", () => {
        if (!details.open) return;
        const row = this.buttons[this.current]?.parentElement;
        if (row) list.scrollTop += row.getBoundingClientRect().top - list.getBoundingClientRect().top;
      });
      details.addEventListener("keydown", (event) => {
        if (event.key !== "Escape" || !details.open) return;
        event.stopPropagation();
        details.open = false;
        summary.focus();
      });

      nav.append(list);
      details.append(summary, nav);
      this.details = details;
      this.replaceChildren(details);
    }

    setPage(index) {
      if (this.current === index) return;
      this.buttons[this.current]?.removeAttribute("aria-current");
      this.current = index;
      this.buttons[index]?.setAttribute("aria-current", "step");
    }
  }

  if (!customElements.get("lesson-jump-menu")) {
    customElements.define("lesson-jump-menu", LessonJumpMenu);
  }
})();
