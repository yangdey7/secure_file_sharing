// middlewares/authMiddleware.js

function ensureAuthenticated(req, res, next) {
  if (req.session && req.session.user) {
    // User is logged in
    return next();
  } else {
    // Redirect to login if not authenticated
    return res.redirect('/login.html');
  }
}

module.exports = ensureAuthenticated;
