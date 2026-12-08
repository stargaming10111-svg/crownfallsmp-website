(function () {
  var FIREBASE_CONFIG = {
    apiKey: "AIzaSyBvMeKPTCNUA9wmjyOFoQjTjxt66CE_P-M",
    authDomain: "crownfall-smp.firebaseapp.com",
    projectId: "crownfall-smp",
    storageBucket: "crownfall-smp.firebasestorage.app",
    messagingSenderId: "491814527840",
    appId: "1:491814527840:web:69812e4957a47d4b405"
  };

  var STORAGE_KEY = "crownfall_smp_3files_v8";
  var SESSION_KEY = "crownfall_smp_session_v8";
  var CLOUD_DOC_PATH = ["crownfall_smp", "main_state"];
  var MAX_PHOTO_CHARS = 350000;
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

  function normalizeState(rawObj) {
    var parsed = rawObj && typeof rawObj === "object" ? rawObj : {};
    var normalized = {
      serverIp:
        typeof parsed.serverIp === "string" && parsed.serverIp.trim()
          ? parsed.serverIp.trim()
          : defaultData.serverIp,
      registrationOpen:
        typeof parsed.registrationOpen === "boolean" ? parsed.registrationOpen : true,
      pendingRequests: Array.isArray(parsed.pendingRequests) ? parsed.pendingRequests : [],
      users:
        Array.isArray(parsed.users) && parsed.users.length > 0
          ? parsed.users
          : cloneDefaults().users,
      home: Array.isArray(parsed.home) ? parsed.home : [],
      rules: Array.isArray(parsed.rules) ? parsed.rules : [],
      events: Array.isArray(parsed.events) ? parsed.events : [],
      updates: Array.isArray(parsed.updates) ? parsed.updates : []
    };

    for (var i = 0; i < normalized.users.length; i++) {
      if (typeof normalized.users[i].plays !== "boolean") {
        normalized.users[i].plays = true;
      }
    }
    return normalized;
  }

  function loadLocalData() {
    try {
      var raw = storageGet(STORAGE_KEY);
      if (raw) {
        return normalizeState(JSON.parse(raw));
      }
    } catch (e) {}
    return cloneDefaults();
  }

  var siteData = loadLocalData();
  var currentUserId = storageGet(SESSION_KEY) || null;
  var editingItemId = null;
  var newItemPhotoData = "";
  var editItemPhotoData = "";
  var activeTabName = "home";
  var activeAdminSubtab = "users";
  var activeAuthMode = "login";
  var firestoreDb = null;
  var cloudDocRef = null;
  var cloudEnabled = false;
  var suppressNextCloudSync = false;

  function hasFirebaseConfig() {
    return Boolean(
      FIREBASE_CONFIG &&
        FIREBASE_CONFIG.apiKey &&
        FIREBASE_CONFIG.projectId &&
        window.firebase &&
        window.firebase.firestore
    );
  }

  function saveData() {
    var stateToSave = normalizeState(siteData);
    var serialized = JSON.stringify(stateToSave);

    if (serialized.length > 900000) {
      alert(
        "Total saved site data with photos is getting too large for a single Firestore document. Use an external image URL or remove/smaller photos."
      );
      return false;
    }

    siteData = stateToSave;
    storageSet(STORAGE_KEY, serialized);

    if (cloudEnabled && cloudDocRef && !suppressNextCloudSync) {
      cloudDocRef.set(stateToSave).catch(function (err) {
        setAuthMessage(
          "Sync error: " + (err && err.message ? err.message : "check database permissions"),
          "error"
        );
      });
    }
    return true;
  }

  function initCloudSync() {
    if (!hasFirebaseConfig()) return;

    try {
      if (!window.firebase.apps || window.firebase.apps.length === 0) {
        window.firebase.initializeApp(FIREBASE_CONFIG);
      }
      firestoreDb = window.firebase.firestore();
      cloudDocRef = firestoreDb.collection(CLOUD_DOC_PATH[0]).doc(CLOUD_DOC_PATH[1]);
      cloudEnabled = true;

      cloudDocRef.onSnapshot(
        function (docSnap) {
          if (!docSnap.exists) {
            cloudDocRef.set(normalizeState(siteData)).catch(function () {});
            return;
          }

          suppressNextCloudSync = true;
          siteData = normalizeState(docSnap.data());
          storageSet(STORAGE_KEY, JSON.stringify(siteData));
          syncAuthView();
          renderAll();
          setTimeout(function () {
            suppressNextCloudSync = false;
          }, 50);
        },
        function (err) {
          console.error("Firestore listener error:", err);
        }
      );
    } catch (e) {
      console.error("Firebase init error:", e);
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

  function compressImageFile(file, callback) {
    if (!file || !file.type || file.type.indexOf("image/") !== 0) {
      callback("", "Please choose a valid image file.");
      return;
    }

    var reader = new FileReader();
    reader.onerror = function () {
      callback("", "Could not read that image file.");
    };
    reader.onload = function (e) {
      var rawDataUrl = (e && e.target && e.target.result) || "";
      if (!rawDataUrl) {
        callback("", "Image file was empty.");
        return;
      }

      var img = new Image();
      img.onerror = function () {
        callback("", "Unsupported or corrupted image file.");
      };
      img.onload = function () {
        var maxSide = 900;
        var width = img.naturalWidth || img.width || 1;
        var height = img.naturalHeight || img.height || 1;

        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }

        var canvas = document.createElement("canvas");
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        var ctx = canvas.getContext("2d");
        if (!ctx) {
          callback("", "Browser canvas unavailable.");
          return;
        }

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        var qualities = [0.78, 0.62, 0.45];
        var compressed = "";
        for (var q = 0; q < qualities.length; q++) {
          compressed = canvas.toDataURL("image/jpeg", qualities[q]);
          if (compressed.length <= MAX_PHOTO_CHARS) {
            callback(compressed, "");
            return;
          }
        }

        callback(
          "",
          "That image is too large even after compression. Try a smaller image or paste an https:// image URL instead."
        );
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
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

  function saveServerIP() {
    var actor = getCurrentUser();
    if (!actor || !actor.isAdmin) return;

    var input = document.getElementById("admin-server-ip-input");
    var nextIp = input ? input.value.trim() : "";
    if (!nextIp) {
      alert("Please enter a Server IP.");
      return;
    }

    siteData.serverIp = nextIp;
    if (!saveData()) return;
    syncServerIPDisplay();

    var feedback = document.getElementById("ip-save-feedback");
    if (feedback) {
      feedback.style.display = "inline";
      setTimeout(function () {
        feedback.style.display = "none";
      }, 2000);
    }
  }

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

  function switchAuthMode(mode) {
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
  }

  function loginUser() {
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
      if (
        users[i].username.toLowerCase() === username.toLowerCase() &&
        users[i].password === password
      ) {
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
  }

  function registerUser() {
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
        setAuthMessage(
          "An account request with that username is already pending review.",
          "error"
        );
        return;
      }
    }

    pending.push({
      id: "req-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      username: username,
      password: password,
      createdAt: new Date().toLocaleDateString()
    });

    siteData.pendingRequests = pending;
    if (!saveData()) return;

    if (usernameInput) usernameInput.value = "";
    if (passwordInput) passwordInput.value = "";
    renderAdminRequests();
    switchAuthMode("login");
    setAuthMessage(
      "Account request submitted! Admins can now review it in the Requests tab.",
      "success"
    );
  }

  function logoutUser() {
    currentUserId = null;
    editingItemId = null;
    editItemPhotoData = "";
    storageRemove(SESSION_KEY);
    syncAuthView();
  }

  function applyTabAndSubtabClasses() {
    var tabs = ["home", "rules", "events", "updates", "admin"];
    for (var i = 0; i < tabs.length; i++) {
      var name = tabs[i];
      var btn = document.getElementById("btn-tab-" + name);
      var panel = document.getElementById("panel-" + name);
      if (btn) btn.classList.toggle("active", name === activeTabName);
      if (panel) panel.classList.toggle("active", name === activeTabName);
    }

    var allowed = ["users", "requests", "add", "manage"];
    if (allowed.indexOf(activeAdminSubtab) === -1) {
      activeAdminSubtab = "users";
    }
    for (var j = 0; j < allowed.length; j++) {
      var key = allowed[j];
      var subBtn = document.getElementById("btn-admin-" + key);
      var subPanel = document.getElementById("admin-subpanel-" + key);
      var isActive = key === activeAdminSubtab;
      if (subBtn) subBtn.classList.toggle("active", isActive);
      if (subPanel) {
        subPanel.classList.toggle("active", isActive);
        subPanel.style.display = isActive ? "block" : "none";
      }
    }
  }

  function syncAuthView() {
    var user = getCurrentUser();
    var gate = document.getElementById("auth-gate");
    var shell = document.getElementById("app-shell");

    if (!user) {
      if (gate) gate.style.display = "flex";
      if (shell) shell.style.display = "none";
      switchAuthMode(activeAuthMode);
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

    applyTabAndSubtabClasses();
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
        ? '<img src="' +
          escapeAttr(item.photo) +
          '" alt="' +
          escapeAttr(item.title) +
          '" class="card-photo" />'
        : "";

      html +=
        '<article class="card" style="animation-delay:' +
        i * 0.05 +
        's">' +
        photoHtml +
        (item.meta ? '<span class="card-meta">' + escapeHtml(item.meta) + "</span>" : "") +
        "<h3>" +
        escapeHtml(item.title) +
        "</h3>" +
        "<p>" +
        escapeHtml(item.body) +
        "</p>" +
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
        '<li style="animation-delay:' +
        i * 0.05 +
        's">' +
        "<strong>" +
        escapeHtml(rule.title) +
        "</strong>" +
        "<span>" +
        escapeHtml(rule.body) +
        "</span>" +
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
      html +=
        '<span class="user-meta-text">Joined: ' + escapeHtml(u.createdAt || "Member") + "</span>";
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
          (isSelf ? 'disabled title="Cannot remove your own active admin access"' : "") +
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
      html +=
        '<span class="user-meta-text">Requested: ' +
        escapeHtml(req.createdAt || "Recently") +
        "</span>";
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

  function buildEditPhotoPreviewHtml(currentPhoto, safeCat, safeId) {
    if (!isSafePhotoUrl(currentPhoto)) return "";
    return (
      '<img src="' +
      escapeAttr(currentPhoto) +
      '" alt="Edit preview" class="photo-preview-img" />' +
      '<button type="button" class="btn-secondary btn-sm" data-action="clear-edit-photo" data-category="' +
      safeCat +
      '" data-id="' +
      safeId +
      '">Remove Photo</button>'
    );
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
          '<span class="admin-item-tag">' +
          escapeHtml(cat) +
          "</span>" +
          "<strong>" +
          escapeHtml(item.title) +
          "</strong>" +
          (isSafePhotoUrl(item.photo)
            ? '<span class="card-meta" style="margin:0 0 0 0.4rem;">[Photo]</span>'
            : "") +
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
              '" data-edit-category="' +
              safeCat +
              '" />';

            html += "<label>Or Upload Photo File (optional)</label>";
            html +=
              '<input type="file" id="edit-photo-file-' +
              safeId +
              '" accept="image/*" data-edit-file-id="' +
              safeId +
              '" data-edit-category="' +
              safeCat +
              '" />';

            html +=
              '<div id="edit-photo-preview-wrap-' +
              safeId +
              '" class="photo-preview-wrap" style="display:' +
              (isSafePhotoUrl(currentPhoto) ? "flex" : "none") +
              ';">' +
              buildEditPhotoPreviewHtml(currentPhoto, safeCat, safeId) +
              "</div>";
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

  function toggleRegistration() {
    var actor = getCurrentUser();
    if (!actor || !actor.isAdmin) return;

    siteData.registrationOpen = siteData.registrationOpen === false ? true : false;
    if (!saveData()) return;
    syncRegistrationUI();
  }

  function toggleUserPlays(userId) {
    var actor = getCurrentUser();
    if (!actor || !actor.isAdmin) return;

    var users = siteData.users || [];
    for (var i = 0; i < users.length; i++) {
      if (users[i].id === userId) {
        users[i].plays = users[i].plays === false ? true : false;
        break;
      }
    }

    if (!saveData()) return;
    renderAdminUsers();
  }

  function acceptAccountRequest(requestId) {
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
        id: "user-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
        username: targetReq.username,
        password: targetReq.password,
        isAdmin: false,
        plays: true,
        createdAt: new Date().toLocaleDateString()
      });
    }

    if (!saveData()) return;
    renderAdminUsers();
    renderAdminRequests();
  }

  function declineAccountRequest(requestId) {
    var actor = getCurrentUser();
    if (!actor || !actor.isAdmin) return;

    siteData.pendingRequests = (siteData.pendingRequests || []).filter(function (req) {
      return req.id !== requestId;
    });
    if (!saveData()) return;
    renderAdminRequests();
  }

  function toggleUserAdmin(userId) {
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

    if (!saveData()) return;
    renderAdminUsers();
  }

  function deleteUserAccount(userId, username) {
    var actor = getCurrentUser();
    if (!actor || !actor.isAdmin) return;
    if (userId === currentUserId || userId === "user-admin-1") return;

    var label = username ? '"' + username + '"' : "this user account";
    if (!confirm("Permanently delete " + label + "?")) return;

    siteData.users = (siteData.users || []).filter(function (u) {
      return u.id !== userId;
    });
    if (!saveData()) return;
    renderAdminUsers();
  }

  function switchTab(tabName) {
    activeTabName = tabName || "home";
    applyTabAndSubtabClasses();
  }

  function switchAdminSubtab(subtabName) {
    var allowed = ["users", "requests", "add", "manage"];
    activeAdminSubtab = allowed.indexOf(subtabName) !== -1 ? subtabName : "users";
    applyTabAndSubtabClasses();
    if (activeAdminSubtab === "manage") {
      syncServerIPDisplay();
    }
  }

  function copyServerIP() {
    var ipEl = document.getElementById("server-ip");
    var btn = document.getElementById("copy-ip-btn");
    var ipText =
      (siteData.serverIp && siteData.serverIp.trim()) ||
      (ipEl ? ipEl.textContent : "play.crownfallsmp.net");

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
  }

  function clearNewPhoto() {
    newItemPhotoData = "";
    var urlInput = document.getElementById("item-photo-url");
    var fileInput = document.getElementById("item-photo-file");
    if (urlInput) urlInput.value = "";
    if (fileInput) fileInput.value = "";
    syncNewPhotoPreview();
  }

  function toggleCategoryFields() {
    var catSelect = document.getElementById("item-category");
    var cat = catSelect ? catSelect.value : "home";
    var isRule = cat === "rules";
    var metaGroup = document.getElementById("meta-field-group");
    var photoGroup = document.getElementById("photo-field-group");
    if (metaGroup) metaGroup.style.display = isRule ? "none" : "block";
    if (photoGroup) photoGroup.style.display = isRule ? "none" : "grid";
    if (isRule) clearNewPhoto();
  }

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

  function updateNewPhotoPreview() {
    var urlInput = document.getElementById("item-photo-url");
    var fileInput = document.getElementById("item-photo-file");
    if (fileInput) fileInput.value = "";
    newItemPhotoData = urlInput ? urlInput.value.trim() : "";
    syncNewPhotoPreview();
  }

  function handleNewPhotoFile(input) {
    if (!input || !input.files || !input.files[0]) return;
    var file = input.files[0];
    compressImageFile(file, function (compressedDataUrl, errorMsg) {
      if (errorMsg) {
        alert(errorMsg);
        input.value = "";
        return;
      }
      newItemPhotoData = compressedDataUrl;
      var urlInput = document.getElementById("item-photo-url");
      if (urlInput) urlInput.value = "";
      syncNewPhotoPreview();
    });
  }

  function publishItem() {
    var user = getCurrentUser();
    if (!user || !user.isAdmin) return;

    var catSelect = document.getElementById("item-category");
    var titleInput = document.getElementById("item-title");
    var metaInput = document.getElementById("item-meta");
    var bodyInput = document.getElementById("item-body");

    var category = catSelect ? catSelect.value : "home";
    var title = titleInput ? titleInput.value.trim() : "";
    var meta = metaInput ? metaInput.value.trim() : "";
    var body = bodyInput ? bodyInput.value.trim() : "";
    var photo = category === "rules" ? "" : isSafePhotoUrl(newItemPhotoData) ? newItemPhotoData : "";

    if (!title || !body) {
      alert("Please fill in both Title and Description.");
      return;
    }

    var newItem = {
      id: category + "-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      title: title,
      meta: category === "rules" ? "" : meta,
      photo: photo,
      body: body
    };

    siteData[category] = siteData[category] || [];
    siteData[category].unshift(newItem);
    if (!saveData()) {
      siteData[category].shift();
      return;
    }

    if (titleInput) titleInput.value = "";
    if (metaInput) metaInput.value = "";
    if (bodyInput) bodyInput.value = "";
    clearNewPhoto();

    renderAll();
    switchTab(category === "rules" ? "rules" : category);
  }

  function startEditItem(category, id) {
    var items = siteData[category] || [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === id) {
        editingItemId = id;
        editItemPhotoData = isSafePhotoUrl(items[i].photo) ? items[i].photo : "";
        break;
      }
    }
    renderAdminList();
  }

  function cancelEditItem() {
    editingItemId = null;
    editItemPhotoData = "";
    renderAdminList();
  }

  function syncEditPhotoPreviewInPlace(id, category) {
    var wrap = document.getElementById("edit-photo-preview-wrap-" + id);
    if (!wrap) return;
    if (isSafePhotoUrl(editItemPhotoData)) {
      wrap.innerHTML = buildEditPhotoPreviewHtml(
        editItemPhotoData,
        escapeAttr(category || "home"),
        escapeAttr(id)
      );
      wrap.style.display = "flex";
    } else {
      wrap.innerHTML = "";
      wrap.style.display = "none";
    }
  }

  function clearEditPhoto(category, id) {
    editItemPhotoData = "";
    var urlInput = document.getElementById("edit-photo-url-" + id);
    var fileInput = document.getElementById("edit-photo-file-" + id);
    if (urlInput) urlInput.value = "";
    if (fileInput) fileInput.value = "";
    syncEditPhotoPreviewInPlace(id, category);
  }

  function handleEditPhotoUrl(id, category) {
    var urlInput = document.getElementById("edit-photo-url-" + id);
    var fileInput = document.getElementById("edit-photo-file-" + id);
    if (fileInput) fileInput.value = "";
    editItemPhotoData = urlInput ? urlInput.value.trim() : "";
    syncEditPhotoPreviewInPlace(id, category);
  }

  function handleEditPhotoFile(id, category, input) {
    if (!input || !input.files || !input.files[0]) return;
    var file = input.files[0];
    compressImageFile(file, function (compressedDataUrl, errorMsg) {
      if (errorMsg) {
        alert(errorMsg);
        input.value = "";
        return;
      }
      editItemPhotoData = compressedDataUrl;
      var urlInput = document.getElementById("edit-photo-url-" + id);
      if (urlInput) urlInput.value = "";
      syncEditPhotoPreviewInPlace(id, category);
    });
  }

  function saveEditItem(category, id) {
    var actor = getCurrentUser();
    if (!actor || !actor.isAdmin) return;

    var titleEl = document.getElementById("edit-title-" + id);
    var metaEl = document.getElementById("edit-meta-" + id);
    var bodyEl = document.getElementById("edit-body-" + id);

    var nextTitle = titleEl ? titleEl.value.trim() : "";
    var nextMeta = metaEl ? metaEl.value.trim() : "";
    var nextBody = bodyEl ? bodyEl.value.trim() : "";

    if (!nextTitle || !nextBody) {
      alert("Title and Description cannot be empty.");
      return;
    }

    var items = siteData[category] || [];
    var previousItem = null;
    var itemIndex = -1;
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === id) {
        itemIndex = i;
        previousItem = {
          title: items[i].title,
          meta: items[i].meta,
          body: items[i].body,
          photo: items[i].photo
        };
        items[i].title = nextTitle;
        items[i].meta = category === "rules" ? "" : nextMeta;
        items[i].body = nextBody;
        items[i].photo =
          category === "rules" ? "" : isSafePhotoUrl(editItemPhotoData) ? editItemPhotoData : "";
        break;
      }
    }

    if (!saveData()) {
      if (itemIndex !== -1 && previousItem) {
        items[itemIndex].title = previousItem.title;
        items[itemIndex].meta = previousItem.meta;
        items[itemIndex].body = previousItem.body;
        items[itemIndex].photo = previousItem.photo;
      }
      return;
    }

    editingItemId = null;
    editItemPhotoData = "";
    renderAll();
  }

  function deleteItem(category, id) {
    var actor = getCurrentUser();
    if (!actor || !actor.isAdmin) return;
    if (!confirm("Delete this item?")) return;

    siteData[category] = (siteData[category] || []).filter(function (item) {
      return item.id !== id;
    });
    if (editingItemId === id) {
      editingItemId = null;
      editItemPhotoData = "";
    }
    if (!saveData()) return;
    renderAll();
  }

  function bindEvents() {
    var btnLogin = document.getElementById("btn-mode-login");
    var btnRegister = document.getElementById("btn-mode-register");
    var btnSubmitLogin = document.getElementById("btn-submit-login");
    var btnSubmitRegister = document.getElementById("btn-submit-register");
    var btnLogout = document.getElementById("btn-logout");
    var btnCopyIp = document.getElementById("copy-ip-btn");
    var btnSaveIp = document.getElementById("btn-save-ip");
    var btnToggleReg = document.getElementById("btn-toggle-registration");
    var itemCategory = document.getElementById("item-category");
    var itemPhotoUrl = document.getElementById("item-photo-url");
    var itemPhotoFile = document.getElementById("item-photo-file");
    var btnClearNewPhoto = document.getElementById("btn-clear-new-photo");
    var btnPublish = document.getElementById("btn-publish");

    if (btnLogin) {
      btnLogin.addEventListener("click", function () {
        switchAuthMode("login");
      });
    }
    if (btnRegister) {
      btnRegister.addEventListener("click", function () {
        switchAuthMode("register");
      });
    }
    if (btnSubmitLogin) btnSubmitLogin.addEventListener("click", loginUser);
    if (btnSubmitRegister) btnSubmitRegister.addEventListener("click", registerUser);
    if (btnLogout) btnLogout.addEventListener("click", logoutUser);
    if (btnCopyIp) btnCopyIp.addEventListener("click", copyServerIP);
    if (btnSaveIp) btnSaveIp.addEventListener("click", saveServerIP);
    if (btnToggleReg) btnToggleReg.addEventListener("click", toggleRegistration);
    if (itemCategory) itemCategory.addEventListener("change", toggleCategoryFields);
    if (itemPhotoUrl) itemPhotoUrl.addEventListener("input", updateNewPhotoPreview);
    if (itemPhotoFile) {
      itemPhotoFile.addEventListener("change", function () {
        handleNewPhotoFile(this);
      });
    }
    if (btnClearNewPhoto) btnClearNewPhoto.addEventListener("click", clearNewPhoto);
    if (btnPublish) btnPublish.addEventListener("click", publishItem);

    var tabs = ["home", "rules", "events", "updates", "admin"];
    for (var i = 0; i < tabs.length; i++) {
      (function (t) {
        var el = document.getElementById("btn-tab-" + t);
        if (el) {
          el.addEventListener("click", function () {
            switchTab(t);
          });
        }
      })(tabs[i]);
    }

    var subtabs = ["users", "requests", "add", "manage"];
    for (var j = 0; j < subtabs.length; j++) {
      (function (st) {
        var el = document.getElementById("btn-admin-" + st);
        if (el) {
          el.addEventListener("click", function () {
            switchAdminSubtab(st);
          });
        }
      })(subtabs[j]);
    }

    document.addEventListener("click", function (e) {
      var target = e.target ? e.target.closest("[data-action]") : null;
      if (!target) return;

      var action = target.getAttribute("data-action");
      var userId = target.getAttribute("data-user-id");
      var requestId = target.getAttribute("data-request-id");
      var category = target.getAttribute("data-category");
      var id = target.getAttribute("data-id");

      if (action === "toggle-plays" && userId) {
        toggleUserPlays(userId);
      } else if (action === "toggle-admin" && userId) {
        toggleUserAdmin(userId);
      } else if (action === "delete-user" && userId) {
        deleteUserAccount(userId, target.getAttribute("data-username"));
      } else if (action === "accept-request" && requestId) {
        acceptAccountRequest(requestId);
      } else if (action === "decline-request" && requestId) {
        declineAccountRequest(requestId);
      } else if (action === "edit-item" && category && id) {
        startEditItem(category, id);
      } else if (action === "delete-item" && category && id) {
        deleteItem(category, id);
      } else if (action === "clear-edit-photo" && category && id) {
        clearEditPhoto(category, id);
      } else if (action === "save-edit-item" && category && id) {
        saveEditItem(category, id);
      } else if (action === "cancel-edit-item") {
        cancelEditItem();
      }
    });

    document.addEventListener("input", function (e) {
      var urlId = e.target && e.target.getAttribute("data-edit-url-id");
      if (urlId) {
        var urlCategory = e.target.getAttribute("data-edit-category") || "home";
        handleEditPhotoUrl(urlId, urlCategory);
      }
    });

    document.addEventListener("change", function (e) {
      var fileId = e.target && e.target.getAttribute("data-edit-file-id");
      if (fileId) {
        var fileCategory = e.target.getAttribute("data-edit-category") || "home";
        handleEditPhotoFile(fileId, fileCategory, e.target);
      }
    });
  }

  bindEvents();
  syncAuthView();
  renderAll();
  initCloudSync();
})();