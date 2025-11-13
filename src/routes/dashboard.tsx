import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useUser } from '@clerk/clerk-react'
import {
  BarChart3,
  Brain,
  Calendar,
  Link as LinkIcon,
  Loader2,
  Target,
  Trophy,
} from 'lucide-react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'

import type { Quiz } from '@/api/quiz'
import { generateQuizFromUrl } from '@/api/quiz'
import QuizDisplay from '@/components/QuizDisplay'
import QuizResults from '@/components/QuizResults'

export const Route = createFileRoute('/dashboard')({
  component: Dashboard,
})

function Dashboard() {
  const { isSignedIn, isLoaded, user } = useUser()
  const [url, setUrl] = useState('')
  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [userAnswers, setUserAnswers] = useState<Array<number | null>>([])
  const [showResults, setShowResults] = useState(false)

  const stats = useQuery(
    api.users.getUserStats,
    isSignedIn && user ? { clerkId: user.id } : 'skip',
  )
  const unreviewedQuestions = useQuery(
    api.questions.getUnreviewedQuestions,
    isSignedIn && user ? { clerkId: user.id } : 'skip',
  )

  // Convex mutations
  const saveQuizAttempt = useMutation(api.quizzes.saveQuizAttempt)

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-cyan-400 animate-spin" />
      </div>
    )
  }

  if (!isSignedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-6">
        <div className="text-center">
          <Brain className="w-16 h-16 text-cyan-400 mx-auto mb-4" />
          <h2 className="text-3xl font-bold text-white mb-4">
            Sign in to view your dashboard
          </h2>
          <p className="text-gray-400">
            Track your progress and review wrong answers
          </p>
        </div>
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-cyan-400 animate-spin" />
      </div>
    )
  }

  const handleGenerateQuiz = async () => {
    if (!url) return

    setLoading(true)
    setError(null)

    try {
      const generatedQuiz = await generateQuizFromUrl({ data: { url } })
      setQuiz(generatedQuiz)
      setUserAnswers(new Array(generatedQuiz.questions.length).fill(null))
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

  const handleSubmit = async () => {
    setShowResults(true)

    // Save quiz results to Convex
    if (user && quiz) {
      const score = calculateScore()
      const wrongQuestions = quiz.questions
        .map((q, index) => ({
          question: q.question,
          options: q.options,
          correctAnswer: q.correctAnswer,
          userAnswer: userAnswers[index] ?? -1,
          isWrong: userAnswers[index] !== q.correctAnswer,
        }))
        .filter((q) => q.isWrong)

      try {
        await saveQuizAttempt({
          clerkId: user.id,
          quizTitle: quiz.title,
          sourceUrl: url,
          totalQuestions: quiz.questions.length,
          correctAnswers: score,
          score: (score / quiz.questions.length) * 100,
          wrongQuestions: wrongQuestions,
        })
      } catch (err) {
        console.error('Failed to save quiz attempt:', err)
      }
    }
  }

  const calculateScore = () => {
    if (!quiz) return 0
    return quiz.questions.reduce(
      (correct: number, question: any, index: number) => {
        return correct + (userAnswers[index] === question.correctAnswer ? 1 : 0)
      },
      0,
    )
  }

  const resetQuiz = () => {
    setQuiz(null)
    setUrl('')
    setUserAnswers([])
    setShowResults(false)
    setError(null)
  }

  // If showing quiz or results, render that view
  if (quiz && !showResults) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900">
        <div className="max-w-4xl mx-auto px-6 py-12">
          <button
            onClick={() => setQuiz(null)}
            className="mb-6 text-gray-400 hover:text-cyan-400 transition-colors"
          >
            ← Back to Dashboard
          </button>
          <QuizDisplay
            quiz={quiz}
            userAnswers={userAnswers}
            onAnswerSelect={handleAnswerSelect}
            onSubmit={handleSubmit}
          />
        </div>
      </div>
    )
  }

  if (showResults && quiz) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900">
        <div className="max-w-4xl mx-auto px-6 py-12">
          <button
            onClick={() => {
              setShowResults(false)
              setQuiz(null)
            }}
            className="mb-6 text-gray-400 hover:text-cyan-400 transition-colors"
          >
            ← Back to Dashboard
          </button>
          <QuizResults
            quiz={quiz}
            userAnswers={userAnswers}
            score={calculateScore()}
            onTryAgain={resetQuiz}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900">
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-black text-white mb-4">
            Your <span className="text-cyan-400">Dashboard</span>
          </h1>
          <p className="text-xl text-gray-400">
            Welcome back, {user.firstName || 'there'}! 👋
          </p>
        </div>

        {/* Quiz Generator Form - Always Visible */}
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl p-8 mb-12">
          <h3 className="text-2xl font-bold text-white mb-4">
            Generate New Quiz
          </h3>
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/article"
                className="w-full pl-10 pr-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                disabled={loading}
              />
            </div>
            <button
              onClick={handleGenerateQuiz}
              disabled={!url || loading}
              className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-all shadow-lg shadow-cyan-500/50 disabled:shadow-none flex items-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Generating...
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

        {/* Stats Grid */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          {/* Total Quizzes */}
          <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-cyan-500/20 rounded-lg flex items-center justify-center">
                <Trophy className="w-6 h-6 text-cyan-400" />
              </div>
              <div>
                <p className="text-gray-400 text-sm">Total Quizzes</p>
                <p className="text-3xl font-bold text-white">
                  {stats.stats.totalQuizzes}
                </p>
              </div>
            </div>
          </div>

          {/* Average Score */}
          <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <Target className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <p className="text-gray-400 text-sm">Average Score</p>
                <p className="text-3xl font-bold text-white">
                  {stats.stats.averageScore}%
                </p>
              </div>
            </div>
          </div>

          {/* Questions to Review */}
          <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                <Brain className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <p className="text-gray-400 text-sm">To Review</p>
                <p className="text-3xl font-bold text-white">
                  {stats.stats.unreviewedQuestionsCount}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Review Quiz CTA */}
        {unreviewedQuestions && unreviewedQuestions.length > 0 && (
          <div className="bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border border-cyan-500/30 rounded-xl p-8 mb-12">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-bold text-white mb-2">
                  Ready to Review?
                </h3>
                <p className="text-gray-300 mb-4">
                  You have {unreviewedQuestions.length} questions waiting for
                  review
                </p>

                <Link
                  to="/review-quiz"
                  className="inline-block px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white font-semibold rounded-lg transition-all shadow-lg shadow-cyan-500/50"
                >
                  Start Review Quiz
                </Link>
              </div>
              <Brain className="w-24 h-24 text-cyan-400 opacity-20" />
            </div>
          </div>
        )}

        {/* Recent Quizzes */}
        <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-8">
          <div className="flex items-center gap-3 mb-6">
            <BarChart3 className="w-6 h-6 text-cyan-400" />
            <h2 className="text-2xl font-bold text-white">Recent Quizzes</h2>
          </div>

          {stats.stats.recentAttempts.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-400">
                No quizzes yet. Take your first one!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {stats.stats.recentAttempts.map((attempt: any, index: number) => (
                <div
                  key={index}
                  className="bg-slate-900/50 border border-slate-700 rounded-lg p-4 hover:border-cyan-500/50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h3 className="text-white font-semibold mb-1">
                        {attempt.quizTitle}
                      </h3>
                      <p className="text-sm text-gray-400">
                        {new Date(attempt.completedAt).toLocaleDateString()} •{' '}
                        {attempt.correctAnswers}/{attempt.totalQuestions}{' '}
                        correct
                      </p>
                    </div>
                    <div
                      className={`text-2xl font-bold ${
                        attempt.score >= 70
                          ? 'text-green-400'
                          : attempt.score >= 50
                            ? 'text-yellow-400'
                            : 'text-red-400'
                      }`}
                    >
                      {Math.round(attempt.score)}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
