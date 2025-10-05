import React, { useEffect, useState } from "react";
import Head from "next/head";
import MessagingInterface from "../components/MessagingInterface";
import { NewConversationModal } from "../components/NewConversationModal";
import { useRouter } from "next/router";
import { useMessaging } from "../hooks/useMessaging";
import supabase from "../utils/supabase/client";

export default function MessagesPage() {
  const [isNewConversationModalOpen, setIsNewConversationModalOpen] = useState(false);
  const router = useRouter();
  const { startConversation, conversations, selectConversation } = useMessaging();

  const handleStartNewConversation = async (user: any) => {
    try {
      // This will be handled by the MessagingInterface component
      console.log('Starting conversation with:', user);
      setIsNewConversationModalOpen(false);
    } catch (error) {
      console.error('Failed to start conversation:', error);
    }
  };

  // Deep-link: /messages?user=username -> open conversation with that user
  useEffect(() => {
    const username = typeof router.query.user === 'string' ? router.query.user : null;
    if (!username) return;

    let cancelled = false;
    (async () => {
      try {
        // Try to find the user by username
        const { data, error } = await supabase
          .from('profiles')
          .select('id, username, display_name, avatar_url')
          .eq('username', username)
          .single();

        if (error || !data) {
          return;
        }

        if (cancelled) return;

        // If a conversation already exists in local list, select it; otherwise start one
        const existing = conversations.find(
          (c: any) => c.other_participant && (c.other_participant.username === username || c.other_participant.id === data.id)
        );
        if (existing) {
          await selectConversation(existing);
        } else if (startConversation) {
          await startConversation(data.id);
        }
      } catch (e) {
        // Silent fail; page remains at inbox
      }
    })();

    return () => { cancelled = true; };
  }, [router.query.user, conversations, selectConversation, startConversation]);

  return (
    <>
      <Head>
        <title>Messages - Tip</title>
        <meta name="description" content="Send and receive messages on Tip" />
      </Head>
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <MessagingInterface onNewConversationClick={() => setIsNewConversationModalOpen(true)} />
      </div>
      
      <NewConversationModal
        isOpen={isNewConversationModalOpen}
        onClose={() => setIsNewConversationModalOpen(false)}
        onStartConversation={handleStartNewConversation}
      />
    </>
  );
}
