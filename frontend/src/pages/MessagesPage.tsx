import { useCallback, useEffect, useMemo, useState } from 'react';
import { Send } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { PageErrorBanner } from '@/components/ui/PageErrorBanner';
import { productivityService } from '@/services/productivity.service';
import { useAuthStore } from '@/stores/auth.store';
import type { ChatMessage, Conversation } from '@/types';

export function MessagesPage() {
  const user = useAuthStore((state) => state.user);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadConversations = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    setError(null);
    try {
      const next = await productivityService.listConversations();
      setConversations(next);
      setSelectedConversationId((current) =>
        current && next.some((c) => c.id === current) ? current : next[0]?.id ?? '',
      );
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Error al cargar conversaciones');
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  const loadMessages = useCallback(async (conversationId: string, silent = false) => {
    if (!conversationId) {
      setMessages([]);
      return;
    }
    try {
      const nextMessages = await productivityService.listMessages(conversationId);
      setMessages(nextMessages);
      if (!silent) {
        setConversations((current) =>
          current.map((c) => (c.id === conversationId ? { ...c, unread: 0 } : c)),
        );
      }
    } catch (loadError) {
      if (!silent) {
        setError(loadError instanceof Error ? loadError.message : 'Error al cargar mensajes');
      }
    }
  }, []);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!selectedConversationId) return;
    void loadMessages(selectedConversationId);
    const interval = window.setInterval(() => {
      void loadMessages(selectedConversationId, true);
      void loadConversations(true);
    }, 4000);
    return () => window.clearInterval(interval);
  }, [selectedConversationId, loadMessages, loadConversations]);

  const selectedConversation = useMemo(
    () => conversations.find((c) => c.id === selectedConversationId) ?? null,
    [conversations, selectedConversationId],
  );

  const outgoingRole = user?.role === 'paciente' ? 'paciente' : 'medico';

  async function handleSend() {
    if (!selectedConversation || !draft.trim()) return;
    setIsSending(true);
    setError(null);
    try {
      const message = await productivityService.sendMessage(selectedConversation.id, draft.trim());
      setMessages((current) => [...current, message]);
      setDraft('');
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : 'Error al enviar');
    } finally {
      setIsSending(false);
    }
  }

  return (
    <AppLayout title="Mensajes">
      <PageErrorBanner error={error} onRetry={() => void loadConversations()} />

      <div className="grid h-[calc(100vh-7rem)] grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <Card padding="sm" className="flex flex-col overflow-hidden">
          <CardHeader title="Conversaciones" className="mb-2" />
          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {isLoading ? (
              <p className="text-sm text-[var(--text-muted)]">Cargando...</p>
            ) : (
              conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  type="button"
                  onClick={() => setSelectedConversationId(conversation.id)}
                  className={`w-full rounded-xl border px-3 py-2.5 text-left ${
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
            )}
          </div>
        </Card>

        <Card padding="lg" className="flex flex-col overflow-hidden">
          <CardHeader title={selectedConversation?.name ?? 'Mensajes'} className="mb-2 shrink-0" />
          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
            {messages.map((message) => {
              const isOutgoing = message.sender === outgoingRole;
              return (
                <div key={message.id} className={`flex ${isOutgoing ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                      isOutgoing ? 'bg-primary-600 text-white' : 'border border-[var(--border)] text-[var(--text)]'
                    }`}
                  >
                    {message.content}
                    <p className={`mt-1 text-[10px] ${isOutgoing ? 'text-primary-100' : 'text-[var(--text-muted)]'}`}>
                      {new Date(message.createdAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              );
            })}
            {!messages.length && (
              <p className="text-center text-sm text-[var(--text-muted)]">Sin mensajes</p>
            )}
          </div>
          <div className="mt-3 flex shrink-0 gap-2 border-t border-[var(--border)] pt-3">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void handleSend()}
              placeholder="Escribe un mensaje..."
              disabled={!selectedConversation || isSending}
              className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm text-[var(--text)] outline-none focus:border-primary-500"
            />
            <Button onClick={() => void handleSend()} disabled={!selectedConversation || isSending} isLoading={isSending}>
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      </div>
    </AppLayout>
  );
}
