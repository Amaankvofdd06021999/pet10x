/**
 * Behaviour for the marketing site, ported from the site's own app.js
 * ("Landing Page update/Pet10x/dist"). It enhances markup the server has
 * already rendered, so every page still reads without JavaScript. All the pet
 * and building data here is fictional; nothing reads or writes live records.
 *
 * Every listener is tied to one AbortSignal, so leaving a page removes them.
 */

const SUPPORT = "support@pet10x.com"

type On = <E extends Event = Event>(target: EventTarget, type: string, run: (event: E) => void) => void

const all = <T extends Element = HTMLElement>(root: ParentNode, selector: string) => [...root.querySelectorAll<T>(selector)]
const one = <T extends Element = HTMLElement>(root: ParentNode, selector: string) => root.querySelector<T>(selector)

export function mountSite(signal: AbortSignal) {
  const on: On = (target, type, run) => target.addEventListener(type, run as EventListener, { signal })

  const closeNav = mountNavigation(on)
  mountSearch(on, closeNav)
  mountSwitchers(on)
  all(document, "[data-workspace]").forEach((workspace) => mountWorkspace(workspace, on))
  all(document, "[data-chat]").forEach((chat) => mountSampleChat(chat, on))
  all(document, ".checklist").forEach((list) => mountChecklist(list, on))
  all(document, ".pocket-stage").forEach((stage) => mountTilt(stage, on))
  mountHelp(on)
  mountContact(on)
  const print = one(document, ".print-guide")
  if (print) on(print, "click", () => window.print())
}

/* ---------------------------------------------------------------- header */

function mountNavigation(on: On) {
  const nav = one(document, "#primary-nav")
  const toggle = one(document, ".navtoggle")
  const header = nav?.closest("header")
  if (!nav || !toggle || !header) return () => {}
  const menus = all<HTMLDetailsElement>(nav, ".navgroup")

  const closeMenus = (except?: HTMLDetailsElement) =>
    menus.forEach((menu) => {
      if (menu !== except) menu.open = false
    })
  const closeNav = () => {
    nav.classList.remove("open")
    toggle.setAttribute("aria-expanded", "false")
    toggle.setAttribute("aria-label", "Open navigation")
    closeMenus()
  }

  menus.forEach((menu) =>
    on(menu, "toggle", () => {
      if (menu.open) closeMenus(menu)
    }),
  )
  on(toggle, "click", () => {
    if (nav.classList.contains("open")) return closeNav()
    nav.classList.add("open")
    toggle.setAttribute("aria-expanded", "true")
    toggle.setAttribute("aria-label", "Close navigation")
  })
  on<MouseEvent>(document, "click", (event) => {
    const target = event.target as Element
    if (!header.contains(target) || target.closest("a")) closeNav()
    else if (!target.closest(".navgroup")) closeMenus()
  })
  on<KeyboardEvent>(document, "keydown", (event) => {
    if (event.key !== "Escape" || one<HTMLDialogElement>(document, "#site-search")?.open) return
    const active = menus.find((menu) => menu.open)
    if (active) {
      closeMenus()
      one(active, "summary")?.focus()
    } else if (nav.classList.contains("open")) {
      closeNav()
      toggle.focus()
    }
  })
  on<FocusEvent>(header, "focusout", (event) => {
    if (event.relatedTarget && !header.contains(event.relatedTarget as Node)) closeNav()
  })
  all<HTMLAnchorElement>(header, "a").forEach((link) => {
    if (!link.hash && link.pathname === location.pathname) link.setAttribute("aria-current", "page")
    else link.removeAttribute("aria-current")
  })
  return closeNav
}

