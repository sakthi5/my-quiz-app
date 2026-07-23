'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { CheckCircle2, ChevronRight, ChevronLeft, Sparkles, Loader2, Trophy, RotateCcw, LayoutDashboard } from 'lucide-react'
import { submitQuizAction } from './actions'

interface Question {
    id: string
    text: string
    options: string[]
}

interface Quiz {
    id: string
    title: string
    description: string | null
    questions: Question[]
}

interface ResultData {
    score: number
    correctCount: number
    totalQuestions: number
}

export default function QuizPlayerClient({ quiz }: { quiz: Quiz }) {
    const [currentIndex, setCurrentIndex] = useState(0)
    const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({})
    const [isSubmitting, startTransition] = useTransition()
    const [result, setResult] = useState<ResultData | null>(null)
    const [error, setError] = useState<string | null>(null)

    const currentQuestion = quiz.questions[currentIndex]
    const totalQuestions = quiz.questions.length

    const handleSelectOption = (optionIndex: number) => {
        setSelectedAnswers((prev) => ({
            ...prev,
            [currentQuestion.id]: optionIndex,
        }))
    }

    const handleNext = () => {
        if (currentIndex < totalQuestions - 1) {
            setCurrentIndex((prev) => prev + 1)
        }
    }

    const handlePrev = () => {
        if (currentIndex > 0) {
            setCurrentIndex((prev) => prev - 1)
        }
    }

    const handleSubmit = () => {
        setError(null)

        // Convert option index back to option text for server validation
        const answersPayload: Record<string, string> = {}
        quiz.questions.forEach((q) => {
            const selectedIndex = selectedAnswers[q.id]
            if (selectedIndex !== undefined) {
                answersPayload[q.id] = q.options[selectedIndex]
            }
        })

        startTransition(async () => {
            const res = await submitQuizAction({
                quizId: quiz.id,
                answers: answersPayload,
            })

            if (res?.error) {
                setError(res.error)
                return
            }

            if (res?.success) {
                setResult({
                    score: res.score ?? 0,
                    correctCount: res.correctCount ?? 0,
                    totalQuestions: res.totalQuestions ?? totalQuestions,
                })
            }
        })
    }

    // Score Screen after submission
    if (result) {
        return (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-6 shadow-sm animate-in fade-in zoom-in-95 duration-200">
                <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center mx-auto text-blue-600">
                    <Trophy className="w-8 h-8" />
                </div>

                <div className="space-y-2">
                    <h2 className="text-2xl font-bold text-slate-900">Quiz Completed!</h2>
                    <p className="text-sm text-slate-500">Here is how you performed:</p>
                </div>

                {/* Score Badge */}
                <div className="bg-slate-50 rounded-xl p-6 max-w-xs mx-auto border border-slate-100 space-y-1">
                    <span className="text-4xl font-black text-slate-900">{result.score}%</span>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        {result.correctCount} of {result.totalQuestions} Correct
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
                    <button
                        onClick={() => {
                            setResult(null)
                            setCurrentIndex(0)
                            setSelectedAnswers({})
                        }}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 py-2.5 px-5 border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium rounded-xl transition-colors text-sm"
                    >
                        <RotateCcw className="w-4 h-4" /> Retake Quiz
                    </button>

                    <Link
                        href="/dashboard"
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 py-2.5 px-5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition-colors text-sm"
                    >
                        <LayoutDashboard className="w-4 h-4" /> Back to Dashboard
                    </Link>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            {/* Quiz Header Info */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-2">
                <h1 className="text-xl font-bold text-slate-900">{quiz.title}</h1>
                {quiz.description && (
                    <p className="text-sm text-slate-500">{quiz.description}</p>
                )}
                <div className="pt-2 flex items-center justify-between text-xs font-semibold text-slate-400 border-t border-slate-100">
                    <span>Question {currentIndex + 1} of {totalQuestions}</span>
                    <span>{Math.round(((currentIndex + 1) / totalQuestions) * 100)}% Completed</span>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-medium">
                    {error}
                </div>
            )}

            {/* Question Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm space-y-6">
                <h2 className="text-lg font-semibold text-slate-900">
                    {currentQuestion?.text}
                </h2>

                <div className="space-y-3">
                    {currentQuestion?.options.map((option, idx) => {
                        const isSelected = selectedAnswers[currentQuestion.id] === idx

                        return (
                            <button
                                key={idx}
                                type="button"
                                onClick={() => handleSelectOption(idx)}
                                className={`w-full text-left p-4 rounded-xl border transition-all flex items-center justify-between text-sm ${isSelected
                                    ? 'border-blue-600 bg-blue-50/50 text-blue-950 font-medium ring-1 ring-blue-600'
                                    : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white'
                                    }`}
                            >
                                <span>{option}</span>
                                <div
                                    className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${isSelected ? 'border-blue-600 bg-blue-600' : 'border-slate-300'
                                        }`}
                                >
                                    {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                                </div>
                            </button>
                        )
                    })}
                </div>

                {/* Action Bar */}
                <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                    <button
                        type="button"
                        onClick={handlePrev}
                        disabled={currentIndex === 0 || isSubmitting}
                        className="inline-flex items-center gap-1 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 disabled:opacity-30 disabled:hover:text-slate-600"
                    >
                        <ChevronLeft className="w-4 h-4" /> Previous
                    </button>

                    {currentIndex === totalQuestions - 1 ? (
                        <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={selectedAnswers[currentQuestion?.id] === undefined || isSubmitting}
                            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-medium shadow-sm transition-colors text-sm disabled:opacity-50"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" /> Submitting...
                                </>
                            ) : (
                                <>
                                    <Sparkles className="w-4 h-4" /> Finish Quiz
                                </>
                            )}
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={handleNext}
                            disabled={selectedAnswers[currentQuestion?.id] === undefined || isSubmitting}
                            className="inline-flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-medium shadow-sm transition-colors text-sm disabled:opacity-50"
                        >
                            Next <ChevronRight className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}