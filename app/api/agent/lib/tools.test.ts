// Run: npm run test:agent
import { test } from "node:test";
import assert from "node:assert/strict";
import { pickFallback } from "./tools";

const row = (district_key: string, sido: string, sigungu: string, mapping_type = "merged") =>
  ({ district_key, sido, sigungu, mapping_type });

test("부천시 in a split year resolves to the merged unit", () => {
  const fb = pickFallback([
    row("경기도|부천시", "경기도", "부천시소사구"),
    row("경기도|부천시", "경기도", "부천시오정구"),
    row("경기도|부천시", "경기도", "부천시원미구"),
  ]);
  assert.deepEqual(fb, { resolved: {
    key: "경기도|부천시", mapping: "merged",
    published: ["경기도|부천시소사구", "경기도|부천시오정구", "경기도|부천시원미구"],
  } });
});

test("청주 prefix resolves to 청주시권", () => {
  const fb = pickFallback([
    row("충청북도|청주시권", "충청북도", "청주시상당구"),
    row("충청북도|청주시권", "충청북도", "청주시흥덕구"),
  ]);
  assert.ok(fb && "resolved" in fb && fb.resolved.key === "충청북도|청주시권");
});

test("prefix spanning two units is ambiguous, never guessed", () => {
  const fb = pickFallback([
    row("강원특별자치도|고성군", "강원특별자치도", "고성군", "identical"),
    row("경상남도|고성군", "경상남도", "고성군", "identical"),
  ]);
  assert.deepEqual(fb, { ambiguous: ["강원특별자치도|고성군", "경상남도|고성군"] });
});

test("no rows -> null (caller raises NOT_FOUND)", () => {
  assert.equal(pickFallback([]), null);
});

test("single identical row keeps identical mapping", () => {
  const fb = pickFallback([row("세종특별자치시|세종특별자치시", "세종특별자치시", "세종특별자치시", "identical")]);
  assert.ok(fb && "resolved" in fb && fb.resolved.mapping === "identical");
});