function mountSearch(on: On, closeNav: () => void) {
  const finder = one<HTMLDialogElement>(document, "#site-search")
  const term = finder && one<HTMLInputElement>(finder, "input")
  const opener = one(document, ".open-search")
  if (!finder || !term || !opener) return
  const entries = all<HTMLAnchorElement>(finder, ".results a")
  const empty = one(finder, ".results p")

  const match = () => {
    const words = term.value.trim().toLowerCase().split(/\s+/)
    entries.forEach((entry) => {
      const name = [...(one(entry, "span")?.childNodes ?? [])].map((n) => n.textContent).join(" ").toLowerCase()
      entry.hidden = !words.every((word) => name.includes(word))
    })
    if (empty) empty.hidden = entries.some((entry) => !entry.hidden)
  }
  const open = () => {
    closeNav()
    term.value = ""
    match()
    finder.showModal()
    const results = one(finder, ".results")
    if (results) results.scrollTop = 0
    term.focus()
  }

  const key = one(opener, "kbd")
  if (key && !/Mac|iPhone|iPad/.test(navigator.platform)) key.textContent = "Ctrl K"
  on(opener, "click", open)
  on(term, "input", match)
  const form = one(finder, "form")
  if (form)
    on(form, "submit", (event) => {
      event.preventDefault()
      entries.find((entry) => !entry.hidden)?.click()
    })
  on<MouseEvent>(finder, "click", (event) => {
    if (event.target === finder || (event.target as Element).closest("button,a")) finder.close()
  })
  on<KeyboardEvent>(document, "keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault()
      if (finder.open) finder.close()
      else open()
    }
    if (!finder.open || !["ArrowDown", "ArrowUp"].includes(event.key)) return
    event.preventDefault()
    const list: HTMLElement[] = [term, ...entries.filter((entry) => !entry.hidden)]
    const step = event.key === "ArrowDown" ? 1 : -1
    list[(list.indexOf(document.activeElement as HTMLElement) + list.length + step) % list.length].focus()
  })
}

/* --------------------------------------------------------- tabs and tilt */

function mountSwitchers(on: On) {
  all(document, "[data-switch]").forEach((group) => {
    const buttons = all(group, "[data-change]")
    buttons.forEach((button) =>
      on(button, "click", () =>
        buttons.forEach((other) => {
          other.setAttribute("aria-pressed", String(other === button))
          const view = document.getElementById(other.dataset.change ?? "")
          if (view) view.hidden = other !== button
        }),
      ),
    )
  })
}

function mountTilt(stage: HTMLElement, on: On) {
  const card = one(stage, ".mini-app")
  if (!card) return
  const still = matchMedia("(prefers-reduced-motion: reduce)")
  on<PointerEvent>(stage, "pointermove", (event) => {
    if (still.matches || event.pointerType !== "mouse") return
    const box = stage.getBoundingClientRect()
    card.style.setProperty("--x", `${(0.5 - (event.clientY - box.top) / box.height) * 12}deg`)
    card.style.setProperty("--y", `${((event.clientX - box.left) / box.width - 0.5) * 15}deg`)
  })
  on(stage, "pointerleave", () => {
    card.style.removeProperty("--x")
    card.style.removeProperty("--y")
  })
}

/* ------------------------------------------------------ sample workspace */

/** Sample notes for each pet in the register. */
const SAMPLE_RECORDS: Record<string, [record: string, note: string]> = {
  Milo: ["Pet licence", "Registration confirmed on 8 May. No action needed."],
  Cleo: ["Vaccination record", "Submitted on 12 May. Check the vaccination date and name before approving."],
  Otis: ["Pet licence", "Renewal due 28 May. Follow up with the resident in 2C for an updated licence."],
  Pip: ["Vaccination record", "Reviewed on 12 May. No action needed."],
  Luna: ["Pet licence", "Submitted on 13 May. The building team needs to check the licence."],
  Finn: ["Pet licence", "Registration confirmed on 6 May. No action needed."],
}

const TASK_HINTS: Record<string, string> = {
  find: "Milo lives in 4B. Select his name to open the profile.",
  documents: "Approve the sample document, then open Pet register to see Cleo’s new status.",
  renew: "Otis in 2C has a renewal coming up. Select his name to see what’s due.",
  community: "The next walk starts at the garden gate on Saturday at 9 am.",
}

