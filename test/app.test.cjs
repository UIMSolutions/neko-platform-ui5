const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const manifest = require("../webapp/manifest.json");
const router = require("../cf/xs-app.json");
const read = file => fs.readFileSync("webapp/" + file, "utf8");

test("serve the UI5 runtime locally with authenticated routes", () => {
  assert.match(read("index.html"), /src="resources\/sap-ui-core.js"/);
  assert.ok(read("index.html").includes(manifest["sap.app"].id));
  assert.equal(router.authenticationMethod, "route");
  for (const route of router.routes) {
    assert.equal(route.authenticationType, "xsuaa");
    if (route.destination) assert.equal(route.csrfProtection, true);
  }
  assert.equal(router.routes.at(-1).localDir, "dist");
  assert.ok(!router.routes.filter(r => r.destination).some(r => new RegExp(r.source).test("/admin")));
});

function moduleFrom(path, deps, globals = {}) {
  let exported;
  const sap = {ui: {define: (_, factory) => { exported = factory(...deps); }}};
  vm.runInNewContext(read(path), {sap, ...globals});
  return exported;
}

test("missing login never opens a demo session", async () => {
  for (const status of [404, 405, 401, 429]) {
    const session = moduleFrom("model/session.js", [class {
      setData() { assert.fail("unexpected sign-in"); }
    }], {fetch:async (_, options) => {
      if (options.method === "GET") return {ok:true,headers:new Map([["x-csrf-token","test"]])};
      assert.equal(options.headers["X-CSRF-Token"], "test");
      return {status,ok:false};
    }});
    await assert.rejects(session.login("test","test"), e => e.code ===
      ({401:"credentials",429:"locked"}[status] || "unavailable"));
  }
});

test("OData metadata and batch use the intended destination", () => {
  const source = manifest["sap.app"].dataSources.mainService;
  assert.equal(source.settings.odataVersion, "4.0");
  assert.match(read(source.settings.localUri), /EntityContainer/);
  const path = new URL(source.uri, "https://example.org/").pathname;
  assert.equal(path, "/odata/v4/platform/");
  for (const suffix of ["$metadata", "$batch"]) {
    assert.equal(router.routes.find(r => new RegExp(r.source).test(path + suffix)).destination, "neko-platform");
  }
});
