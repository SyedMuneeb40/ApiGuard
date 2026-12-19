const authenticated = (req, res, next) => {
  if (!req.session?.userId) {
    res.status(401);
    throw new Error("User not authenticated");
  }
  next();
};

export default authenticated;
