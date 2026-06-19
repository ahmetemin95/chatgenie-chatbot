/* ============================================
   ChatGenie — AI Chatbot Widget (Enhanced)
   Rule-based intent matching, product cards,
   feedback, agent handoff, persistent history
   ============================================ */

(function () {
  "use strict";

  // --- Store products (for recommendation cards) ---
  var storeProducts = [
    { name: "ProDisplay 27\"", price: 549, tag: "-25%", icon: "🖥️" },
    { name: "NovaPad Pro", price: 399, tag: "New", icon: "📱" },
    { name: "SoundPro Max", price: 279, tag: "-30%", icon: "🎧" },
    { name: "KeyForce 75", price: 149, tag: "Best Seller", icon: "⌨️" },
    { name: "SmartFit Watch", price: 199, tag: "-15%", icon: "⌚" },
    { name: "CloudDrive 2TB", price: 89, tag: "Hot", icon: "💾" },
  ];

  // --- DOM refs ---
  var toggle = document.getElementById("chatToggle");
  var panel = document.getElementById("chatPanel");
  var closeBtn = document.getElementById("chatClose");
  var messagesEl = document.getElementById("chatMessages");
  var input = document.getElementById("chatInput");
  var sendBtn = document.getElementById("chatSend");
  var quickReplies = document.getElementById("quickReplies");
  var badge = document.getElementById("chatBadge");

  var isOpen = false;
  var isAgentMode = false;
  var proactiveShown = false;
  var STORAGE_KEY = "chatgenie_history";

  // --- Toggle chat ---
  function openChat() {
    isOpen = true;
    panel.classList.add("open");
    toggle.classList.add("active");
    badge.classList.add("hidden");
    input.focus();
  }

  function closeChat() {
    isOpen = false;
    panel.classList.remove("open");
    toggle.classList.remove("active");
  }

  toggle.addEventListener("click", function () {
    isOpen ? closeChat() : openChat();
  });
  closeBtn.addEventListener("click", closeChat);

  // --- Time helper ---
  function timeNow() {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  // --- Fake order ID ---
  function fakeOrderId() {
    return "TV-" + Math.random().toString(36).substring(2, 8).toUpperCase();
  }

  // --- Estimated delivery ---
  function estDelivery() {
    var d = new Date();
    d.setDate(d.getDate() + 3 + Math.floor(Math.random() * 3));
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  }

  // --- localStorage helpers ---
  function saveHistory() {
    try {
      var msgs = [];
      messagesEl.querySelectorAll(".message").forEach(function (el) {
        var bubble = el.querySelector(".msg-bubble");
        if (!bubble) return;
        msgs.push({
          sender: el.classList.contains("user") ? "user" : el.classList.contains("agent") ? "agent" : "bot",
          html: bubble.innerHTML,
        });
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(msgs));
    } catch (e) { /* ignore */ }
  }

  function loadHistory() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      var msgs = JSON.parse(raw);
      if (!msgs.length) return false;
      msgs.forEach(function (m) { addMessage(m.html, m.sender, true); });
      return true;
    } catch (e) { return false; }
  }

  function clearHistory() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* */ }
    messagesEl.innerHTML = "";
    addMessage(
      "Chat cleared! 🗑️ How can I help you?",
      "bot"
    );
    saveHistory();
  }

  // --- Add message ---
  function addMessage(html, sender, skipSave) {
    var wrapper = document.createElement("div");
    wrapper.classList.add("message", sender);

    var avatarEl = document.createElement("div");
    avatarEl.classList.add("msg-avatar");
    if (sender === "user") {
      avatarEl.textContent = "👤";
    } else if (sender === "agent") {
      avatarEl.textContent = "👩‍💼";
    } else {
      avatarEl.textContent = "🤖";
    }

    var contentWrap = document.createElement("div");
    contentWrap.style.maxWidth = "100%";

    var bubble = document.createElement("div");
    bubble.classList.add("msg-bubble");
    if (sender === "agent") bubble.classList.add("agent-bubble");
    bubble.innerHTML = html;

    var time = document.createElement("div");
    time.classList.add("msg-time");
    time.textContent = timeNow();

    contentWrap.appendChild(bubble);

    // Feedback buttons for bot/agent messages
    if (sender === "bot" || sender === "agent") {
      var fb = document.createElement("div");
      fb.classList.add("msg-feedback");
      fb.innerHTML = '<button class="fb-btn" data-vote="up" title="Helpful">👍</button><button class="fb-btn" data-vote="down" title="Not helpful">👎</button>';
      contentWrap.appendChild(fb);
    }

    contentWrap.appendChild(time);

    wrapper.appendChild(avatarEl);
    wrapper.appendChild(contentWrap);

    messagesEl.appendChild(wrapper);
    messagesEl.scrollTop = messagesEl.scrollHeight;

    if (!skipSave) saveHistory();
  }

  // --- Product recommendation cards ---
  function addProductCards(products) {
    var wrapper = document.createElement("div");
    wrapper.classList.add("message", "bot");

    var avatarEl = document.createElement("div");
    avatarEl.classList.add("msg-avatar");
    avatarEl.textContent = "🤖";

    var contentWrap = document.createElement("div");
    contentWrap.style.maxWidth = "100%";

    var bubble = document.createElement("div");
    bubble.classList.add("msg-bubble");
    bubble.innerHTML = "🛍️ Here are my top picks for you:";

    var carousel = document.createElement("div");
    carousel.classList.add("product-carousel");

    products.forEach(function (p) {
      var card = document.createElement("div");
      card.classList.add("product-rec-card");
      card.innerHTML =
        '<div class="rec-icon">' + p.icon + "</div>" +
        '<div class="rec-name">' + p.name + "</div>" +
        '<div class="rec-price">$' + p.price + ' <span class="rec-tag">' + p.tag + "</span></div>" +
        '<button class="rec-btn">View</button>';
      carousel.appendChild(card);
    });

    var time = document.createElement("div");
    time.classList.add("msg-time");
    time.textContent = timeNow();

    contentWrap.appendChild(bubble);
    contentWrap.appendChild(carousel);
    contentWrap.appendChild(time);
    wrapper.appendChild(avatarEl);
    wrapper.appendChild(contentWrap);

    messagesEl.appendChild(wrapper);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    saveHistory();
  }

  // --- Typing indicator ---
  function showTyping(agent) {
    var wrapper = document.createElement("div");
    wrapper.classList.add("message", agent ? "agent" : "bot");
    wrapper.id = "typingMsg";

    var avatarEl = document.createElement("div");
    avatarEl.classList.add("msg-avatar");
    avatarEl.textContent = agent ? "👩‍💼" : "🤖";

    var indicator = document.createElement("div");
    indicator.classList.add("typing-indicator");
    indicator.innerHTML = "<span></span><span></span><span></span>";

    wrapper.appendChild(avatarEl);
    wrapper.appendChild(indicator);
    messagesEl.appendChild(wrapper);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function hideTyping() {
    var el = document.getElementById("typingMsg");
    if (el) el.remove();
  }

  // --- Bot/agent reply with delay ---
  function botReply(text, delay, agent) {
    delay = delay || 800 + Math.random() * 600;
    showTyping(agent);
    setTimeout(function () {
      hideTyping();
      addMessage(text, agent ? "agent" : "bot");
    }, delay);
  }

  // --- Feedback toast ---
  function showToast(msg) {
    var toast = document.createElement("div");
    toast.classList.add("chat-toast");
    toast.textContent = msg;
    document.body.appendChild(toast);
    setTimeout(function () { toast.classList.add("show"); }, 50);
    setTimeout(function () {
      toast.classList.remove("show");
      setTimeout(function () { toast.remove(); }, 300);
    }, 2000);
  }

  // Feedback click handler
  messagesEl.addEventListener("click", function (e) {
    var btn = e.target.closest(".fb-btn");
    if (!btn) return;
    var fb = btn.parentElement;
    var vote = btn.getAttribute("data-vote");
    fb.innerHTML = vote === "up" ? "👍 Thanks!" : "👎 Noted";
    fb.classList.add("fb-done");
    showToast(vote === "up" ? "Thanks for the feedback! 🙏" : "Sorry about that. I'll improve! 📝");
  });

  // --- Intent engine (expanded) ---
  var intents = [
    {
      keywords: ["track", "order", "where is my", "package", "shipment", "delivery status"],
      response: function () {
        var id = fakeOrderId();
        return '📦 I found your recent order <strong>' + id + '</strong>.<br><br>' +
          '🟢 Status: <strong>In Transit</strong><br>' +
          '📍 Last update: Distribution center, Istanbul<br>' +
          '📅 Estimated delivery: ' + estDelivery() + '<br><br>' +
          'Need anything else about this order?';
      },
    },
    {
      keywords: ["return", "refund", "send back", "exchange", "money back"],
      response:
        '↩️ Our return policy:<br><br>' +
        '• <strong>30-day</strong> return window from delivery date<br>' +
        '• Items must be in original packaging<br>' +
        '• Free return shipping on defective items<br>' +
        '• Refunds processed within <strong>3-5 business days</strong><br><br>' +
        'To start a return, go to <strong>My Orders → Return Item</strong> or I can help you right here!',
    },
    {
      keywords: ["shipping", "deliver", "how long", "ship time", "free shipping", "cost of shipping"],
      response:
        '🚚 Our shipping options:<br><br>' +
        '• <strong>Standard</strong> (5-7 days): Free on orders over $50<br>' +
        '• <strong>Express</strong> (2-3 days): $9.99<br>' +
        '• <strong>Next Day</strong>: $19.99<br><br>' +
        'We ship to 40+ countries worldwide. 🌍',
    },
    {
      keywords: ["human", "agent", "real person", "speak to someone", "support team", "representative"],
      response: function () {
        // Trigger agent handoff
        setTimeout(function () {
          isAgentMode = true;
          addMessage(
            '🔔 <strong>Agent Selin</strong> has joined the chat.<br>' +
            '<span style="color:#34d399;font-size:0.75rem;">Live support agent</span>',
            "bot"
          );
          setTimeout(function () {
            botReply(
              "Hi! 👋 I'm Selin from the support team. I can see your conversation history. How can I help?",
              1200,
              true
            );
          }, 800);
        }, 2500);

        return '👤 I\'ll connect you with a support agent.<br><br>' +
          '⏱️ Estimated wait time: <strong>~2 minutes</strong><br><br>' +
          'Connecting now...';
      },
    },
    {
      keywords: ["recommend", "suggest", "best", "popular", "top", "what should i buy", "trending"],
      response: function () {
        // Show product cards
        var picks = storeProducts.sort(function () { return 0.5 - Math.random(); }).slice(0, 3);
        setTimeout(function () { addProductCards(picks); }, 1200);
        return "Let me find the best picks for you! 🔍";
      },
    },
    {
      keywords: ["price", "cost", "how much", "discount", "coupon", "promo", "sale", "deal"],
      response:
        '💰 Current promotions:<br><br>' +
        '• <strong>SUMMER40</strong> — 40% off select electronics<br>' +
        '• <strong>FREESHIP</strong> — Free shipping on any order<br>' +
        '• <strong>BUNDLE15</strong> — 15% off when you buy 3+ items<br><br>' +
        'Apply codes at checkout. Say <strong>"recommend"</strong> and I\'ll suggest products! 🛍️',
    },
    {
      keywords: ["hello", "hi", "hey", "good morning", "good afternoon", "howdy", "sup"],
      response:
        'Hey there! 👋 Welcome to TechVault.<br><br>How can I help you today? You can ask me about:<br>' +
        '• 📦 Order tracking<br>• 🚚 Shipping info<br>• ↩️ Returns & refunds<br>• 💰 Current deals<br>• 🛍️ Product recommendations',
    },
    {
      keywords: ["thank", "thanks", "thx", "appreciate", "helpful"],
      response: 'You\'re welcome! 😊 Glad I could help.<br><br>Anything else you need? I\'m here 24/7!',
    },
    {
      keywords: ["payment", "pay", "credit card", "visa", "mastercard", "paypal", "apple pay"],
      response:
        '💳 We accept:<br><br>' +
        '• Visa / Mastercard / Amex<br>• PayPal<br>• Apple Pay & Google Pay<br>' +
        '• Bank transfer (orders over $500)<br><br>' +
        'All payments are secured with <strong>256-bit SSL encryption</strong>. 🔒',
    },
    {
      keywords: ["warranty", "guarantee", "broken", "defective", "damage"],
      response:
        '🛡️ Our warranty coverage:<br><br>' +
        '• <strong>1-year</strong> standard warranty on all electronics<br>' +
        '• <strong>2-year</strong> extended warranty available at checkout<br>' +
        '• Covers manufacturing defects & hardware failures<br><br>' +
        'If your item arrived damaged, we\'ll send a replacement within <strong>48 hours</strong>!',
    },
    // --- NEW INTENTS ---
    {
      keywords: ["hours", "open", "close", "business hours", "working hours", "when are you open"],
      response:
        '🕐 Our operating hours:<br><br>' +
        '• <strong>Mon–Fri:</strong> 9:00 AM – 9:00 PM<br>' +
        '• <strong>Saturday:</strong> 10:00 AM – 7:00 PM<br>' +
        '• <strong>Sunday:</strong> 11:00 AM – 5:00 PM<br><br>' +
        'Online chat support is available <strong>24/7</strong>! 💬',
    },
    {
      keywords: ["location", "store", "address", "where", "visit", "showroom"],
      response:
        '📍 Our locations:<br><br>' +
        '• <strong>Main Store:</strong> 42 Tech Avenue, Istanbul 34000<br>' +
        '• <strong>Showroom:</strong> Silicon Mall, Level 3, Ankara<br><br>' +
        'We\'re primarily an online store — browse & order right here on TechVault.com! 🌐',
    },
    {
      keywords: ["cancel", "cancel order", "stop order", "void"],
      response:
        '❌ To cancel an order:<br><br>' +
        '1. Go to <strong>My Orders</strong><br>' +
        '2. Select the order → <strong>Cancel</strong><br><br>' +
        '⚠️ Orders can only be cancelled within <strong>1 hour</strong> of placing. After that, you can request a return once delivered.<br><br>' +
        'Need me to look up a specific order?',
    },
    {
      keywords: ["account", "login", "sign in", "register", "password", "forgot"],
      response:
        '🔐 Account help:<br><br>' +
        '• <strong>Forgot password?</strong> → Use "Reset Password" on the login page<br>' +
        '• <strong>New account?</strong> → Click "Sign Up" — takes 30 seconds<br>' +
        '• <strong>Locked out?</strong> → Contact us with your email and we\'ll unlock it<br><br>' +
        'Your account data is secured with 2FA. 🔒',
    },
    {
      keywords: ["size", "sizing", "fit", "dimensions", "specs", "specification"],
      response:
        '📏 Product specifications are listed on each product page under <strong>"Specs"</strong> tab.<br><br>' +
        'For wearables: size charts are available with each listing.<br>' +
        'For electronics: dimensions, weight, and compatibility are detailed.<br><br>' +
        'Want specs for a specific product? Just tell me the name!',
    },
    {
      keywords: ["stock", "availability", "in stock", "out of stock", "restock", "when available"],
      response: function () {
        var inStock = storeProducts.filter(function () { return Math.random() > 0.2; });
        return '📦 Stock status:<br><br>' +
          inStock.map(function (p) { return '• ' + p.icon + ' <strong>' + p.name + '</strong> — In Stock'; }).join('<br>') +
          '<br><br>Items sell fast during the Summer Sale! 🔥';
      },
    },
    {
      keywords: ["clear", "reset", "start over", "new chat"],
      response: function () {
        setTimeout(clearHistory, 500);
        return "Clearing chat history... 🗑️";
      },
    },
  ];

  // Match intent
  function matchIntent(text) {
    var lower = text.toLowerCase();
    for (var i = 0; i < intents.length; i++) {
      for (var j = 0; j < intents[i].keywords.length; j++) {
        if (lower.includes(intents[i].keywords[j])) {
          var resp = intents[i].response;
          return typeof resp === "function" ? resp() : resp;
        }
      }
    }
    return null;
  }

  // Fallback
  var fallbacks = [
    'I\'m not sure I understand that. Could you rephrase? You can also try one of the quick options below! 👇',
    'Hmm, I don\'t have info on that yet. Try asking about orders, shipping, returns, or deals!',
    'I\'m still learning! For complex questions, I can connect you with a human agent. Just say <strong>"talk to human"</strong>. 🙂',
  ];
  var fallbackIndex = 0;

  function getFallback() {
    var fb = fallbacks[fallbackIndex % fallbacks.length];
    fallbackIndex++;
    return fb;
  }

  // --- Handle user input ---
  function handleSend() {
    var text = input.value.trim();
    if (!text) return;

    addMessage(text, "user");
    input.value = "";

    if (isAgentMode) {
      // Agent mode: simulate agent replies
      var agentReplies = [
        "I understand your concern. Let me look into that for you right away.",
        "I've checked your account and found the issue. Let me fix it now.",
        "Done! I've applied a 10% courtesy discount to your next order. Anything else?",
        "You're welcome! Feel free to reach out anytime. Have a great day! 🙂",
      ];
      var reply = agentReplies[Math.min(Math.floor(Math.random() * agentReplies.length), agentReplies.length - 1)];
      botReply(reply, 1500, true);
      return;
    }

    var response = matchIntent(text) || getFallback();
    botReply(response);
  }

  sendBtn.addEventListener("click", handleSend);
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter") handleSend();
  });

  // --- Quick replies ---
  quickReplies.addEventListener("click", function (e) {
    var btn = e.target.closest(".quick-btn");
    if (!btn) return;
    var msg = btn.getAttribute("data-msg");
    input.value = msg;
    handleSend();
  });

  // --- Welcome + history restore ---
  var welcomed = false;
  var origOpen = openChat;
  openChat = function () {
    origOpen();
    if (!welcomed) {
      welcomed = true;
      var hadHistory = loadHistory();
      if (!hadHistory) {
        setTimeout(function () {
          addMessage(
            'Hi! 👋 I\'m <strong>ChatGenie</strong>, your AI assistant.<br><br>' +
            'I can help you with orders, shipping, returns, recommendations, and more. What can I do for you?',
            "bot"
          );
        }, 400);
      }
    }
  };

  // --- Proactive message (after 5s if not opened) ---
  setTimeout(function () {
    if (!isOpen && !proactiveShown) {
      proactiveShown = true;
      badge.textContent = "1";
      badge.classList.remove("hidden");

      // Show floating bubble
      var proactive = document.createElement("div");
      proactive.classList.add("proactive-bubble");
      proactive.innerHTML = 'Need help? 👋 <span class="proactive-close">✕</span>';
      toggle.parentElement.appendChild(proactive);

      setTimeout(function () { proactive.classList.add("show"); }, 100);

      // Auto-hide after 8s
      setTimeout(function () {
        proactive.classList.remove("show");
        setTimeout(function () { proactive.remove(); }, 300);
      }, 8000);

      // Close on click
      proactive.querySelector(".proactive-close").addEventListener("click", function (e) {
        e.stopPropagation();
        proactive.classList.remove("show");
        setTimeout(function () { proactive.remove(); }, 300);
      });

      proactive.addEventListener("click", function () {
        proactive.remove();
        openChat();
      });
    }
  }, 5000);
})();
