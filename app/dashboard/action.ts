'use server'

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { prisma } from '@/app/lib/db'
import { revalidatePath } from 'next/cache'

export async function deleteQuizAction(quizId: string) {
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
            return { error: 'Unauthorized' }
        }

        // Delete quiz (Prisma cascade will handle questions & attempts)
        await prisma.quiz.delete({
            where: {
                id: quizId,
            },
        })

        revalidatePath('/dashboard')
        return { success: true }
    } catch (err: any) {
        console.error('Delete Quiz Error:', err)
        return { error: err?.message || 'Failed to delete quiz.' }
    }
}