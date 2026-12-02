let cachedApp = null;
let loadError = null;

function getApp() {
  if (cachedApp) return cachedApp;
  try {
    const mod = require('../dist-server/app');
    cachedApp = mod.default || mod;
    return cachedApp;
  } catch (err) {
    loadError = err;
    console.error('Failed to load Express app:', err);
    return null;
  }
}

module.exports = (req, res) => {
  const app = getApp();
  if (!app) {
    return res.status(500).json({
      success: false,
      code: 'SERVER_BOOTSTRAP_ERROR',
      message: loadError ? loadError.message : 'Unable to load server application',
    });
  }
  return app(req, res);
};
