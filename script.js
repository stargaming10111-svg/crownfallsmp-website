var ADMIN_PASSWORD = "crownfall123";
var STORAGE_KEY = "crownfall_smp_3files_v1";

var defaultData = {
  home: [
    {
      id: "home-1",
      title: "Season 1 Grand Opening",
      meta: "Featured",
      body: "Claim your land, form a town, and prepare for the first Crownfall Keep siege this weekend!"
    }
  ],
  rules: [
    {
      id: "rule-1",
      title: "Respect All Players",
      meta: "",
      body: "No harassment, hate speech, or toxic behavior in global chat or Discord."
    },
    {
      id: "rule-2",
      title: "No Cheating or Exploits",
      meta: "",
      body: "X-ray texture packs, hacked clients, auto-clickers, and dupe glitches will result in a permanent ban."
    },
    {
      id: "rule-3",
      title: "Follow PvP & Raiding Boundaries",
      meta: "",
      body: "Respect claimed safe-zones and only raid within official server war rules."
    }
  ],
  events: [
    {
      id: "event-1",
      title: "King of the Hill Tournament",
      meta: "Saturday • 7:00 PM EST",
      body: "Battle for control of the central citadel to win custom crown cosmetics and diamond crates."
    }
  ],
  updates: [
    {
      id: "update-1",
      title: "Patch v1.1 — Custom Enchants & Economy Balance",
      meta: "Posted Today",
      body: "Added 12 new boss drops, improved spawn shop prices, and optimized server tick performance."
    }
  ]
};

var siteData = loadData();

function loadData() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {}
  return JSON.parse(JSON.stringify(defaultData));
}

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(siteData));
  } catch (e) {}
}

function escapeHtml(text) {
  var div = document.createElement("div");
  div.textContent = text || "";
  return div.innerHTML;
}

function renderCards(category, containerId) {
  var container = document.getElementById(containerId);
  if (!container) return;

  var items = siteData[category] || [];
  if (items.length === 0) {
    container.innerHTML = '<p class="empty-state">No posts here yet.</p>';
    return;
  }

  var html = "";
  for (var i = 0; i < items.length; i++) {
    var item = items[i];
    html +=
      '<article class="card" style="animation-delay:' + (i * 0.05) + 's">' +
      (item.meta ? '<span class="card-meta">' + escapeHtml(item.meta) + "</span>" : "") +
      "<h3>" + escapeHtml(item.title) + "</h3>" +
      "<p>" + escapeHtml(item.body) + "</p>" +
      "</article>";
  }
  container.innerHTML = html;
}

function renderRules() {
  var list = document.getElementById("rules-list");
  if (!list) return;

  var rules = siteData.rules || [];
  if (rules.length === 0) {
    list.innerHTML = '<p class="empty-state">No rules listed yet.</p>';
    return;
  }

  var html = "";
  for (var i = 0; i < rules.length; i++) {
    var rule = rules[i];
    html +=
      '<li style="animation-delay:' + (i * 0.05) + 's">' +
      "<strong>" + escapeHtml(rule.title) + "</strong>" +
      "<span>" + escapeHtml(rule.body) + "</span>" +
      "</li>";
  }
  list.innerHTML = html;
}

function renderAdminList() {
  var container = document.getElementById("admin-items-list");
  if (!container) return;

  var categories = ["home", "rules", "events", "updates"];
  var html = "";
  for (var c = 0; c < categories.length; c++) {
    var cat = categories[c];
    var items = siteData[cat] || [];
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      html +=
        '<div class="admin-item-row">' +
        '<div><span class="admin-item-tag">' + cat + "</span><strong>" + escapeHtml(item.title) + "</strong></div>" +
        '<button type="button" class="btn-delete" onclick="window.deleteItem(\'' + cat + "','" + item.id + "')\">Delete</button>" +
        "</div>";
    }
  }
  container.innerHTML = html || '<p class="empty-state">No items to manage.</p>';
}

function renderAll() {
  renderCards("home", "home-list");
  renderRules();
  renderCards("events", "events-list");
  renderCards("updates", "updates-list");
  renderAdminList();
}

// Global button handlers
window.switchTab = function (tabName) {
  var tabs = ["home", "rules", "events", "updates", "admin"];
  for (var i = 0; i < tabs.length; i++) {
    var name = tabs[i];
    var btn = document.getElementById("btn-tab-" + name);
    var panel = document.getElementById("panel-" + name);
    if (btn) btn.classList.toggle("active", name === tabName);
    if (panel) panel.classList.toggle("active", name === tabName);
  }
};

window.copyServerIP = function () {
  var ipText = document.getElementById("server-ip").textContent;
  var btn = document.getElementById("copy-ip-btn");
  var temp = document.createElement("input");
  temp.value = ipText;
  document.body.appendChild(temp);
  temp.select();
  document.execCommand("copy");
  document.body.removeChild(temp);

  btn.textContent = "Copied!";
  setTimeout(function () {
    btn.textContent = "Copy IP";
  }, 1800);
};

window.unlockAdmin = function () {
  var input = document.getElementById("admin-password-input");
  var err = document.getElementById("login-error");
  if (input.value === ADMIN_PASSWORD) {
    err.style.display = "none";
    input.value = "";
    document.getElementById("admin-login-box").style.display = "none";
    document.getElementById("admin-dashboard").style.display = "block";
  } else {
    err.style.display = "block";
  }
};

window.lockAdmin = function () {
  document.getElementById("admin-dashboard").style.display = "none";
  document.getElementById("admin-login-box").style.display = "block";
};

window.toggleMetaField = function () {
  var cat = document.getElementById("item-category").value;
  document.getElementById("meta-field-group").style.display = cat === "rules" ? "none" : "block";
};

window.publishItem = function () {
  var cat = document.getElementById("item-category").value;
  var titleEl = document.getElementById("item-title");
  var metaEl = document.getElementById("item-meta");
  var bodyEl = document.getElementById("item-body");

  var title = titleEl.value.trim();
  var meta = metaEl.value.trim();
  var body = bodyEl.value.trim();

  if (!title || !body) {
    alert("Please fill in both the Title and Description.");
    return;
  }

  var newItem = {
    id: cat + "-" + Date.now(),
    title: title,
    meta: cat === "rules" ? "" : meta,
    body: body
  };

  if (cat === "rules") {
    siteData.rules.push(newItem);
  } else {
    siteData[cat].unshift(newItem);
  }

  saveData();
  renderAll();

  titleEl.value = "";
  metaEl.value = "";
  bodyEl.value = "";

  var feedback = document.getElementById("publish-feedback");
  feedback.style.display = "inline";
  setTimeout(function () {
    feedback.style.display = "none";
  }, 2000);
};

window.deleteItem = function (category, id) {
  siteData[category] = siteData[category].filter(function (item) {
    return item.id !== id;
  });
  saveData();
  renderAll();
};

window.resetDefaults = function () {
  if (confirm("Reset all Home, Rules, Events, and Updates back to defaults?")) {
    siteData = JSON.parse(JSON.stringify(defaultData));
    saveData();
    renderAll();
  }
};

// Render initial content on load
renderAll();