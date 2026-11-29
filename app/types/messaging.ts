// Message Types
/** Fee requests are no longer sent (we keep out of consultation fees); old ones show as plain text. */
export type MessageKind = 'text' | 'consultation_fee_request' | 'consultation_fee_response' | 'case_offer'

export type CaseOfferStatus = 'pending' | 'accepted' | 'declined' | 'withdrawn'

/** A lawyer's case offer card. The fee note is the lawyer's own words. */
export interface CaseOfferMetadata {
  title: string
  description?: string
  feeNote?: string
  status: CaseOfferStatus
  /** Set once the client accepts. */
  caseId?: string
  caseNumber?: string
}

/** Lifecycle of an optimistic (not yet server-confirmed) outgoing message. */
export type OptimisticSendState = 'queued' | 'pending' | 'failed'

export interface OptimisticMessage {
  clientId: string
  conversationId: string
  content: string
  /** Already-uploaded attachment metadata — upload completes before send. */
  file: FileUploadResponse | null
  replyToId: string | null
  senderId: string
  createdAt: string
  state: OptimisticSendState
}

export interface Message {
  id: string
  conversationId: string
  /** Echoed by the backend when the sender supplied one — reconciles optimistic bubbles. */
  clientId?: string
  senderId: string
  senderType?: 'lawyer' | 'client'
  content: string | null
  kind?: MessageKind
  metadata: CaseOfferMetadata | Record<string, unknown> | null
  status: 'sent' | 'delivered' | 'read'
  fileUrl: string | null
  filePublicId: string | null
  fileName: string | null
  fileType: string | null
  fileSize: number | null
  replyToId: string | null
  createdAt: string
  updatedAt: string
  sender?: {
    id: string
    name: string
    image?: string | null
  }
  replyTo?: Message | null
  isRead?: boolean
}

// Conversation Types
export interface ConversationParticipant {
  userId: string
  name: string
  image?: string
  lastReadAt?: string
  role?: 'client' | 'lawyer'
}

export interface ConversationInfo {
  id: string
  title: string | null
  lastMessageAt: string | null
  unreadCount: number
  lastMessage?: {
    content: string
    fileUrl: string | null
    fileName: string | null
    createdAt: string
  }
  participants: ConversationParticipant[]
}

export interface ConversationDetail {
  conversation: {
    id: string
    title: string | null
    lastMessageAt: string | null
    createdAt: string
    updatedAt: string
  }
  participants: ConversationParticipant[]
  messages: Message[]
  /** Who has blocked whom, as the viewer sees it. */
  block?: ChatBlockState
}

export interface ChatBlockState {
  /** The viewer blocked the other person. */
  byMe: boolean
  /** The other person blocked the viewer. */
  byThem: boolean
}

// Notification Types
export type NotificationType =
  | 'new_message'
  | 'new_conversation'
  | 'file_received'
  | 'consultation_fee_request'

export interface Notification {
  id: string
  userId: string
  type: NotificationType
  title: string
  body: string
  read: boolean
  conversationId: string | null
  messageId: string | null
  /** Not persisted by the backend yet; supported so booking/case links light up when it is. */
  bookingId?: string | null
  caseId?: string | null
  data?: { conversationId?: string | null; bookingId?: string | null; caseId?: string | null } | null
  emailSent: boolean
  emailSentAt: string | null
  createdAt: string
}

// File Upload Types
export interface FileUploadResponse {
  url: string
  publicId: string
  name: string
  type: string
  size: number
}

export interface StartConversationResponse {
  conversationId: string
  message: Message
  created: boolean
}

// Socket Event Types
export interface ServerToClientEvents {
  'message:new': (message: Message) => void
  /** A message changed after it was sent (a fee request answered or withdrawn). */
  'message:updated': (message: Message) => void
  /** A chat was blocked or unblocked: fetch it again. */
  'conversation:changed': (data: { conversationId: string }) => void
  'message:status': (data: { conversationId: string; messageId: string; status: 'sent' | 'delivered' | 'read'; readBy: string }) => void
  'notification:new': (notification: Notification) => void
  'typing:start': (data: { userId: string; userName: string }) => void
  'typing:stop': (data: { userId: string }) => void
  'conversation:joined': (data: { conversationId: string }) => void
  /** The case beside a chat changed (an offer was accepted): refetch its panel. */
  'case:changed': (data: { conversationId: string }) => void
  'error': (data: { message: string; code: string; clientId?: string }) => void
}

export interface ClientToServerEvents {
  'conversation:join': (conversationId: string) => void
  'conversation:leave': (conversationId: string) => void
  'message:send': (data: {
    conversationId: string
    content: string
    file?: FileUploadResponse
    replyToId?: string
    /** Echoed back on message:new / error so optimistic bubbles reconcile. */
    clientId?: string
  }) => void
  'message:read': (data: { conversationId: string; messageId: string }) => void
  'message:delivered': (data: { conversationId: string; messageId: string }) => void
  'typing:start': (conversationId: string) => void
  'typing:stop': (conversationId: string) => void
}

export function caseOfferOf(message: Message): CaseOfferMetadata | null {
  if (message.kind !== 'case_offer' || !message.metadata) return null
  return message.metadata as CaseOfferMetadata
}

/** The case side of a chat, for the panel beside it. `case` is null when none is open. */
export interface ChatCase {
  case: import('~/lib/case-view').CaseRow | null
  tasks: import('~/lib/case-view').CaseTaskRow[]
  documentCount: number
  viewerRole: 'client' | 'lawyer'
  /** The lawyer's profile id, for "Book a consultation". */
  lawyerProfileId: string
  /** A case offer waiting for the client's answer. */
  pendingOfferId: string | null
}
