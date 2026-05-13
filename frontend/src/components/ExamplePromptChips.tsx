interface ExamplePromptChipsProps {
  prompts: string[]
  onSelect: (prompt: string) => void
}

export function ExamplePromptChips({ prompts, onSelect }: ExamplePromptChipsProps) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {prompts.map((prompt) => (
        <button
          key={prompt}
          type="button"
          onClick={() => onSelect(prompt)}
          className="focus-ring rounded-full border border-clinical-100 bg-clinical-50 px-4 py-2 text-left text-sm font-medium text-clinical-700 transition hover:border-clinical-200 hover:bg-clinical-100"
        >
          {prompt}
        </button>
      ))}
    </div>
  )
}
