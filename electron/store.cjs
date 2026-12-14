const fs = require('node:fs');
const path = require('node:path');

function getStorePath(userDataDir) {
  return path.join(userDataDir, 'data.json');
}

function loadStore(userDataDir) {
  const filePath = getStorePath(userDataDir);
  try {
    if (!fs.existsSync(filePath)) return {};
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveStorePatch(userDataDir, patch) {
  const filePath = getStorePath(userDataDir);
  const current = loadStore(userDataDir);
  const next = { ...current, ...patch, updatedAt: new Date().toISOString() };
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(next, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
  return next;
}

module.exports = {
  getStorePath,
  loadStore,
  saveStorePatch,
};
