async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Could not load");
  }
  return response.json();
}

const LIST_FILES = {
  projects: "data/projects.json",
  recommendations: "data/recommendations.json"
};

const PROJECT_LIST_KEYS = ["slug", "title", "description", "image", "tag"];

function setStatus(container, message) {
  container.replaceChildren();
  const item = document.createElement("li");
  item.textContent = message;
  container.appendChild(item);
}

function asProjectItem(project) {
  const item = {};
  PROJECT_LIST_KEYS.forEach((key) => {
    if (key in project) {
      item[key] = project[key];
    }
  });
  return item;
}

function findBySlug(items, slug) {
  return items.find((item) => item.slug === slug);
}

function renderThoughtList(container, thoughts) {
  container.replaceChildren();
  thoughts.forEach((thought) => {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = `thought.html?slug=${encodeURIComponent(thought.slug)}`;
    link.textContent = thought.title;
    item.appendChild(link);
    container.appendChild(item);
  });
}

async function fillThoughtList(container) {
  const featured = container.dataset.thoughts === "featured";

  try {
    let thoughts = await getJson("data/thoughts.json");
    if (featured) {
      thoughts = thoughts.filter((thought) => thought.featured);
    }
    if (thoughts.length === 0) {
      setStatus(container, "No thoughts yet.");
      return;
    }
    renderThoughtList(container, thoughts);
  } catch {
    setStatus(container, "Could not load thoughts.");
  }
}

async function fillThoughtPage() {
  const titleEl = document.querySelector("[data-thought-title]");
  const metaEl = document.querySelector("[data-thought-meta]");
  const bodyEl = document.querySelector("[data-thought-body]");
  if (!titleEl || !metaEl || !bodyEl) {
    return;
  }

  const slug = new URLSearchParams(window.location.search).get("slug");
  if (!slug) {
    titleEl.textContent = "Thought not found";
    metaEl.textContent = "";
    bodyEl.replaceChildren();
    const missing = document.createElement("p");
    missing.textContent = "That thought has no slug.";
    bodyEl.appendChild(missing);
    return;
  }

  try {
    const thoughts = await getJson("data/thoughts.json");
    const thought = findBySlug(thoughts, slug);
    if (!thought) {
      throw new Error("Thought not found");
    }
    document.title = thought.title;
    titleEl.textContent = thought.title;
    metaEl.textContent = `${thought.date} · ${thought.author}`;
    bodyEl.replaceChildren();
    thought.body.forEach((paragraph) => {
      const p = document.createElement("p");
      p.textContent = paragraph;
      bodyEl.appendChild(p);
    });
  } catch {
    document.title = "Thought not found";
    titleEl.textContent = "Thought not found";
    metaEl.textContent = "";
    bodyEl.replaceChildren();
    const missing = document.createElement("p");
    missing.textContent = "Could not load this thought.";
    bodyEl.appendChild(missing);
  }
}

function renderRecList(container, recs) {
  container.replaceChildren();
  recs.forEach((rec) => {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = rec.slug
      ? `project.html?slug=${encodeURIComponent(rec.slug)}`
      : (rec.url || "#");
    link.className = "rec-link";

    const copy = document.createElement("div");
    const heading = document.createElement("div");
    heading.className = "rec-heading";
    const title = document.createElement("p");
    title.className = "rec-title";
    title.textContent = rec.title;
    const tag = document.createElement("p");
    tag.className = "rec-tag";
    tag.textContent = rec.tag || "";
    heading.append(title, tag);
    const description = document.createElement("p");
    description.className = "rec-description";
    description.textContent = rec.description;
    copy.append(heading, description);
    link.append(copy);

    if (rec.image) {
      const image = document.createElement("img");
      image.src = rec.image;
      image.alt = rec.title;
      link.append(image);
    }
    item.appendChild(link);
    container.appendChild(item);
  });
}

async function fillRecList(container) {
  const name = container.dataset.list || "recommendations";
  const url = LIST_FILES[name] || LIST_FILES.recommendations;

  try {
    let recs = await getJson(url);
    if (name === "projects") {
      recs = recs.map(asProjectItem);
    }
    if (recs.length === 0) {
      setStatus(container, "Nothing here yet.");
      return;
    }
    renderRecList(container, recs);
  } catch {
    setStatus(container, "Could not load this list.");
  }
}

async function fillProjectPage() {
  const titleEl = document.querySelector("[data-project-title]");
  const metaEl = document.querySelector("[data-project-meta]");
  const bodyEl = document.querySelector("[data-project-body]");
  if (!titleEl || !metaEl || !bodyEl) {
    return;
  }

  const slug = new URLSearchParams(window.location.search).get("slug");
  if (!slug) {
    titleEl.textContent = "Project not found";
    metaEl.textContent = "";
    bodyEl.replaceChildren();
    const missing = document.createElement("p");
    missing.textContent = "That project has no slug.";
    bodyEl.appendChild(missing);
    return;
  }

  try {
    const projects = await getJson("data/projects.json");
    const project = findBySlug(projects, slug);
    if (!project) {
      throw new Error("Project not found");
    }
    document.title = project.title;
    titleEl.textContent = project.title;
    metaEl.textContent = [project.date, project.tag].filter(Boolean).join(" · ");
    bodyEl.replaceChildren();
    if (project.quote) {
      const quote = document.createElement("blockquote");
      quote.className = "project-quote";
      const text = document.createElement("p");
      text.textContent = project.quote;
      quote.appendChild(text);
      if (project.attribution) {
        const credit = document.createElement("footer");
        credit.textContent = `— ${project.attribution}`;
        quote.appendChild(credit);
      }
      bodyEl.appendChild(quote);
    }
    project.body.forEach((paragraph) => {
      if (paragraph === "---") {
        bodyEl.appendChild(document.createElement("hr"));
        return;
      }
      const p = document.createElement("p");
      p.textContent = paragraph;
      bodyEl.appendChild(p);
    });
    if (project.link) {
      const p = document.createElement("p");
      const link = document.createElement("a");
      link.href = project.link;
      link.textContent = project.linkLabel || "Check it out";
      p.appendChild(link);
      bodyEl.appendChild(p);
    }
  } catch {
    document.title = "Project not found";
    titleEl.textContent = "Project not found";
    metaEl.textContent = "";
    bodyEl.replaceChildren();
    const missing = document.createElement("p");
    missing.textContent = "Could not load this project.";
    bodyEl.appendChild(missing);
  }
}

document.querySelectorAll("[data-thoughts]").forEach(fillThoughtList);
document.querySelectorAll("[data-list]").forEach(fillRecList);
fillThoughtPage();
fillProjectPage();
