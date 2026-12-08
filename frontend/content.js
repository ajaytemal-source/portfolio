async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Could not load thoughts");
  }
  return response.json();
}

function setStatus(container, message) {
  container.replaceChildren();
  const item = document.createElement("li");
  item.textContent = message;
  container.appendChild(item);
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
  const url = featured ? "/api/thoughts?featured=true" : "/api/thoughts";

  try {
    const thoughts = await getJson(url);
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
    const thought = await getJson(`/api/thoughts/${encodeURIComponent(slug)}`);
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

document.querySelectorAll("[data-thoughts]").forEach(fillThoughtList);
fillThoughtPage();
