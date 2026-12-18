export const sessionCreate = async (req, user) => {
  return new Promise((resolve, reject) => {
    //remove old session and make new one
    req.session.regenerate((err) => {
      if (err) {
        return reject(err);
      }

      req.session.userId = user._id;
      req.session.role = user.role;

      req.session.save((err) => {
        if (err) {
          return reject(err);
        }
        resolve();
      });
    });
  });
};

export const sessionDestroy = async (req) => {
  return new Promise((resolve, reject) => {
    if (!req.session.userId) return reject(new Error("User Not Logged In"));

    req.session.destroy((err) => {
      if (err) return reject(err);
      resolve();
    });
  });
};
