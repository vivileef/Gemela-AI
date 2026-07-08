import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MessageCircle, Send } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { PageErrorBanner } from '@/components/ui/PageErrorBanner';
import { PatientCareLayout } from '@/components/patient/PatientCareLayout';
import { PatientEmptyState } from '@/components/patient/PatientEmptyState';
import { useI18n } from '@/hooks/useI18n';
import { usePageHeader } from '@/hooks/usePageHeader';
import { productivityService } from '@/services/productivity.service';
import { showToast } from '@/stores/toast.store';
import { useAuthStore } from '@/stores/auth.store';
import type { ChatMessage, Conversation } from '@/types';

function conversationsEqual(a: Conversation[], b: Conversation[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((item, index) => {
    const other = b[index];
    return item.id === other.id && item.name === other.name && item.unread === other.unread;
  });
}

function sortMessages(messages: ChatMessage[]): ChatMessage[] {
  return [...messages].sort(
    (left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime(),
  );
}

function mergeMessages(serverMessages: ChatMessage[], localMessages: ChatMessage[]): ChatMessage[] {
  const byId = new Map<string, ChatMessage>();

  for (const message of serverMessages) {
    byId.set(message.id, message);
  }

  for (const message of localMessages) {
    if (!message.id.startsWith('temp-')) {
      continue;
    }

    const alreadyPersisted = serverMessages.some(
      (serverMessage) =>
        serverMessage.content === message.content &&
        serverMessage.sender === message.sender &&
        Math.abs(new Date(serverMessage.createdAt).getTime() - new Date(message.createdAt).getTime()) < 15000,
    );

    if (!alreadyPersisted) {
      byId.set(message.id, message);
    }
  }

  return sortMessages([...byId.values()]);
}

function messagesEqual(a: ChatMessage[], b: ChatMessage[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((item, index) => item.id === b[index].id && item.content === b[index].content);
}

export function MessagesPage() {
  const { t } = useI18n();
  const user = useAuthStore((state) => state.user);
  const isPatient = user?.role === 'paciente';
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<string>('');
  const [messagesByConversation, setMessagesByConversation] = useState<Record<string, ChatMessage[]>>({});
  const [loadedConversationIds, setLoadedConversationIds] = useState<Record<string, true>>({});
  const [draft, setDraft] = useState('');
  const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastSentRef = useRef<{ content: string; at: number } | null>(null);
  const activeConversationIdRef = useRef('');
  const messagesRequestRef = useRef(0);
  const tRef = useRef(t);
  tRef.current = t;

  usePageHeader({ title: t('page.messages') });

  const displayedMessages = useMemo(
    () => (selectedConversationId ? messagesByConversation[selectedConversationId] ?? [] : []),
    [messagesByConversation, selectedConversationId],
  );

  const isLoadingMessages =
    Boolean(selectedConversationId) && !loadedConversationIds[selectedConversationId];

  const loadConversations = useCallback(async (silent = false) => {
    if (!silent) {
      setIsLoadingConversations(true);
      setError(null);
    }

    try {
      const next = await productivityService.listConversations();
      setConversations((current) => (conversationsEqual(current, next) ? current : next));
      setSelectedConversationId((current) =>
        current && next.some((conversation) => conversation.id === current)
          ? current
          : next[0]?.id ?? '',
      );
    } catch (loadError) {
      if (!silent) {
        setError(
          loadError instanceof Error ? loadError.message : tRef.current('messages.loadConversationsError'),
        );
      }
    } finally {
      if (!silent) {
        setIsLoadingConversations(false);
      }
    }
  }, []);

  const loadMessages = useCallback(async (conversationId: string) => {
    if (!conversationId) {
      return;
    }

    const requestId = messagesRequestRef.current + 1;
    messagesRequestRef.current = requestId;

    try {
      const nextMessages = await productivityService.listMessages(conversationId);

      if (
        messagesRequestRef.current !== requestId ||
        activeConversationIdRef.current !== conversationId
      ) {
        return;
      }

      setMessagesByConversation((current) => {
        const merged = mergeMessages(nextMessages, current[conversationId] ?? []);
        if (messagesEqual(current[conversationId] ?? [], merged)) {
          return current;
        }

        return { ...current, [conversationId]: merged };
      });
      setLoadedConversationIds((current) =>
        current[conversationId] ? current : { ...current, [conversationId]: true },
      );
      setConversations((current) =>
        current.map((conversation) =>
          conversation.id === conversationId ? { ...conversation, unread: 0 } : conversation,
        ),
      );
    } catch (loadError) {
      if (
        messagesRequestRef.current === requestId &&
        activeConversationIdRef.current === conversationId
      ) {
        setError(
          loadError instanceof Error ? loadError.message : tRef.current('messages.loadMessagesError'),
        );
      }
    }
  }, []);

  const loadMessagesRef = useRef(loadMessages);
  loadMessagesRef.current = loadMessages;

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    activeConversationIdRef.current = selectedConversationId;

    if (!selectedConversationId) {
      return;
    }

    void loadMessagesRef.current(selectedConversationId);

    const interval = window.setInterval(() => {
      if (document.visibilityState !== 'visible') {
        return;
      }

      void loadMessagesRef.current(selectedConversationId);
    }, 15000);

    return () => window.clearInterval(interval);
  }, [selectedConversationId]);

  const selectedConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === selectedConversationId) ?? null,
    [conversations, selectedConversationId],
  );

  const outgoingRole = user?.role === 'paciente' ? 'paciente' : 'medico';

  async function handleSend() {
    if (!selectedConversation || !draft.trim() || isSending) {
      return;
    }

    const content = draft.trim();
    const conversationId = selectedConversation.id;
    const now = Date.now();
    const lastSent = lastSentRef.current;

    if (lastSent && lastSent.content === content && now - lastSent.at < 2000) {
      return;
    }

    const optimisticId = `temp-${now}`;
    const optimisticMessage: ChatMessage = {
      id: optimisticId,
      content,
      sender: outgoingRole,
      createdAt: new Date().toISOString(),
      conversationId,
    };

    setIsSending(true);
    setError(null);
    setMessagesByConversation((current) => ({
      ...current,
      [conversationId]: sortMessages([...(current[conversationId] ?? []), optimisticMessage]),
    }));
    setDraft('');

    try {
      const message = await productivityService.sendMessage(conversationId, content);

      if (activeConversationIdRef.current !== conversationId) {
        return;
      }

      lastSentRef.current = { content, at: Date.now() };
      setMessagesByConversation((current) => ({
        ...current,
        [conversationId]: sortMessages(
          (current[conversationId] ?? []).map((item) => (item.id === optimisticId ? message : item)),
        ),
      }));
      showToast(isPatient ? t('toast.messageSentWarm') : t('toast.messageSent'), isPatient ? 'warm' : 'success');
    } catch (sendError) {
      if (activeConversationIdRef.current === conversationId) {
        setMessagesByConversation((current) => ({
          ...current,
          [conversationId]: (current[conversationId] ?? []).filter((item) => item.id !== optimisticId),
        }));
        setDraft(content);
        setError(sendError instanceof Error ? sendError.message : tRef.current('messages.sendError'));
      }
    } finally {
      setIsSending(false);
    }
  }

  function handleSelectConversation(conversationId: string) {
    if (conversationId === selectedConversationId) {
      return;
    }

    messagesRequestRef.current += 1;
    activeConversationIdRef.current = conversationId;
    setSelectedConversationId(conversationId);
  }

  const content = (
    <>
      <PageErrorBanner error={error} onRetry={() => void loadConversations()} />

      <div className="patient-care-fade-in grid h-[calc(100vh-7rem)] grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <Card padding="sm" className="patient-metric-card flex flex-col overflow-hidden">
          <CardHeader title={t('messages.conversations')} className="mb-2" />
          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {isLoadingConversations && !conversations.length ? (
              <p className="text-sm text-[var(--text-muted)]">{t('loading')}</p>
            ) : conversations.length ? (
              conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  type="button"
                  onClick={() => handleSelectConversation(conversation.id)}
                  className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
                    selectedConversationId === conversation.id
                      ? 'border-primary-500/50 bg-primary-500/10'
                      : 'border-[var(--border)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium text-[var(--text)]">{conversation.name}</p>
                    {!!conversation.unread && <Badge variant="warning">{conversation.unread}</Badge>}
                  </div>
                </button>
              ))
            ) : isPatient ? (
              <PatientEmptyState
                title={t('patientCare.emptyMessagesTitle')}
                description={t('patientCare.emptyMessagesDesc')}
                icon={MessageCircle}
                actionLabel={t('patientCare.emptyMessagesAction')}
                actionTo="/my-health"
              />
            ) : (
              <p className="text-sm text-[var(--text-muted)]">{t('noMessages')}</p>
            )}
          </div>
        </Card>

        <Card padding="lg" className="patient-metric-card flex flex-col overflow-hidden">
          <CardHeader title={selectedConversation?.name ?? t('messages.title')} className="mb-2 shrink-0" />
          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
            {isLoadingMessages ? (
              <p className="text-center text-sm text-[var(--text-muted)]">{t('loading')}</p>
            ) : null}
            {displayedMessages.map((message) => {
              const isOutgoing = message.sender === outgoingRole;
              return (
                <div key={message.id} className={`flex ${isOutgoing ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                      isOutgoing
                        ? isPatient
                          ? 'patient-message-outgoing'
                          : 'bg-primary-600 text-white'
                        : isPatient
                          ? 'patient-message-incoming border text-[var(--text)]'
                          : 'border border-[var(--border)] text-[var(--text)]'
                    }`}
                  >
                    {message.content}
                    <p className={`mt-1 text-[10px] ${isOutgoing ? 'text-white/80' : 'text-[var(--text-muted)]'}`}>
                      {new Date(message.createdAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              );
            })}
            {!displayedMessages.length && !isLoadingMessages && selectedConversation && (
              isPatient ? (
                <PatientEmptyState
                  title={t('patientCare.emptyThreadTitle')}
                  description={t('patientCare.emptyThreadDesc')}
                  icon={MessageCircle}
                />
              ) : (
                <p className="text-center text-sm text-[var(--text-muted)]">{t('noMessages')}</p>
              )
            )}
          </div>
          <div className="mt-3 flex shrink-0 gap-2 border-t border-[var(--border)] pt-3">
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && void handleSend()}
              placeholder={isPatient ? t('patientCare.messagePlaceholder') : t('messages.placeholder')}
              disabled={!selectedConversation || isSending}
              className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm text-[var(--text)] outline-none focus:border-primary-500"
            />
            <Button onClick={() => void handleSend()} disabled={!selectedConversation || isSending} isLoading={isSending}>
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      </div>
    </>
  );

  if (isPatient) {
    return (
      <PatientCareLayout
        hero={{
          subtitle: t('patientCare.messagesSubtitle'),
          careMessage: t('patientCare.messagesCare'),
        }}
      >
        {content}
      </PatientCareLayout>
    );
  }

  return content;
}
