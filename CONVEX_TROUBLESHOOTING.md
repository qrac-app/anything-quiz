# Convex Troubleshooting - Empty Tables

## Problem

Your Convex tables are showing empty even though you've completed quizzes.

## Most Common Causes

### 1. Convex Dev Server Not Running ⚠️

**This is the #1 reason for empty tables!**

#### Check if Convex is running:

```bash
# Look for a process running on port 3210 (Convex default)
lsof -i :3210
```

If nothing shows up, Convex is NOT running.

#### Start Convex:

```bash
# In a separate terminal, run:
npx convex dev
```

Keep this terminal open while developing. You should see:

```
✓ Convex functions ready!
✓ Watching for file changes...
```

---

### 2. Schema Not Deployed

After starting Convex for the first time or after schema changes:

```bash
npx convex dev
# Wait for it to say "Functions deployed successfully"
```

---

### 3. Check Browser Console

Open your browser's developer tools and check the console for:

**When loading dashboard:**

- ✅ `🔄 Syncing user to Convex...`
- ✅ `✅ User synced successfully:`
- ✅ `📊 Stats loaded:`

**When submitting a quiz:**

- ✅ `💾 Saving quiz attempt...`
- ✅ `✅ Quiz attempt saved successfully:`

**If you see errors like:**

- ❌ `Failed to sync user:`
- ❌ `Failed to save quiz attempt:`

Then Convex is **NOT running** or **NOT connected**.

---

## Quick Fix Steps

### Step 1: Start Convex Dev Server

```bash
npx convex dev
```

### Step 2: Start Your App (in another terminal)

```bash
npm run dev
```

### Step 3: Test the Flow

1. Sign in to your app
2. Open browser console (F12)
3. Check for the ✅ success messages
4. Generate and complete a quiz
5. Check Convex dashboard - tables should now have data!

---

## Checking Convex Tables

1. Go to https://dashboard.convex.dev
2. Select your project
3. Click on "Data" tab
4. You should see these tables:
   - `users` - Your user account
   - `quizAttempts` - Completed quizzes
   - `unansweredQuestions` - Wrong answers for review

---

## Still Not Working?

Check the Convex logs in the terminal where you ran `npx convex dev`. Look for errors when:

- Creating user
- Saving quiz attempt
- Querying data

Post any error messages to get help!

---

## Pro Tips

✅ **Always run `npx convex dev` in a separate terminal**
✅ **Keep the Convex terminal open while developing**
✅ **Check browser console for real-time debugging**
✅ **Verify your `.env.local` has correct Convex URL**

---

## Environment Variables

Make sure your `.env.local` file exists with:

```env
VITE_CONVEX_URL=https://your-deployment.convex.cloud
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
```

Get these from:

- Convex URL: `npx convex dev` (shown on startup)
- Clerk Key: https://dashboard.clerk.com