function mountWorkspace(workspace: HTMLElement, on: On) {
  const views = all(workspace, "[data-view]")
  const panels = all(workspace, "[data-panel]")
  const rows = all<HTMLTableRowElement>(workspace, "tr[data-status]")
  const filter = one<HTMLSelectElement>(workspace, ".dirhead select")
  const query = one<HTMLInputElement>(workspace, ".petsearch input")
  const approve = one(workspace, ".approve")
  const dialog = one<HTMLDialogElement>(workspace, ".record-dialog")
  if (!filter || !query || !approve || !dialog) return

  const show = (view: string | undefined) => {
    if (!views.some((button) => button.dataset.view === view)) return false
    views.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.view === view)))
    panels.forEach((panel) => (panel.hidden = panel.dataset.panel !== view))
    return true
  }
  const applyFilter = () => {
    const text = query.value.trim().toLowerCase().replace(/^unit +/, "")
    rows.forEach((row) => {
      const wrongStatus = filter.value !== "All statuses" && filter.value !== row.dataset.status
      row.hidden = wrongStatus || !(row.dataset.key ?? "").toLowerCase().includes(text)
    })
    const none = one(workspace, ".no-pets")
    if (none) none.hidden = rows.some((row) => !row.hidden)
  }

  /* The home page wraps the workspace in guided tasks; /platform does not. */
  const lab = workspace.closest<HTMLElement>(".lab")
  const tasks = lab ? all(lab, "[data-task]") : []
  const hint = lab && one(lab, ".hint")
  const clearTasks = () => {
    tasks.forEach((task) => task.setAttribute("aria-pressed", "false"))
    if (hint) hint.textContent = "Open a pet’s name to see their profile or choose a task above."
  }

  views.forEach((button) =>
    on(button, "click", () => {
      show(button.dataset.view)
      clearTasks()
    }),
  )
  on(query, "input", () => {
    applyFilter()
    clearTasks()
  })
  on(filter, "change", () => {
    applyFilter()
    clearTasks()
  })

  on(approve, "click", () => {
    const undo = approve.dataset.approved === "true"
    approve.dataset.approved = String(!undo)
    approve.textContent = undo ? "Approve sample document" : "Reset example"
    const decision = one(workspace, ".decision")
    if (decision) decision.textContent = undo ? "" : "Approved · 12 May · Reviewed by building manager."
    const row = rows.find((r) => r.textContent?.includes("Cleo"))
    const pill = row && one(row, ".pill")
    if (row && pill) {
      row.dataset.status = undo ? "In review" : "Registered"
      pill.className = `pill ${undo ? "in-review" : "registered"}`
      pill.textContent = row.dataset.status
    }
    const waiting = all(workspace, ".metric div > span")[1]
    if (waiting) waiting.textContent = undo ? "2" : "1"
    applyFilter()
    if (hint) {
      hint.textContent = undo ? TASK_HINTS.documents : "Cleo is registered. Open Pet register to see the updated count."
    }
  })

  tasks.forEach((task) =>
    on(task, "click", () => {
      const name = task.dataset.task ?? ""
      show(name === "find" || name === "renew" ? "register" : name)
      query.value = name === "find" ? "4B" : ""
      filter.value = name === "renew" ? "Due soon" : "All statuses"
      applyFilter()
      tasks.forEach((other) => other.setAttribute("aria-pressed", String(other === task)))
      if (hint) {
        hint.textContent =
          name === "documents" && approve.dataset.approved === "true"
            ? "Cleo is registered. Reset the example to review the record again."
            : TASK_HINTS[name]
      }
      if (lab && workspace.getBoundingClientRect().top + 480 > window.innerHeight) {
        one(lab, window.innerWidth < 740 ? ".hint" : ".task-rail")?.scrollIntoView({ block: "start" })
      }
    }),
  )

  if (!lab) {
    const openFrom = (hash: string) => {
      if (show(hash.slice(1))) workspace.scrollIntoView({ block: "start" })
    }
    openFrom(location.hash)
    on(window, "hashchange", () => openFrom(location.hash))
    // A <Link> to a hash on this same page changes the address without a hashchange event.
    on<MouseEvent>(document, "click", (event) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>("a[href*='#']")
      if (link?.pathname === location.pathname) openFrom(link.hash)
    })
  }

  const review = one(dialog, ".go-review")
  if (review) {
    on(review, "click", () => {
      dialog.close()
      show("documents")
      clearTasks()
      views.find((button) => button.dataset.view === "documents")?.focus()
    })
  }
  all(workspace, "[data-pet]").forEach((button) => {
    const row = button.closest("tr")
    const name = button.dataset.pet ?? ""
    const sample = SAMPLE_RECORDS[name]
    if (!row || !sample) return
    on(row, "click", () => {
      const status = row.dataset.status ?? ""
      const photo = one<HTMLImageElement>(dialog, "img")
      const source = one<HTMLImageElement>(button, "img")
      if (photo && source) photo.src = source.src
      const set = (selector: string, text: string) => {
        const node = one(dialog, selector)
        if (node) node.textContent = text
      }
      set("h3", name)
      set(".identity p", one(button, "small")?.textContent ?? "")
      const facts = [row.cells[1].textContent ?? "", status, sample[0]]
      all(dialog, "dd").forEach((cell, i) => (cell.textContent = facts[i]))
      set(
        ".record-foot",
        name === "Cleo" && status === "Registered" ? "Approved on 12 May. No further action needed." : sample[1],
      )
      if (review) review.hidden = name !== "Cleo"
      dialog.showModal()
    })
  })
}

