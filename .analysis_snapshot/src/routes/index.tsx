import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { useUser } from '@clerk/clerk-react'
import { useMutation } from 'convex/react'
import { api } from '../../convex/_generated/api'

import type { Quiz } from '@/api/quiz'
import { generateQuizFromUrl } from '@/api/quiz'
import HeroSection from '@/components/HeroSection'
import QuizDisplay from '@/components/quiz/QuizDisplay'
import QuizResults from '@/components/quiz/QuizResults'
import SignInPromptModal from '@/components/SignInPromptModal'
import TrialLimitMessage from '@/components/TrialLimitMessage'
import UrlInput from '@/components/UrlInput'

export const Route = createFileRoute('/')({
  component: App,
  pendingComponent: () => (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
      <div className="text-center">
        <Loader2 className="w-12 h-12 text-cyan-400 animate-spin mx-auto mb-4" />
        <p className="text-gray-400">Loading...</p>
      </div>
    </div>
  ),
})

function App() {
  const { isSignedIn, isLoaded, user } = useUser()
  const navigate = useNavigate()
  const [url, setUrl] = useState('')
  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [userAnswers, setUserAnswers] = useState<Array<number | null>>([])
  const [showResults, setShowResults] = useState(false)
  const [showSignInPrompt, setShowSignInPrompt] = useState(false)

  // Check trial status (client-side only)
  const [hasUsedTrial, setHasUsedTrial] = useState(false)
  const canGenerateQuiz = isSignedIn || !hasUsedTrial

  // Redirect signed-in users to dashboard
  useEffect(() => {
    if (isLoaded && isSignedIn) {
      navigate({ to: '/dashboard' as any })
    }
  }, [isLoaded, isSignedIn, navigate])

  // Check localStorage on mount (client-side only)
  useEffect(() => {
    if (typeof window !== 'undefined' && !isSignedIn) {
      const trialUsed = localStorage.getItem('quizTrialUsed') === 'true'
      setHasUsedTrial(trialUsed)
    }
  }, [isSignedIn])

  // Convex mutations
  const getOrCreateUser = useMutation(api.users.getOrCreateUser)
  const saveQuizAttempt = useMutation(api.quizzes.saveQuizAttempt)

  // Create/sync user when they sign in
  useEffect(() => {
    if (isSignedIn) {
      getOrCreateUser({
        clerkId: user.id,
        email: user.primaryEmailAddress?.emailAddress,
        name: user.fullName || undefined,
      }).catch((err) => console.error('Failed to sync user:', err))
    }
  }, [isSignedIn, user, getOrCreateUser])

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-cyan-400 animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Loading...</p>
        </div>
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
    if (isSignedIn && quiz) {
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
        .map(({ question, options, correctAnswer, userAnswer }) => ({
          question,
          options,
          correctAnswer,
          userAnswer,
        }))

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

    // Mark trial as used and show sign-in prompt for non-authenticated users
    if (!isSignedIn && typeof window !== 'undefined') {
      localStorage.setItem('quizTrialUsed', 'true')
      setHasUsedTrial(true)
      setTimeout(() => {
        setShowSignInPrompt(true)
      }, 2000) // Show prompt 2 seconds after results
    }
  }

  const calculateScore = () => {
    if (!quiz) return 0
    return quiz.questions.reduce((correct, question, index) => {
      return correct + (userAnswers[index] === question.correctAnswer ? 1 : 0)
    }, 0)
  }

  const resetQuiz = () => {
    setQuiz(null)
    setUrl('')
    setUserAnswers([])
    setShowResults(false)
    setError(null)
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse delay-700"></div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-12 relative z-10">
        {!isSignedIn && !quiz && !loading && !hasUsedTrial && <HeroSection />}

        {!isSignedIn && hasUsedTrial && !quiz && !loading && (
          <TrialLimitMessage />
        )}

        {!quiz && !loading && canGenerateQuiz && (
          <>
            <UrlInput
              url={url}
              loading={loading}
              onUrlChange={setUrl}
              onGenerate={handleGenerateQuiz}
            />
            {error && (
              <div className="mb-8 p-4 bg-red-500/10 border border-red-500/50 rounded-lg text-red-400">
                {error}
              </div>
            )}
          </>
        )}

        {loading && (
          <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl p-12 text-center">
            <Loader2 className="w-12 h-12 text-cyan-400 animate-spin mx-auto mb-4" />
            <p className="text-gray-300 text-lg">Generating your quiz...</p>
          </div>
        )}

        {quiz && !showResults && (
          <QuizDisplay
            quiz={quiz}
            userAnswers={userAnswers}
            onAnswerSelect={handleAnswerSelect}
            onSubmit={handleSubmit}
          />
        )}

        <SignInPromptModal
          isOpen={showSignInPrompt && !isSignedIn}
          onClose={() => setShowSignInPrompt(false)}
        />

        {showResults && quiz && (
          <QuizResults
            quiz={quiz}
            userAnswers={userAnswers}
            score={calculateScore()}
            onTryAgain={resetQuiz}
          />
        )}
      </div>
    </div>
  )
}
