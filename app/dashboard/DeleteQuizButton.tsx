'use client'

import { useTransition } from 'react'
import { Trash2, Loader2 } from 'lucide-react'
import { deleteQuizAction } from '@/app/dashboard/action'

export default function DeleteQuizButton({ quizId }: { quizId: string }) {
    const [isPending, startTransition] = useTransition()

    const handleDelete = () => {
        if (confirm('Are you sure you want to delete this quiz? All related attempt history will be permanently deleted.')) {
            startTransition(async () => {
                const res = await deleteQuizAction(quizId)
                if (res?.error) {
                    alert(res.error)
                }
            })
        }
    }

    return (
        <button
            onClick={handleDelete}
            disabled={isPending}
            title="Delete Quiz"
            className="text-slate-400 hover:text-red-600 transition-colors p-1 rounded-md hover:bg-red-50 disabled:opacity-50"
        >
            {isPending ? (
                <Loader2 className="w-4 h-4 animate-spin text-red-600" />
            ) : (
                <Trash2 className="w-4 h-4" />
            )}
        </button>
    )
}