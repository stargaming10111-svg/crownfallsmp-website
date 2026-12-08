var ADMIN_PASSWORD = "crownfall123";
var STORAGE_KEY = "crownfall_smp_3files_v2";

var defaultData = {
  home: [
    {
      id: "home-1",
      title: "Season 1 Grand Opening",
      meta: "Featured",
      photo: "",
      body: "Claim your land, form a town, and prepare for the first Crownfall Keep siege this weekend!"
    }
  ],
  rules: [
    {
      id: "rule-1",
      title: "Respect All Players",
      meta: "",
      photo: "",
      body: "No harassment, hate speech, or toxic behavior in global chat or Discord."
    },
    {
      id: "rule-2",
      title: "No Cheating or Exploits",
      meta: "",
      photo: "",
      body: "X-ray texture packs, hacked clients, auto-clickers, and dupe glitches will result in a permanent ban."
    },
    {
      id: "rule-3",
      title: "Follow PvP & Raiding Boundaries",
      meta: "",
      photo: "",
      body: "Respect claimed safe-zones and only raid within official server war rules."
    }
  ],
  events: [
    {
      id: "event-1",
      title: "King of the Hill Tournament",
      meta: "Saturday • 7:00 PM EST",
      photo: "",
      body: "Battle for control of the central citadel to win custom crown cosmetics and diamond crates."
    }
  ],
  updates: [
    {
      id: "update-1",
      title: "Patch v1.1 — Custom Enchants & Economy Balance",
      meta: "Posted Today",
      photo: "",
      body: "Added 12 new boss drops, improved spawn shop prices, and optimized server tick performance."
    }
  ]
};

var siteData = loadData();
var editingItemId = null;
var newItemPhotoData = "";
var editItemPhotoData = "";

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
  } catch (e) {
    alert("Could not save changes—your browser storage may be full (try using a photo URL instead of a large file).");
  }
}

function escapeHtml(text) {
  var div = document.createElement("div");
  div.textContent = text || "";
  return div.innerHTML;
}

function escapeAttr(text) {
  return escapeHtml(text).replace(/"/g, "&quot;");
}

function isSafePhotoUrl(url) {
  if (!url) return false;
  var trimmed = url.trim();
  return (
    trimmed.indexOf("https://") === 0 ||
    trimmed.indexOf("http://") === 0 ||
    trimmed.indexOf("data:image/") === 0
  );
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
    var photoHtml = isSafePhotoUrl(item.photo)
      ? '<img src="' + escapeAttr(item.photo) + '" alt="' + escapeAttr(item.title) + '" class="card-photo" />'
      : "";

    html +=
      '<article class="card" style="animation-delay:' + (i * 0.05) + 's">' +
      photoHtml +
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
      var isEditing = editingItemId === item.id;
      var safeId = escapeAttr(item.id);

      html += '<div class="admin-item-card">';
      html += '<div class="admin-item-row">';
      html +=
        '<div class="admin-item-title-wrap">' +
        '<span class="admin-item-tag">' + cat + "</span>" +
        "<strong>" + escapeHtml(item.title) + "</strong>" +
        (isSafePhotoUrl(item.photo) ? '<span class="card-meta" style="margin:0 0 0 0.4rem;">[Photo]</span>' : "") +
        "</div>";
      html += '<div class="admin-row-btns">';
      html +=
        '<button type="button" class="btn-edit" onclick="window.startEditItem(\'' +
        cat +
        "','" +
        safeId +
        "')\">Edit</button>";
      html +=
        '<button type="button" class="btn-delete" onclick="window.deleteItem(\'' +
        cat +
        "','" +
        safeId +
        "')\">Delete</button>";
      html += "</div>";
      html += "</div>";

      if (isEditing) {
        var currentPhoto = editItemPhotoData;
        var currentUrlInput = currentPhoto.indexOf("data:image/") === 0 ? "" : currentPhoto;

        html += '<div class="edit-box">';
        html += "<label>Title / Rule Heading</label>";
        html +=
          '<input type="text" id="edit-title-' +
          safeId +
          '" value="' +
          escapeAttr(item.title) +
          '" />';

        if (cat !== "rules") {
          html += "<label>Date / Version Tag</label>";
          html +=
            '<input type="text" id="edit-meta-' +
            safeId +
            '" value="' +
            escapeAttr(item.meta) +
            '" />';

          html += "<label>Photo URL (optional)</label>";
          html +=
            '<input type="text" id="edit-photo-url-' +
            safeId +
            '" value="' +
            escapeAttr(currentUrlInput) +
            '" placeholder="https://example.com/screenshot.png" oninput="window.updateEditPhotoUrl(\'' +
            safeId +
            '\')" />';

          html += "<label>Or Upload Photo File (optional)</label>";
          html +=
            '<input type="file" id="edit-photo-file-' +
            safeId +
            '" accept="image/*" onchange="window.handleEditPhotoFile(\'' +
            safeId +
            "', this)\" />";

          if (isSafePhotoUrl(currentPhoto)) {
            html += '<div class="photo-preview-wrap">';
            html += '<img src="' + escapeAttr(currentPhoto) + '" alt="Edit preview" class="photo-preview-img" />';
            html +=
              '<button type="button" class="btn-secondary btn-sm" onclick="window.clearEditPhoto(\'' +
              cat +
              "','" +
              safeId +
              "')\">Remove Photo</button>";
            html += "</div>";
          }
        }

        html += "<label>Description / Details</label>";
        html +=
          '<textarea id="edit-body-' +
          safeId +
          '" rows="3">' +
          escapeHtml(item.body) +
          "</textarea>";

        html += '<div class="edit-actions">';
        html +=
          '<button type="button" class="btn-primary" onclick="window.saveEditedItem(\'' +
          cat +
          "','" +
          safeId +
          "')\">Save Changes</button>";
        html +=
          '<button type="button" class="btn-secondary" onclick="window.cancelEditItem()">Cancel</button>';
        html += "</div>";
        html += "</div>";
      }

      html += "</div>";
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
  editingItemId = null;
  editItemPhotoData = "";
  document.getElementById("admin-dashboard").style.display = "none";
  document.getElementById("admin-login-box").style.display = "block";
};

window.toggleCategoryFields = function () {
  var cat = document.getElementById("item-category").value;
  var isRule = cat === "rules";
  document.getElementById("meta-field-group").style.display = isRule ? "none" : "block";
  document.getElementById("photo-field-group").style.display = isRule ? "none" : "grid";
  if (isRule) {
    window.clearNewPhoto();
  }
};

function syncNewPhotoPreview() {
  var wrap = document.getElementById("new-photo-preview-wrap");
  var img = document.getElementById("new-photo-preview");
  if (isSafePhotoUrl(newItemPhotoData)) {
    img.src = newItemPhotoData;
    wrap.style.display = "flex";
  } else {
    img.src = "";
    wrap.style.display = "none";
  }
}

window.updateNewPhotoPreview = function () {
  var urlInput = document.getElementById("item-photo-url");
  var fileInput = document.getElementById("item-photo-file");
  if (fileInput) fileInput.value = "";
  newItemPhotoData = urlInput ? urlInput.value.trim() : "";
  syncNewPhotoPreview();
};

window.handleNewPhotoFile = function (input) {
  if (!input.files || !input.files[0]) return;
  var reader = new FileReader();
  reader.onload = function (e) {
    newItemPhotoData = e.target.result || "";
    var urlInput = document.getElementById("item-photo-url");
    if (urlInput) urlInput.value = "";
    syncNewPhotoPreview();
  };
  reader.readAsDataURL(input.files[0]);
};

window.clearNewPhoto = function () {
  newItemPhotoData = "";
  var urlInput = document.getElementById("item-photo-url");
  var fileInput = document.getElementById("item-photo-file");
  if (urlInput) urlInput.value = "";
  if (fileInput) fileInput.value = "";
  syncNewPhotoPreview();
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
    photo: cat === "rules" ? "" : newItemPhotoData,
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
  window.clearNewPhoto();

  var feedback = document.getElementById("publish-feedback");
  feedback.style.display = "inline";
  setTimeout(function () {
    feedback.style.display = "none";
  }, 2000);
};

function findItem(category, id) {
  var list = siteData[category] || [];
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === id) return list[i];
  }
  return null;
}

