/* Borna AI chatbot — footer of btpvalve.ir (2026-12-15).
   Valve-only assistant «برنا»; backend is a Cloudflare Worker route
   (/borna-chat) that calls Gemini server-side, so it works from Iran IPs. */
(function () {
  var inner = document.querySelector(".site-footer .footer-inner");
  if (!inner || inner.querySelector(".borna-chat")) return;

  // Move all existing footer columns to the left as one group;
  // the chatbot takes the right side.
  var cols = document.createElement("div");
  cols.className = "footer-cols";
  Array.prototype.slice.call(inner.children).forEach(function (c) { cols.appendChild(c); });

  var chat = document.createElement("div");
  chat.className = "borna-chat";
  chat.innerHTML =
    '<div class="borna-chat-head">' +
      '<span class="borna-chat-avatar" aria-hidden="true">ب</span>' +
      '<div><strong>برنا</strong><small>دستیار هوش مصنوعی شیرهای صنعتی</small></div>' +
    "</div>" +
    '<div class="borna-chat-msgs" aria-live="polite"></div>' +
    '<div class="borna-chat-chips">' +
      '<button type="button">محصولات برنا چیه؟</button>' +
      '<button type="button">برای بخار چه شیری مناسبه؟</button>' +
      '<button type="button">شیر پروانه‌ای کجا کاربرد داره؟</button>' +
    "</div>" +
    '<form class="borna-chat-form">' +
      '<input type="text" maxlength="1000" placeholder="درباره شیرها بپرسید…" aria-label="سؤال درباره شیرها">' +
      '<button type="submit">ارسال</button>' +
    "</form>";

  inner.appendChild(chat);
  inner.appendChild(cols);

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

  addMsg("bot", "سلام! من «برنا» هستم، دستیار هوش مصنوعی برنا تجهیز پارسیان. درباره شیرهای صنعتی و محصولاتمون هر سؤالی داری بپرس.");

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
