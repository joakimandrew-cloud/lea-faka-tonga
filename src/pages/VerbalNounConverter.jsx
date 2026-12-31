import DrillFrame from '../drills/DrillFrame'
import VerbalNounConverterCore from '../drills/VerbalNounConverterCore'
import { drillEyebrow, drillLesson } from '../drills/drill-eyebrow'

export default function VerbalNounConverter() {
  return (
    <DrillFrame
      backTo="/drills"
      lessonNum={drillLesson('verbal-noun-converter')}
      eyebrow={drillEyebrow('verbal-noun-converter')}
      title="Convert the subject to a possessive."
      blurb={
        <>
          When a verb phrase is nominalized (turned into a noun phrase),
          its subject becomes a possessive pronoun before the verbal
          noun. <em>Naʻá ne lau ʻa e tohí</em> (he read the book)
          becomes <em>ʻi heʻene lau ʻa e tohí</em> (when he read the
          book). Pick the right form for each pronoun.
        </>
      }
      aside={
        <>
          <h2 className="pcs-lesson-heading">Verbal noun possessives</h2>
          <p>
            In these examples, write <em>he</em> together with a possessive beginning with <em>ʻe</em>.
            This gives <em>heʻeku</em>, <em>heʻene</em>, <em>heʻenau</em> and <em>heʻemau</em>.
          </p>
          <p>
            Leave out <em>he</em> before <em>hoʻo</em>, as in <em>ʻi hoʻo ngāue</em>.
            Keep <em>hoʻo</em>, <em>hoʻomo</em> and <em>hoʻomou</em> separate from the preceding word.
          </p>
          <p className="pcs-lesson-foot">
            <strong>Which class?</strong> The class follows whether the
            possessor is the <em>doer</em> or the <em>object</em> of the
            underlying verb. When the possessor does the action, use the
            ʻe-class: <em>heʻene lau</em> (his reading, the reading he
            does). When the possessor is what is acted on, use the
            ho-class: <em>hoku tokoni ʻe Sēmisi</em> (my being helped by
            Sēmisi).
          </p>
        </>
      }
    >
      <VerbalNounConverterCore />
    </DrillFrame>
  )
}
