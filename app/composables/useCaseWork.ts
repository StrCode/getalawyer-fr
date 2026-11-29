import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { httpClient } from '~/lib/api/client'
import { queryKeys } from '~/lib/query-client'
import { getSessionUserType } from '~/lib/session-user'
import type {
  CaseActivityRow,
  CaseDocumentRow,
  CasePriority,
  CaseRow,
  CaseStatus,
  CaseTaskRow,
} from '~/lib/case-view'

/**
 * Loading and changing cases, written against the backend's routes exactly
 * (`lawyer-case.routes.ts`, `client-case.routes.ts` in Law-Backend):
 *
 * - a lawyer's routes are under /api/lawyer/cases, a client's under /api/cases;
 * - editing a case and changing its status are PUT;
 * - only a lawyer changes status, priority or due date, and adds, edits or
 *   deletes tasks; either side can edit the title and description and add
 *   documents; a client ticks off only the tasks given to them;
 * - the two talk about the case in their chat, not here.
 *
 * Everything that changes a case refreshes the case, the lists and the counts
 * in the top bar.
 */
const LAWYER = '/api/lawyer/cases'
const CLIENT = '/api/cases'

const listKey = (role: string | undefined) => ['cases', 'work', 'list', role] as const
const fileKey = (id: string) => ['cases', 'work', 'file', id] as const
const documentsKey = (id: string) => ['cases', 'work', 'documents', id] as const

export interface CaseFile {
  case: CaseRow
  tasks: CaseTaskRow[]
  activities: CaseActivityRow[]
}

function useRole() {
  const { session } = useAuth()
  const role = computed(() => getSessionUserType(session.value?.user))
  const base = computed(() => (role.value === 'lawyer' ? LAWYER : CLIENT))
  return { role, base }
}

/** Every case, archived ones included (the page sorts them into its tabs). */
export function useCaseList() {
  const { role, base } = useRole()
  return useQuery({
    queryKey: computed(() => listKey(role.value)),
    enabled: computed(() => import.meta.client && Boolean(role.value)),
    queryFn: async () => (await httpClient.getAuth<{ cases: CaseRow[] }>(`${base.value}?includeArchived=true`)).cases ?? [],
    staleTime: 30 * 1000,
  })
}

/** One case with its tasks and its log. Checked again every 30 seconds while open. */
export function useCaseFile(id: MaybeRef<string>) {
  const { role, base } = useRole()
  return useQuery({
    queryKey: computed(() => fileKey(unref(id))),
    enabled: computed(() => import.meta.client && Boolean(role.value) && Boolean(unref(id))),
    queryFn: async (): Promise<CaseFile> => {
      const data = await httpClient.getAuth<{ case: CaseRow, tasks?: CaseTaskRow[], activities?: CaseActivityRow[] }>(`${base.value}/${unref(id)}`)
      return { case: data.case, tasks: data.tasks ?? [], activities: data.activities ?? [] }
    },
    refetchInterval: 30 * 1000,
    retry: false,
  })
}

/** A case's documents, newest first. */
export function useCaseDocuments(id: MaybeRef<string>) {
  const { role, base } = useRole()
  return useQuery({
    queryKey: computed(() => documentsKey(unref(id))),
    enabled: computed(() => import.meta.client && Boolean(role.value) && Boolean(unref(id))),
    queryFn: async () => (await httpClient.getAuth<{ attachments: CaseDocumentRow[] }>(`${base.value}/${unref(id)}/attachments`)).attachments ?? [],
  })
}

export function useCaseActions(id: MaybeRef<string>) {
  const { base } = useRole()
  const queryClient = useQueryClient()
  const caseId = () => unref(id)

  /** Every case query: this case, its documents, the lists, and the counts the overview and top bar keep. */
  function refresh() {
    void queryClient.invalidateQueries({ queryKey: queryKeys.cases.all })
  }

  /** Title and description (either side); priority and due date (the lawyer's route only). */
  const save = useMutation({
    mutationFn: (changes: { caseTitle?: string, description?: string, priority?: CasePriority, dueDate?: string | null }) =>
      httpClient.put<{ case: CaseRow }>(`${base.value}/${caseId()}`, changes),
    onSuccess: refresh,
  })

  /** The lawyer closes, reopens or archives. */
  const setStatus = useMutation({
    mutationFn: (change: { status: CaseStatus, reason?: string }) =>
      httpClient.put<{ case: CaseRow }>(`${LAWYER}/${caseId()}/status`, change),
    onSuccess: refresh,
  })

  /** Either side adds a document: an image, PDF or Word file up to 10 MB. */
  const addDocument = useMutation({
    mutationFn: (file: File) => {
      const form = new FormData()
      form.append('file', file)
      return httpClient.postFormData<{ attachment: CaseDocumentRow }>(`${base.value}/${caseId()}/attachments`, form)
    },
    onSuccess: refresh,
  })

  /** Whoever added a document, or the lawyer, can remove it. */
  const removeDocument = useMutation({
    mutationFn: (documentId: string) => httpClient.delete<{ message: string }>(`${base.value}/${caseId()}/attachments/${documentId}`),
    onSuccess: refresh,
  })

  /** `assignedTo` is an ACCOUNT id: the client's or the lawyer's, from the case's parties. */
  const addTask = useMutation({
    mutationFn: (task: { taskTitle: string, taskDescription?: string, assignedTo: string, dueDate?: string }) =>
      httpClient.post<{ task: CaseTaskRow }>(`${LAWYER}/${caseId()}/tasks`, task),
    onSuccess: refresh,
  })

  /** The lawyer ticks off any task; a client only theirs (the API holds to it). */
  const completeTask = useMutation({
    mutationFn: (taskId: string) => httpClient.put<{ task: CaseTaskRow }>(`${base.value}/${caseId()}/tasks/${taskId}/complete`),
    onSuccess: refresh,
  })

  /** The lawyer puts a finished task back. */
  const reopenTask = useMutation({
    mutationFn: (taskId: string) => httpClient.patch<{ task: CaseTaskRow }>(`${LAWYER}/${caseId()}/tasks/${taskId}`, { status: 'pending' }),
    onSuccess: refresh,
  })

  const deleteTask = useMutation({
    mutationFn: (taskId: string) => httpClient.delete<{ message: string }>(`${LAWYER}/${caseId()}/tasks/${taskId}`),
    onSuccess: refresh,
  })

  return { save, setStatus, addDocument, removeDocument, addTask, completeTask, reopenTask, deleteTask }
}
