import { test } from "node:test";
import assert from "node:assert/strict";
import {
  bank,
  rules,
  outcome,
  versionForFilingDate,
  practiceQueue,
} from "../client/src/lib/civics";

test("filing cutoff preserves the older eligible bank", () => {
  assert.equal(versionForFilingDate("2025-10-19"), "2008");
  assert.equal(versionForFilingDate("2025-10-20"), "2025");
  assert.equal(versionForFilingDate("2026-01-01"), "2025");
});
for (const version of ["2008", "2025"] as const) {
  test(`${version}: complete, distinct bank and 20 official special questions`, () => {
    const questions = bank(version);
    assert.equal(questions.length, version === "2008" ? 100 : 128);
    assert.deepEqual(
      questions.map((q) => q.number),
      Array.from({ length: questions.length }, (_, i) => i + 1),
    );
    assert.equal(new Set(questions.map((q) => q.id)).size, questions.length);
    assert.equal(bank(version, true).length, 20);
    for (const q of questions) {
      assert.ok(q.text);
      assert.ok(q.category);
      assert.ok(q.answers.length);
      assert.ok(
        q.answers.every(
          (a) =>
            a.trim() && !/\b\d+ of 19\b/.test(a) && !a.includes("asterisk"),
        ),
      );
    }
    assert.equal(questions.filter((q) => q.local).length, 4);
  });
  for (const special of [false, true])
    test(`${version}/${special}: all reachable pass/fail stopping boundaries`, () => {
      const r = rules(version, special);
      // Enumerate the decision tree, stopping whenever an officer would stop.
      function walk(answers: boolean[]) {
        const result = outcome(version, special, answers),
          correct = answers.filter(Boolean).length;
        if (result) {
          assert.equal(result, correct >= r.pass ? "passed" : "failed");
          assert.ok(answers.length <= r.max);
          return;
        }
        assert.ok(answers.length < r.max);
        if (answers.length < r.max) {
          walk([...answers, true]);
          walk([...answers, false]);
        }
      }
      walk([]);
      assert.equal(
        outcome(version, special, Array(r.pass - 1).fill(true)),
        null,
      );
      assert.equal(
        outcome(version, special, Array(r.pass).fill(true)),
        "passed",
      );
      assert.equal(
        outcome(version, special, Array(r.fail).fill(false)),
        "failed",
      );
    });
}
test("adaptive recall orders missed, unseen and recalled without duplicates", () => {
  const q = bank("2008").slice(0, 3);
  const queue = practiceQueue(q, {
    [q[0].id]: { attempts: 2, correct: 2, missed: false },
    [q[2].id]: { attempts: 1, correct: 0, missed: true },
  });
  assert.deepEqual(
    queue.map((x) => x.id),
    [q[2].id, q[1].id, q[0].id],
  );
  assert.ok(!bank("2008").some((q) => q.id.startsWith("2025:")));
});
test("verified federal answers replace PDF placeholders; local answers stay location dependent", () => {
  assert.deepEqual(bank("2025").find((q) => q.number === 38)?.answers, [
    "Donald J. Trump",
    "Donald Trump",
    "Trump",
  ]);
  assert.ok(
    bank("2008")
      .find((q) => q.number === 20)
      ?.answers[0].includes("Answers will vary"),
  );
  assert.ok(
    bank("2025")
      .find((q) => q.number === 29)
      ?.answers[0].includes("Answers will vary"),
  );
});

test("invalid filing dates are rejected", () => {
  assert.throws(() => versionForFilingDate("2025-02-30"));
  assert.throws(() => versionForFilingDate("October 20, 2025"));
});
