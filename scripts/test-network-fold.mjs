// PC > Network with and without UniFi: when UniFi is not in use the connect form is folded
// into a disclosure and the two UniFi lists are left out; in every other state nothing changes.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import vm from "node:vm";

const path = resolve(process.cwd(), "js/widgets/network.js");
let helpers = null;
const number = value => (value == null || value === "" || Number.isNaN(Number(value)) ? null : Number(value));
const runtime = {
  clamp(value, minimum, maximum) { return Math.min(maximum, Math.max(minimum, Number(value) || 0)); },
  escapeHtml(value) { return String(value ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); },
  emptyState(title, copy) { return `<div class="empty">${title} ${copy}</div>`; },
  formatRate(value) { return value == null ? "--" : `${value} Mbps`; },
  formatValue(value, unit) { return value == null ? "--" : `${value}${unit || ""}`; },
  liveRegionAttributes() { return ""; },
  metricCard(label, value, detail) { return `<article class="metric-card"><div class="metric-label">${label}</div><div class="metric-value">${value}</div><div>${detail}</div></article>`; },
  optionalNumber: number,
  statusPill(label, tone) { return `<span class="pill" data-tone="${tone}">${label}</span>`; },
  text(value, fallback = "") { return value == null || value === "" ? fallback : String(value); },
  registerHelpers(value) { helpers = value; }, registerRenderer() {}
};
vm.runInNewContext(readFileSync(path, "utf8"), { window: { InlineWidgets: { runtime } }, console, Promise, Math, Number, String, Boolean, Array, Object, Date }, { filename: path });
assert(helpers?.renderNetworkWidget && helpers?.unifiIsIdle && helpers?.normalizeNetworkSnapshot, "the Network widget must expose its renderer and the UniFi-in-use rule");

const { renderNetworkWidget: render, unifiIsIdle: idle, normalizeNetworkSnapshot: network } = helpers;
const pc = network({ status: "live", download: 212.4, upload: 18.9, ping: 14, type: "ethernet", name: "Ethernet", ipAddress: "192.168.1.20", gateway: "192.168.1.1", dnsServers: ["192.168.1.1"], healthTargetSource: "gateway" });
const unifi = extra => ({ configured: false, linked: false, detected: false, clients: { total: 0, wifi: 0, wired: 0 }, aps: [], topClients: [], ...extra });
const draw = (data, state = {}) => render(pc, data, "Live", "good", state);
const count = (html, needle) => html.split(needle).length - 1;

test("UniFi counts as in use when it is linked, saved, found on the network or waiting on a certificate", () => {
  assert.equal(idle(unifi(), {}), true);
  assert.equal(idle(unifi(), null), true);
  assert.equal(idle(unifi({ linked: true }), {}), false);
  assert.equal(idle(unifi({ configured: true }), {}), false, "saved details that failed to link still need the form in view");
  assert.equal(idle(unifi({ detected: true }), {}), false, "a console found on the network is worth showing");
  assert.equal(idle(unifi({ certificateTrustRequired: true, certificateThumbprint: "AB:CD" }), {}), false);
  assert.equal(idle(unifi(), { unifiTrust: { thumbprint: "AB:CD" } }), false);
  assert.equal(idle(unifi({ certificateTrustRequired: true, certificateThumbprint: "" }), {}), true, "nothing to review without a fingerprint");
});

