(function () {
  "use strict";
  const form = document.querySelector("#library-controls");
  const status = document.querySelector("#search-status");
  const core = window.LibrarySearch;
  // The notice starts hidden, so screen readers need a live region that is already on the page to announce it.
  const live = document.createElement("div");
  live.setAttribute("role", "status");
  status.replaceWith(live);
  live.append(status);
  try {
    if (!core) throw new Error("Search unavailable");
    // The landing page carries no sermon list. Passage-free metadata loads on the first search or filter,
    // and an author's full text loads only when a query needs it.
    let docs = null;
    const pending = new Map(), ready = new Set();
    function loadScript(file) {
      if (!pending.has(file)) pending.set(file, new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "assets/" + file;
        script.onload = resolve;
        script.onerror = () => reject(new Error("Unavailable: " + file));
        document.head.appendChild(script);
      }));
      return pending.get(file);
    }
    async function loadMeta() {
      if (!docs) {
        await loadScript("search-meta.js");
        const index = window.LibraryMeta;
        if (!index || index.schema_version !== 1) throw new Error("Search index unavailable");
        docs = index.sermons.map(core.prepare);
      }
    }
    async function loadShard(file) {
      await loadScript(file);
      const full = new Map(((window.LibraryShards || {})[file] || []).map(doc => [doc.id, core.prepare(doc)]));
      docs = docs.map(doc => full.get(doc.id) ? {...full.get(doc.id), shard: doc.shard} : doc);
      ready.add(file);
    }
    function neededShards(state) {
      const scope = {...state, q: ""};
      return [...new Set(docs.filter(doc => core.matches(doc, scope)).map(doc => doc.shard))].filter(file => !ready.has(file));
    }
    const optionFilters = [...form.querySelectorAll("[data-filter-options]")].map(input => {
      const select = form.elements.namedItem(input.dataset.filterOptions);
      const options = [...select.options].map(option => ({option, name: core.normalize(option.textContent)}));
      function narrow() {
        const selected = select.value;
        const wanted = core.terms(input.value).filter(Boolean);
        select.replaceChildren(...options.filter(({option, name}) =>
          !option.value || option.value === selected || wanted.every(term => name.includes(term))).map(({option}) => option));
        select.value = selected;
      }
      input.addEventListener("input", narrow);
      select.addEventListener("change", narrow);
      return () => { input.value = ""; narrow(); };
    });
    const resetOptionFilters = () => optionFilters.forEach(reset => reset());

    function restore() {
      resetOptionFilters();
      const state = core.readState(new URLSearchParams(location.search));
      for (const key of ["q", ...core.facets]) {
        const control = form.elements.namedItem(key);
        control.value = state[key];
        // Unknown or obsolete filter values fall back to All, rather than hiding the collection.
        if (control.tagName === "SELECT" && control.selectedIndex < 0) control.value = "";
      }
    }
    const catalog = document.querySelector("#catalog");
    const prompt = document.querySelector("#browse-prompt");
    const pages = document.querySelector("#search-pages");
    const resultsHeading = document.querySelector("#results-heading");
    // An excerpt's language follows its label: a French sermon can open with a Latin epigraph.
    const ORIGINAL_LANGUAGES = {"Latin original": "la", "French original": "fr", "Italian original": "it"};
    function element(tag, className, text) {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    }
    function makeCard(doc, params, state) {
      const card = element("article", "catalog-entry");
      card.dataset.sermon = doc.id;
      const eyebrow = element("p", "eyebrow", doc.author + " ");
      eyebrow.append(element("span", "", "· " + doc.language_label));
      const base = doc.url + (params.size ? "?" + params : "");
      const heading = element("h2");
      const title = element("a", "", doc.title);
      title.href = base;
      heading.append(title);
      const occasion = element("p", "", doc.occasion_label + " ");
      occasion.append(element("span", "tag", doc.status));
      card.append(eyebrow, heading, element("p", "muted", doc.composition), occasion);
      const target = element("p", "search-excerpt");
      const snippet = core.excerpt(doc, state.q);
      target.hidden = !snippet;
      if (snippet) {
        const text = element("span", "", snippet.text);
        if (ORIGINAL_LANGUAGES[snippet.label]) text.lang = ORIGINAL_LANGUAGES[snippet.label];
        target.append(text, " ");
        const link = element("a", "", "Read passage · " + snippet.label);
        link.href = base + "#" + encodeURIComponent(snippet.anchor);
        if (snippet.translation_id) {
          const url = new URL(link.href);
          url.searchParams.set("translation", snippet.translation_id);
          link.href = url.href;
        }
        // Search hits in the original open in that language; editorial notes remain visible in all views.
        if (doc.text_kind === "translated" && snippet.label.endsWith(" original")) {
          const url = new URL(link.href);
          url.searchParams.set("view", "original");
          link.href = url.href;
        }
        target.append(link);
      }
      card.append(target);
      return card;
    }
    function pageParams(params, page) {
      const next = new URLSearchParams(params);
      if (page > 1) next.set("page", page);
      return next;
    }

    function renderPages(params, page, count) {
      const links = [];
      function add(label, target, current = false) {
        const link = element("a", "", label);
        link.href = "?" + pageParams(params, target);
        if (current) link.setAttribute("aria-current", "page");
        link.addEventListener("click", event => {
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          if (!current) return update(true, target, true);
        });
        links.push(link);
      }
      if (count > 1) {
        if (page > 1) add("Previous", page - 1);
        const first = Math.max(2, page - 1), last = Math.min(count - 1, page + 1);
        add("1", 1, page === 1);
        if (first > 2) links.push(element("span", "muted", "…"));
        for (let number = first; number <= last; number++) add(String(number), number, page === number);
        if (last < count - 1) links.push(element("span", "muted", "…"));
        add(String(count), count, page === count);
        if (page < count) add("Next", page + 1);
      }
      pages.replaceChildren(...links);
      pages.hidden = count < 2;
    }

    let latest = 0;
    async function update(push, requested = 1, focusResults = false) {
      const ticket = ++latest;
      const state = Object.fromEntries(new FormData(form));
      const active = core.writeState(state).size > 0;
      if (active) {
        try {
          if (!docs) { status.hidden = false; status.textContent = "Loading the library…"; await loadMeta(); }
          if (core.terms(state.q || "").length) {
            const need = neededShards(state);
            if (need.length) {
              status.hidden = false;
              status.textContent = "Loading search text…";
              await Promise.all(need.map(loadShard));
            }
          }
        } catch (error) {
          if (ticket !== latest) return;
          pending.clear();
          status.hidden = false;
          status.textContent = "Search text could not load. Check your connection, then try again.";
          return;
        }
      }
      if (ticket === latest) {
        status.hidden = true;
        render(push, state, active, requested, focusResults);
      }
    }
    function render(push, state, active, requested, focusResults) {
      const params = core.writeState(state);
      const hits = active ? docs.filter(doc => core.matches(doc, state)) : [];
      const result = core.pageOf(hits, requested);
      const current = pageParams(params, result.page);
      const next = new URL(location.href);
      next.search = current.toString();
      if (push) next.hash = "";
      if (next.href !== location.href) {
        if (push) history.pushState(null, "", next.href);
        else if (new URLSearchParams(location.search).has("page")) history.replaceState(null, "", next.href);
      }
      catalog.replaceChildren(...result.hits.map(doc => makeCard(doc, current, state)));
      renderPages(params, result.page, result.count);
      prompt.hidden = active;
      const total = hits.length + (hits.length === 1 ? " sermon" : " sermons");
      const pageLabel = result.count > 1 ? " · Page " + result.page + " of " + result.count : "";
      document.querySelector("#result-count").textContent = active ? total + pageLabel : "";
      document.querySelector("#empty-results").hidden = !active || hits.length !== 0;
      if (focusResults) {
        resultsHeading.focus();
        resultsHeading.scrollIntoView({block: "start"});
      }
    }
    const requestedPage = () => new URLSearchParams(location.search).get("page");
    restore();
    form.hidden = false;
    update(false, requestedPage());
    form.addEventListener("submit", event => {
      event.preventDefault();
      if (!document.activeElement?.dataset.filterOptions) return update(true);
    });
    form.addEventListener("input", event => {
      if (!event.target.dataset.filterOptions) return update(true);
    });
    document.querySelector("#clear-filters").addEventListener("click", () => {
      form.reset();
      resetOptionFilters();
      return update(true);
    });
    window.addEventListener("popstate", () => { restore(); return update(false, requestedPage()); });
  } catch (error) {
    status.hidden = false;
    status.textContent = "Search failed to load. The author and calendar pages still list every sermon. If this keeps happening, check that the assets folder is in the same directory as index.html.";
  }
})();
