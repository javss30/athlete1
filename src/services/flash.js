function flashMiddleware(req, res, next) {
  if (!req.session) return next();
  if (!req.session.flash) req.session.flash = [];

  res.locals.flash = req.session.flash;
  req.flash = (type, message) => {
    req.session.flash.push({ type, message });
  };
  res.locals.consumeFlash = () => {
    const all = req.session.flash;
    req.session.flash = [];
    return all;
  };
  next();
}

module.exports = { flashMiddleware };

