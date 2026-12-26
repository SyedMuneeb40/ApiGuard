export function buildLoginProjectData({
  userId,
  baseUrl,
  name,
  loginUrl,
  usernameField,
  passwordField,
  usernameKey,
  passwordKey,
  tokenPath,
}) {
  return {
    userId,
    baseUrl,
    name,
    auth: "login",
    loginUrl,
    usernameKey,
    passwordKey,
    tokenPath,
    encryptedSecret: [usernameField, passwordField],
  };
}
