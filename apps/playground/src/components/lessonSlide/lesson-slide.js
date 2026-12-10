class LessonSlide extends HTMLElement {
  static template(id) {
    const template = document.getElementById(id);
    if (!(template instanceof HTMLTemplateElement)) {
      throw new Error(`Missing lesson template: ${id}`);
    }
    return template;
  }

  // Fragments come from the chapter's own diagram and simulator renderers.
  static content(id, fragments = []) {
    const html = LessonSlide.template(id).innerHTML;
    if (!fragments.length) return html;

    return html.replace(
      /<!--lesson-fragment-(\d+)-->|__lesson_fragment_(\d+)__/g,
      (_, content, attribute) => String(fragments[Number(content ?? attribute)]),
    );
  }

  static create(html, index) {
    const slide = document.createElement("lesson-slide");
    slide.className = "slide";
    slide.dataset.i = String(index);
    slide.innerHTML = html;
    return slide;
  }

  static mount(host, { template, title, kicker, activityId, hasSimulator }) {
    const frame = LessonSlide.template("lesson-slide-frame");
    const slide = frame.content.firstElementChild.cloneNode(true);
    slide.replaceChildren(...slide.children);
    slide.querySelector("[data-slide-kicker]").textContent = kicker;
    slide.querySelector("[data-slide-title]").textContent = title;
    slide.querySelector("[data-slide-body]").replaceWith(LessonSlide.template(template).content.cloneNode(true));

    const activity = slide.querySelector("[data-slide-activity]");
    if (activityId) activity.id = activityId;
    else activity.remove();

    const note = slide.querySelector("[data-slide-note]");
    if (hasSimulator) note.replaceWith(LessonSlide.template("lesson-simulator-note").content.cloneNode(true));
    else note.remove();

    host.replaceChildren(slide);
  }
}

customElements.define("lesson-slide", LessonSlide);
