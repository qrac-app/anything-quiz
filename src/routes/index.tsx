import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { CheckCircle2, Link as LinkIcon, Loader2, XCircle } from 'lucide-react'
import type { Quiz } from '@/api/quiz'
import { generateQuizFromUrl } from '@/api/quiz'

export const Route = createFileRoute('/')({ component: App })

function App() {
  const [url, setUrl] = useState('')
  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [userAnswers, setUserAnswers] = useState<Array<number | null>>([])
  const [showResults, setShowResults] = useState(false)

  const handleGenerateQuiz = async () => {
    if (!url) return

    setLoading(true)
    setError(null)
    setQuiz(null)
    setUserAnswers([])
    setShowResults(false)

    try {
      const result = await generateQuizFromUrl({ data: { url } })
      setQuiz(result)
      setUserAnswers(new Array(result.questions.length).fill(null))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate quiz')
    } finally {
      setLoading(false)
    }
  }

  const handleAnswerSelect = (questionIndex: number, answerIndex: number) => {
    const newAnswers = [...userAnswers]
    newAnswers[questionIndex] = answerIndex
    setUserAnswers(newAnswers)
  }

  const handleSubmit = () => {
    setShowResults(true)
  }

  const calculateScore = () => {
    if (!quiz) return 0
    let correct = 0
    quiz.questions.forEach((q, i) => {
      if (userAnswers[i] === q.correctAnswer) {
        correct++
      }
    })
    return correct
  }

  const allQuestionsAnswered = () => {
    return userAnswers.every((answer) => answer !== null)
  }

  const resetQuiz = () => {
    setQuiz(null)
    setUrl('')
    setUserAnswers([])
    setShowResults(false)
    setError(null)
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900">
      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* URL Input Section */}
        {!quiz && !loading && (
          <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl p-8 mb-8">
            <label className="block text-sm font-medium text-gray-300 mb-3">
              Enter webpage URL
            </label>
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <LinkIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com/article"
                  className="w-full pl-11 pr-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                  onKeyPress={(e) => e.key === 'Enter' && handleGenerateQuiz()}
                />
              </div>
              <button
                onClick={handleGenerateQuiz}
                disabled={!url}
                className="px-6 py-3 bg-cyan-500 hover:bg-cyan-600 disabled:bg-slate-700 disabled:text-gray-500 text-white font-semibold rounded-lg transition-colors shadow-lg shadow-cyan-500/50 disabled:shadow-none"
              >
                Generate Quiz
              </button>
            </div>
            {error && (
              <div className="mt-4 p-4 bg-red-500/10 border border-red-500/50 rounded-lg text-red-400">
                {error}
              </div>
            )}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl p-12 text-center">
            <Loader2 className="w-12 h-12 text-cyan-400 animate-spin mx-auto mb-4" />
            <p className="text-gray-300 text-lg">Generating your quiz...</p>
          </div>
        )}

        {/* Quiz Section */}
        {quiz && !showResults && (
          <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl p-8">
            <div className="mb-8">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-2xl font-bold text-white">{quiz.title}</h2>
                <span className="px-3 py-1 bg-cyan-500/20 border border-cyan-500/50 rounded-full text-cyan-400 text-xs font-medium">
                  AI Generated
                </span>
              </div>
              <p className="text-gray-400">
                Answer all {quiz.questions.length} questions below
              </p>
            </div>

            <div className="space-y-8 mb-8">
              {quiz.questions.map((question, questionIndex) => (
                <div
                  key={questionIndex}
                  className="bg-slate-900/50 rounded-lg p-6 border border-slate-700"
                >
                  <div className="flex items-start gap-3 mb-4">
                    <span className="flex-shrink-0 w-8 h-8 rounded-full bg-cyan-500/20 border border-cyan-500/50 flex items-center justify-center text-cyan-400 font-semibold">
                      {questionIndex + 1}
                    </span>
                    <h3 className="text-lg text-gray-200 leading-relaxed flex-1">
                      {question.question}
                    </h3>
                  </div>
                  <div className="space-y-2 ml-11">
                    {question.options.map((option, optionIndex) => (
                      <button
                        key={optionIndex}
                        onClick={() =>
                          handleAnswerSelect(questionIndex, optionIndex)
                        }
                        className={`w-full text-left p-3 rounded-lg border-2 transition-all ${
                          userAnswers[questionIndex] === optionIndex
                            ? 'border-cyan-500 bg-cyan-500/10 text-white'
                            : 'border-slate-600 bg-slate-800/50 text-gray-300 hover:border-slate-500'
                        }`}
                      >
                        <span className="font-medium">
                          {String.fromCharCode(65 + optionIndex)}.
                        </span>{' '}
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={handleSubmit}
              disabled={!allQuestionsAnswered()}
              className="w-full px-6 py-4 bg-cyan-500 hover:bg-cyan-600 disabled:bg-slate-700 disabled:text-gray-600 text-white font-semibold rounded-lg transition-colors text-lg"
            >
              {allQuestionsAnswered()
                ? 'Submit Quiz'
                : `Answer all questions (${userAnswers.filter((a) => a !== null).length}/${quiz.questions.length})`}
            </button>
          </div>
        )}

        {/* Results Section */}
        {showResults && quiz && (
          <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl p-8">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-white mb-4">
                Quiz Complete!
              </h2>
              <div className="text-6xl font-black mb-4">
                <span className="bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
                  {calculateScore()} / {quiz.questions.length}
                </span>
              </div>
              <p className="text-xl text-gray-300">
                {calculateScore() === quiz.questions.length
                  ? 'Perfect score! 🎉'
                  : calculateScore() >= quiz.questions.length * 0.7
                    ? 'Great job! 👏'
                    : 'Keep practicing! 💪'}
              </p>
            </div>

            <div className="space-y-6 mb-8">
              {quiz.questions.map((question, index) => (
                <div
                  key={index}
                  className="bg-slate-900/50 rounded-lg p-6 border border-slate-700"
                >
                  <div className="flex items-start gap-3 mb-3">
                    {userAnswers[index] === question.correctAnswer ? (
                      <CheckCircle2 className="w-6 h-6 text-green-400 flex-shrink-0 mt-1" />
                    ) : (
                      <XCircle className="w-6 h-6 text-red-400 flex-shrink-0 mt-1" />
                    )}
                    <div className="flex-1">
                      <p className="text-gray-300 mb-3">{question.question}</p>
                      <div className="space-y-2">
                        {question.options.map((option, optIndex) => (
                          <div
                            key={optIndex}
                            className={`p-3 rounded-lg ${
                              optIndex === question.correctAnswer
                                ? 'bg-green-500/20 border border-green-500/50 text-green-300'
                                : optIndex === userAnswers[index]
                                  ? 'bg-red-500/20 border border-red-500/50 text-red-300'
                                  : 'bg-slate-800 border border-slate-700 text-gray-400'
                            }`}
                          >
                            <span className="font-medium">
                              {String.fromCharCode(65 + optIndex)}.
                            </span>{' '}
                            {option}
                            {optIndex === question.correctAnswer && ' ✓'}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={resetQuiz}
              className="w-full px-6 py-3 bg-cyan-500 hover:bg-cyan-600 text-white font-semibold rounded-lg transition-colors"
            >
              Generate Another Quiz
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
