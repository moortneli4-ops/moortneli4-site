(function () {
  const host = location.hostname;
  if (host === "127.0.0.1" || host === "localhost") {
    window.SURVEY_API_BASE = "";
    return;
  }
  window.SURVEY_API_BASE = "https://moortneli4-id-api.netlify.app";
})();
