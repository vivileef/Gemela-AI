import { randomUUID } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';

interface ConversationRow {
  id: string;
  owner_user_profile_id: string;
  name: string;
  participant_role: string;
  unread_count: number;
  thread_id: string | null;
  peer_user_profile_id: string | null;
  created_at: string;
  updated_at: string;
}

interface ChatMessageRow {
  id: string;
  conversation_id: string;
  thread_id: string | null;
  sender: string;
  content: string;
  created_at: string;
}

export interface ConversationRecord {
  id: string;
  ownerUserProfileId: string;
  name: string;
  participantRole: string;
  unreadCount: number;
  threadId: string;
  peerUserProfileId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatMessageRecord {
  id: string;
  conversationId: string;
  threadId: string;
  sender: string;
  content: string;
  createdAt: Date;
}

export class MessagesRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async findConversationsByOwner(ownerUserProfileId: string): Promise<ConversationRecord[]> {
    const { data, error } = await this.supabase
      .from('conversations')
      .select('*')
      .eq('owner_user_profile_id', ownerUserProfileId)
      .order('updated_at', { ascending: false });

    if (error) {
      throw new Error(`No fue posible listar las conversaciones: ${error.message}`);
    }

    return (data ?? []).map((row) => this.mapConversationRow(row as ConversationRow));
  }

  async findConversationByOwnerAndPeer(
    ownerUserProfileId: string,
    peerUserProfileId: string,
  ): Promise<ConversationRecord | null> {
    const { data, error } = await this.supabase
      .from('conversations')
      .select('*')
      .eq('owner_user_profile_id', ownerUserProfileId)
      .eq('peer_user_profile_id', peerUserProfileId)
      .maybeSingle();

    if (error) {
      throw new Error(`No fue posible cargar la conversación vinculada: ${error.message}`);
    }

    return data ? this.mapConversationRow(data as ConversationRow) : null;
  }

  async findConversationById(id: string, ownerUserProfileId: string): Promise<ConversationRecord | null> {
    const { data, error } = await this.supabase
      .from('conversations')
      .select('*')
      .eq('id', id)
      .eq('owner_user_profile_id', ownerUserProfileId)
      .maybeSingle();

    if (error) {
      throw new Error(`No fue posible cargar la conversación: ${error.message}`);
    }

    return data ? this.mapConversationRow(data as ConversationRow) : null;
  }

  async findConversationByThreadAndOwner(
    threadId: string,
    ownerUserProfileId: string,
  ): Promise<ConversationRecord | null> {
    const { data, error } = await this.supabase
      .from('conversations')
      .select('*')
      .eq('thread_id', threadId)
      .eq('owner_user_profile_id', ownerUserProfileId)
      .maybeSingle();

    if (error) {
      throw new Error(`No fue posible cargar la conversación del hilo: ${error.message}`);
    }

    return data ? this.mapConversationRow(data as ConversationRow) : null;
  }

  async findMessagesByThread(threadId: string): Promise<ChatMessageRecord[]> {
    const { data, error } = await this.supabase
      .from('chat_messages')
      .select('*')
      .eq('thread_id', threadId)
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(`No fue posible listar los mensajes: ${error.message}`);
    }

