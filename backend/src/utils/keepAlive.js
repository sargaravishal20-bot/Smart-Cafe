function startKeepAlive() {
  const externalUrl = process.env.RENDER_EXTERNAL_URL;
  if (!externalUrl) return;

  const healthUrl = `${externalUrl.replace(/\/$/, "")}/api/health`;
  const FOURTEEN_MINUTES = 14 * 60 * 1000;

  setInterval(() => {
    fetch(healthUrl)
      .then((res) => {
        if (!res.ok) {
          console.warn(`Keep-alive ping returned ${res.status}`);
        }
      })
      .catch((err) => {
        console.warn("Keep-alive ping failed:", err.message);
      });
  }, FOURTEEN_MINUTES);
}

module.exports = { startKeepAlive };
