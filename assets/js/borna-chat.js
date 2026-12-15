/* Borna AI chatbot — footer panel (right side of footer) on btpvalve.ir (2026-12-15).
   Valve-only assistant «برنا»; backend is a Cloudflare Worker route
   (/borna-chat) that calls Gemini server-side, so it works from Iran IPs. */
(function () {
  if (document.querySelector(".borna-chat")) return;

  var chat = document.createElement("div");
  chat.className = "borna-chat";
  chat.innerHTML =
    '<div class="borna-chat-head">' +
      '<span class="borna-chat-avatar" aria-hidden="true">ب</span>' +
      '<div><strong>برنا</strong><small>دستیار هوش مصنوعی ولوهای صنعتی</small></div>' +
    "</div>" +
    '<div class="borna-chat-msgs" aria-live="polite"></div>' +
    '<div class="borna-chat-chips">' +
      '<button type="button">محصولات برنا چیه؟</button>' +
      '<button type="button">برای بخار چه ولوئی مناسبه؟</button>' +
      '<button type="button">Butterfly Valve کجا کاربرد داره؟</button>' +
    "</div>" +
    '<form class="borna-chat-form">' +
      '<input type="text" maxlength="1000" placeholder="درباره ولوها بپرسید…" aria-label="سؤال درباره ولوها">' +
      '<button type="submit">ارسال</button>' +
    "</form>";

  var footerInner = document.querySelector(".footer-inner");
  if (footerInner) {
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

  addMsg("bot", "سلام! من برنام 👋 درباره ولوها هر سؤالی داری بپرس؛ مثلاً برای کارت چه ولوئی مناسبه، یا مشخصات و استانداردش چیه.");

  function ask(text) {
    text = (text || "").trim();
    if (!text || busy) return;
    busy = true;
    addMsg("user", text);
    var typing = addMsg("bot", "برنا داره فکر می‌کنه…");
    typing.classList.add("borna-typing");
    fetch("https://multi-ai-debate-bot.aminyosefian.workers.dev/borna-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text, history: history }),
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var reply = (data && data.reply) || "الان نتونستم جواب بدم؛ لطفاً دوباره بپرسید یا با شرکت تماس بگیرید: 03142695900";
        typing.remove();
        addMsg("bot", reply);
        history.push({ role: "user", text: text });
        history.push({ role: "bot", text: reply });
        history = history.slice(-6);
      })
      .catch(function () {
        typing.remove();
        addMsg("bot", "اتصال برقرار نشد؛ لطفاً دوباره بپرسید یا با شرکت تماس بگیرید: 03142695900");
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
