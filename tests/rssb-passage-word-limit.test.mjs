// RSMSSB LDC marks only 400 Hindi / 500 English words: the passage is exactly that long, typing stops after the last
// word and the server marks against the same limited passage (owner's report, 30 Nov 2026).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { countTypedWords, limitPassageToWords } from "../lib/typing-curriculum.ts";

test("a longer passage is cut after its Nth word, keeping its paragraphs", () => {
  const passage = "one two three\n\nfour five six seven";
  assert.equal(limitPassageToWords(passage, 5), "one two three\n\nfour five");
  assert.equal(countTypedWords(limitPassageToWords(passage, 5)), 5);
});

test("a shorter passage continues from its beginning up to N words", () => {
  assert.equal(limitPassageToWords("a b c", 7), "a b c a b c a");
});

test("a passage of exactly N words is unchanged", () => {
  assert.equal(limitPassageToWords("  a b c  ", 3), "a b c");
});

test("typed words are counted by whitespace", () => {
  assert.equal(countTypedWords(""), 0);
  assert.equal(countTypedWords("राम  श्याम\nसीता "), 3);
});

test("the typing screen and the server both limit a fixed-length board's passage", () => {
  const screen = readFileSync(new URL("../app/typing/_components/configurable-typing-exam.tsx", import.meta.url), "utf8");
  assert.match(screen, /const boardWordLimit = showPassageWordCount \? boardPassageWordLimit\(preset\) : undefined;/);
  assert.match(screen, /boardWordLimit \? limitPassageToWords\(passage, boardWordLimit\)/);
  assert.match(screen, /if \(boardWordLimit && countTypedWords\(value\) > boardWordLimit\)/);
  assert.match(screen, /const repeatWhenFinished = !boardWordLimit &&/);
  const server = readFileSync(new URL("../app/tests/actions.ts", import.meta.url), "utf8");
  assert.match(server, /const boardWordLimit = boardPassageWordLimit\(preset\);/);
  assert.match(server, /const limitedPassage = boardWordLimit \? limitPassageToWords\(resolvedPassage, boardWordLimit\)/);
  assert.match(server, /const passageRounds = !boardWordLimit &&/);
});
