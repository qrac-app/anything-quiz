import { v } from 'convex/values'
import { mutation, query } from './_generated/server'

// Get all unanswered questions for a user
export const getUnansweredQuestions = query({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerkId', args.clerkId))
      .first()

    if (!user) return []

    const questions = await ctx.db
      .query('unansweredQuestions')
      .withIndex('by_user', (q) => q.eq('userId', user._id))
      .collect()

    return questions
  },
})

// Get unreviewed questions for a user (for review quiz)
export const getUnreviewedQuestions = query({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerkId', args.clerkId))
      .first()

    if (!user) return []

    const questions = await ctx.db
      .query('unansweredQuestions')
      .withIndex('by_user_unreviewed', (q) =>
        q.eq('userId', user._id).eq('reviewedAt', undefined),
      )
      .collect()

    return questions
  },
})

// Mark questions as reviewed
export const markQuestionsAsReviewed = mutation({
  args: {
    questionIds: v.array(v.id('unansweredQuestions')),
  },
  handler: async (ctx, args) => {
    const now = Date.now()

    for (const questionId of args.questionIds) {
      await ctx.db.patch(questionId, {
        reviewedAt: now,
      })
    }

    return { success: true }
  },
})

// Delete an unanswered question (if user mastered it)
export const deleteUnansweredQuestion = mutation({
  args: {
    questionId: v.id('unansweredQuestions'),
  },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.questionId)
    return { success: true }
  },
})
