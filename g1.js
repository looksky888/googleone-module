var body = ($response && $response.body) || "";
if (typeof body === "string" && body) {
  // 页面不同套餐按钮 -> 对应宿主 App 的 30TB SKU
  var SKU_MAP = {
    "g1.ios.20tb.m.v2": "com.google.Gmail.30tb.m",          // Ultra 20TB 月付 -> Gmail
    "g1.ios.30tb.ai.pro.m": "com.google.GoogleMobile.30tb.m", // Ultra 30TB 月付 -> Google App
    "g1.ios.30tb.m": "com.google.GoogleMobile.30tb.m",
    "g1.ios.2tb.ai.m": "com.google.chrome.ios.30tb.m",      // AI Pro 2TB 月付 -> Chrome
    "g1.ios.2tb.ai.a": "com.google.Maps.30tb.m",            // AI Pro 2TB 年付 -> Google Maps
    "g1.ios.2tb.ai.y": "com.google.Maps.30tb.m",
    "g1.ios.100gb.m": "com.google.calendar.30tb.m",         // 100GB 月付 -> Google Calendar
    "g1.ios.2tb.m": "com.google.one.30tb.m"                 // 普通 2TB 月付 -> Google One
  };

  var out = body.replace(
    /(^|[^A-Za-z0-9._@%-])(g1(?:\.|\\u002e|\\x2e)ios(?:\.|\\u002e|\\x2e)[A-Za-z0-9_-]+(?:(?:\.|\\u002e|\\x2e)[A-Za-z0-9_-]+)*)(?=$|(?!\\u002e|\\x2e)[^A-Za-z0-9._-])/gi,
    function (match, prefix, rawSku) {
      var key = rawSku.replace(/\\u002e|\\x2e/gi, ".").toLowerCase();
      var target = SKU_MAP[key];
      return target ? prefix + target : match;
    }
  );

  $done(out !== body ? { body: out } : {});
} else {
  $done({});
}
