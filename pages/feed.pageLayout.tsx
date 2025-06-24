import { ReactNode } from 'react';
import { AppLayout } from '../components/AppLayout';

interface FeedPageLayoutProps {
  children: ReactNode;
}

export default function FeedPageLayout({ children }: FeedPageLayoutProps) {
  return (
    <AppLayout>
      {children}
    </AppLayout>
  );
} 