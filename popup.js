document.addEventListener("DOMContentLoaded", async () => {
  const domainText = document.getElementById("domainText");
  const toggleBtn = document.getElementById("toggleBtn");
  const statusPill = document.getElementById("statusPill");
  const statusText = document.getElementById("statusText");
  const stateText = document.getElementById("stateText");
  const siteState = document.getElementById("siteState");
  const message = document.getElementById("message");

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let domain;
  try {
    const currentUrl = new URL(tab?.url);
    if (!['http:', 'https:'].includes(currentUrl.protocol)) throw new Error("Unsupported URL");
    domain = currentUrl.hostname.toLowerCase();
  } catch (_) {
    domainText.textContent = "Unsupported page";
    toggleBtn.disabled = true;
    statusText.textContent = "Unavailable";
    statusPill.classList.add("paused");
    return;
  }
  domainText.textContent = domain;

  function updateUI(isPaused) {
    statusText.textContent = isPaused ? "Paused here" : "Active";
    statusPill.classList.toggle("paused", isPaused);
    toggleBtn.classList.toggle("paused", isPaused);
    toggleBtn.querySelector(".button-icon").textContent = isPaused ? "↻" : "Ⅱ";
    toggleBtn.querySelector("span:last-child").textContent = isPaused ? "Resume on this site" : "Pause on this site";
    stateText.textContent = isPaused ? "Filtering is paused on this site" : "Filtering is active on this site";
    siteState.classList.toggle("paused-copy", isPaused);
    siteState.querySelector(".state-icon").textContent = isPaused ? "Ⅱ" : "✓";
  }

  chrome.runtime.sendMessage({ type: "GET_STATE" }, (result) => {
    if (chrome.runtime.lastError || result?.error) {
      message.textContent = "Could not read settings. Reload the extension and try again.";
      toggleBtn.disabled = true;
      return;
    }
    const paused = (result?.pausedSites || []).some((site) => domain === site || domain.endsWith(`.${site}`));
    updateUI(paused);
  });

  toggleBtn.addEventListener("click", () => {
    toggleBtn.disabled = true;
    chrome.runtime.sendMessage({ type: "TOGGLE_SITE", domain }, (result) => {
      if (chrome.runtime.lastError || result?.error) {
        message.textContent = result?.error || "Could not update settings.";
        toggleBtn.disabled = false;
        return;
      }
      message.textContent = "Reloading this tab to apply the change...";
      updateUI(result.isPaused);
      chrome.tabs.reload(tab.id);
    });
  });
});