test("not in use: the form sits in a disclosure that keeps its open state, and the UniFi lists are gone", () => {
  const html = draw(unifi());
  assert.ok(html.includes("network-command-grid--no-unifi"));
  assert.equal(count(html, "<details"), 1);
  assert.match(html, /<details class="network-unifi-fold"[^>]*data-preserve-open[^>]*>\s*<summary>/, "a refresh must not close it while someone is typing");
  assert.ok(!/<details[^>]*\sopen/.test(html), "closed until asked for");
  const fold = html.slice(html.indexOf("<details"), html.indexOf("</details>"));
  for (const name of ["host", "site", "username", "password"]) assert.ok(fold.includes(`name="${name}"`), `${name} is inside the disclosure`);
  assert.ok(fold.includes('type="submit"') && fold.includes(">Connect<"));
  assert.ok(!fold.includes("Forget"), "nothing saved, so nothing to forget");
  assert.ok(!html.includes("Top clients") && !html.includes("Access points") && !html.includes("Link UniFi"), "no cards that only say to link UniFi");
  assert.ok(!html.includes("network-unifi-kpis"), "no client and access point counts of zero");
  assert.ok(html.indexOf("network-adapter-card") < html.indexOf("network-unifi-card"), "the disclosure comes after Local path");
  for (const label of ["Download", "Upload", "Ping", "Adapter", "Local path", "Readiness"]) assert.ok(html.includes(label), `${label} is still shown`);
});

test("a typed draft and a failed attempt stay inside the disclosure", () => {
  const html = draw(unifi(), { unifiDraft: { host: "10.0.0.1", username: "admin" }, formMessage: "Could not reach the console.", formTone: "danger" });
  const fold = html.slice(html.indexOf("<details"), html.indexOf("</details>"));
  assert.ok(fold.includes('value="10.0.0.1"') && fold.includes('value="admin"'));
  assert.ok(fold.includes("Could not reach the console."));
});

test("linked: the full card and both lists, as before", () => {
  const html = draw(unifi({ configured: true, linked: true, detected: true, gateway: "Dream Machine", site: "default", clients: { total: 47, wifi: 31, wired: 16 }, aps: [{ name: "Office AP" }], topClients: [{ name: "NV7" }] }));
  assert.ok(!html.includes("network-command-grid--no-unifi") && !html.includes("<details"));
  assert.ok(html.includes('data-link-state="linked"') && html.includes("UniFi linked") && html.includes("network-unifi-kpis"));
  assert.ok(html.includes("Top clients") && html.includes("Access points") && html.includes("Office AP") && html.includes("NV7"));
  assert.ok(html.includes(">Update link<") && html.includes("Forget"));
  assert.ok(html.indexOf("network-unifi-card") < html.indexOf("network-adapter-card"), "card order is unchanged");
});

test("found, saved or under certificate review: the form is in plain view", () => {
  const found = draw(unifi({ detected: true }));
  assert.ok(found.includes("UniFi detected") && !found.includes("<details") && found.includes("Top clients"));
  const saved = draw(unifi({ configured: true }));
  assert.ok(saved.includes("Reconnect UniFi") && !saved.includes("<details") && saved.includes("Forget"));
  const review = draw(unifi({ certificateTrustRequired: true, certificateThumbprint: "AB:CD:EF", certificateSubject: "unifi.local" }));
  assert.ok(review.includes('data-link-state="review"') && review.includes("AB:CD:EF") && review.includes("Trust and connect") && !review.includes("<details"));
});

test("a failed request does not fold a UniFi setup the host last reported in use", () => {
  // After a failed request the panel holds an empty snapshot; unifiSeen is the host's last real answer.
  const failed = draw(unifi(), { unifiSeen: unifi({ linked: true, configured: true }) });
  assert.ok(!failed.includes("<details") && !failed.includes("network-command-grid--no-unifi"));
  assert.ok(failed.includes("Top clients") && failed.includes("Access points"));
  const saved = draw(unifi(), { unifiSeen: unifi({ configured: true }) });
  assert.ok(!saved.includes("<details"), "a saved setup stays in plain view too");
  const stillNone = draw(unifi(), { unifiSeen: unifi() });
  assert.ok(stillNone.includes("<details") && stillNone.includes("network-command-grid--no-unifi"), "last answer said not in use: stays folded");
  const firstFailure = draw(unifi(), {});
  assert.ok(firstFailure.includes("<details"), "before any answer the empty snapshot decides, as on first draw");
});
