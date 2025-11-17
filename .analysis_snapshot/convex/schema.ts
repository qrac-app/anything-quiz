import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'

export default defineSchema({
  // Users table - synced with Clerk
  users: defineTable({
    clerkId: v.string(),
    email: v.optional(v.string()),
    name: v.optional(v.string()),
    quizzesCompleted: v.number(),
    createdAt: v.number(),
  })
    .index('by_clerk_id', ['clerkId'])
    .index('by_quizzes_completed', ['quizzesCompleted']),

  quizAttempts: defineTable({
    userId: v.id('users'),
    quizTitle: v.string(),
    sourceUrl: v.string(),
    totalQuestions: v.number(),
    correctAnswers: v.number(),
    score: v.number(),
    completedAt: v.number(),
  })
    .index('by_user', ['userId'])
    .index('by_user_and_date', ['userId', 'completedAt']),

  unansweredQuestions: defineTable({
    userId: v.id('users'),
    question: v.string(),
    options: v.array(v.string()),
    correctAnswer: v.number(),
    userAnswer: v.number(),
    sourceUrl: v.string(),
    quizTitle: v.string(),
    addedAt: v.number(),
    reviewedAt: v.optional(v.number()),
  })
    .index('by_user', ['userId'])
    .index('by_user_unreviewed', ['userId', 'reviewedAt']),

  quizzes: defineTable({
    title: v.string(),
    sourceUrl: v.string(),
    questions: v.array(
      v.object({
        question: v.string(),
        options: v.array(v.string()),
        correctAnswer: v.number(),
      }),
    ),
    createdAt: v.number(),
  }),
})
