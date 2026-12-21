import {useState} from 'react'
import type {Entry} from '../lib/data'
import {choices, train, valid, type Example} from '../lib/learn'

export function examples(list: Entry[]) {
  const data: Example[] = []
  for (const row of list.slice().reverse()) {
    const x = row.analysis?.vector
    if (row.area || !x || row.vote === undefined) continue
    const item = {x, label: row.vote}
    if (valid(item)) data.push(item)
  }
  return data
}

export function Feedback({
  entry,
  history,
  save,
}: {
  entry: Entry
  history: Entry[]
  save: (vote?: number) => void
}) {
  const [selected, setSelected] = useState(entry.vote ?? -1)
  const [consent, setConsent] = useState(false)
  const x = entry.analysis?.vector
  if (!x || entry.area) return null

  // Exclude the current photo and duplicate feature vectors from the preview.
  const other = examples(history.filter(e => e !== entry)).filter(r => r.x.join(',') !== x.join(','))
  const personal = train(other)
  const match = personal.predict(x)
  const total = train(examples(history)).size

  return (
    <section className="learning">
      <strong>Aprendizado pessoal · {total} {total === 1 ? 'exemplo' : 'exemplos'}</strong>
      {personal.size > 0 && (
        <p>
          {match < 0
            ? 'Sem correspondência clara com suas outras fotos.'
            : `Parece com fotos que você marcou como “${choices[match]}”.`}{' '}
          Essa comparação usa apenas as suas marcações.
        </p>
      )}
      <h2>Como você percebe sua pele nesta foto?</h2>
      <p>Sua resposta é opcional. Ela personaliza as comparações neste aparelho e não altera a avaliação do AAINA.</p>
      {choices.map((label, i) => (
        <button
          className="answer"
          key={label}
          onClick={() => setSelected(i)}
          aria-pressed={selected === i}
        >
          {label}{selected === i ? ' ✓' : ''}
        </button>
      ))}
      {entry.vote !== undefined && <p role="status">Exemplo salvo · {choices[entry.vote]}</p>}
      {selected !== entry.vote && (
        <>
          <label className="flex items-start gap-3 py-4">
            <input
              className="size-5 shrink-0"
              type="checkbox"
              checked={consent}
              onChange={e => setConsent(e.target.checked)}
            />
            Autorizo usar a cor e a textura desta foto e minha resposta para treinar meu modelo local. Posso retirar depois.
          </label>
          <button
            className="primary"
            disabled={!consent || selected < 0}
            onClick={() => {
              save(selected)
              setConsent(false)
            }}
          >
            Treinar com esta foto
          </button>
        </>
      )}
      {entry.vote !== undefined && (
        <button
          className="link"
          onClick={() => {
            save()
            setSelected(-1)
            setConsent(false)
          }}
        >
          Retirar do treino
        </button>
      )}
    </section>
  )
}