window.startEditItem = function (category, id) {
  var item = findItem(category, id);
  editingItemId = id;
  editItemPhotoData = item ? (item.photo || "") : "";
  renderAdminList();
};

window.cancelEditItem = function () {
  editingItemId = null;
  editItemPhotoData = "";
  renderAdminList();
};

window.updateEditPhotoUrl = function (id) {
  var urlInput = document.getElementById("edit-photo-url-" + id);
  var fileInput = document.getElementById("edit-photo-file-" + id);
  if (fileInput) fileInput.value = "";
  editItemPhotoData = urlInput ? urlInput.value.trim() : "";
};

window.handleEditPhotoFile = function (id, input) {
  if (!input.files || !input.files[0]) return;
  var reader = new FileReader();
  reader.onload = function (e) {
    editItemPhotoData = e.target.result || "";
    renderAdminList();
  };
  reader.readAsDataURL(input.files[0]);
};

window.clearEditPhoto = function (category, id) {
  editItemPhotoData = "";
  renderAdminList();
};

window.saveEditedItem = function (category, id) {
  var titleInput = document.getElementById("edit-title-" + id);
  var bodyInput = document.getElementById("edit-body-" + id);
  var metaInput = document.getElementById("edit-meta-" + id);

  if (!titleInput || !bodyInput) return;

  var newTitle = titleInput.value.trim();
  var newBody = bodyInput.value.trim();
  var newMeta = metaInput ? metaInput.value.trim() : "";

  if (!newTitle || !newBody) {
    alert("Title and Description cannot be empty.");
    return;
  }

  var list = siteData[category] || [];
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === id) {
      list[i].title = newTitle;
      list[i].body = newBody;
      list[i].meta = category === "rules" ? "" : newMeta;
      list[i].photo = category === "rules" ? "" : editItemPhotoData;
      break;
    }
  }

  editingItemId = null;
  editItemPhotoData = "";
  saveData();
  renderAll();
};

window.deleteItem = function (category, id) {
  if (editingItemId === id) {
    editingItemId = null;
    editItemPhotoData = "";
  }
  siteData[category] = siteData[category].filter(function (item) {
    return item.id !== id;
  });
  saveData();
  renderAll();
};

window.resetDefaults = function () {
  if (confirm("Reset all Home, Rules, Events, and Updates back to defaults?")) {
    editingItemId = null;
    editItemPhotoData = "";
    siteData = JSON.parse(JSON.stringify(defaultData));
    saveData();
    renderAll();
  }
};

// Render initial content on load
renderAll();