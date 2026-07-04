import type { SupabaseClient } from '@supabase/supabase-js';

interface ConversationRow {
  id: string;
  owner_user_profile_id: string;
  name: string;
  participant_role: string;
  unread_count: number;
  created_at: string;
  updated_at: string;
}

interface ChatMessageRow {
  id: string;
  conversation_id: string;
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
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatMessageRecord {
  id: string;
  conversationId: string;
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

  async findMessagesByConversation(conversationId: string): Promise<ChatMessageRecord[]> {
    const { data, error } = await this.supabase
      .from('chat_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(`No fue posible listar los mensajes: ${error.message}`);
    }

    return (data ?? []).map((row) => this.mapMessageRow(row as ChatMessageRow));
  }

  async createMessage(
    conversationId: string,
    sender: string,
    content: string,
  ): Promise<ChatMessageRecord> {
    const { data, error } = await this.supabase
      .from('chat_messages')
      .insert({
        conversation_id: conversationId,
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

  async incrementUnread(conversationId: string): Promise<void> {
    const { data, error: fetchError } = await this.supabase
      .from('conversations')
      .select('unread_count')
      .eq('id', conversationId)
      .single();

    if (fetchError || !data) {
      return;
    }

    await this.supabase
      .from('conversations')
      .update({ unread_count: (data.unread_count as number) + 1 })
      .eq('id', conversationId);
  }

  async resetUnread(conversationId: string): Promise<void> {
    await this.supabase.from('conversations').update({ unread_count: 0 }).eq('id', conversationId);
  }

  async touchConversation(conversationId: string): Promise<void> {
    await this.supabase.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', conversationId);
  }

  async seedConversation(
    ownerUserProfileId: string,
    name: string,
    participantRole: string,
    unreadCount = 0,
  ): Promise<ConversationRecord> {
    const { data, error } = await this.supabase
      .from('conversations')
      .insert({
        owner_user_profile_id: ownerUserProfileId,
        name,
        participant_role: participantRole,
        unread_count: unreadCount,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(`No fue posible crear la conversación: ${error?.message ?? 'Error desconocido'}`);
    }

    return this.mapConversationRow(data as ConversationRow);
  }

  async seedMessage(conversationId: string, sender: string, content: string, createdAt?: string): Promise<void> {
    await this.supabase.from('chat_messages').insert({
      conversation_id: conversationId,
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
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }

  private mapMessageRow(row: ChatMessageRow): ChatMessageRecord {
    return {
      id: row.id,
      conversationId: row.conversation_id,
      sender: row.sender,
      content: row.content,
      createdAt: new Date(row.created_at),
    };
  }
}
