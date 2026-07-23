import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { prisma } from '@/app/lib/db'
import { ArrowLeft } from 'lucide-react'
import QuizPlayerClient from '@/app/quiz/[id]/QuizPlayerClient'

interface QuizPageProps {
    params: Promise<{ id: string }>
}

export default async function QuizPage({ params }: QuizPageProps) {
    const { id } = await params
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
    } = await supabase.auth.getUser()

    if (!user) {
        redirect('/login')
    }

    // Fetch quiz and questions from DB
    const quiz = await prisma.quiz.findUnique({
        where: { id },
        include: {
            questions: true,
        },
    })

    if (!quiz) {
        notFound()
    }

    return (
        <div className="min-h-screen bg-slate-50 p-6 md:p-10">
            <div className="max-w-3xl mx-auto space-y-8">
                {/* Navigation Header */}
                <div className="flex items-center justify-between border-b border-slate-200 pb-6">
                    <Link
                        href="/dashboard"
                        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to Dashboard
                    </Link>
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        Quiz Player
                    </span>
                </div>

                {/* Client Player */}
                <QuizPlayerClient quiz={quiz} />
            </div>
        </div>
    )
}