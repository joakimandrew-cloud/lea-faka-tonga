// Practice owns copies of the missed questions. Their original order and the
// full-quiz answer indices remain intact for the review and any full retake.
export function resultAction(right, total) {
  if (right === total) return 'next'
  return right / total < 0.6 ? 'study' : 'practice'
}

export function shuffleOptions(question, random = Math.random) {
  const options = [...question.options]
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const tmp = options[i]
    options[i] = options[j]
    options[j] = tmp
  }
  // A retry must never reproduce the entire original layout by chance.
  if (options.length > 1 && options.every((o, i) => o === question.options[i])) {
    options.push(options.shift())
  }
  const letters = new Map(options.map((option, i) => [option.label, question.options[i].label]))
  // The explanation in Lesson 39, Q10 points at a letter in the original.
  const relabel = text => text.replace(/\b(option|choice|answer) ([A-D])\b/gi,
    (match, word, letter) => letters.has(letter) ? word + ' ' + letters.get(letter) : match)
  return {
    ...question,
    options: options.map(option => ({
      ...option, label: letters.get(option.label), explanation: relabel(option.explanation),
    })),
  }
}

export function practiceQuestions(questions, answers, random = Math.random) {
  return questions.filter((q, i) => !q.options[answers[i]]?.correct).map(q => shuffleOptions(q, random))
}
