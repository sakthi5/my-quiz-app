'use server'

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { prisma } from '@/app/lib/db'

interface SubmitQuizInput {
    quizId: string
    answers: Record<string, string>
}

export async function submitQuizAction({ quizId, answers }: SubmitQuizInput) {
    try {
        const cookieStore = await cookies()
        const supabase = createServerClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                cookies: {
                    getAll() {
                        return cookieStore.getAll()
                    },
                },
            }
        )

        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser()

        if (authError || !user) {
            console.error('Submit Quiz Auth Error:', authError)
            return { error: 'Unauthorized user. Please log in.' }
        }

        // 1. Fetch quiz with correct answers
        const quiz = await prisma.quiz.findUnique({
            where: { id: quizId },
            include: { questions: true },
        })

        if (!quiz) {
            return { error: 'Quiz not found.' }
        }

        // 2. Grade attempt server-side
        let correctCount = 0
        const totalQuestions = quiz.questions.length

        quiz.questions.forEach((q) => {
            const selected = answers[q.id]
            if (selected && selected.trim() === q.correctAnswer.trim()) {
                correctCount++
            }
        })

        const score = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0

        // 3. Sync User record to ensure foreign key constraint in Attempt passes
        const userEmail = user.email || `user_${user.id}@example.com`

        await prisma.user.upsert({
            where: { id: user.id },
            update: {
                email: userEmail,
            },
            create: {
                id: user.id,
                email: userEmail,
            },
        })

        // 4. Save Attempt record
        const attempt = await prisma.attempt.create({
            data: {
                score,
                maxScore: 100, // Now matches database column
                userId: user.id,
                quizId: quiz.id,
            },
        })

        return {
            success: true,
            score,
            correctCount,
            totalQuestions,
            attemptId: attempt.id,
        }
    } catch (err: any) {
        console.error('--- SUBMIT QUIZ ACTION ERROR ---')
        console.error(err)
        console.error('--------------------------------')

        return { error: err?.message || 'Failed to record attempt.' }
    }
}