import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import * as serverFmt from "../src/lib/format.js";

// 問題 5：web/fmt.js 必須由 build 從 src/lib/format.js 產生，輸出要與後端完全一致
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const webFmtPath = join(root, "web/fmt.js");

if (!existsSync(webFmtPath)) {
  execFileSync(process.execPath, [join(root, "scripts/build.js")], { stdio: "inherit" });
}
assert.ok(existsSync(webFmtPath), "web/fmt.js 不存在，build 未產生");

const webFmt = await import(pathToFileURL(webFmtPath).href);

test("web/fmt.js 只匯出 fmtMoney / fmtDate / fmtTime", () => {
  assert.deepEqual(Object.keys(webFmt).sort(), ["fmtDate", "fmtMoney", "fmtTime"]);
});

test("fmtMoney：前後端輸出一致", () => {
  for (const v of [1234567, 260.4]) {
    assert.equal(webFmt.fmtMoney(v), serverFmt.fmtMoney(v));
  }
});

test("fmtDate：前後端輸出一致", () => {
  for (const v of ["2026-10-31T14:20:00", new Date(2026, 11, 1)]) {
    assert.equal(webFmt.fmtDate(v), serverFmt.fmtDate(v));
  }
});

test("fmtTime：前後端輸出一致", () => {
  for (const v of ["2026-10-31T09:05:00", "2026-10-31T23:59:00"]) {
    assert.equal(webFmt.fmtTime(v), serverFmt.fmtTime(v));
  }
});
