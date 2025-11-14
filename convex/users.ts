import { v } from 'convex/values'
import { mutation, query } from './_generated/server'

export const getOrCreateUser = mutation({
  args: {
    clerkId: v.string(),
    email: v.optional(v.string()),
    name: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existingUser = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerkId', args.clerkId))
      .first()

    if (existingUser) {
      return existingUser._id
    }

    const userId = await ctx.db.insert('users', {
      clerkId: args.clerkId,
      email: args.email,
      name: args.name,
      quizzesCompleted: 0,
      createdAt: Date.now(),
    })

    return userId
  },
})

export const getUserStats = query({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerkId', args.clerkId))
      .first()

    if (!user) return null

    const quizAttempts = await ctx.db
      .query('quizAttempts')
      .withIndex('by_user', (q) => q.eq('userId', user._id))
      .collect()

    const unansweredQuestions = await ctx.db
      .query('unansweredQuestions')
      .withIndex('by_user', (q) => q.eq('userId', user._id))
      .collect()

    const unreviewedQuestions = unansweredQuestions.filter((q) => !q.reviewedAt)

    const averageScore =
      quizAttempts.length > 0
        ? quizAttempts.reduce((sum, attempt) => sum + attempt.score, 0) /
          quizAttempts.length
        : 0

    return {
      user,
      stats: {
        totalQuizzes: user.quizzesCompleted,
        averageScore: Math.round(averageScore),
        unansweredQuestionsCount: unansweredQuestions.length,
        unreviewedQuestionsCount: unreviewedQuestions.length,
        recentAttempts: quizAttempts.slice(-5).reverse(),
      },
    }
  },
})
