const fs = require('fs');
const path = require('path');

const peopleDir = path.join(__dirname, 'people');
const manifestPath = path.join(__dirname, 'manifest.json');

function readJSON(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    throw new Error(`Invalid JSON: ${err.message}`);
  }
}

function validatePerson(data, filename) {
  const errors = [];

  // Required: name
  if (typeof data.name !== 'string' || !data.name.trim()) {
    errors.push('Missing/invalid "name" (non-empty string required).');
  }

  // Required: Active Post
  if (!Object.prototype.hasOwnProperty.call(data, 'Active Post')) {
    errors.push('Missing "Active Post" (boolean required).');
  } else if (typeof data['Active Post'] !== 'boolean') {
    errors.push('"Active Post" must be a boolean.');
  }

  // Required: date
  if (!data.date || !/^\d{4}-\d{2}-\d{2}$/.test(data.date)) {
    errors.push('Missing/invalid "date" (must be YYYY-MM-DD).');
  }

  // Optional: tags
  if (data.tags !== undefined) {
    if (!Array.isArray(data.tags) || !data.tags.every(t => typeof t === 'string')) {
      errors.push('"tags" must be an array of strings if provided.');
    }
  }

  // Optional: image
  if (data.image !== undefined && typeof data.image !== 'string') {
    errors.push('"image" must be a string (URL) if provided.');
  }

  // Optional: links
  if (data.links !== undefined) {
    if (!Array.isArray(data.links) || !data.links.every(
      l => l && typeof l === 'object' &&
           (l.label === undefined || typeof l.label === 'string') &&
           (typeof l.url === 'string' && l.url.trim().length > 0)
    )) {
      errors.push('"links" must be an array of { label?, url } with url as non-empty string.');
    }
  }

  return errors;
}

function buildManifest() {
  if (!fs.existsSync(peopleDir)) {
    throw new Error(`Missing people directory at ${peopleDir}`);
  }

  const files = fs.readdirSync(peopleDir).filter(f => f.endsWith('.json'));
  const manifest = [];
  const problems = [];

  for (const file of files) {
    const fullPath = path.join(peopleDir, file);
    try {
      const data = readJSON(fullPath);
      const errs = validatePerson(data, file);
      if (errs.length) {
        problems.push(`${file}:\n  - ${errs.join('\n  - ')}`);
        continue; // skip invalid entries
      }

      manifest.push({
        filename: file,
        name: data.name.trim(),
        activePost: data['Active Post'] === true,
        date: data.date
      });
    } catch (err) {
      problems.push(`${file}:\n  - ${err.message}`);
    }
  }

  // Sort: active first, then by date (newest first), then by name
  manifest.sort((a, b) => {
    if (a.activePost !== b.activePost) return a.activePost ? -1 : 1;
    if (a.date && b.date) {
      const diff = new Date(b.date) - new Date(a.date);
      if (diff !== 0) return diff;
    }
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  });

  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

  console.log(`✅ Manifest generated with ${manifest.length} valid entr${manifest.length === 1 ? 'y' : 'ies'}.`);
  if (problems.length) {
    console.warn(`⚠ Skipped ${problems.length} file(s) due to validation errors:\n` + problems.join('\n'));
  }
}

buildManifest();
