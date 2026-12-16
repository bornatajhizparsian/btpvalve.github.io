/* Borna AI chatbot — hero banner on homepages, footer panel on other pages (2026-12-16).
   Valve-only assistant «برنا»; backend is a Cloudflare Worker route
   (/borna-chat) that calls Gemini server-side, so it works from Iran IPs. */
(function () {
  if (document.querySelector(".borna-chat")) return;

  var EN = (document.documentElement.lang || "").toLowerCase().indexOf("en") === 0;
  var T = EN ? {
    avatar: "B", name: "Borna", sub: "AI assistant for industrial valves",
    chips: ["What products does BORNA make?", "Which valve is best for steam?", "Where is a Butterfly Valve used?"],
    placeholder: "Ask about valves…", aria: "Question about valves", send: "Send",
    hello: "Hi! I'm Borna 👋 Ask me anything about valves — for example which valve suits your job, or its specs and standards.",
    thinking: "Borna is thinking…",
    fail: "I couldn't answer just now; please ask again or contact the company: +98 31 4269 5900",
    offline: "Connection failed; please ask again or contact the company: +98 31 4269 5900"
  } : {
    avatar: "ب", name: "برنا", sub: "دستیار هوش مصنوعی ولوهای صنعتی",
    chips: ["محصولات برنا چیه؟", "برای بخار چه ولوئی مناسبه؟", "Butterfly Valve کجا کاربرد داره؟"],
    placeholder: "درباره ولوها بپرسید…", aria: "سؤال درباره ولوها", send: "ارسال",
    hello: "سلام! من برنام 👋 درباره ولوها هر سؤالی داری بپرس؛ مثلاً برای کارت چه ولوئی مناسبه، یا مشخصات و استانداردش چیه.",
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
    "</div>" +
    '<div class="borna-chat-msgs" aria-live="polite"></div>' +
    '<div class="borna-chat-chips">' +
      T.chips.map(function (c) { return '<button type="button">' + c + "</button>"; }).join("") +
    "</div>" +
    '<form class="borna-chat-form">' +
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
  var input = form.querySelector("input");
  var history = [];
  var busy = false;

  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function addMsg(role, text) {
    var d = document.createElement("div");
    d.className = "borna-msg borna-msg-" + role;
    d.innerHTML = esc(text).replace(/\*\*/g, "").replace(/\n/g, "<br>");
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
    return d;
  }

  addMsg("bot", T.hello);

  function ask(text) {
    text = (text || "").trim();
    if (!text || busy) return;
    busy = true;
    addMsg("user", text);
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
