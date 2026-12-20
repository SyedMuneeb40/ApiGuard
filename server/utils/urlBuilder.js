function normalizeProtocol(url) {
  let clean = String(url).trim();
  clean = clean.replace(/^(?:https?:?\/*\s*)+/i, (match) => {
    return /^http(?!s)/i.test(match) ? "http://" : "https://";
  });

  if (!/^https?:\/\//i.test(clean)) {
    clean = `https://${clean}`;
  }
  return clean;
}

function buildSafeUrl(baseUrl, loginUrl = "") {
  if (!baseUrl || typeof baseUrl !== "string") {
    throw new Error("Base URL is required");
  }

  try {
    const baseObj = new URL(normalizeProtocol(baseUrl));
    const baseOrigin = baseObj.origin;
    const basePath = baseObj.pathname.replace(/\/+$/, "");

    let rawLogin = String(loginUrl).trim();
    let finalPath = "";

    const looksLikeFullUrl =
      /^https?:?\/*/i.test(rawLogin) ||
      rawLogin.toLowerCase().startsWith(baseObj.hostname.toLowerCase());

    if (looksLikeFullUrl) {
      const loginObj = new URL(normalizeProtocol(rawLogin));

      if (loginObj.hostname.toLowerCase() === baseObj.hostname.toLowerCase()) {
        finalPath = `${loginObj.pathname}${loginObj.search}`;
      } else {
        loginObj.pathname = loginObj.pathname.replace(/\/{2,}/g, "/");
        return loginObj.href;
      }
    } else {
      finalPath = rawLogin;
    }

    const combinedPath = `${basePath}/${finalPath}`
      .replace(/\/{2,}/g, "/")
      .replace(/\/+$/, "");

    const resultUrl = new URL(combinedPath || "/", baseOrigin);
    return resultUrl.href;
  } catch (error) {
    throw new Error(
      `Invalid URL: baseUrl="${baseUrl}", loginUrl="${loginUrl}"`,
    );
  }
}

// Check output:
const completeLoginUrl = buildSafeUrl(
  "https:google.com",
  "https:/https://google.com/api/login/ahmed",
);
console.log(completeLoginUrl); //

export default {
  normalizeProtocol,
  buildSafeUrl,
};

export { normalizeProtocol, buildSafeUrl };
