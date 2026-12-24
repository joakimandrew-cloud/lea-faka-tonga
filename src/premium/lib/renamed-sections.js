// Sections whose heading was corrected on 2026-12-24 (audits/course-audit-2026-12), old address to new.
// A learner's saved place and any older link still name the old one.
export const RENAMED_SECTIONS = Object.freeze({
  7: {
    "the-noun-particle-ai": "the-noun-substitute-ai",
  },
  11: {
    "all-question-words-so-far": "question-words-so-far",
  },
  12: {
    "new-vocabulary": "words-from-earlier-lessons",
  },
  19: {
    "common-noun-subjects-e-he": "definite-common-noun-subjects-e-he",
    "quick-practice-passives-the-required-ne-and-postposed-pronoun-objects": "quick-practice-passives-the-required-pronoun-and-postposed-pronoun-objects",
  },
  22: {
    "all-aspect-markers-together": "all-the-markers-together",
  },
  23: {
    "emphatic-should-not-oku-totonu-ke-oua-naa": "a-second-should-not-oku-totonu-ke-oua-naa",
    "all-obligation-patterns": "the-main-obligation-patterns",
  },
  25: {
    "kau-vs-ngaahi-people-vs-actions": "kau-vs-ngaahi-people-vs-things",
  },
  27: {
    "hange-with-o-extended-uses": "hange-with-o-more-examples",
  },
  34: {
    "pehe-as-an-adverb-thus-like-this-like-that": "pehe-as-an-adjective-or-adverb-thus-like-this-like-that",
  },
  38: {
    "stronger-warning-telia-naa": "another-warning-form-telia-naa",
  },
  51: {
    "cardinal-pronouns-in-a-relative-sense": "personal-pronouns-in-a-relative-sense",
  },
})

export const currentSection = (lesson, id) => RENAMED_SECTIONS[lesson]?.[id] ?? id
