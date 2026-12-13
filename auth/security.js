const crypto = require("node:crypto");

function safeTokenEqual(sent, expected) {
  if (typeof sent !== "string" || typeof expected !== "string" || !sent || !expected) return false;
  const sentBuffer = Buffer.from(sent, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");
  if (sentBuffer.length !== expectedBuffer.length) return false;
  return crypto.timingSafeEqual(sentBuffer, expectedBuffer);
}

module.exports = { safeTokenEqual };
