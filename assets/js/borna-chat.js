/* Borna AI chatbot — hero banner on homepages, footer panel on other pages (2026-12-16).
   Valve-only assistant «برنا»; backend is a Cloudflare Worker route
   (/borna-chat) that calls Gemini server-side, so it works from Iran IPs. */
(function () {
  if (document.querySelector(".borna-chat")) return;

  var EN = (document.documentElement.lang || "").toLowerCase().indexOf("en") === 0;
  var T = EN ? {
    avatar: "B", name: "Borna", sub: "AI assistant for industrial valves",
    chips: ["What products does BORNA make?", "Give me the Actuator catalog", "Which valve is best for steam?"],
    placeholder: "Ask about valves…", aria: "Question about valves", send: "Send",
    hello: "Hi! I'm Borna 👋 Ask me about valves, or tell me to bring a catalog or open a product page — e.g. \"Actuator catalog\".",
    thinking: "Borna is thinking…",
    fail: "I couldn't answer just now; please ask again or contact the company: +98 31 4269 5900",
    offline: "Connection failed; please ask again or contact the company: +98 31 4269 5900"
  } : {
    avatar: "ب", name: "برنا", sub: "دستیار هوش مصنوعی ولوهای صنعتی",
    chips: ["محصولات برنا چیه؟", "کاتالوگ Actuator رو بده", "برای بخار چه ولوئی مناسبه؟"],
    placeholder: "درباره ولوها بپرسید…", aria: "سؤال درباره ولوها", send: "ارسال",
    hello: "سلام! من برنام 👋 درباره ولوها بپرس، یا بگو کاتالوگ و صفحه محصول رو بیارم؛ مثلاً «کاتالوگ Actuator رو بده».",
    thinking: "برنا داره فکر می‌کنه…",
    fail: "الان نتونستم جواب بدم؛ لطفاً دوباره بپرسید یا با شرکت تماس بگیرید: 03142695900",
    offline: "اتصال برقرار نشد؛ لطفاً دوباره بپرسید یا با شرکت تماس بگیرید: 03142695900"
  };

  var chat = document.createElement("div");
  chat.className = "borna-chat";
  chat.innerHTML =
    '<div class="borna-chat-head">' +
      '<span class="borna-chat-avatar" aria-hidden="true">' + T.avatar + "</span>" +
      "<div><strong>" + T.name + "</strong><small>" + T.sub + "</small></div>" +
      '<div class="borna-admin-wrap">' +
        '<button type="button" class="borna-admin-btn" title="ادمین" aria-label="ادمین" aria-expanded="false">🔐</button>' +
        '<form class="borna-admin-panel" hidden>' +
          '<label class="borna-admin-label">رمز ادمین رو بزن:</label>' +
          '<div class="borna-pass-form">' +
            '<input type="password" autocomplete="current-password" placeholder="رمز">' +
            '<button type="submit" class="borna-admin-submit">ورود</button>' +
          "</div>" +
          '<div class="borna-admin-err" hidden></div>' +
          '<div class="borna-admin-actions" hidden>' +
            '<button type="button" class="borna-admin-change">تغییر رمز</button>' +
            '<button type="button" class="borna-admin-logout">خروج</button>' +
          "</div>" +
        "</form>" +
      "</div>" +
    "</div>" +
    '<div class="borna-chat-msgs" aria-live="polite"></div>' +
    '<div class="borna-chat-chips">' +
      T.chips.map(function (c) { return '<button type="button">' + c + "</button>"; }).join("") +
    "</div>" +
    '<form class="borna-chat-form">' +
      '<button type="button" class="borna-upload-btn" title="آپلود عکس" aria-label="آپلود عکس" hidden>📷</button>' +
      '<input type="file" accept="image/*" hidden>' +
      '<input type="text" maxlength="1000" placeholder="' + T.placeholder + '" aria-label="' + T.aria + '">' +
      '<button type="submit">' + T.send + "</button>" +
    "</form>";

  var heroSlot = document.getElementById("borna-chat-slot");
  var footerInner = document.querySelector(".footer-inner");
  if (heroSlot) {
    chat.classList.add("borna-chat-hero");
    heroSlot.appendChild(chat);
  } else if (footerInner) {
    footerInner.insertBefore(chat, footerInner.firstChild);
  } else {
    document.body.appendChild(chat);
  }

  var msgs = chat.querySelector(".borna-chat-msgs");
  var form = chat.querySelector(".borna-chat-form");
  var input = form.querySelector('input[type="text"]');
  var history = [];
  var busy = false;

  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function addMsg(role, text, actions) {
    var d = document.createElement("div");
    d.className = "borna-msg borna-msg-" + role;
    d.innerHTML = esc(text).replace(/\*\*/g, "")
      .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener" dir="ltr">$1</a>')
      .replace(/\n/g, "<br>");
    if (actions && actions.length) {
      var box = document.createElement("div");
      box.className = "borna-actions";
      actions.forEach(function (a) {
        var link = document.createElement("a");
        link.href = a.href;
        link.textContent = a.label;
        if (a.download) link.setAttribute("download", "");
        if (!/^tel:|^mailto:/.test(a.href)) { link.target = "_blank"; link.rel = "noopener"; }
        box.appendChild(link);
      });
      d.appendChild(box);
    }
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
    return d;
  }

  /* ---- Site control: bring catalogs / open pages without waiting for AI ---- */
  var PRODUCTS = [
    { name: "Butterfly Valve", page: "butterfly.html", pdf: "assets/BORNA-Butterfly-Valve-Catalog.pdf",
      keys: ["butterfly", "باترفلای", "پروانه"] },
    { name: "Ball Valve", page: "ball.html", pdf: "assets/BORNA-Ball-Valve-Catalog.pdf",
      keys: ["ball valve", "بال ولو", "بالولو", "توپی"] },
    { name: "Globe Valve", page: "globe.html", pdf: "assets/BORNA-Globe-Valve-Catalog.pdf",
      keys: ["globe", "گلوب", "گلاب"] },
    { name: "Plug Valve", page: "plug.html", pdf: "assets/BORNA-Plug-Valve-Catalog.pdf",
      keys: ["plug", "پلاگ"] },
    { name: "Gate Valve", page: "gate.html", pdf: "assets/BORNA-Gate-Valve-Catalog.pdf",
      keys: ["gate", "گیت", "دروازه"] },
    { name: "Check Valve", page: "check.html", pdf: "assets/BORNA-Check-Valve-Catalog.pdf",
      keys: ["check valve", "چک ولو", "چکولو", "یک طرفه", "یکطرفه"] },
    { name: "Actuator", page: "actuator.html", pdf: "assets/BORNA-Actuator-Catalog.pdf",
      keys: ["actuator", "اکچویتور", "اکچوئیتور", "اکجیویتور", "اکچویتر", "عملگر"] }
  ];
  function norm(t) {
    return (" " + t.toLowerCase() + " ")
      .replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/‌/g, " ")
      .replace(/\s+/g, " ");
  }
  function has(t, words) {
    return words.some(function (w) { return t.indexOf(w) !== -1; });
  }
  function catalogAction(p) {
    return { label: (EN ? "⬇ Download " : "⬇ دانلود کاتالوگ ") + p.name, href: p.pdf, download: true };
  }
  function pageAction(p) {
    return { label: (EN ? "Open " : "صفحه ") + p.name, href: p.page };
  }
  // Returns {text, actions} when the message is a site request, else null.
  function siteRequest(raw) {
    var t = norm(raw);
    var product = PRODUCTS.filter(function (p) { return has(t, p.keys); })[0] || null;
    var wantsCatalog = has(t, ["کاتالوگ", "کاتالو", "catalog", "دانلود", "download", "pdf", "پی دی اف"]);
    var wantsPage = has(t, ["صفحه", "باز کن", "بازکن", "برو", "نشون بده", "نشان بده", "بیار", "page", "open", "show", "go to"]);
    var wantsIt = has(t, ["بده", "میخوام", "می خوام", "لینک", "give", "send", "link", "want"]);

    if (has(t, ["ai catalog", "نقشه ساز", "نقشه‌ساز"]) ||
        (has(t, ["نقشه"]) && has(t, ["بده", "باز", "برو", "میخوام", "بیار", "drawing"]))) {
      return { text: EN ? "Here's the AI Catalog — pick the valve type, size and class and the drawing sheet fills itself in:"
                        : "اینم AI Catalog؛ نوع شیر، سایز و کلاس رو انتخاب کن، برگه نقشه خودش پر می‌شه:",
               actions: [{ label: EN ? "Open AI Catalog" : "باز کردن AI Catalog", href: "drawing.html" }] };
    }
    if (has(t, ["استاندارد", "standard", "فلنج", "flange"]) &&
        (wantsPage || wantsIt || has(t, ["استانداردها", "standards"]))) {
      return { text: EN ? "Here's the Standards page — flange selector (ANSI / EN), bolting, face-to-face lengths and testing:"
                        : "اینم صفحه استانداردها؛ انتخابگر فلنج (ANSI / EN)، پیچ‌ومهره، طول شیرها و تست:",
               actions: [{ label: EN ? "Open Standards" : "باز کردن استانداردها", href: "standards.html" }] };
    }
    if (has(t, ["تماس", "تلفن", "شماره", "آدرس", "ایمیل", "contact", "phone", "address", "email"])) {
      return { text: EN ? "BORNA TAJHIZ PARSIAN\nPhone: +98 31 4269 5900\nEmail: borna.tajhiz.parsian@gmail.com\nIsfahan – Najafabad Industrial Town 2, Shahriar South St., Ibn Sina St."
                        : "برنا تجهیز پارسیان\nتلفن: 03142695900\nایمیل: borna.tajhiz.parsian@gmail.com\nاصفهان - نجف‌آباد - شهرک صنعتی نجف‌آباد ۲ - خیابان شهریار جنوبی - خیابان ابن سینا",
               actions: [
                 { label: EN ? "📞 Call" : "📞 تماس", href: "tel:+983142695900" },
                 { label: EN ? "✉ Email" : "✉ ایمیل", href: "mailto:borna.tajhiz.parsian@gmail.com" },
                 { label: EN ? "📍 Map" : "📍 نقشه", href: "https://www.google.com/maps/search/?api=1&query=32.5712275,51.3314278" }
               ] };
    }
    if (wantsCatalog && has(t, ["همه", "all"]) && !product) {
      return { text: EN ? "Here are all BORNA catalogs:" : "اینم همه کاتالوگ‌های برنا:",
               actions: PRODUCTS.map(catalogAction) };
    }
    if (product && wantsCatalog) {
      return { text: EN ? "Here's the " + product.name + " catalog 👇"
                        : "اینم کاتالوگ " + product.name + " 👇",
               actions: [catalogAction(product), pageAction(product)] };
    }
    if (wantsCatalog && !product) {
      return { text: EN ? "Which catalog? Pick one:" : "کاتالوگ کدوم رو می‌خوای؟ انتخاب کن:",
               actions: PRODUCTS.map(catalogAction) };
    }
    if (product && (wantsPage || wantsIt)) {
      return { text: EN ? "Here's the " + product.name + " page — its catalog is there too:"
                        : "اینم صفحه " + product.name + "؛ کاتالوگش هم همون‌جاست:",
               actions: [pageAction(product), catalogAction(product)] };
    }
    if (has(t, ["محصولات", "محصول", "products", "product"]) && (wantsPage || wantsIt || has(t, ["چیه", "چی", "what"]))) {
      return { text: EN ? "BORNA makes these, all custom-made with custom materials available:"
                        : "برنا اینا رو می‌سازه، همه سفارشی و با متریال سفارشی:",
               actions: PRODUCTS.map(pageAction) };
    }
    return null;
  }

  addMsg("bot", T.hello);


  /* ---- Admin mode: password login, photo upload, site edits (2026-12-16) ---- */
  var WORKER = "https://multi-ai-debate-bot.aminyosefian.workers.dev";
  var adminToken = null;
  try { adminToken = sessionStorage.getItem("bornaAdminToken"); } catch (e) {}
  var pendingImage = null;
  var uploadBtn = chat.querySelector(".borna-upload-btn");
  var fileInput = chat.querySelector('input[type="file"]');

  function setAdminUI() {
    uploadBtn.hidden = !adminToken;
    chat.querySelector(".borna-admin-btn").textContent = adminToken ? "🔓" : "🔐";
    input.placeholder = adminToken ? "دستور ادمین… (کمک)" : T.placeholder;
  }
  function adminFetch(path, payload) {
    return fetch(WORKER + path, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).then(function (r) { return r.json(); });
  }
  function applyConfig(cfg) {
    cfg = cfg || {};
    var old = document.querySelector(".borna-announce");
    if (old) old.remove();
    if (cfg.announcement || cfg.announcementImage) {
      var bar = document.createElement("div");
      bar.className = "borna-announce";
      if (cfg.announcementImage) {
        var im = document.createElement("img");
        im.src = cfg.announcementImage; im.alt = "";
        bar.appendChild(im);
      }
      if (cfg.announcement) {
        var sp = document.createElement("span");
        sp.textContent = cfg.announcement;
        bar.appendChild(sp);
      }
      document.body.insertBefore(bar, document.body.firstChild);
    }
    if (cfg.heroImage)
      document.documentElement.style.setProperty("--borna-hero-bg", 'url("' + cfg.heroImage + '")');
    else
      document.documentElement.style.removeProperty("--borna-hero-bg");
    if (cfg.phone || cfg.email) {
      document.querySelectorAll(".footer-col p, .footer-col a").forEach(function (el) {
        if (cfg.phone && el.textContent.indexOf("03142695900") !== -1)
          el.textContent = el.textContent.replace("03142695900", cfg.phone);
        if (cfg.email && el.textContent.indexOf("borna.tajhiz.parsian@gmail.com") !== -1) {
          el.textContent = el.textContent.replace("borna.tajhiz.parsian@gmail.com", cfg.email);
          if (el.tagName === "A") el.href = "mailto:" + cfg.email;
        }
      });
    }
  }
  /* Password panel opens inline, right under the 🔐 button itself
     (Amin, 2026-12-16) — one fixed panel, never a chat message. */
  var adminWrap = chat.querySelector(".borna-admin-wrap");
  var adminBtn = chat.querySelector(".borna-admin-btn");
  var adminPanel = chat.querySelector(".borna-admin-panel");
  var adminLabel = chat.querySelector(".borna-admin-label");
  var adminErr = chat.querySelector(".borna-admin-err");
  var adminActions = chat.querySelector(".borna-admin-actions");
  var passRow = chat.querySelector(".borna-pass-form");
  var passInput = passRow.querySelector("input");
  var adminSubmit = chat.querySelector(".borna-admin-submit");
  var panelMode = "login"; // login | change | active

  function adminPanelError(text) {
    adminErr.textContent = text || "";
    adminErr.hidden = !text;
  }
  function closeAdminPanel() {
    adminPanel.hidden = true;
    adminBtn.setAttribute("aria-expanded", "false");
    passInput.value = "";
    adminPanelError("");
  }
  function openAdminPanel(mode) {
    panelMode = mode || (adminToken ? "active" : "login");
    adminPanel.hidden = false;
    adminBtn.setAttribute("aria-expanded", "true");
    adminPanelError("");
    passInput.value = "";
    if (panelMode === "active") {
      adminLabel.textContent = "حالت ادمین فعاله 🔓";
      passRow.hidden = true;
      adminActions.hidden = false;
      return;
    }
    passRow.hidden = false;
    adminActions.hidden = true;
    if (panelMode === "change") {
      adminLabel.textContent = "رمز جدید رو بزن:";
      adminSubmit.textContent = "تغییر رمز";
      passInput.placeholder = "رمز جدید (حداقل ۶ حرف)";
      passInput.autocomplete = "new-password";
    } else {
      adminLabel.textContent = "رمز ادمین رو بزن:";
      adminSubmit.textContent = "ورود";
      passInput.placeholder = "رمز";
      passInput.autocomplete = "current-password";
      // First-time setup: say so right in the panel.
      adminFetch("/borna-admin/status", {}).then(function (data) {
        if (adminPanel.hidden || panelMode !== "login" || !data || !data.ok) return;
        if (!data.hasPassword && data.setupOpen) {
          adminLabel.textContent = "رمز ادمین رو تنظیم کن:";
          adminSubmit.textContent = "تنظیم و ورود";
          passInput.placeholder = "رمز جدید (حداقل ۶ حرف)";
          passInput.autocomplete = "new-password";
        } else if (!data.hasPassword && !data.setupOpen) {
          adminPanelError("رمز ادمین هنوز تنظیم نشده؛ به میمی بگو پنجره تنظیم رمز رو باز کنه.");
        }
      }).catch(function () {});
    }
    passInput.focus();
  }
  function showPasswordForm(mode) { openAdminPanel(mode); }

  adminPanel.addEventListener("submit", function (e) {
    e.preventDefault();
    var v = passInput.value;
    if (!v) return;
    passInput.value = "";
    adminSubmit.disabled = true;
    var mode = panelMode;
    var path = mode === "change" ? "/borna-admin/change-password" : "/borna-admin/login";
    var payload = mode === "change" ? { token: adminToken, password: v } : { password: v };
    adminFetch(path, payload).then(function (data) {
      if (data && data.ok && data.token) {
        adminToken = data.token;
        try { sessionStorage.setItem("bornaAdminToken", adminToken); } catch (err) {}
        setAdminUI();
        closeAdminPanel();
        addMsg("bot", data.reply || "وارد شدی 🔐");
        input.focus();
      } else {
        adminPanelError((data && data.error) || "نشد؛ دوباره امتحان کن");
        passInput.focus();
      }
    }).catch(function () {
      adminPanelError(T.offline);
      passInput.focus();
    }).then(function () { adminSubmit.disabled = false; });
  });
  chat.querySelector(".borna-admin-change").addEventListener("click", function () {
    openAdminPanel("change");
  });
  chat.querySelector(".borna-admin-logout").addEventListener("click", function () {
    adminToken = null;
    try { sessionStorage.removeItem("bornaAdminToken"); } catch (e) {}
    setAdminUI();
    closeAdminPanel();
    addMsg("bot", "از حالت ادمین خارج شدی 🔐");
  });
  document.addEventListener("click", function (e) {
    if (!adminPanel.hidden && !adminWrap.contains(e.target)) closeAdminPanel();
  });
  adminPanel.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeAdminPanel(); adminBtn.focus(); }
  });
  function adminCommand(text, image) {
    busy = true;
    var typing = addMsg("bot", "در حال انجام…");
    typing.classList.add("borna-typing");
    adminFetch("/borna-admin/command", { token: adminToken, text: text, image: image || undefined })
      .then(function (data) {
        typing.remove();
        if (data && data.ok) {
          addMsg("bot", data.reply || "انجام شد ✅");
          if (data.config) applyConfig(data.config);
        } else if (data && /وارد شو/.test(data.error || "")) {
          adminToken = null;
          try { sessionStorage.removeItem("bornaAdminToken"); } catch (err) {}
          setAdminUI();
          addMsg("bot", "نشست ادمین تموم شده؛ دوباره رمز بزن:");
          showPasswordForm("login");
        } else {
          addMsg("bot", (data && data.error) || T.fail);
        }
      }).catch(function () { typing.remove(); addMsg("bot", T.offline); })
      .then(function () { busy = false; input.focus(); });
  }
  adminBtn.addEventListener("click", function () {
    if (!adminPanel.hidden) closeAdminPanel();
    else openAdminPanel(adminToken ? "active" : "login");
  });
  uploadBtn.addEventListener("click", function () { fileInput.click(); });
  fileInput.addEventListener("change", function () {
    var file = fileInput.files && fileInput.files[0];
    fileInput.value = "";
    if (!file) return;
    var img = new Image();
    img.onload = function () {
      var max = 1600, scale = Math.min(1, max / Math.max(img.width, img.height));
      var cv = document.createElement("canvas");
      cv.width = Math.round(img.width * scale);
      cv.height = Math.round(img.height * scale);
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      pendingImage = cv.toDataURL("image/jpeg", 0.85);
      URL.revokeObjectURL(img.src);
      var d = addMsg("bot", "عکس آماده‌ست 📷 کجا بزارمش؟");
      var prev = document.createElement("img");
      prev.className = "borna-img-prev"; prev.src = pendingImage; prev.alt = "";
      d.appendChild(prev);
      var box = document.createElement("div");
      box.className = "borna-actions";
      [["بزار بنر", "بزار بنر"], ["بزار اعلان", "بزار اعلان"], ["لغو", null]].forEach(function (pair) {
        var b = document.createElement("button");
        b.type = "button"; b.textContent = pair[0];
        b.addEventListener("click", function () {
          if (!pair[1]) { pendingImage = null; addMsg("bot", "لغو شد."); return; }
          var im = pendingImage; pendingImage = null;
          addMsg("user", pair[0]);
          adminCommand(pair[1], im);
        });
        box.appendChild(b);
      });
      d.appendChild(box);
      msgs.scrollTop = msgs.scrollHeight;
    };
    img.onerror = function () { addMsg("bot", "این عکس خونده نشد؛ یه عکس دیگه بفرست."); };
    img.src = URL.createObjectURL(file);
  });
  setAdminUI();
  fetch(WORKER + "/borna-site-config")
    .then(function (r) { return r.json(); })
    .then(function (data) { if (data && data.config) applyConfig(data.config); })
    .catch(function () {});

  function ask(text) {
    text = (text || "").trim();
    if (!text || busy) return;
    if (!adminToken && /^(ادمین|admin)$/i.test(text)) {
      addMsg("user", text);
      showPasswordForm("login");
      return;
    }
    if (adminToken) {
      addMsg("user", text);
      var nt = norm(text).trim();
      if (/^(خروج|logout|exit)$/i.test(nt)) {
        adminToken = null;
        try { sessionStorage.removeItem("bornaAdminToken"); } catch (e) {}
        setAdminUI();
        addMsg("bot", "از حالت ادمین خارج شدی 🔐");
        return;
      }
      if (/تغییر رمز|رمز عوض|change password/.test(nt)) { showPasswordForm("change"); return; }
      var im = pendingImage; pendingImage = null;
      adminCommand(text, im);
      return;
    }
    busy = true;
    addMsg("user", text);
    var site = siteRequest(text);
    if (site) {
      addMsg("bot", site.text, site.actions);
      history.push({ role: "user", text: text });
      history.push({ role: "bot", text: site.text });
      history = history.slice(-6);
      busy = false;
      input.focus();
      return;
    }
    var typing = addMsg("bot", T.thinking);
    typing.classList.add("borna-typing");
    fetch("https://multi-ai-debate-bot.aminyosefian.workers.dev/borna-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text, history: history, lang: EN ? "en" : "fa" }),
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var reply = (data && data.reply) || T.fail;
        typing.remove();
        addMsg("bot", reply);
        history.push({ role: "user", text: text });
        history.push({ role: "bot", text: reply });
        history = history.slice(-6);
      })
      .catch(function () {
        typing.remove();
        addMsg("bot", T.offline);
      })
      .then(function () { busy = false; input.focus(); });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var v = input.value;
    input.value = "";
    ask(v);
  });
  chat.querySelectorAll(".borna-chat-chips button").forEach(function (b) {
    b.addEventListener("click", function () { ask(b.textContent); });
  });
})();
