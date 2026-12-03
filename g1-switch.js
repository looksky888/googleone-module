(function () {
  var CONFIG_KEY = "g1.switch.config.v1";
  var LAST_KEY = "g1.switch.last.v1";
  var DEFAULT_TO = "com.google.Gmail.30tb.m";
  var DEFAULT_FROM = "g1.ios.20tb.m.v2";

  var PRESETS = [
    { label: "Gmail App", sku: "com.google.Gmail.30tb.m", note: "在 Gmail 内打开升级页" },
    { label: "Chrome 浏览器", sku: "com.google.chrome.ios.30tb.m", note: "在 iOS Chrome 内打开升级页" },
    { label: "Google App (彩色G)", sku: "com.google.GoogleMobile.30tb.m", note: "在 Google App 内打开升级页" },
    { label: "Google Maps (地图)", sku: "com.google.Maps.30tb.m", note: "在 Google Maps 内打开升级页" },
    { label: "Google Calendar (日历)", sku: "com.google.calendar.30tb.m", note: "在 Google Calendar 内打开升级页" },
    { label: "Google One App", sku: "com.google.one.30tb.m", note: "在 Google One App 内打开升级页" },
    { label: "自动识别客户端 (Auto)", sku: "auto", note: "按请求头识别 App，未识别时默认 Gmail" },
    { label: "暂停改写 (原样放行)", sku: "off", note: "不修改任何商品 ID，用于对比排查" }
  ];

  var FROM_OPTIONS = [
    { label: "仅改 20TB 月付按钮 (推荐)", val: "g1.ios.20tb.m.v2" },
    { label: "同时改 20TB + 30TB 按钮", val: "both_ultra" },
    { label: "仅改 30TB 月付按钮", val: "g1.ios.30tb.ai.pro.m" },
    { label: "仅改 AI Pro 2TB 月付按钮", val: "g1.ios.2tb.ai.m" }
  ];

  function readStore(key) {
    try {
      if (typeof $persistentStore !== "undefined" && $persistentStore.read) {
        return $persistentStore.read(key);
      }
      if (typeof $prefs !== "undefined" && $prefs.valueForKey) {
        return $prefs.valueForKey(key);
      }
    } catch (e) {}
    return null;
  }

  function writeStore(key, val) {
    try {
      if (typeof $persistentStore !== "undefined" && $persistentStore.write) {
        return $persistentStore.write(val, key);
      }
      if (typeof $prefs !== "undefined" && $prefs.setValueForKey) {
        return $prefs.setValueForKey(val, key);
      }
    } catch (e) {}
    return false;
  }

  function escHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function parseQuery(url) {
    var q = {};
    var idx = url.indexOf("?");
    if (idx === -1) return q;
    var parts = url.slice(idx + 1).split("#")[0].split("&");
    for (var i = 0; i < parts.length; i++) {
      if (!parts[i]) continue;
      var eq = parts[i].indexOf("=");
      var k = eq === -1 ? parts[i] : parts[i].slice(0, eq);
      var v = eq === -1 ? "" : parts[i].slice(eq + 1);
      try {
        q[decodeURIComponent(k.replace(/\+/g, " "))] = decodeURIComponent(v.replace(/\+/g, " "));
      } catch (e) {}
    }
    return q;
  }

  function isValidToken(s) {
    return typeof s === "string" && /^[A-Za-z0-9._-]{2,120}$/.test(s);
  }

  var cfg = { to: DEFAULT_TO, from: DEFAULT_FROM };
  try {
    var raw = readStore(CONFIG_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && isValidToken(parsed.to)) cfg.to = parsed.to;
      if (parsed && isValidToken(parsed.from)) cfg.from = parsed.from;
    }
  } catch (e) {}

  var reqUrl = typeof $request === "object" && $request && $request.url ? $request.url : "";
  var query = parseQuery(reqUrl);
  var savedMsg = "";
  var errMsg = "";

  if (query.to || query.from) {
    var nextTo = query.to ? query.to.trim() : cfg.to;
    var nextFrom = query.from ? query.from.trim() : cfg.from;
    if (!isValidToken(nextTo) || !isValidToken(nextFrom)) {
      errMsg = "商品 ID 格式不合法，仅允许字母、数字、点、下划线与横线。";
    } else {
      cfg.to = nextTo;
      cfg.from = nextFrom;
      if (writeStore(CONFIG_KEY, JSON.stringify(cfg))) {
        savedMsg = "已切换生效！请划掉对应 App 后台并重新进入升级页。";
      } else {
        errMsg = "本地存储写入失败，请检查代理软件脚本存储权限。";
      }
    }
  }

  var last = null;
  try {
    var rawLast = readStore(LAST_KEY);
    if (rawLast) last = JSON.parse(rawLast);
  } catch (e) {}

  var presetHtml = "";
  for (var i = 0; i < PRESETS.length; i++) {
    var p = PRESETS[i];
    var active = cfg.to === p.sku;
    var cls = active ? "btn active" : "btn";
    var badge = active ? "<span class=\"tag\">当前生效</span>" : "";
    presetHtml +=
      "<a class=\"" + cls + "\" href=\"/switch?to=" + encodeURIComponent(p.sku) + "\">" +
      "<div class=\"row\"><strong>" + escHtml(p.label) + "</strong>" + badge + "</div>" +
      "<div class=\"sku\">" + escHtml(p.sku) + "</div>" +
      "<div class=\"note\">" + escHtml(p.note) + "</div>" +
      "</a>";
  }

  var fromHtml = "";
  for (var j = 0; j < FROM_OPTIONS.length; j++) {
    var f = FROM_OPTIONS[j];
    var fActive = cfg.from === f.val;
    fromHtml +=
      "<a class=\"chip" + (fActive ? " chip-on" : "") + "\" href=\"/switch?from=" + encodeURIComponent(f.val) + "\">" +
      escHtml(f.label) + " <code>" + escHtml(f.val) + "</code></a>";
  }

  var lastHtml = "<div class=\"muted\">暂无抓包记录，先打开任意 Google 系 App 的升级页即可看到命中状态。</div>";
  if (last && typeof last === "object") {
    var seenChips = "";
    if (Array.isArray(last.seen) && last.seen.length) {
      for (var sIdx = 0; sIdx < last.seen.length; sIdx++) {
        var sId = String(last.seen[sIdx]);
        seenChips +=
          "<a class=\"mini\" href=\"/switch?from=" + encodeURIComponent(sId) + "\">" + escHtml(sId) + "</a> ";
      }
    } else {
      seenChips = "无";
    }
    lastHtml =
      "<div class=\"kv\"><span>最近请求：</span><code>" + escHtml(last.url) + "</code> (" + escHtml(last.at) + ")</div>" +
      "<div class=\"kv\"><span>替换结果：</span><strong>" +
      (last.to === "off"
        ? "已暂停改写"
        : escHtml(last.from) + " → " + escHtml(last.to) + "（命中 " + Number(last.hits || 0) + " 处）") +
      "</strong></div>" +
      "<div class=\"kv\"><span>页面发现的源 ID（点击可设为源按钮）：</span><div style=\"margin-top:6px\">" + seenChips + "</div></div>";
  }

  var html =
    "<!doctype html><html lang=\"zh-CN\"><head><meta charset=\"utf-8\">" +
    "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,maximum-scale=1\">" +
    "<title>Google One SKU 切换面板</title>" +
    "<style>" +
    "body{font-family:-apple-system,BlinkMacSystemFont,sans-serif;background:#f4f6f9;color:#111;margin:0;padding:16px;line-height:1.45}" +
    ".wrap{max-width:560px;margin:0 auto}" +
    ".card{background:#fff;border-radius:14px;padding:14px 16px;margin-bottom:14px;box-shadow:0 1px 4px rgba(0,0,0,.06)}" +
    "h1{font-size:18px;margin:0 0 8px}h2{font-size:15px;margin:0 0 10px;color:#333}" +
    ".ok{background:#e8f8ee;color:#0b6b2f;border:1px solid #b7ebc9;padding:10px 12px;border-radius:10px;margin-bottom:12px;font-weight:600;font-size:14px}" +
    ".err{background:#fdecec;color:#a61b1b;border:1px solid #f5c2c2;padding:10px 12px;border-radius:10px;margin-bottom:12px;font-size:14px}" +
    ".cur{font-size:13px;color:#444;background:#f8fafc;padding:10px;border-radius:10px;border:1px solid #e2e8f0}" +
    ".cur code{color:#0969da;font-weight:600;word-break:break-all}" +
    ".btn{display:block;text-decoration:none;color:inherit;border:1.5px solid #e2e8f0;border-radius:12px;padding:11px 13px;margin-bottom:9px;background:#fff}" +
    ".btn.active{border-color:#0969da;background:#f0f7ff}" +
    ".row{display:flex;justify-content:space-between;align-items:center}" +
    ".tag{background:#0969da;color:#fff;font-size:11px;padding:2px 8px;border-radius:99px}" +
    ".sku{font-family:ui-monospace,Menlo,monospace;font-size:12.5px;color:#0969da;margin-top:3px;word-break:break-all}" +
    ".note{font-size:12px;color:#666;margin-top:2px}" +
    ".chip{display:block;text-decoration:none;color:#333;border:1px solid #d0d7de;border-radius:10px;padding:8px 10px;margin-bottom:7px;font-size:13px;background:#fff}" +
    ".chip-on{border-color:#0969da;background:#f0f7ff;color:#0969da;font-weight:600}" +
    "code{font-family:ui-monospace,Menlo,monospace;font-size:12px}" +
    "input{width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;margin-bottom:8px;font-family:ui-monospace,Menlo,monospace}" +
    "button{width:100%;padding:10px;border:0;border-radius:9px;background:#0969da;color:#fff;font-size:14px;font-weight:600}" +
    ".kv{font-size:12.5px;margin-bottom:6px;color:#333;word-break:break-all}" +
    ".muted{font-size:12.5px;color:#666}" +
    ".mini{display:inline-block;text-decoration:none;background:#eef2ff;color:#3730a3;padding:3px 7px;border-radius:6px;font-family:ui-monospace,Menlo,monospace;font-size:11.5px;margin:2px 4px 2px 0}" +
    "</style></head><body><div class=\"wrap\">" +
    (savedMsg ? "<div class=\"ok\">✅ " + escHtml(savedMsg) + "</div>" : "") +
    (errMsg ? "<div class=\"err\">⚠️ " + escHtml(errMsg) + "</div>" : "") +
    "<div class=\"card\"><h1>Google One 30TB 本机切换面板</h1>" +
    "<div class=\"cur\">当前源按钮：<code>" + escHtml(cfg.from) + "</code><br>当前目标 ID：<code>" + escHtml(cfg.to) + "</code></div></div>" +
    "<div class=\"card\"><h2>1. 点选目标 App 的 30TB 商品 ID（点完即生效）</h2>" + presetHtml + "</div>" +
    "<div class=\"card\"><h2>2. 选择要替换的页面源按钮（单按钮避免报错）</h2>" + fromHtml + "</div>" +
    "<div class=\"card\"><h2>3. 自定义任意商品 ID</h2>" +
    "<form method=\"GET\" action=\"/switch\">" +
    "<input name=\"from\" value=\"" + escHtml(cfg.from) + "\" placeholder=\"源按钮 ID，如 g1.ios.20tb.m.v2\">" +
    "<input name=\"to\" value=\"" + escHtml(cfg.to) + "\" placeholder=\"目标商品 ID，如 com.google.Gmail.30tb.m\">" +
    "<button type=\"submit\">保存自定义规则</button></form></div>" +
    "<div class=\"card\"><h2>4. 最近一次页面拦截诊断</h2>" + lastHtml +
    "<div style=\"margin-top:8px\"><a href=\"/switch\" style=\"font-size:12.5px;color:#0969da\">刷新面板状态</a></div></div>" +
    "</div></body></html>";

  $done({
    response: {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate"
      },
      body: html
    }
  });
})();
