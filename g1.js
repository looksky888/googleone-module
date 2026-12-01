var body = ($response && $response.body) || "";
if (body) {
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

  // Google App (GSA / GoogleMobile) 走 com.google.GoogleMobile.30tb.m，Google One App 默认走 com.google.one.30tb.m
  var isGoogleMobile =
    /\bGSA\/|GoogleMobile/i.test(ua) ||
    /[?&]utm_source=(?:gsa|google[_-]?app)\b/i.test(url);
  var target30tb = isGoogleMobile
    ? "com.google.GoogleMobile.30tb.m"
    : "com.google.one.30tb.m";

  var out = body.replace(
    /(^|[^A-Za-z0-9._@%-])(g1\.ios\.30tb\.ai\.pro\.m|g1\.ios\.30tb\.m|g1\.ios\.20tb\.m\.v2)(?=$|[^A-Za-z0-9._-])/g,
    function (match, prefix, sku) {
      if (sku === "g1.ios.20tb.m.v2") return prefix + "g1.ios.20tb.m";
      return prefix + target30tb;
    }
  );

  $done(out !== body ? { body: out } : {});
} else {
  $done({});
}
