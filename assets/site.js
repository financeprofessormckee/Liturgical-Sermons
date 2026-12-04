(function () {
  "use strict";
  const root = document.documentElement;
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  function saved(key) {
    try { return localStorage.getItem(key); } catch (error) { return null; }
  }
  function remember(key, value) {
    try { localStorage.setItem(key, value); } catch (error) { /* Preferences are optional. */ }
  }
  let explicitTheme = saved("sermons-theme");
  if (!["light", "dark"].includes(explicitTheme)) explicitTheme = null;
  function applyTheme() {
    root.dataset.theme = explicitTheme || (system.matches ? "dark" : "light");
    const button = document.querySelector("#theme-toggle");
    if (button) button.setAttribute("aria-pressed", String(root.dataset.theme === "dark"));
  }
  applyTheme();
  system.addEventListener("change", applyTheme);

  function filterDirectory(control) {
    const normalize = value => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const input = control.querySelector("input");
    const status = document.querySelector(".directory-status");
    const jumps = document.querySelector(".browse-jumps");
    const groups = [...document.querySelectorAll("[data-directory-group]")].map(group => ({
      group,
      entries: [...group.querySelectorAll("[data-directory-entry]")].map(entry => ({
        entry, name: normalize(entry.querySelector("a").textContent)
      }))
    }));
    function update() {
      const terms = normalize(input.value).trim().split(/\s+/).filter(Boolean);
      let matches = 0;
      for (const {group, entries} of groups) {
        let visible = 0;
        for (const {entry, name} of entries) {
          entry.hidden = !terms.every(term => name.includes(term));
          if (!entry.hidden) visible++;
        }
        group.hidden = visible === 0;
        matches += visible;
      }
      if (jumps) jumps.hidden = terms.length > 0;
      status.textContent = !terms.length ? "" : matches === 0 ? "No matches. Try a different name." :
        matches + (matches === 1 ? " match" : " matches");
    }
    input.addEventListener("input", update);
    window.addEventListener("pageshow", update);
    control.hidden = false;
    status.hidden = false;
    update();
  }

  // Links into a folded list open it first.
  function revealTarget() {
    let target = null;
    try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (error) { return; }
    let opened = false;
    for (let node = target && target.closest("details"); node; node = node.parentElement.closest("details")) {
      if (!node.open) opened = node.open = true;
    }
    if (opened) target.scrollIntoView();
  }

  // Show one chapter of a Scripture book at a time. Without this script every chapter is listed.
  function chapterPicker(picker) {
    const all = document.getElementById("all-chapters");
    const sections = [...all.querySelectorAll(".chapter")];
    const name = section => section.querySelector("h2").firstChild.textContent.trim();
    const onward = document.createElement("nav");
    onward.className = "chapter-onward";
    onward.setAttribute("aria-label", "Nearby chapters");
    const numbers = document.createElement("button");
    numbers.type = "button";
    numbers.textContent = "Back to numbers";
    numbers.addEventListener("click", () => {
      picker.scrollIntoView();
      picker.querySelector("[aria-current]").focus({preventScroll: true});
    });
    all.after(onward);
    function neighbour(label, section) {
      const link = document.createElement("a");
      if (!section) return "";
      link.href = "#" + section.id;
      link.textContent = label + ": " + name(section);
      return link;
    }
    function show(follow) {
      const key = location.hash.slice(1);
      // Other fragments, such as the skip link's, leave the chosen chapter alone.
      if (follow && key && key !== all.id && !sections.some(section => section.id === key)) return;
      const chosen = sections.find(section => section.id === key) || (key === all.id ? null : sections[0]);
      for (const section of sections) section.hidden = Boolean(chosen) && section !== chosen;
      const shown = chosen || all;
      for (const link of picker.querySelectorAll("a")) {
        if (link.hash === "#" + shown.id) link.setAttribute("aria-current", "true"); else link.removeAttribute("aria-current");
      }
      const at = sections.indexOf(chosen);
      onward.replaceChildren(...[chosen && neighbour("Previous", sections[at - 1]), numbers,
        chosen && neighbour("Next", sections[at + 1])].filter(Boolean));
      if (follow) { shown.tabIndex = -1; shown.focus({preventScroll: true}); }
      const top = shown.getBoundingClientRect().top;
      if (follow && (top < 0 || top > window.innerHeight * 0.6)) shown.scrollIntoView();
    }
    window.addEventListener("hashchange", () => show(true));
    show(Boolean(location.hash));
  }

  // Paper cannot unfold a list: print everything, then restore what was folded.
  let unfolded = [];
  window.addEventListener("beforeprint", () => {
    unfolded = [...document.querySelectorAll(".information-main details:not([open])")];
    for (const node of unfolded) node.open = true;
  });
  window.addEventListener("afterprint", () => { for (const node of unfolded) node.open = false; unfolded = []; });

  document.addEventListener("DOMContentLoaded", () => {
    const picker = document.querySelector(".chapter-picker");
    if (picker) chapterPicker(picker);
    revealTarget();
    window.addEventListener("hashchange", revealTarget);
    const theme = document.querySelector("#theme-toggle");
    theme.hidden = false;
    applyTheme();
    theme.addEventListener("click", () => {
      explicitTheme = root.dataset.theme === "dark" ? "light" : "dark";
      remember("sermons-theme", explicitTheme);
      applyTheme();
    });
    const tip = document.querySelector("#reader-tip");
    if (tip) {
      tip.hidden = saved("sermons-reader-tip-v1") === "dismissed";
      document.querySelector("#dismiss-tip").addEventListener("click", () => {
        tip.hidden = true;
        remember("sermons-reader-tip-v1", "dismissed");
        document.querySelector('#reading-controls input:checked')?.focus();
      });
    }
    const directory = document.querySelector(".directory-filter");
    if (directory) filterDirectory(directory);
    const route = document.querySelector("#feedback-route");
    if (route) {
      const select = document.querySelector("#feedback-sermon");
      const requested = new URLSearchParams(location.search).get("sermon");
      if ([...select.options].some(option => option.value === requested)) select.value = requested;
      function updateIssues() {
        const option = select.selectedOptions[0];
        const title = select.value ? option.textContent : route.dataset.siteName;
        const context = select.value ? "Sermon: " + title + "\nLink: " + new URL(option.dataset.path, location.href).href : "Library: " + new URL("index.html", location.href).href;
        route.querySelectorAll("[data-feedback-kind]").forEach(link => {
          const kind = link.dataset.feedbackKind;
          const issue = new URL("https://github.com/" + route.dataset.repository + "/issues/new");
          issue.searchParams.set("title", (kind === "correction" ? "Correction: " : "Feature: ") + title);
          issue.searchParams.set("body", context + "\n\n" + (kind === "correction" ? "Passage / locator:\n\nIssue and suggested correction:\n\nSupporting source:\n" : "Requested feature and how it would help:\n"));
          link.href = issue.href;
        });
      }
      updateIssues();
      select.addEventListener("change", updateIssues);
    }
  });
})();