const SAMPLE_REPLIES = [
  ["When was Milo’s last vaccination?", "Milo’s record shows a vaccination on 12 May.", "Vaccination record"],
  ["Which vet did Milo see?", "Dr. Chen saw Milo at Cedar Grove Animal Clinic on 12 May.", "Visit summary"],
  [
    "What should I bring to his next visit?",
    "Milo’s visit notes say to bring his vaccination booklet and a list of his current foods.",
    "Visit notes",
  ],
]

function mountSampleChat(chat: HTMLElement, on: On) {
  const select = one<HTMLSelectElement>(chat, "select")
  if (!select) return
  on(select, "change", () => {
    const reply = SAMPLE_REPLIES[select.selectedIndex]
    ;[".question", ".reply span", ".source span"].forEach((selector, i) => {
      const node = one(chat, selector)
      if (node) node.textContent = reply[i]
    })
  })
}

/* ------------------------------------------------- guides, help, contact */

function mountChecklist(list: HTMLElement, on: On) {
  const checks = all<HTMLInputElement>(list, "input")
  const label = one(list, "[role=status]")
  const bar = one<HTMLProgressElement>(list, "progress")
  const reset = one(list, "button")
  const key = `pet10x-guide-${list.dataset.guide}`

  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "null")
    if (Array.isArray(saved)) checks.forEach((check, i) => (check.checked = saved[i] === true))
  } catch {
    // Private browsing or an unreadable value: start with an empty list.
  }
  const update = () => {
    const done = checks.filter((check) => check.checked).length
    if (bar) bar.value = done
    if (label) label.textContent = `${done} of ${checks.length} complete`
    try {
      localStorage.setItem(key, JSON.stringify(checks.map((check) => check.checked)))
    } catch {
      const note = one(list, "p")
      if (note) note.textContent = "Checks will reset when you leave this page."
    }
  }
  update()
  on(list, "change", update)
  if (reset) {
    on(reset, "click", () => {
      checks.forEach((check) => (check.checked = false))
      update()
    })
  }
}

