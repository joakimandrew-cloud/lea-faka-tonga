/**
 * Which taps count as right. A key can name more than one good answer ("*ki* (or
 * *mei*)"), so an item has one main answer, `correct`, and may have `alsoCorrect`.
 */
export const rightOptions = item => [item.correct, ...(item.alsoCorrect ?? [])]

export const isRightOption = (item, option) => rightOptions(item).includes(option)

/** The right option the learner picked, or null while the item is unsolved. */
export const rightPick = (item, tries = []) => tries.find(option => isRightOption(item, option)) ?? null
