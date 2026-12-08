(function () {
  var STORAGE_KEY = "crownfall_smp_3files_v6";
  var SESSION_KEY = "crownfall_smp_session_v6";
  var memoryStore = {};

  var defaultData = {
    serverIp: "play.crownfallsmp.net",
    registrationOpen: true,
    pendingRequests: [],
    users: [
      {
        id: "user-admin-1",
        username: "admin",
        password: "crownfall123",
        isAdmin: true,
        plays: true,
        createdAt: "Default Owner"
      }
    ],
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

  function cloneDefaults() {
    return JSON.parse(JSON.stringify(defaultData));
  }

  function storageGet(key) {
    try {
      if (window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch (e) {}
    return Object.prototype.hasOwnProperty.call(memoryStore, key) ? memoryStore[key] : null;
  }

  function storageSet(key, value) {
    memoryStore[key] = value;
    try {
      if (window.localStorage) {
        window.localStorage.setItem(key, value);
        return true;
      }
    } catch (e) {}
    return false;
  }

  function storageRemove(key) {
    delete memoryStore[key];
    try {
      if (window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch (e) {}
  }

  function loadData() {
    try {
      var raw = storageGet(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          parsed.serverIp = typeof parsed.serverIp === "string" && parsed.serverIp.trim()
            ? parsed.serverIp.trim()
            : defaultData.serverIp;
          parsed.registrationOpen = typeof parsed.registrationOpen === "boolean" ? parsed.registrationOpen : true;
          parsed.pendingRequests = Array.isArray(parsed.pendingRequests) ? parsed.pendingRequests : [];
          if (!Array.isArray(parsed.users) || parsed.users.length === 0) {
            parsed.users = cloneDefaults().users;
          }
          for (var i = 0; i < parsed.users.length; i++) {
            if (typeof parsed.users[i].plays !== "boolean") {
              parsed.users[i].plays = true;
            }
          }
          parsed.home = Array.isArray(parsed.home) ? parsed.home : [];
          parsed.rules = Array.isArray(parsed.rules) ? parsed.rules : [];
          parsed.events = Array.isArray(parsed.events) ? parsed.events : [];
          parsed.updates = Array.isArray(parsed.updates) ? parsed.updates : [];
          return parsed;
        }
      }
    } catch (e) {}
    return cloneDefaults();
  }

  var siteData = loadData();
  var currentUserId = storageGet(SESSION_KEY) || null;
  var editingItemId = null;
  var newItemPhotoData = "";
  var editItemPhotoData = "";
  var activeTabName = "home";
  var activeAdminSubtab = "users";
  var activeAuthMode = "login";

  function saveData() {
    var ok = storageSet(STORAGE_KEY, JSON.stringify(siteData));
    if (!ok) {
      setAuthMessage("Saved in session memory (browser storage is restricted or full).", "error");
    }
  }

  function getCurrentUser() {
    if (!currentUserId) return null;
    var users = siteData.users || [];
    for (var i = 0; i < users.length; i++) {
      if (users[i].id === currentUserId) return users[i];
    }
    return null;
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
    var trimmed = String(url).trim();
    return (
      trimmed.indexOf("https://") === 0 ||
      trimmed.indexOf("http://") === 0 ||
      trimmed.indexOf("data:image/") === 0
    );
  }

  function setAuthMessage(msg, type) {
    var el = document.getElementById("auth-message");
    if (!el) return;
    if (!msg) {
      el.style.display = "none";
      el.textContent = "";
      return;
    }
    el.textContent = msg;
    el.className = "auth-feedback " + (type === "error" ? "error-text" : "success-text");
    el.style.display = "block";
  }

  function syncServerIPDisplay() {
    var ipValue = (siteData.serverIp && siteData.serverIp.trim()) || defaultData.serverIp;
    var homeIpEl = document.getElementById("server-ip");
    var adminIpInput = document.getElementById("admin-server-ip-input");
    if (homeIpEl) homeIpEl.textContent = ipValue;
    if (adminIpInput && document.activeElement !== adminIpInput) {
      adminIpInput.value = ipValue;
    }
  }

  window.saveServerIP = function () {
    var actor = getCurrentUser();
    if (!actor || !actor.isAdmin) return;

    var input = document.getElementById("admin-server-ip-input");
    var nextIp = input ? input.value.trim() : "";
    if (!nextIp) {
      alert("Please enter a Server IP.");
      return;
    }

    siteData.serverIp = nextIp;
    saveData();
    syncServerIPDisplay();

    var feedback = document.getElementById("ip-save-feedback");
    if (feedback) {
      feedback.style.display = "inline";
      setTimeout(function () {
        feedback.style.display = "none";
      }, 2000);
    }
  };

  function syncRegistrationUI() {
    var isOpen = siteData.registrationOpen !== false;
    var regFields = document.getElementById("register-form-fields");
    var closedBox = document.getElementById("registration-closed-box");

    if (regFields) regFields.style.display = isOpen ? "grid" : "none";
    if (closedBox) closedBox.style.display = isOpen ? "none" : "block";

    var statusPill = document.getElementById("registration-status-pill");
    var toggleBtn = document.getElementById("btn-toggle-registration");

    if (statusPill) {
      statusPill.textContent = isOpen ? "OPEN" : "CLOSED";
      statusPill.className = "reg-status-pill " + (isOpen ? "open" : "closed");
    }
    if (toggleBtn) {
      toggleBtn.textContent = isOpen ? "Close Registration" : "Open Registration";
    }
  }

  window.switchAuthMode = function (mode) {
    activeAuthMode = mode === "register" ? "register" : "login";
    var isLogin = activeAuthMode === "login";
    var btnLogin = document.getElementById("btn-mode-login");
    var btnRegister = document.getElementById("btn-mode-register");
    var loginBox = document.getElementById("login-form-box");
    var registerBox = document.getElementById("register-form-box");

    if (btnLogin) btnLogin.classList.toggle("active", isLogin);
    if (btnRegister) btnRegister.classList.toggle("active", !isLogin);
    if (loginBox) loginBox.style.display = isLogin ? "grid" : "none";
    if (registerBox) registerBox.style.display = isLogin ? "none" : "block";
    setAuthMessage("", "");
    syncRegistrationUI();
  };

  window.loginUser = function () {
    var usernameInput = document.getElementById("login-username");
    var passwordInput = document.getElementById("login-password");
    var username = usernameInput ? usernameInput.value.trim() : "";
    var password = passwordInput ? passwordInput.value : "";

    if (!username || !password) {
      setAuthMessage("Please enter both username and password.", "error");
      return;
    }

    var users = siteData.users || [];
    var matched = null;
    for (var i = 0; i < users.length; i++) {
      if (users[i].username.toLowerCase() === username.toLowerCase() && users[i].password === password) {
        matched = users[i];
        break;
      }
    }

    if (!matched) {
      var pending = siteData.pendingRequests || [];
      for (var p = 0; p < pending.length; p++) {
        if (pending[p].username.toLowerCase() === username.toLowerCase()) {
          setAuthMessage("Your account request is still waiting for admin approval.", "error");
          return;
        }
      }
      setAuthMessage("Invalid username or password.", "error");
      return;
    }

    currentUserId = matched.id;
    storageSet(SESSION_KEY, currentUserId);
    if (usernameInput) usernameInput.value = "";
    if (passwordInput) passwordInput.value = "";
    setAuthMessage("", "");
    syncAuthView();
    renderAll();
  };

  window.registerUser = function () {
    if (siteData.registrationOpen === false) {
      setAuthMessage("Account registration is currently closed.", "error");
      return;
    }

    var usernameInput = document.getElementById("register-username");
    var passwordInput = document.getElementById("register-password");
    var username = usernameInput ? usernameInput.value.trim() : "";
    var password = passwordInput ? passwordInput.value : "";

    if (!username || !password) {
      setAuthMessage("Please enter a username and password.", "error");
      return;
    }
    if (username.length < 2) {
      setAuthMessage("Username must be at least 2 characters.", "error");
      return;
    }
    if (password.length < 4) {
      setAuthMessage("Password must be at least 4 characters.", "error");
      return;
    }

    var users = siteData.users || [];
    for (var i = 0; i < users.length; i++) {
      if (users[i].username.toLowerCase() === username.toLowerCase()) {
        setAuthMessage("That username is already taken.", "error");
        return;
      }
    }

    var pending = siteData.pendingRequests || [];
    for (var p = 0; p < pending.length; p++) {
      if (pending[p].username.toLowerCase() === username.toLowerCase()) {
        setAuthMessage("An account request with that username is already pending review.", "error");
        return;
      }
    }

    var requestItem = {
      id: "req-" + Date.now(),
      username: username,
      password: password,
      createdAt: new Date().toLocaleDateString()
    };

    pending.push(requestItem);
    siteData.pendingRequests = pending;
    saveData();

    if (usernameInput) usernameInput.value = "";
    if (passwordInput) passwordInput.value = "";
    renderAdminRequests();
    window.switchAuthMode("login");
    setAuthMessage("Account request submitted! An admin must approve it before you can log in.", "success");
  };

  window.logoutUser = function () {
    currentUserId = null;
    editingItemId = null;
    editItemPhotoData = "";
    storageRemove(SESSION_KEY);
    syncAuthView();
  };

  function syncAuthView() {
    var user = getCurrentUser();
    var gate = document.getElementById("auth-gate");
    var shell = document.getElementById("app-shell");

    if (!user) {
      if (gate) gate.style.display = "flex";
      if (shell) shell.style.display = "none";
      window.switchAuthMode(activeAuthMode);
      return;
    }

    if (gate) gate.style.display = "none";
    if (shell) shell.style.display = "block";

    var nameEl = document.getElementById("current-user-name");
    var badgeEl = document.getElementById("current-user-badge");
    if (nameEl) nameEl.textContent = user.username;
    if (badgeEl) {
      badgeEl.style.display = "inline-block";
      badgeEl.textContent = user.isAdmin ? "ADMIN" : "MEMBER";
      badgeEl.className = user.isAdmin ? "role-badge" : "role-badge member";
    }

    var noAccessBox = document.getElementById("admin-no-access");
    var dashboardBox = document.getElementById("admin-dashboard");
    var noAccessUserEl = document.getElementById("no-access-username");
    if (noAccessUserEl) noAccessUserEl.textContent = user.username;

    if (user.isAdmin) {
      if (noAccessBox) noAccessBox.style.display = "none";
      if (dashboardBox) dashboardBox.style.display = "block";
    } else {
      if (noAccessBox) noAccessBox.style.display = "block";
      if (dashboardBox) dashboardBox.style.display = "none";
    }

    window.switchTab(activeTabName);
    window.switchAdminSubtab(activeAdminSubtab);
    syncRegistrationUI();
    syncServerIPDisplay();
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

  function renderAdminUsers() {
    var container = document.getElementById("admin-users-list");
    var counterEl = document.getElementById("admin-user-counter");
    var users = siteData.users || [];

    if (counterEl) {
      counterEl.textContent = String(users.length);
    }

    if (!container) return;
    if (users.length === 0) {
      container.innerHTML = '<p class="empty-state">No registered accounts yet.</p>';
      return;
    }

    var html = "";
    for (var i = 0; i < users.length; i++) {
      var u = users[i];
      var safeUserId = escapeAttr(u.id);
      var isSelf = u.id === currentUserId;
      var canDelete = !isSelf && u.id !== "user-admin-1";
      var isPlaying = u.plays !== false;

      html += '<div class="admin-item-card">';
      html += '<div class="admin-item-row">';
      html += '<div class="admin-item-title-wrap">';
      html += "<strong>" + escapeHtml(u.username) + "</strong>";
      html +=
        '<span class="' +
        (u.isAdmin ? "role-badge" : "role-badge member") +
        '">' +
        (u.isAdmin ? "ADMIN ACCESS" : "MEMBER") +
        "</span>";
      html +=
        '<span class="plays-badge ' +
        (isPlaying ? "plays" : "no-play") +
        '">' +
        (isPlaying ? "Plays" : "Doesnt play") +
        "</span>";
      html += '<span class="user-meta-text">Joined: ' + escapeHtml(u.createdAt || "Member") + "</span>";
      html += "</div>";

      html += '<div class="admin-row-btns">';
      html +=
        '<button type="button" class="plays-switch-btn ' +
        (isPlaying ? "is-playing" : "") +
        '" role="switch" aria-checked="' +
        (isPlaying ? "true" : "false") +
        '" data-action="toggle-plays" data-user-id="' +
        safeUserId +
        '">' +
        '<span class="plays-switch-knob"></span>' +
        "<span>" +
        (isPlaying ? "Plays" : "Doesnt play") +
        "</span>" +
        "</button>";

      if (u.isAdmin) {
        html +=
          '<button type="button" class="btn-secondary btn-sm" ' +
          (isSelf ? 'disabled title="Cannot remove your own active admin access"' : '') +
          ' data-action="toggle-admin" data-user-id="' +
          safeUserId +
          '">Revoke Admin</button>';
      } else {
        html +=
          '<button type="button" class="btn-grant" data-action="toggle-admin" data-user-id="' +
          safeUserId +
          '">Make Admin</button>';
      }

      if (canDelete) {
        html +=
          '<button type="button" class="btn-delete" data-action="delete-user" data-user-id="' +
          safeUserId +
          '" data-username="' +
          escapeAttr(u.username) +
          '">Delete</button>';
      }
      html += "</div>";
      html += "</div>";
      html += "</div>";
    }

    container.innerHTML = html;
  }

  function renderAdminRequests() {
    var container = document.getElementById("admin-requests-list");
    var badgeEl = document.getElementById("pending-requests-count");
    var pending = siteData.pendingRequests || [];

    if (badgeEl) {
      badgeEl.textContent = String(pending.length);
    }

    if (!container) return;
    if (pending.length === 0) {
      container.innerHTML = '<p class="empty-state">No pending account requests to review.</p>';
      return;
    }

    var html = "";
    for (var i = 0; i < pending.length; i++) {
      var req = pending[i];
      var safeReqId = escapeAttr(req.id);

      html += '<div class="admin-item-card">';
      html += '<div class="admin-item-row">';
      html += '<div class="admin-item-title-wrap">';
      html += "<strong>" + escapeHtml(req.username) + "</strong>";
      html += '<span class="admin-item-tag">Pending Review</span>';
      html += '<span class="user-meta-text">Requested: ' + escapeHtml(req.createdAt || "Recently") + "</span>";
      html += "</div>";

      html += '<div class="admin-row-btns">';
      html +=
        '<button type="button" class="btn-grant" data-action="accept-request" data-request-id="' +
        safeReqId +
        '">Accept</button>';
      html +=
        '<button type="button" class="btn-delete" data-action="decline-request" data-request-id="' +
        safeReqId +
        '">Decline</button>';
      html += "</div>";
      html += "</div>";
      html += "</div>";
    }

    container.innerHTML = html;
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
        var safeCat = escapeAttr(cat);

        html += '<div class="admin-item-card">';
        html += '<div class="admin-item-row">';
        html +=
          '<div class="admin-item-title-wrap">' +
          '<span class="admin-item-tag">' + escapeHtml(cat) + "</span>" +
          "<strong>" + escapeHtml(item.title) + "</strong>" +
          (isSafePhotoUrl(item.photo) ? '<span class="card-meta" style="margin:0 0 0 0.4rem;">[Photo]</span>' : "") +
          "</div>";
        html += '<div class="admin-row-btns">';
        html +=
          '<button type="button" class="btn-edit" data-action="edit-item" data-category="' +
          safeCat +
          '" data-id="' +
          safeId +
          '">Edit</button>';
        html +=
          '<button type="button" class="btn-delete" data-action="delete-item" data-category="' +
          safeCat +
          '" data-id="' +
          safeId +
          '">Delete</button>';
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
              '" placeholder="https://example.com/screenshot.png" data-edit-url-id="' +
              safeId +
              '" />';

            html += "<label>Or Upload Photo File (optional)</label>";
            html +=
              '<input type="file" id="edit-photo-file-' +
              safeId +
              '" accept="image/*" data-edit-file-id="' +
              safeId +
              '" />';

            if (isSafePhotoUrl(currentPhoto)) {
              html += '<div class="photo-preview-wrap">';
              html += '<img src="' + escapeAttr(currentPhoto) + '" alt="Edit preview" class="photo-preview-img" />';
              html +=
                '<button type="button" class="btn-secondary btn-sm" data-action="clear-edit-photo" data-category="' +
                safeCat +
                '" data-id="' +
                safeId +
                '">Remove Photo</button>';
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
            '<button type="button" class="btn-primary" data-action="save-edit-item" data-category="' +
            safeCat +
            '" data-id="' +
            safeId +
            '">Save Changes</button>';
          html +=
            '<button type="button" class="btn-secondary" data-action="cancel-edit-item">Cancel</button>';
          html += "</div>";
          html += "</div>";
        }

        html += "</div>";
      }
    }

    container.innerHTML = html || '<p class="empty-state">No items to manage.</p>';
  }

  function renderAll() {
    syncServerIPDisplay();
    renderCards("home", "home-list");
    renderRules();
    renderCards("events", "events-list");
    renderCards("updates", "updates-list");
    renderAdminUsers();
    renderAdminRequests();
    renderAdminList();
    syncRegistrationUI();
  }

  window.toggleRegistration = function () {
    var actor = getCurrentUser();
    if (!actor || !actor.isAdmin) return;

    siteData.registrationOpen = siteData.registrationOpen === false ? true : false;
    saveData();
    syncRegistrationUI();
  };

  window.toggleUserPlays = function (userId) {
    var actor = getCurrentUser();
    if (!actor || !actor.isAdmin) return;

    var users = siteData.users || [];
    for (var i = 0; i < users.length; i++) {
      if (users[i].id === userId) {
        users[i].plays = users[i].plays === false ? true : false;
        break;
      }
    }

    saveData();
    renderAdminUsers();
  };

  window.acceptAccountRequest = function (requestId) {
    var actor = getCurrentUser();
    if (!actor || !actor.isAdmin) return;

    var pending = siteData.pendingRequests || [];
    var targetReq = null;
    var remaining = [];

    for (var i = 0; i < pending.length; i++) {
      if (pending[i].id === requestId && !targetReq) {
        targetReq = pending[i];
      } else {
        remaining.push(pending[i]);
      }
    }

    if (!targetReq) return;

    siteData.pendingRequests = remaining;
    siteData.users = siteData.users || [];

    var duplicate = false;
    for (var u = 0; u < siteData.users.length; u++) {
      if (siteData.users[u].username.toLowerCase() === targetReq.username.toLowerCase()) {
        duplicate = true;
        break;
      }
    }

    if (!duplicate) {
      siteData.users.push({
        id: "user-" + Date.now(),
        username: targetReq.username,
        password: targetReq.password,
        isAdmin: false,
        plays: true,
        createdAt: new Date().toLocaleDateString()
      });
    }

    saveData();
    renderAdminUsers();
    renderAdminRequests();
  };

  window.declineAccountRequest = function (requestId) {
    var actor = getCurrentUser();
    if (!actor || !actor.isAdmin) return;

    siteData.pendingRequests = (siteData.pendingRequests || []).filter(function (req) {
      return req.id !== requestId;
    });
    saveData();
    renderAdminRequests();
  };

  window.toggleUserAdmin = function (userId) {
    var actor = getCurrentUser();
    if (!actor || !actor.isAdmin) return;

    var users = siteData.users || [];
    for (var i = 0; i < users.length; i++) {
      if (users[i].id === userId) {
        if (users[i].isAdmin && users[i].id === currentUserId) {
          alert("You cannot revoke your own active admin access.");
          return;
        }
        users[i].isAdmin = !users[i].isAdmin;
        break;
      }
    }

    saveData();
    syncAuthView();
    renderAdminUsers();
  };

  window.deleteUserAccount = function (userId, username) {
    var actor = getCurrentUser();
    if (!actor || !actor.isAdmin) return;
    if (userId === currentUserId || userId === "user-admin-1") return;

    var label = username ? '"' + username + '"' : "this user account";
    if (!confirm("Permanently delete " + label + "?")) return;

    siteData.users = (siteData.users || []).filter(function (u) {
      return u.id !== userId;
    });
    saveData();
    renderAdminUsers();
  };

  window.switchTab = function (tabName) {
    activeTabName = tabName || "home";
    var tabs = ["home", "rules", "events", "updates", "admin"];
    for (var i = 0; i < tabs.length; i++) {
      var name = tabs[i];
      var btn = document.getElementById("btn-tab-" + name);
      var panel = document.getElementById("panel-" + name);
      if (btn) btn.classList.toggle("active", name === activeTabName);
      if (panel) panel.classList.toggle("active", name === activeTabName);
    }
  };

  window.switchAdminSubtab = function (subtabName) {
    var allowed = ["users", "requests", "add", "manage"];
    activeAdminSubtab = allowed.indexOf(subtabName) !== -1 ? subtabName : "users";

    for (var i = 0; i < allowed.length; i++) {
      var key = allowed[i];
      var btn = document.getElementById("btn-admin-" + key);
      var panel = document.getElementById("admin-subpanel-" + key);
      var isActive = key === activeAdminSubtab;
      if (btn) btn.classList.toggle("active", isActive);
      if (panel) {
        panel.classList.toggle("active", isActive);
        panel.style.display = isActive ? "block" : "none";
      }
    }
    if (activeAdminSubtab === "manage") {
      syncServerIPDisplay();
    }
  };

  window.copyServerIP = function () {
    var ipEl = document.getElementById("server-ip");
    var btn = document.getElementById("copy-ip-btn");
    var ipText = (siteData.serverIp && siteData.serverIp.trim()) || (ipEl ? ipEl.textContent : "play.crownfallsmp.net");

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(ipText).catch(function () {});
    }

    try {
      var temp = document.createElement("input");
      temp.value = ipText;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand("copy");
      document.body.removeChild(temp);
    } catch (e) {}

    if (btn) {
      btn.textContent = "Copied!";
      setTimeout(function () {
        btn.textContent = "Copy IP";
      }, 1800);
    }
  };

  window.toggleCategoryFields = function () {
    var catSelect = document.getElementById("item-category");
    var cat = catSelect ? catSelect.value : "home";
    var isRule = cat === "rules";
    var metaGroup = document.getElementById("meta-field-group");
    var photoGroup = document.getElementById("photo-field-group");
    if (metaGroup) metaGroup.style.display = isRule ? "none" : "block";
    if (photoGroup) photoGroup.style.display = isRule ? "none" : "grid";
    if (isRule) window.clearNewPhoto();
  };

  function syncNewPhotoPreview() {
    var wrap = document.getElementById("new-photo-preview-wrap");
    var img = document.getElementById("new-photo-preview");
    if (!wrap || !img) return;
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
    if (!input || !input.files || !input.files[0]) return;
    var reader = new FileReader();
    reader.onload = function (e) {
      newItemPhotoData = (e && e.target && e.target.result) || "";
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
    var user = getCurrentUser();
    if (!user || !user.isAdmin) return;

    var catEl = document.getElementById("item-category");
    var titleEl = document.getElementById("item-title");
    var metaEl = document.getElementById("item-meta");
    var bodyEl = document.getElementById("item-body");

    var cat = catEl ? catEl.value : "home";
    var title = titleEl ? titleEl.value.trim() : "";
    var meta = metaEl ? metaEl.value.trim() : "";
    var body = bodyEl ? bodyEl.value.trim() : "";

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

    if (titleEl) titleEl.value = "";
    if (metaEl) metaEl.value = "";
    if (bodyEl) bodyEl.value = "";
    window.clearNewPhoto();

    var feedback = document.getElementById("publish-feedback");
    if (feedback) {
      feedback.style.display = "inline";
      setTimeout(function () {
        feedback.style.display = "none";
      }, 2000);
    }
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
    if (!input || !input.files || !input.files[0]) return;
    var reader = new FileReader();
    reader.onload = function (e) {
      editItemPhotoData = (e && e.target && e.target.result) || "";
      renderAdminList();
    };
    reader.readAsDataURL(input.files[0]);
  };

  window.clearEditPhoto = function () {
    editItemPhotoData = "";
    renderAdminList();
  };

  window.saveEditedItem = function (category, id) {
    var user = getCurrentUser();
    if (!user || !user.isAdmin) return;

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
    var user = getCurrentUser();
    if (!user || !user.isAdmin) return;

    if (editingItemId === id) {
      editingItemId = null;
      editItemPhotoData = "";
    }
    siteData[category] = (siteData[category] || []).filter(function (item) {
      return item.id !== id;
    });
    saveData();
    renderAll();
  };

  window.resetDefaults = function () {
    var user = getCurrentUser();
    if (!user || !user.isAdmin) return;

    if (confirm("Reset Home, Rules, Events, Updates, server IP, registration status, requests, and default accounts?")) {
      editingItemId = null;
      editItemPhotoData = "";
      siteData = cloneDefaults();
      saveData();
      if (!getCurrentUser()) {
        currentUserId = null;
        storageRemove(SESSION_KEY);
      }
      syncAuthView();
      renderAll();
    }
  };

  document.addEventListener("click", function (event) {
    var target = event.target ? event.target.closest("[data-action]") : null;
    if (!target) return;

    var action = target.getAttribute("data-action");
    if (action === "auth-mode") {
      window.switchAuthMode(target.getAttribute("data-mode"));
    } else if (action === "tab") {
      window.switchTab(target.getAttribute("data-tab"));
    } else if (action === "admin-subtab") {
      window.switchAdminSubtab(target.getAttribute("data-subtab"));
    } else if (action === "toggle-registration") {
      window.toggleRegistration();
    } else if (action === "toggle-plays") {
      window.toggleUserPlays(target.getAttribute("data-user-id"));
    } else if (action === "accept-request") {
      window.acceptAccountRequest(target.getAttribute("data-request-id"));
    } else if (action === "decline-request") {
      window.declineAccountRequest(target.getAttribute("data-request-id"));
    } else if (action === "logout") {
      window.logoutUser();
    } else if (action === "copy-ip") {
      window.copyServerIP();
    } else if (action === "reset-defaults") {
      window.resetDefaults();
    } else if (action === "clear-new-photo") {
      window.clearNewPhoto();
    } else if (action === "toggle-admin") {
      window.toggleUserAdmin(target.getAttribute("data-user-id"));
    } else if (action === "delete-user") {
      window.deleteUserAccount(target.getAttribute("data-user-id"), target.getAttribute("data-username"));
    } else if (action === "edit-item") {
      window.startEditItem(target.getAttribute("data-category"), target.getAttribute("data-id"));
    } else if (action === "delete-item") {
      window.deleteItem(target.getAttribute("data-category"), target.getAttribute("data-id"));
    } else if (action === "clear-edit-photo") {
      window.clearEditPhoto();
    } else if (action === "save-edit-item") {
      window.saveEditedItem(target.getAttribute("data-category"), target.getAttribute("data-id"));
    } else if (action === "cancel-edit-item") {
      window.cancelEditItem();
    }
  });

  document.addEventListener("change", function (event) {
    var el = event.target;
    if (!el) return;
    if (el.id === "item-category") {
      window.toggleCategoryFields();
    } else if (el.id === "item-photo-file") {
      window.handleNewPhotoFile(el);
    } else if (el.hasAttribute("data-edit-file-id")) {
      window.handleEditPhotoFile(el.getAttribute("data-edit-file-id"), el);
    }
  });

  document.addEventListener("input", function (event) {
    var el = event.target;
    if (!el) return;
    if (el.id === "item-photo-url") {
      window.updateNewPhotoPreview();
    } else if (el.hasAttribute("data-edit-url-id")) {
      window.updateEditPhotoUrl(el.getAttribute("data-edit-url-id"));
    }
  });

  syncAuthView();
  renderAll();
})();