const PAUSE_RULE_ID_START = 10000;
const PAUSE_RULE_ID_END = 19999;
let pauseRulesUpdate = Promise.resolve();

function normalizeDomain(value) {
  if (typeof value !== "string") return null;
  const domain = value.trim().toLowerCase().replace(/\.$/, "");
  if (!domain || domain.length > 253 || domain.includes("/") || domain.includes(":")) return null;
  if (!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/.test(domain)) return null;
  return domain;
}

async function syncPauseRules(input) {
  const domains = [...new Set(input.map(normalizeDomain).filter(Boolean))].sort();
  if (domains.length > PAUSE_RULE_ID_END - PAUSE_RULE_ID_START + 1) {
    throw new Error("Too many paused sites");
  }

  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  const removeRuleIds = existing
    .filter((rule) => rule.id >= PAUSE_RULE_ID_START && rule.id <= PAUSE_RULE_ID_END)
    .map((rule) => rule.id);
  const addRules = domains.map((domain, index) => ({
    id: PAUSE_RULE_ID_START + index,
    priority: 100,
    action: { type: "allowAllRequests" },
    condition: { requestDomains: [domain], resourceTypes: ["main_frame", "sub_frame"] }
  }));

  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds, addRules });
  await chrome.storage.local.set({ pausedSites: domains });
  return domains;
}

function queuePauseRules(input) {
  const update = pauseRulesUpdate.then(() => syncPauseRules(input));
  pauseRulesUpdate = update.catch(() => {});
  return update;
}

chrome.runtime.onInstalled.addListener(async () => {
  const { pausedSites = [] } = await chrome.storage.local.get({ pausedSites: [] });
  await queuePauseRules(pausedSites);
});

chrome.runtime.onStartup.addListener(async () => {
  const { pausedSites = [] } = await chrome.storage.local.get({ pausedSites: [] });
  await queuePauseRules(pausedSites);
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "GET_STATE") {
    chrome.storage.local.get({ pausedSites: [] }).then(({ pausedSites }) => {
      sendResponse({ pausedSites });
    }).catch(() => sendResponse({ error: "Could not read settings" }));
    return true;
  }

  if (message?.type === "TOGGLE_SITE") {
    const domain = normalizeDomain(message.domain);
    if (!domain) {
      sendResponse({ error: "Invalid site" });
      return false;
    }

    const update = pauseRulesUpdate.then(async () => {
      const { pausedSites = [] } = await chrome.storage.local.get({ pausedSites: [] });
      const current = [...new Set(pausedSites.map(normalizeDomain).filter(Boolean))];
      const isPaused = current.includes(domain);
      const updated = isPaused ? current.filter((entry) => entry !== domain) : [...current, domain];
      const saved = await syncPauseRules(updated);
      return { isPaused: saved.includes(domain) };
    });
    pauseRulesUpdate = update.catch(() => {});
    update.then(sendResponse).catch(() => sendResponse({ error: "Could not update site settings" }));
    return true;
  }
});
