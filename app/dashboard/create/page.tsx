'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Plus, Trash2, ArrowLeft, Loader2, Sparkles, CheckCircle2 } from 'lucide-react'
import { createQuizAction } from './actions'

interface OptionState {
  id: string
  text: string
  isCorrect: boolean
}

interface QuestionState {
  id: string
  title: string
  options: OptionState[]
}

export default function CreateQuizPage() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [publishedQuizTitle, setPublishedQuizTitle] = useState<string | null>(null)

  const [quizTitle, setQuizTitle] = useState('')
  const [quizDescription, setQuizDescription] = useState('')

  const [questions, setQuestions] = useState<QuestionState[]>([
    {
      id: 'q-1',
      title: '',
      options: [
        { id: 'o-1-1', text: '', isCorrect: true },
        { id: 'o-1-2', text: '', isCorrect: false },
      ],
    },
  ])

  // Question handlers
  const addQuestion = () => {
    setQuestions((prev) => [
      ...prev,
      {
        id: `q-${Date.now()}`,
        title: '',
        options: [
          { id: `o-${Date.now()}-1`, text: '', isCorrect: true },
          { id: `o-${Date.now()}-2`, text: '', isCorrect: false },
        ],
      },
    ])
  }

  const removeQuestion = (qId: string) => {
    if (questions.length === 1) return
    setQuestions((prev) => prev.filter((q) => q.id !== qId))
  }

  const updateQuestionTitle = (qId: string, title: string) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === qId ? { ...q, title } : q))
    )
  }

  // Option handlers
  const addOption = (qId: string) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== qId) return q
        return {
          ...q,
          options: [
            ...q.options,
            { id: `o-${Date.now()}`, text: '', isCorrect: false },
          ],
        }
      })
    )
  }

  const removeOption = (qId: string, oId: string) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== qId) return q
        if (q.options.length <= 2) return q
        return {
          ...q,
          options: q.options.filter((o) => o.id !== oId),
        }
      })
    )
  }

  const updateOptionText = (qId: string, oId: string, text: string) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== qId) return q
        return {
          ...q,
          options: q.options.map((o) => (o.id === oId ? { ...o, text } : o)),
        }
      })
    )
  }

  const setCorrectOption = (qId: string, correctOId: string) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== qId) return q
        return {
          ...q,
          options: q.options.map((o) => ({
            ...o,
            isCorrect: o.id === correctOId,
          })),
        }
      })
    )
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!quizTitle.trim()) {
      setError('Please provide a quiz title.')
      return
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i]
      if (!q.title.trim()) {
        setError(`Question ${i + 1} needs a question text.`)
        return
      }
      const filledOptions = q.options.filter((o) => o.text.trim().length > 0)
      if (filledOptions.length < 2) {
        setError(`Question ${i + 1} must have at least 2 non-empty option choices.`)
        return
      }
      if (!q.options.some((o) => o.isCorrect)) {
        setError(`Question ${i + 1} must have a correct option selected.`)
        return
      }
    }

    startTransition(async () => {
      try {
        const res = await createQuizAction({
          title: quizTitle,
          description: quizDescription,
          questions: questions.map((q) => ({
            title: q.title,
            options: q.options.map((o) => ({
              text: o.text,
              isCorrect: o.isCorrect,
            })),
          })),
        })

        if (res?.error) {
          setError(res.error)
          return
        }

        // Show success modal with the published quiz title
        if (res?.success && res.quizTitle) {
          setPublishedQuizTitle(res.quizTitle)
        }
      } catch (err) {
        console.error('Submission error:', err)
        setError('An unexpected error occurred while publishing.')
      }
    })
  }

  return (
    <>
      {/* ── Success Modal ── */}
      {publishedQuizTitle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" />

          {/* Modal Card */}
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-8 flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-200">
            {/* Success Icon */}
            <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mb-5">
              <CheckCircle2 className="w-8 h-8 text-emerald-500" />
            </div>

            <h2 className="text-xl font-bold text-slate-900 mb-2">
              Quiz Published! 🎉
            </h2>

            <p className="text-slate-500 text-sm mb-1">Your quiz is now live:</p>
            <p className="text-slate-900 font-semibold text-base mb-6 px-4 py-2 bg-slate-50 rounded-lg w-full truncate">
              &ldquo;{publishedQuizTitle}&rdquo;
            </p>

            <button
              onClick={() => router.push('/dashboard')}
              className="w-full py-3 px-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              OK — Go to Dashboard
            </button>
          </div>
        </div>
      )}

      {/* ── Page ── */}
      <div className="min-h-screen bg-slate-50 p-6 md:p-10">
        <div className="max-w-4xl mx-auto space-y-8">

          {/* Header Bar */}
          <div className="flex items-center justify-between border-b border-slate-200 pb-6">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Link>
            <button
              type="submit"
              form="quiz-form"
              disabled={isPending}
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium shadow-sm transition-colors disabled:opacity-50"
            >
              {isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Publishing...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Publish Quiz
                </>
              )}
            </button>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm font-medium">
              {error}
            </div>
          )}

          <form id="quiz-form" onSubmit={handleSubmit} className="space-y-8">
            {/* Metadata Section */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h2 className="text-xl font-bold text-slate-900">Quiz Details</h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Quiz Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., JavaScript & React Fundamentals"
                    value={quizTitle}
                    onChange={(e) => setQuizTitle(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Describe what this quiz covers..."
                    value={quizDescription}
                    onChange={(e) => setQuizDescription(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all text-slate-900 resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Questions Section */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900">Questions</h2>
                <button
                  type="button"
                  onClick={addQuestion}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-3.5 py-2 rounded-lg transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add Question
                </button>
              </div>

              {questions.map((q, qIndex) => (
                <div
                  key={q.id}
                  className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6"
                >
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Question {qIndex + 1}
                    </span>
                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeQuestion(q.id)}
                        className="text-slate-400 hover:text-red-600 transition-colors p-1"
                        title="Remove Question"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div>
                    <input
                      type="text"
                      placeholder="Enter question prompt..."
                      value={q.title}
                      onChange={(e) => updateQuestionTitle(q.id, e.target.value)}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-medium text-slate-900"
                    />
                  </div>

                  {/* Options List */}
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Options (Select radio for correct answer)
                    </label>

                    {q.options.map((opt) => (
                      <div key={opt.id} className="flex items-center gap-3">
                        <input
                          type="radio"
                          name={`correct-${q.id}`}
                          checked={opt.isCorrect}
                          onChange={() => setCorrectOption(q.id, opt.id)}
                          className="w-4 h-4 text-blue-600 border-slate-300 focus:ring-blue-500 cursor-pointer"
                        />
                        <input
                          type="text"
                          placeholder="Option text..."
                          value={opt.text}
                          onChange={(e) =>
                            updateOptionText(q.id, opt.id, e.target.value)
                          }
                          className={`flex-1 px-3.5 py-2 rounded-lg border text-sm focus:outline-none transition-colors ${opt.isCorrect
                            ? 'border-blue-300 bg-blue-50/30 text-slate-900'
                            : 'border-slate-200 text-slate-700 focus:border-blue-500'
                            }`}
                        />
                        {opt.isCorrect && (
                          <CheckCircle2 className="w-4 h-4 text-blue-600 flex-shrink-0" />
                        )}
                        {q.options.length > 2 && (
                          <button
                            type="button"
                            onClick={() => removeOption(q.id, opt.id)}
                            className="text-slate-300 hover:text-red-500 transition-colors p-1"
                            title="Remove Option"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => addOption(q.id)}
                      className="text-xs text-blue-600 hover:text-blue-700 font-medium pt-1 inline-block"
                    >
                      + Add Option
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </form>
        </div>
      </div>
    </>
  )
}