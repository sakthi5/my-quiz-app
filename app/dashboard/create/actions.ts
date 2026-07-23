'use server'

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/app/lib/db'

interface OptionInput {
    text: string
    isCorrect: boolean
}

interface QuestionInput {
    title: string
    options: OptionInput[]
}

interface CreateQuizInput {
    title: string
    description: string
    questions: QuestionInput[]
}

export async function createQuizAction(payload: CreateQuizInput) {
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

        // 1. Get authenticated user from Supabase
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser()

        if (authError || !user) {
            return { error: 'Unauthorized user. Please log in.' }
        }

        // 2. Validate input payload
        if (!payload.title.trim()) {
            return { error: 'Quiz title is required.' }
        }

        // 3. Upsert user in Prisma DB to maintain relations
        await prisma.user.upsert({
            where: { id: user.id },
            update: { email: user.email || '' },
            create: {
                id: user.id,
                email: user.email || '',
            },
        })

        // 4. Create Quiz and nested Questions
        await prisma.quiz.create({
            data: {
                title: payload.title.trim(),
                description: payload.description.trim(),
                isPublished: true,
                creatorId: user.id,
                questions: {
                    create: payload.questions.map((q) => {
                        const correctOption = q.options.find((opt) => opt.isCorrect)
                        return {
                            text: q.title.trim(),
                            correctAnswer: correctOption ? correctOption.text.trim() : '',
                            options: q.options.map((opt) => opt.text.trim()),
                        }
                    }),
                },
            },
        })

        // Revalidate dashboard cache so it's fresh when user arrives
        revalidatePath('/dashboard')

        return { success: true, quizTitle: payload.title.trim() }
    } catch (err: unknown) {
        console.error('Quiz creation error:', err)
        const message = err instanceof Error ? err.message : 'Failed to create quiz.'
        return { error: message }
    }
}