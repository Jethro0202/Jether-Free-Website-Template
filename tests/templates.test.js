const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const templatesDir = path.join(__dirname, "..", "templates");
const folders = fs.readdirSync(templatesDir, { withFileTypes: true }).filter((item) => item.isDirectory());

test("the collection contains 17 templates", () => {
  assert.equal(folders.length, 17);
});

test("every template has valid metadata and an index page", () => {
  for (const folder of folders) {
    const dir = path.join(templatesDir, folder.name);
    const metadata = JSON.parse(fs.readFileSync(path.join(dir, "template.json"), "utf8"));
    assert.equal(metadata.slug, folder.name, `${folder.name}: slug should match folder`);
    assert.ok(metadata.name, `${folder.name}: name is required`);
    assert.ok(fs.existsSync(path.join(dir, "index.html")), `${folder.name}: index.html is required`);
    assert.ok(fs.existsSync(path.join(dir, "README.md")), `${folder.name}: README.md is required`);
  }
});
