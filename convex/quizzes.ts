import { v } from 'convex/values'
import { mutation } from './_generated/server'

// Save a completed quiz attempt
export const saveQuizAttempt = mutation({
  args: {
    clerkId: v.string(),
    quizTitle: v.string(),
    sourceUrl: v.string(),
    totalQuestions: v.number(),
    correctAnswers: v.number(),
    score: v.number(),
    wrongQuestions: v.array(
      v.object({
        question: v.string(),
        options: v.array(v.string()),
        correctAnswer: v.number(),
        userAnswer: v.number(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    // Get user
    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerkId', args.clerkId))
      .first()

    if (!user) {
      throw new Error('User not found')
    }

    // Save quiz attempt
    await ctx.db.insert('quizAttempts', {
      userId: user._id,
      quizTitle: args.quizTitle,
      sourceUrl: args.sourceUrl,
      totalQuestions: args.totalQuestions,
      correctAnswers: args.correctAnswers,
      score: args.score,
      completedAt: Date.now(),
    })

    // Save wrong questions as unanswered
    for (const wrongQuestion of args.wrongQuestions) {
      await ctx.db.insert('unansweredQuestions', {
        userId: user._id,
        question: wrongQuestion.question,
        options: wrongQuestion.options,
        correctAnswer: wrongQuestion.correctAnswer,
        userAnswer: wrongQuestion.userAnswer,
        sourceUrl: args.sourceUrl,
        quizTitle: args.quizTitle,
        addedAt: Date.now(),
      })
    }

    // Update user's quiz count
    await ctx.db.patch(user._id, {
      quizzesCompleted: user.quizzesCompleted + 1,
    })

    return { success: true }
  },
})
