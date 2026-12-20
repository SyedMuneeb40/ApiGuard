export const buildApiKeyHeader = (headerName, decryptedToken) => {
  if (!headerName || !decryptedToken) {
    throw new ApiError(
      400,
      "Header Name and Decrypted Token are required to build the API Key header",
    );
  }

  const cleanHeader = headerName.toLowerCase().trim();
  const finalValue = decryptedToken.trim();

  if (
    cleanHeader === "authorization" &&
    !/^(Bearer|Basic|ApiKey)\s+/i.test(finalValue)
  ) {
    finalValue = `Bearer ${finalValue}`;
  }
  return { [cleanHeader]: finalValue };
};
