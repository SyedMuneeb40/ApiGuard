export const getJwtFromResponse = async (authtype, tokenPath, response) => {
  if (authtype === "login") {
    if (!tokenPath || tokenPath.trim() === "") {
      throw new ApiError(
        400,
        "Token path is required for login authentication of project Api's",
      );
    }
    if (tokenPath === "token") {
      return response?.token;
    } else if (tokenPath === "accessToken") {
      return response?.accessToken;
    } else if (tokenPath === "data.token") {
      return response?.data?.token;
    } else if (tokenPath === "data.accessToken") {
      return response?.data?.accessToken;
    } else if (tokenPath === "user.auth.jwt") {
      return response?.user?.auth?.jwt;
    } else {
      throw new ApiError(
        400,
        "Invalid token path provided. Please provide a valid token path.",
      );
    }
  }
};
