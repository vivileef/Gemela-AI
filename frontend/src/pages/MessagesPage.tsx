import { useEffect, useMemo, useState } from 'react';
import { Send, MessageSquare, UserRound } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { productivityService } from '@/services/productivity.service';
import { useAuthStore } from '@/stores/auth.store';
import type { ChatMessage, Conversation } from '@/types';

function senderLabel(sender: ChatMessage['sender']) {
  return sender === 'medico' ? 'Médico' : sender === 'paciente' ? 'Paciente' : 'Sistema';
}

export function MessagesPage() {
  const user = useAuthStore((state) => state.user);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    const nextConversations = productivityService.listConversations();
    setConversations(nextConversations);
    if (!selectedConversationId && nextConversations[0]) {
      setSelectedConversationId(nextConversations[0].id);
    }
  }, []);

  useEffect(() => {
    if (!selectedConversationId) {
      return;
    }

    setMessages(productivityService.listMessages(selectedConversationId));
  }, [selectedConversationId]);

  const selectedConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === selectedConversationId) ?? null,
    [conversations, selectedConversationId],
  );

  function handleSend() {
    if (!selectedConversation || !draft.trim()) {
      return;
    }

    const sender = user?.role === 'paciente' ? 'paciente' : 'medico';
    productivityService.sendMessage(selectedConversation.id, sender, draft.trim());
    setMessages(productivityService.listMessages(selectedConversation.id));
    setDraft('');
  }

  return (
    <AppLayout title="Mensajes">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Conversaciones</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{conversations.length}</p>
            </div>
            <MessageSquare className="h-5 w-5 text-primary-600" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">No leídos</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">
                {conversations.reduce((sum, conversation) => sum + conversation.unread, 0)}
              </p>
            </div>
            <UserRound className="h-5 w-5 text-blue-600" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Mensajes</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{messages.length}</p>
            </div>
            <Send className="h-5 w-5 text-emerald-600" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Perfil activo</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{user?.role ?? 'N/D'}</p>
            </div>
            <MessageSquare className="h-5 w-5 text-fuchsia-600" />
          </div>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
        <Card padding="lg" className="h-fit">
          <CardHeader title="Bandeja" subtitle="Selecciona la conversación para responder." />

          <div className="space-y-3">
            {conversations.map((conversation) => (
              <button
                key={conversation.id}
                type="button"
                onClick={() => setSelectedConversationId(conversation.id)}
                className={`w-full rounded-2xl border px-4 py-3 text-left transition-colors ${
                  selectedConversationId === conversation.id
                    ? 'border-primary-200 bg-primary-50/70'
                    : 'border-slate-100 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-slate-900">{conversation.name}</p>
                    <p className="mt-0.5 text-sm text-slate-500 capitalize">{conversation.role}</p>
                  </div>
                  {!!conversation.unread && <Badge variant="warning">{conversation.unread}</Badge>}
                </div>
              </button>
            ))}
          </div>
        </Card>

        <Card padding="lg" className="flex min-h-[34rem] flex-col">
          <CardHeader
            title={selectedConversation?.name ?? 'Sin conversación'}
            subtitle="Mensajes con estilo clínico y tono breve, listos para seguimiento."
          />

          <div className="flex-1 space-y-3 overflow-y-auto pr-1">
            {messages.map((message) => {
              const isOutgoing = message.sender === (user?.role === 'paciente' ? 'paciente' : 'medico');

              return (
                <div key={message.id} className={`flex ${isOutgoing ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-3xl px-4 py-3 ${isOutgoing ? 'bg-primary-600 text-white' : 'bg-slate-50 text-slate-700'}`}>
                    <p className="text-xs font-medium uppercase tracking-[0.18em] opacity-70">
                      {senderLabel(message.sender)}
                    </p>
                    <p className="mt-1 text-sm">{message.content}</p>
                    <p className={`mt-2 text-[11px] ${isOutgoing ? 'text-primary-100' : 'text-slate-400'}`}>
                      {new Date(message.createdAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 border-t border-slate-100 pt-4">
            <div className="flex gap-3">
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                rows={3}
                placeholder="Escribe un mensaje breve y claro..."
                className="flex-1 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              />
              <Button onClick={handleSend} className="self-end">
                Enviar
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </AppLayout>
  );
}