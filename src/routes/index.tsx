import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import {
  CheckCircle2,
  Link as LinkIcon,
  Loader2,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { createServerFn } from '@tanstack/react-start'

export const Route = createFileRoute('/')({ component: App })

// Types
type Question = {
  question: string
  options: Array<string>
  correctAnswer: number
}

type Quiz = {
  title: string
  questions: Array<Question>
  generatedBy?: 'ai' | 'fallback'
}

// Server function to fetch webpage and generate quiz
const generateQuizFromUrl = createServerFn({ method: 'POST' })
  .inputValidator((data: { url: string }) => data)
  .handler(async ({ data }) => {
    const { url } = data

    try {
      // Fetch the webpage
      const response = await fetch(url)
      if (!response.ok) {
        throw new Error('Failed to fetch webpage')
      }

      const html = await response.text()

      // Extract text content from HTML (simple approach)
      const textContent = html
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 8000) // Limit content length for AI

      // Generate quiz questions using AI
      const quiz = await generateQuizWithAI(textContent, url)

      return quiz
    } catch (error) {
      throw new Error(
        'Failed to generate quiz: ' +
          (error instanceof Error ? error.message : 'Unknown error'),
      )
    }
  })

// Generate quiz using AI (Groq or OpenAI)
async function generateQuizWithAI(text: string, url: string): Promise<Quiz> {
  const groqApiKey = process.env.GROQ_API_KEY
  const openaiApiKey = process.env.OPENAI_API_KEY

  if (!groqApiKey && !openaiApiKey) {
    // Fallback to rule-based if no API key
    console.warn('No AI API key found, using rule-based generation')
    return generateQuizFromText(text, url)
  }

  const prompt = `You are a professional quiz creator. Read this text and create 5 high-quality multiple-choice questions that test real comprehension.

TEXT:
${text}

STRICT REQUIREMENTS:
1. Questions must be CLEAR, SPECIFIC, and test actual understanding
2. Each question needs exactly 4 distinct answer options
3. One correct answer, three plausible but wrong distractors
4. NO fill-in-the-blank questions
5. Questions should focus on key facts, concepts, relationships, or conclusions from the text
6. Answer options should be concise (1-2 sentences max each)
7. Vary question types: definitions, causes/effects, comparisons, main ideas, details

QUESTION PATTERNS TO USE:
- "What is [concept] according to the text?"
- "Why does [X] happen?"
- "Which of these best describes [Y]?"
- "What is the main difference between [A] and [B]?"
- "According to the text, what effect does [X] have?"

EXAMPLE OF GOOD QUIZ:
Question: "What is the primary function of mitochondria?"
Options:
- "Producing energy for the cell through ATP synthesis" ✓
- "Storing genetic information in DNA form"
- "Breaking down waste materials in the cell"
- "Regulating cell division and growth"

RETURN ONLY VALID JSON (no markdown, no explanation):
{
  "questions": [
    {
      "question": "Clear, specific question here?",
      "options": ["Concise answer A", "Concise answer B", "Concise answer C", "Concise answer D"],
      "correctAnswer": 0
    }
  ]
}`

  try {
    let aiResponse: string

    if (groqApiKey) {
      // Use Groq (free, fast)
      const groqResponse = await fetch(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${groqApiKey}`,
          },
          body: JSON.stringify({
            model: 'llama-3.3-70b-versatile', // Better quality
            messages: [
              {
                role: 'system',
                content:
                  'You are an expert quiz creator who generates high-quality, clear, and educational multiple-choice questions.',
              },
              { role: 'user', content: prompt },
            ],
            temperature: 0.8,
            max_tokens: 3000,
          }),
        },
      )

      if (!groqResponse.ok) {
        throw new Error(`Groq API error: ${groqResponse.statusText}`)
      }

      const groqData = await groqResponse.json()
      aiResponse = groqData.choices[0].message.content
    } else if (openaiApiKey) {
      // Use OpenAI (gpt-4o-mini is cheap)
      const openaiResponse = await fetch(
        'https://api.openai.com/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openaiApiKey}`,
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
              {
                role: 'system',
                content:
                  'You are an expert quiz creator who generates high-quality, clear, and educational multiple-choice questions.',
              },
              { role: 'user', content: prompt },
            ],
            temperature: 0.8,
            max_tokens: 3000,
          }),
        },
      )

      if (!openaiResponse.ok) {
        throw new Error(`OpenAI API error: ${openaiResponse.statusText}`)
      }

      const openaiData = await openaiResponse.json()
      aiResponse = openaiData.choices[0].message.content
    } else {
      throw new Error('No API key available')
    }

    // Parse AI response
    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error('Could not parse AI response')
    }

    const parsed = JSON.parse(jsonMatch[0])

    return {
      title: `Quiz from ${new URL(url).hostname}`,
      questions: parsed.questions.slice(0, 5),
      generatedBy: 'ai',
    }
  } catch (error) {
    console.error('AI generation failed, falling back to rule-based:', error)
    // Fallback to rule-based generation
    return generateQuizFromText(text, url)
  }
}

