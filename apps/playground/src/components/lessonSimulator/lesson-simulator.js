(() => {
  class LessonSimulator extends HTMLElement {
    timer = null;
    idx = -1;
    finished = false;

    part(name) {
      return this.querySelector(`[data-sim-part="${name}"]`);
    }

    configure(config) {
      this.cfg = config;
      const part = (name) => this.part(name);
      this.codeEl = part("code");
      this.vizEl = part("visualization");
      this.noteEl = part("status");
      this.opsEl = part("operations");
      this.inputEl = part("input");
      const size = part("size");
      if (size) {
        size.onchange = () => {
          const value = size.value;
          this.cfg.n = Number.isNaN(Number(value)) ? value : Number(value);
          this.reset();
        };
      }

      const speed = part("speed");
      const speedLabel = part("speed-label");
      this.speed = this.cfg.speed0 ?? 650;
      speed.value = String(1600 - this.speed);
      const updateSpeedLabel = () => {
        speedLabel.textContent = `${(this.speed / 1000).toFixed(2)}s/step`;
      };
      updateSpeedLabel();
      this.configurePlayback({
        advance: () => this.step(),
        reset: () => this.reset(),
        isFinished: () => this.finished,
        speed: this.speed,
        speedFromValue: (value) => 1600 - Number(value),
        onSpeedChange: updateSpeedLabel,
        restartOnStep: true,
        playLabel: "▶ Play",
        pauseLabel: "⏸ Pause",
      });

      this.cfg.wire?.(this);
      this.reset();
    }

    disconnectedCallback() {
      this.pause();
    }

    reset() {
      this.pause();
      this.idx = -1;
      this.finished = false;
      const trace = this.cfg.build(this.cfg.n, this);
      this.iterator = trace[Symbol.iterator]();
      this.stepCount = Array.isArray(trace) ? trace.length : null;
      this.cfg.initViz(this.vizEl, this.cfg.n, this);
      if (this.inputEl)
        this.inputEl.innerHTML = this.cfg.input?.(this.cfg.n, this) ?? "";
      this.setLine(-1);
      this.opsEl.textContent = "0";
      this.noteEl.textContent =
        "Choose Step to follow the code or Play to run it.";
    }

    configurePlayback(driver) {
      this.pause();
      this.driver = driver;
      this.speed = driver.speed ?? 650;
      this.playBtn = this.part("play");
      const step = this.part("step");
      const back = this.part("back");
      const reset = this.part("reset");
      const speed = this.part("speed");

      if (step)
        step.onclick = () => {
          this.pause();
          if (driver.restartOnStep && driver.isFinished()) driver.reset();
          driver.advance();
        };
      if (back)
        back.onclick = () => {
          this.pause();
          driver.back();
        };
      if (reset)
        reset.onclick = () => {
          this.pause();
          driver.reset();
        };
      if (this.playBtn) this.playBtn.onclick = () => this.toggle();
      if (speed)
        speed.oninput = () => {
          this.speed = driver.speedFromValue(speed.value);
          driver.onSpeedChange?.(this.speed);
          if (this.timer !== null) this.schedule();
        };
    }

    toggle() {
      if (this.timer !== null) this.pause();
      else this.play();
    }

    play() {
      if (this.driver.isFinished()) this.driver.reset();
      this.driver.advance();
      if (this.driver.isFinished()) return;
      this.playBtn.textContent = this.driver.pauseLabel ?? "Pause";
      this.playBtn.setAttribute("aria-pressed", "true");
      this.schedule();
    }

    schedule() {
      const view = this.ownerDocument.defaultView;
      view.clearInterval(this.timer);
      this.timer = view.setInterval(() => {
        this.driver.advance();
        if (this.driver.isFinished()) this.pause();
      }, this.speed);
    }

    pause() {
      if (this.timer !== null) {
        this.ownerDocument.defaultView.clearInterval(this.timer);
        this.timer = null;
      }
      if (!this.playBtn) return;
      this.playBtn.textContent = this.driver.playLabel ?? "Play";
      this.playBtn.setAttribute("aria-pressed", "false");
    }

    step() {
      if (this.finished) {
        this.reset();
        return;
      }
      const { value, done } = this.iterator.next();
      if (done) {
        this.finished = true;
        this.pause();
        return;
      }

      this.idx += 1;
      this.setLine(value.line);
      if (value.ops != null) {
        this.opsEl.textContent =
          typeof value.ops === "number"
            ? value.ops.toLocaleString()
            : value.ops;
      }
      if (value.note != null) this.noteEl.textContent = value.note;
      value.fx?.(this.vizEl, this);
      if (this.stepCount !== null && this.idx === this.stepCount - 1) {
        this.finished = true;
        this.pause();
      }
    }

    setLine(index) {
      this.codeEl.querySelectorAll("[data-sim-line]").forEach((line) => {
        const current = Number(line.dataset.simLine) === index;
        if (current && line.classList.contains("hot")) {
          line.classList.remove("hot");
          void line.offsetWidth;
        }
        line.classList.toggle("hot", current);
        if (current) line.setAttribute("aria-current", "step");
        else line.removeAttribute("aria-current");
      });
    }
  }

  if (!customElements.get("lesson-simulator")) {
    customElements.define("lesson-simulator", LessonSimulator);
  }
})();
