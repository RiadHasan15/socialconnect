import React from 'react';
import Head from 'next/head';
import { SearchPage } from '../components/SearchPage';
import { AppLayout } from '../components/AppLayout';

export default function Search() {
  return (
    <>
      <Head>
        <title>Search - SocialConnect</title>
        <meta name="description" content="Search for people on SocialConnect" />
      </Head>
      
      <AppLayout>
        <SearchPage />
      </AppLayout>
    </>
  );
}