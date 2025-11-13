# Convex Setup Instructions

## 1. Install Dependencies

```bash
npm install convex convex-react-clerk
```

## 2. Initialize Convex

```bash
npx convex dev
```

This will:

- Create a Convex project (or link to existing one)
- Generate `.env.local` with `VITE_CONVEX_URL`
- Start the Convex dev server

## 3. Update Environment Variables

Add to your `.env` file:

```env
# Convex
VITE_CONVEX_URL=your_convex_url_here

# Clerk (you already have these)
VITE_CLERK_PUBLISHABLE_KEY=your_key_here
CLERK_SECRET_KEY=your_key_here

# Groq AI (you already have this)
GROQ_API_KEY=your_key_here
```

## 4. Configure Clerk in Convex Dashboard

1. Go to [Convex Dashboard](https://dashboard.convex.dev)
2. Select your project
3. Go to Settings → Environment Variables
4. Add:
   - `CLERK_PUBLISHABLE_KEY` = your Clerk publishable key
   - `CLERK_SECRET_KEY` = your Clerk secret key

## 5. Run Your App

```bash
npm run dev
```

In a separate terminal, keep Convex running:

```bash
npx convex dev
```

## Database Schema

### Tables Created:

1. **users**
   - Tracks user info synced from Clerk
   - Counts quizzes completed

2. **quizAttempts**
   - History of all completed quizzes
   - Scores and timestamps

3. **unansweredQuestions**
   - Questions the user got wrong
   - Used to generate review quizzes

## Features

✅ Automatic user sync with Clerk  
✅ Quiz history tracking  
✅ Wrong answers saved for review  
✅ Stats: total quizzes, average score  
✅ Generate review quiz from wrong answers

## Next Steps

After setup, you can:

1. View your data in Convex Dashboard
2. Create a "Review Quiz" feature using unanswered questions
3. Add a stats/dashboard page
4. Track user progress over time
