import React from "react";
import Head from "next/head";
import MessagingInterface from "../components/MessagingInterface";

export default function MessagesPage() {
  return (
    <>
      <Head>
        <title>Messages - Tip</title>
        <meta name="description" content="Send and receive messages on Tip" />
      </Head>
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <MessagingInterface />
      </div>
    </>
  );
}
