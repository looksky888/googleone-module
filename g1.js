var body = ($response && $response.body) || "";
if (typeof body === "string" && body) {
  var req = typeof $request === "object" && $request ? $request : {};
  var url = req.url || "";
  var headers = req.headers || {};
  var ua = headers["User-Agent"] || headers["user-agent"] || "";
  if (!ua) {
    for (var k in headers) {
      if (k.toLowerCase() === "user-agent") {
        ua = String(headers[k] || "");
        break;
      }
    }
  }

  var target30tb = "com.google.one.30tb.m";
  if (/\bGmail\b|com\.google\.Gmail/i.test(ua) || /[?&]utm_source=gmail\b/i.test(url)) {
    target30tb = "com.google.Gmail.30tb.m";
  } else if (/\bGSA\/|GoogleMobile/i.test(ua) || /[?&]utm_source=(?:gsa|google[_-]?app)\b/i.test(url)) {
    target30tb = "com.google.GoogleMobile.30tb.m";
  }

  var out = body.replace(
    /(^|[^A-Za-z0-9._@%-])(g1(?:\.|\\u002e|\\x2e)ios(?:\.|\\u002e|\\x2e)(?:20tb(?:\.|\\u002e|\\x2e)m(?:\.|\\u002e|\\x2e)v2|30tb(?:\.|\\u002e|\\x2e)ai(?:\.|\\u002e|\\x2e)pro(?:\.|\\u002e|\\x2e)m|30tb(?:\.|\\u002e|\\x2e)m))(?=$|(?!\\u002e|\\x2e)[^A-Za-z0-9._-])/gi,
    function (match, prefix, sku) {
      var normalized = sku.replace(/\\u002e|\\x2e/gi, ".").toLowerCase();
      if (normalized === "g1.ios.20tb.m.v2") {
        return prefix + "com.google.Gmail.30tb.m";
      }
      return prefix + target30tb;
    }
  );

  $done(out !== body ? { body: out } : {});
} else {
  $done({});
}
