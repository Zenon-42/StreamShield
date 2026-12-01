(() => {
  "use strict";

  const host = location.hostname.toLowerCase();
  const isYouTube = host === "youtube.com" || host.endsWith(".youtube.com");
  const isSpotify = host === "open.spotify.com";
  if (!isYouTube && !isSpotify) return;

  let paused = false;
  let pauseStateReady = false;
  let timer = null;

  function applyPausedSites(pausedSites) {
    paused = pausedSites.some((domain) => host === domain || host.endsWith(`.${domain}`));
    pauseStateReady = true;
    if (paused) stopHelpers();
    else startHelpers();
  }

  function stopHelpers() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  function startHelpers() {
    if (!pauseStateReady || paused || timer !== null) return;
    timer = setInterval(handlePlayerAds, 500);
  }

  function handlePlayerAds() {
    if (paused) return;

    if (isYouTube) {
      const player = document.querySelector(".html5-video-player.ad-showing");
      const video = player?.querySelector("video.html5-main-video");
      if (!player || !video) return;

      video.muted = true;
      const skip = player.querySelector(
        ".ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytp-skip-ad-button"
      );
      if (skip && !skip.disabled) skip.click();
      return;
    }

    const widget = document.querySelector('[data-testid="now-playing-widget"]');
    const description = widget?.innerText || "";
    const isAd = /\badvertisement\b/i.test(description) ||
      Boolean(widget?.querySelector('a[href*="/ad/"]'));
    if (!isAd) return;

    document.querySelectorAll("audio, video").forEach((media) => {
      media.muted = true;
      // Do not seek: Spotify may use a shared stream or a non-seekable ad segment.
    });
  }

  chrome.storage.local.get({ pausedSites: [] })
    .then(({ pausedSites }) => applyPausedSites(pausedSites))
    .catch(() => {
      // If settings cannot be read, leave the site untouched.
      pauseStateReady = true;
    });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.pausedSites) {
      applyPausedSites(changes.pausedSites.newValue || []);
    }
  });
})();
