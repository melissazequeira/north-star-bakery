const products = ["Sandwich loaf", "Country loaf", "Butter croissant",
                  "Cinnamon morning bun", "Celebration cake"];
const storageKey = "northStar.pickup";
const byId = id => document.getElementById(id);

function loadItems() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(stored)) {
      return products.filter(item => stored.includes(item));
    }
  } catch {
    // Customers can still use the list when browser storage is blocked.
  }
  return [];
}

let selectedItems = loadItems();

function showList(restored) {
  for (const button of byId("choices").children) {
    button.setAttribute("aria-pressed", selectedItems.includes(button.textContent));
  }
  const label = restored ? "Restored from this device" : "Selected for pickup";
  byId("list-status").textContent = selectedItems.length
    ? label + " (" + selectedItems.length + ") — " + selectedItems.join(", ")
    : "Your pickup list is empty.";
  byId("continue").hidden = !selectedItems.length || !!byId("storage-warning").textContent;
}

function toggleItem(item) {
  if (selectedItems.includes(item)) {
    selectedItems = selectedItems.filter(name => name !== item);
  } else {
    selectedItems.push(item);
  }
  try {
    localStorage.setItem(storageKey, JSON.stringify(selectedItems));
    byId("storage-warning").textContent = "";
  } catch {
    byId("storage-warning").textContent = "Saving is unavailable. Copy your choices before leaving this page.";
  }
  showList(false);
}

function setupList() {
  for (const item of products) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item;
    button.addEventListener("click", () => toggleItem(item));
    byId("choices").append(button);
  }
  byId("planner").hidden = false;
  showList(true);
}

function showSavedItems() {
  byId("saved").hidden = !selectedItems.length;
  byId("saved-items").textContent = selectedItems.join(", ");
}

function copyItems() {
  const details = byId("details");
  const existing = details.value.split("\n").map(line => line.trim());
  const additions = selectedItems.filter(item => !existing.includes(item));
  if (additions.length) {
    details.value = [details.value, ...additions].filter(Boolean).join("\n");
  }
  byId("kind").value = "preorder";
  byId("kind").dispatchEvent(new Event("input", { bubbles: true }));
  details.dispatchEvent(new Event("input", { bubbles: true }));
  byId("copy").disabled = true;
  byId("copy").textContent = "Items added";
  details.focus();
}

function pickupError() {
  const date = byId("pickup").value;
  if (!date) return byId("kind").value === "preorder" ? "Choose a pickup date." : "";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const pickup = new Date(date + "T00:00:00");
  if (pickup < today) return "Choose today or a future date.";
  if (pickup.getDay() < 2) return "Choose a day from Tuesday through Saturday.";
  return "";
}

const checks = {
  name: () => byId("name").value.trim() ? "" : "Enter your name.",
  email: () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(byId("email").value)
    && byId("email").validity.valid ? "" : "Enter a complete email, such as name@example.com.",
  kind: () => byId("kind").value ? "" : "Select a request type.",
  pickup: pickupError,
  details: () => byId("details").value.trim() ? "" : "List your items and quantities or write a question."
};

function validate(id) {
  const message = checks[id]();
  byId(id + "-error").textContent = message;
  byId(id).setAttribute("aria-invalid", Boolean(message));
  return !message;
}

function setupForm() {
  showSavedItems();
  byId("copy").addEventListener("click", copyItems);
  const form = document.querySelector("form");
  const fields = Object.keys(checks);
  for (const id of fields) {
    const error = document.createElement("div");
    error.id = id + "-error";
    error.className = "error";
    error.setAttribute("aria-live", "polite");
    byId(id).after(error);
    byId(id).setAttribute("aria-describedby", error.id);
  }
  form.noValidate = true;
  let reviewed = false;
  form.addEventListener("input", event => {
    byId("result").textContent = "";
    const id = event.target.id;
    if (reviewed && fields.includes(id)) validate(id);
    if (reviewed && id === "kind") validate("pickup");
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    reviewed = true;
    const errors = fields.filter(id => !validate(id));
    if (errors.length) {
      byId(errors[0]).focus();
      return;
    }
    byId("result").textContent = "Your request passed the form checks. This preview does not send orders.";
  });
}

if (byId("planner")) setupList();
if (byId("saved")) setupForm();

function refreshList() {
  const previous = selectedItems.join();
  selectedItems = loadItems();
  if (byId("copy") && previous !== selectedItems.join()) {
    byId("copy").disabled = false;
    byId("copy").textContent = "Add items to my request";
  }
  if (byId("planner")) showList(true);
  if (byId("saved")) showSavedItems();
}
window.addEventListener("pageshow", event => {
  if (event.persisted) refreshList();
});
window.addEventListener("storage", refreshList);