    return (data ?? []).map((row) => this.mapMessageRow(row as ChatMessageRow));
  }

  async createMessage(
    conversationId: string,
    threadId: string,
    sender: string,
    content: string,
  ): Promise<ChatMessageRecord> {
    const { data, error } = await this.supabase
      .from('chat_messages')
      .insert({
        conversation_id: conversationId,
        thread_id: threadId,
        sender,
        content,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(`No fue posible enviar el mensaje: ${error?.message ?? 'Error desconocido'}`);
    }

    return this.mapMessageRow(data as ChatMessageRow);
  }

  async incrementUnreadForPeer(threadId: string, peerUserProfileId: string): Promise<void> {
    const { data, error } = await this.supabase
      .from('conversations')
      .select('id, unread_count')
      .eq('thread_id', threadId)
      .eq('owner_user_profile_id', peerUserProfileId)
      .maybeSingle();

    if (error || !data) {
      return;
    }

    await this.supabase
      .from('conversations')
      .update({ unread_count: (data.unread_count as number) + 1, updated_at: new Date().toISOString() })
      .eq('id', data.id);
  }

  async resetUnread(conversationId: string): Promise<void> {
    await this.supabase.from('conversations').update({ unread_count: 0 }).eq('id', conversationId);
  }

  async deleteConversation(id: string): Promise<void> {
    const { error } = await this.supabase.from('conversations').delete().eq('id', id);

    if (error) {
      throw new Error(`No fue posible eliminar la conversación: ${error.message}`);
    }
  }

  async findConversationByOwnerAndName(
    ownerUserProfileId: string,
    name: string,
  ): Promise<ConversationRecord | null> {
    const normalizedName = name.trim().toLowerCase();

    const { data, error } = await this.supabase
      .from('conversations')
      .select('*')
      .eq('owner_user_profile_id', ownerUserProfileId);

    if (error) {
      throw new Error(`No fue posible buscar la conversación por nombre: ${error.message}`);
    }

    const match = (data ?? []).find(
      (row) => (row as ConversationRow).name.trim().toLowerCase() === normalizedName,
    );

    return match ? this.mapConversationRow(match as ConversationRow) : null;
  }

  async updateConversationLink(
    id: string,
    input: { peerUserProfileId?: string | null; threadId?: string },
  ): Promise<ConversationRecord> {
    const payload: Record<string, string | null> = {
      updated_at: new Date().toISOString(),
    };

    if (input.peerUserProfileId !== undefined) {
      payload.peer_user_profile_id = input.peerUserProfileId;
    }

    if (input.threadId !== undefined) {
      payload.thread_id = input.threadId;
    }

    const { data, error } = await this.supabase
      .from('conversations')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(`No fue posible actualizar la conversación: ${error?.message ?? 'Error desconocido'}`);
    }

    return this.mapConversationRow(data as ConversationRow);
  }

  async moveMessagesBetweenThreads(
    fromThreadId: string,
    toThreadId: string,
    toConversationId: string,
  ): Promise<void> {
    const { error } = await this.supabase
      .from('chat_messages')
      .update({
        thread_id: toThreadId,
        conversation_id: toConversationId,
      })
      .eq('thread_id', fromThreadId);

    if (error) {
      throw new Error(`No fue posible migrar los mensajes: ${error.message}`);
    }
  }

  async touchConversationsByThread(threadId: string): Promise<void> {
    await this.supabase
      .from('conversations')
      .update({ updated_at: new Date().toISOString() })
      .eq('thread_id', threadId);
  }

  async createLinkedConversation(input: {
    ownerUserProfileId: string;
    peerUserProfileId: string;
    name: string;
    participantRole: string;
    threadId?: string;
    unreadCount?: number;
  }): Promise<ConversationRecord> {
    const threadId = input.threadId ?? randomUUID();

    const { data, error } = await this.supabase
      .from('conversations')
      .insert({
        owner_user_profile_id: input.ownerUserProfileId,
        peer_user_profile_id: input.peerUserProfileId,
        name: input.name,
        participant_role: input.participantRole,
        thread_id: threadId,
        unread_count: input.unreadCount ?? 0,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(`No fue posible crear la conversación: ${error?.message ?? 'Error desconocido'}`);
    }

    return this.mapConversationRow(data as ConversationRow);
  }

  async seedMessage(
    conversationId: string,
    threadId: string,
    sender: string,
    content: string,
    createdAt?: string,
  ): Promise<void> {
    await this.supabase.from('chat_messages').insert({
      conversation_id: conversationId,
      thread_id: threadId,
      sender,
      content,
      ...(createdAt ? { created_at: createdAt } : {}),
    });
  }

  private mapConversationRow(row: ConversationRow): ConversationRecord {
    return {
      id: row.id,
      ownerUserProfileId: row.owner_user_profile_id,
      name: row.name,
      participantRole: row.participant_role,
      unreadCount: row.unread_count,
      threadId: row.thread_id ?? row.id,
      peerUserProfileId: row.peer_user_profile_id,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }

  private mapMessageRow(row: ChatMessageRow): ChatMessageRecord {
    return {
      id: row.id,
      conversationId: row.conversation_id,
      threadId: row.thread_id ?? row.conversation_id,
      sender: row.sender,
      content: row.content,
      createdAt: new Date(row.created_at),
    };
  }
}
