import React from 'react';
import Head from 'next/head';
import { SimpleAnalytics } from '../components/SimpleAnalytics';
import { AppLayout } from '../components/AppLayout';

export default function Analytics() {
  return (
    <>
      <Head>
        <title>Analytics - SocialConnect</title>
        <meta name="description" content="View your creator analytics and performance stats" />
      </Head>
      
      <AppLayout>
        <SimpleAnalytics />
      </AppLayout>
    </>
  );
}