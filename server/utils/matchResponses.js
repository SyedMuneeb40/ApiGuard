function getKeysString(input) {
  // Agar string aayi hai (textarea se) to object bana lo
  const data = typeof input === "string" ? JSON.parse(input) : input;

  function extractKeys(item) {
    if (Array.isArray(item)) {
      return item.length > 0 ? [extractKeys(item[0])] : [];
    }

    if (item !== null && typeof item === "object") {
      const obj = {};
      Object.keys(item)
        .sort()
        .forEach((key) => {
          obj[key] = extractKeys(item[key]);
        });
      return obj;
    }
    return 0;
  }

  return JSON.stringify(extractKeys(data));
}

function isMatched(savedSchemaString, liveResponseData) {
  if (
    savedSchemaString === undefined ||
    savedSchemaString === null ||
    (typeof savedSchemaString === "string" && savedSchemaString.trim() === "")
  ) {
    return true;
  }
  return getKeysString(savedSchemaString) === getKeysString(liveResponseData);
}

export { getKeysString, isMatched };