// Fallback: Simple rule-based quiz generation
function generateQuizFromText(text: string, url: string): Quiz {
  // Extract key facts and create simple comprehension questions
  const sentences = text
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 30 && s.length < 150)

  if (sentences.length < 5) {
    throw new Error('Not enough content to generate a quiz')
  }

  const questions: Array<Question> = []
  const usedIndices = new Set<number>()

  // Question templates for variety
  const templates = [
    { prefix: 'According to the text, ', suffix: '?' },
    { prefix: 'What does the text say about ', suffix: '?' },
    { prefix: 'Which statement is true based on the content: ', suffix: '' },
    { prefix: 'The text mentions that ', suffix: '. Is this correct?' },
  ]

  for (let i = 0; i < Math.min(5, sentences.length); i++) {
    let idx
    do {
      idx = Math.floor(Math.random() * sentences.length)
    } while (usedIndices.has(idx))
    usedIndices.add(idx)

    const sentence = sentences[idx]
    const otherSentences = sentences.filter(
      (_, index) => !usedIndices.has(index),
    )

    // Extract subject or key phrase
    const words = sentence.split(' ')
    const keyPhrase = words.slice(0, Math.min(5, words.length)).join(' ')

    const template = templates[i % templates.length]
    const question = `${template.prefix}${keyPhrase.toLowerCase()}${template.suffix}`

    // Generate options: correct answer + 3 distractors from other sentences
    const options = [sentence]

    // Add 3 distractor options
    for (let j = 0; j < 3 && j < otherSentences.length; j++) {
      options.push(otherSentences[j])
    }

    // Fill with generic distractors if needed
    while (options.length < 4) {
      options.push('The text does not provide this information')
    }

    // Shuffle options and track correct answer position
    for (let j = options.length - 1; j > 0; j--) {
      const k = Math.floor(Math.random() * (j + 1))
      ;[options[j], options[k]] = [options[k], options[j]]
    }

    questions.push({
      question,
      options: options.slice(0, 4),
      correctAnswer: options.indexOf(sentence),
    })
  }

  return {
    title: `Quiz from ${new URL(url).hostname}`,
    questions: questions.slice(0, 5),
    generatedBy: 'fallback',
  }
}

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
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Sparkles className="w-10 h-10 text-cyan-400" />
            <h1 className="text-5xl font-black text-white">
              <span className="bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
                Quiz Generator
              </span>
            </h1>
          </div>
          <p className="text-lg text-gray-400">
            Paste any webpage URL and generate an interactive quiz instantly
          </p>
        </div>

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
                {quiz.generatedBy === 'ai' ? (
                  <span className="px-3 py-1 bg-cyan-500/20 border border-cyan-500/50 rounded-full text-cyan-400 text-xs font-medium">
                    AI Generated
                  </span>
                ) : (
                  <span className="px-3 py-1 bg-amber-500/20 border border-amber-500/50 rounded-full text-amber-400 text-xs font-medium">
                    Basic Mode (Add API key for better quality)
                  </span>
                )}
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
