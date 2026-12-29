import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { toast } from 'sonner'
import { errorText } from '@/utils/errors'

interface Options<TData, TInput> {
  /** Query keys to refresh, on success and on failure (the data may be out of date). */
  refresh?: QueryKey[]
  success?: string
  onSuccess?: (data: TData, input: TInput) => void
  /** Return true when the error has been handled, to skip the default message. */
  onError?: (error: unknown, input: TInput) => boolean
}

/** A mutation that reports its result and refreshes the affected queries. */
export function useAction<TData, TInput = void>(
  action: (input: TInput) => Promise<TData>,
  { refresh = [], success, onSuccess, onError }: Options<TData, TInput> = {},
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: action,
    onSuccess: (data, input) => {
      if (success) toast.success(success)
      onSuccess?.(data, input)
    },
    onError: (error, input) => {
      if (!onError?.(error, input)) toast.error(errorText(error))
    },
    onSettled: () => Promise.all(refresh.map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
  })
}