function mountHelp(on: On) {
  const search = one<HTMLInputElement>(document, "#help-search")
  if (!search) return
  const tabs = all(document, "[data-filter]")
  const groups = all(document, "[data-topic]")
  const result = one(document, "#help-result")

  const display = (filter: string) => {
    const text = search.value.trim().toLowerCase()
    let count = 0
    tabs.forEach((tab) => tab.setAttribute("aria-pressed", String(tab.dataset.filter === filter)))
    groups.forEach((group) => {
      const topics = all(group, "details")
      topics.forEach((topic) => {
        const otherTopic = filter !== "All topics" && group.dataset.topic !== filter
        topic.hidden = otherTopic || !topic.textContent?.toLowerCase().includes(text)
        if (!topic.hidden) count++
      })
      group.hidden = topics.every((topic) => topic.hidden)
    })
    if (!result) return
    if (!text) result.textContent = ""
    else if (count) result.textContent = `${count} matching topic${count === 1 ? "" : "s"}`
    else result.textContent = "No matching topics. Try “building”, “account” or “records”."
  }
  on(search, "input", () => display("All topics"))
  tabs.forEach((tab) =>
    on(tab, "click", () => {
      search.value = ""
      display(tab.dataset.filter ?? "All topics")
    }),
  )
}

const CONTACT_COPY: Record<string, [lead: string, accent: string, body: string]> = {
  demo: [
    "Let’s talk about ",
    "your building.",
    "Tell us how you manage pets today. We’ll use your priorities to shape the walkthrough.",
  ],
  pricing: [
    "Find a plan for ",
    "your building.",
    "Tell us about your property and the workflows your team needs so Pet10x can prepare a building-specific quote.",
  ],
  support: [
    "How can we ",
    "help you?",
    "Tell the Pet10x support team which part of the app you’re using and what you need help with.",
  ],
}

function mountContact(on: On) {
  const form = one<HTMLFormElement>(document, "#contact-form")
  if (!form) return
  const topic = form.elements.namedItem("topic") as HTMLSelectElement
  const building = form.elements.namedItem("building") as HTMLInputElement
  const status = one(document, "#contact-status")
  const wanted = new URLSearchParams(location.search).get("topic")
  if (wanted && wanted in CONTACT_COPY) topic.value = wanted

  const sync = () => {
    const support = topic.value === "support"
    const [lead, accent, body] = CONTACT_COPY[topic.value]
    const em = document.createElement("em")
    em.textContent = accent
    one(document, ".contactgrid h1")?.replaceChildren(lead, em)
    const intro = one(document, ".contactgrid .lead")
    if (intro) intro.textContent = body
    building.required = !support
    const focus = one<HTMLFieldSetElement>(form, "fieldset")
    if (focus) focus.hidden = focus.disabled = support
    ;[".contact-scene", "#building-label"].forEach((selector) => {
      const node = one(document, selector)
      if (node) node.hidden = support
    })
  }
  sync()
  on(topic, "change", sync)

  const message = () => {
    const data = new FormData(form)
    const parts = [`Name: ${data.get("name")}`]
    if (topic.value !== "support") parts.push(`Building or company: ${data.get("building")}`)
    if (data.has("focus")) parts.push(`Topics: ${data.getAll("focus").join(", ")}`)
    parts.push("", String(data.get("message")))
    return { subject: `Pet10x · ${topic.selectedOptions[0].text}`, body: parts.join("\n") }
  }
  on(form, "submit", (event) => {
    event.preventDefault()
    const { subject, body } = message()
    location.href = `mailto:${SUPPORT}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    if (status) status.textContent = `If your email app didn’t open, copy the enquiry and email ${SUPPORT}.`
  })
  const copy = one(document, "#copy-enquiry")
  if (copy) {
    on(copy, "click", async () => {
      if (!form.reportValidity() || !status) return
      const { subject, body } = message()
      const full = `To: ${SUPPORT}\nSubject: ${subject}\n\n${body}`
      try {
        await navigator.clipboard.writeText(full)
        status.textContent = "Enquiry copied."
      } catch {
        status.textContent = full
      }
    })
  }
}
