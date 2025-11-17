import { Link as LinkIcon, Loader2 } from 'lucide-react'

type QuizGeneratorFormProps = {
  url: string
  numQuestions: number
  loading: boolean
  error: string | null
  onUrlChange: (url: string) => void
  onNumQuestionsChange: (num: number) => void
  onGenerate: () => void
}

export default function QuizGeneratorForm({
  url,
  numQuestions,
  loading,
  error,
  onUrlChange,
  onNumQuestionsChange,
  onGenerate,
}: QuizGeneratorFormProps) {
  return (
    <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl p-8 mb-12">
      <h3 className="text-2xl font-bold text-white mb-4">Generate New Quiz</h3>
      <div className="flex flex-col gap-3 md:flex-row">
        <div className="flex-1 relative">
          <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="url"
            value={url}
            onChange={(e) => onUrlChange(e.target.value)}
            placeholder="https://example.com/article"
            className="w-full pl-10 pr-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
            disabled={loading}
          />
        </div>
        <div className="flex items-center gap-2 md:w-auto w-full">
          <span className="text-xs font-medium text-gray-300">
            Number of questions:
          </span>
          <button
            type="button"
            onClick={() => onNumQuestionsChange(5)}
            disabled={loading}
            className={`px-3 py-2 rounded-md text-xs font-semibold border transition-all ${
              numQuestions === 5
                ? 'bg-cyan-500 border-cyan-400 text-white'
                : 'bg-slate-900 border-slate-600 text-gray-300 hover:bg-slate-800'
            }`}
          >
            5
          </button>
          <button
            type="button"
            onClick={() => onNumQuestionsChange(10)}
            disabled={loading}
            className={`px-3 py-2 rounded-md text-xs font-semibold border transition-all ${
              numQuestions === 10
                ? 'bg-cyan-500 border-cyan-400 text-white'
                : 'bg-slate-900 border-slate-600 text-gray-300 hover:bg-slate-800'
            }`}
          >
            10
          </button>
          <button
            type="button"
            onClick={() => onNumQuestionsChange(25)}
            disabled={loading}
            className={`px-3 py-2 rounded-md text-xs font-semibold border transition-all ${
              numQuestions === 25
                ? 'bg-cyan-500 border-cyan-400 text-white'
                : 'bg-slate-900 border-slate-600 text-gray-300 hover:bg-slate-800'
            }`}
          >
            25
          </button>
        </div>
        <button
          onClick={onGenerate}
          disabled={!url || loading}
          className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-all shadow-lg shadow-cyan-500/50 disabled:shadow-none flex items-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
            </>
          ) : (
            'Generate Quiz'
          )}
        </button>
      </div>
      {error && (
        <div className="mt-4 p-4 bg-red-500/10 border border-red-500/50 rounded-lg text-red-400">
          {error}
        </div>
      )}
    </div>
  )
}
