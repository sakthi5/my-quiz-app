import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { prisma } from '@/app/lib/db'
import { Plus, Play, History, Award, CheckCircle2, BookOpen } from 'lucide-react'
// Add import at the top
import DeleteQuizButton from '@/app/dashboard/DeleteQuizButton'

export default async function DashboardPage() {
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

  // Fetch quizzes created by community/user
  const quizzes = await prisma.quiz.findMany({
    include: {
      questions: true,
    },
    orderBy: {
      createdAt: 'desc',
    },
  })

  // Fetch past attempts for current logged-in user
  const attempts = await prisma.attempt.findMany({
    where: {
      userId: user.id,
    },
    include: {
      quiz: true,
    },
    orderBy: {
      createdAt: 'desc',
    },
  })

  // Compute total average score
  const avgScore =
    attempts.length > 0
      ? Math.round(attempts.reduce((acc, curr) => acc + curr.score, 0) / attempts.length)
      : 0

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
            <p className="text-sm text-slate-500">
              Welcome back! Ready to test your knowledge or build new quizzes?
            </p>
          </div>
          <Link
            href="/quiz/create"
            className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2.5 rounded-xl transition-colors text-sm shadow-sm"
          >
            <Plus className="w-4 h-4" /> Create New Quiz
          </Link>
        </div>

        {/* Analytics Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Available Quizzes
              </p>
              <p className="text-2xl font-bold text-slate-900">{quizzes.length}</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Completed Attempts
              </p>
              <p className="text-2xl font-bold text-slate-900">{attempts.length}</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Average Score
              </p>
              <p className="text-2xl font-bold text-slate-900">{avgScore}%</p>
            </div>
          </div>
        </div>

        {/* Quizzes Grid */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Available Quizzes</h2>
          {quizzes.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
              <p className="text-sm text-slate-500">No quizzes available yet.</p>
              <Link
                href="/quiz/create"
                className="text-sm font-medium text-blue-600 hover:underline inline-block"
              >
                Create your first quiz
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {quizzes.map((quiz) => (
                <div
                  key={quiz.id}
                  className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-slate-900 text-lg leading-snug">
                        {quiz.title}
                      </h3>
                      <DeleteQuizButton quizId={quiz.id} />
                    </div>
                    {quiz.description && (
                      <p className="text-sm text-slate-500 line-clamp-2">
                        {quiz.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-400">
                      {quiz.questions.length} Questions
                    </span>
                    <Link
                      href={`/quiz/${quiz.id}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 transition-colors"
                    >
                      Take Quiz <Play className="w-3.5 h-3.5 fill-current" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Attempt History Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <History className="w-5 h-5 text-slate-600" /> Recent Attempts
            </h2>
          </div>

          {attempts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              You haven't completed any quizzes yet. Pick one above to get started!
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden shadow-sm">
              {attempts.map((attempt) => (
                <div
                  key={attempt.id}
                  className="p-4 md:p-5 flex items-center justify-between hover:bg-slate-50/50 transition-colors"
                >
                  <div className="space-y-1">
                    <h4 className="font-semibold text-slate-900 text-sm">
                      {attempt.quiz?.title || 'Quiz'}
                    </h4>
                    <p className="text-xs text-slate-400">
                      Completed on {new Date(attempt.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div
                      className={`px-3 py-1 rounded-full text-xs font-bold ${attempt.score >= 80
                        ? 'bg-emerald-100 text-emerald-800'
                        : attempt.score >= 50
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                        }`}
                    >
                      {attempt.score}%
                    </div>
                    <Link
                      href={`/quiz/${attempt.quizId}`}
                      className="text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
                    >
                      Retake
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}