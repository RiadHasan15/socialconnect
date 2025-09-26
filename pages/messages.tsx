import React, { useState } from "react";
import Head from "next/head";
import MessagingInterface from "../components/MessagingInterface";
import { NewConversationModal } from "../components/NewConversationModal";

export default function MessagesPage() {
  const [isNewConversationModalOpen, setIsNewConversationModalOpen] = useState(false);

  const handleStartNewConversation = async (user: any) => {
    try {
      // This will be handled by the MessagingInterface component
      console.log('Starting conversation with:', user);
      setIsNewConversationModalOpen(false);
    } catch (error) {
      console.error('Failed to start conversation:', error);
    }
  };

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
