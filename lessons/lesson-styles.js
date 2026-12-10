// Generated simulator values live in stylesheet rules so the DOM has no style attributes.
(() => {
  const sheet = document.getElementById("lesson-runtime-styles").sheet;
  const elementRules = new WeakMap();
  const markupRules = new Map();
  let count = 0;

  function createRule(attribute, declarations = "", id = "") {
    const key = String(++count);
    const element = id ? `#${CSS.escape(id)}` : "";
    const selector = `html ${element}[${attribute}="${key}"][${attribute}][${attribute}]`;
    const index = sheet.insertRule(
      `${selector} { ${declarations} }`,
      sheet.cssRules.length,
    );
    return { key, style: sheet.cssRules[index].style };
  }

  window.lessonStyleKey = (declarations) => {
    if (!markupRules.has(declarations)) {
      markupRules.set(
        declarations,
        createRule("data-lesson-generated-style", declarations).key,
      );
    }
    return markupRules.get(declarations);
  };

  window.lessonElementStyle = (element) => {
    if (!elementRules.has(element)) {
      const rule = createRule("data-lesson-runtime-style", "", element.id);
      element.dataset.lessonRuntimeStyle = rule.key;
      elementRules.set(element, rule.style);
    }
    return elementRules.get(element);
  };
})();
