import React from 'react';
import Head from 'next/head';
import { Shield, Users, DollarSign, BarChart, Activity, Settings, FileWarning, AlertCircle, Crown, TrendingUp, UserCheck, Banknote, MessageSquare, Image, Coins, Gift, CreditCard, Gem, Trophy } from 'lucide-react';
import { useAuth, useAdminCheck } from '../helpers/useAuth';
import { Skeleton } from '../components/Skeleton';
import { AdminStatsCard } from '../components/AdminStatsCard';
import { AdminUserTable } from '../components/AdminUserTable';
import { AdminCreatorTable } from '../components/AdminCreatorTable';
import { formatDisplayCurrency } from '../helpers/currencyUtils';
import { AdminTransactionLog } from '../components/AdminTransactionLog';
import { SystemSettings } from '../components/SystemSettings';
import { ContentModeration } from '../components/ContentModeration';
import { AdminVerificationRequests } from '../components/AdminVerificationRequests';
import { MediaModeration } from '../components/MediaModeration';
import SafetyNetReviews from '../components/SafetyNetReviews';
import { AdminMessages } from '../components/AdminMessages';
import { AdminBannerManagement } from '../components/AdminBannerManagement';
import { AdminAvatarManagement } from '../components/AdminAvatarManagement';
import { AdminPurchasesView } from '../components/AdminPurchasesView';
import { AdminRefundTool } from '../components/AdminRefundTool';
import { AdminCoinManagement } from '../components/AdminCoinManagement';
import { AdminSubscriptionManagement } from '../components/AdminSubscriptionManagement';
import AdminRaffles from './admin/raffles';
import { AdminQuestManagement } from '../components/AdminQuestManagement';
import AdminRateMyFit from '../components/AdminRateMyFit';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/Tabs';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '../components/Chart';
import { BarChart as RechartsBarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { Button } from '../components/Button';
import { useAdminStats, useRevenueData, useSubscriptionMetrics, useCreatorMetrics, useSubscriptionDistribution, useConversionFunnel } from '../helpers/useAdminData';
import styles from './admin.module.css';

// Chart configuration

const revenueChartConfig = {
  revenue: { label: 'Total Revenue', color: 'var(--primary)' },
  subscriptions: { label: 'Subscription Revenue', color: 'var(--info)' },
  tips: { label: 'Tips Revenue', color: 'var(--success)' },
};

const subscriptionChartConfig = {
  newSubscriptions: { label: 'New Subscriptions', color: 'var(--success)' },
  churnedSubscriptions: { label: 'Churned Subscriptions', color: 'var(--error)' },
  activeSubscriptions: { label: 'Active Subscriptions', color: 'var(--primary)' },
};

const creatorChartConfig = {
  totalCreators: { label: 'Total Creators', color: 'var(--primary)' },
  verifiedCreators: { label: 'Verified Creators', color: 'var(--accent)' },
  activeCreators: { label: 'Active Creators', color: 'var(--success)' },
};


const AdminPage = () => {
  const auth = useAuth();
  const isLoading = auth?.isLoading;
  const { isAdmin, debugInfo } = useAdminCheck();
  
  // Cache buster for production deployment - v2.0.1
  const version = '2025-09-30-v2.0.1';
  
  // Real-time data hooks
  const { stats, loading: statsLoading, error: statsError } = useAdminStats();
  const { data: revenueData, loading: revenueLoading } = useRevenueData();
  const { data: subscriptionMetrics, loading: subscriptionLoading } = useSubscriptionMetrics();
  const { data: creatorMetrics, loading: creatorLoading } = useCreatorMetrics();
  const { data: subscriptionDistribution, loading: distributionLoading } = useSubscriptionDistribution();
  const { data: conversionFunnelData, loading: funnelLoading } = useConversionFunnel();

  // Show loading state while checking permissions or loading data
  if (isLoading || statsLoading || distributionLoading || funnelLoading) {
    return (
      <>
        <Head>
          <title>Admin Dashboard - Tip</title>
          <meta name="description" content="Admin dashboard for Tip platform management." />
        </Head>
        <div>
          <div className={styles.loadingHeader}>
            <Skeleton style={{ width: '200px', height: '2rem' }} />
            <Skeleton style={{ width: '300px', height: '1rem', marginTop: 'var(--spacing-2)' }} />
          </div>
          <div className={styles.loadingStats}>
            <Skeleton style={{ width: '100%', height: '120px' }} />
            <Skeleton style={{ width: '100%', height: '120px' }} />
            <Skeleton style={{ width: '100%', height: '120px' }} />
            <Skeleton style={{ width: '100%', height: '120px' }} />
          </div>
          <Skeleton style={{ width: '100%', height: '400px', marginTop: 'var(--spacing-6)' }} />
        </div>
      </>
    );
  }

  // Show access denied for non-admin users
  if (!isAdmin) {
    return (
      <>
        <Head>
          <title>Access Denied - Tip</title>
          <meta name="description" content="Admin access required." />
        </Head>
        <div>
          <AlertCircle className={styles.accessDeniedIcon} />
          <h1 className={styles.accessDeniedTitle}>Access Denied</h1>
          <p className={styles.accessDeniedMessage}>
            Error: Access denied. Admin privileges required.
          </p>
          <div style={{ margin: '20px 0', padding: '10px', backgroundColor: '#f5f5f5', borderRadius: '5px' }}>
            <h3>Debug Info:</h3>
            <p>User Email: {auth?.user?.email || 'Not logged in'}</p>
            <p>User ID: {auth?.user?.id || 'N/A'}</p>
            <p>Profile is_admin: {auth?.userProfile?.is_admin ? 'true' : 'false'}</p>
            <p>Database Admin: {debugInfo?.isDatabaseAdmin ? 'true' : 'false'}</p>
            <p>Email Admin: {debugInfo?.isEmailAdmin ? 'true' : 'false'}</p>
            <p>Pattern Admin: {debugInfo?.isPatternAdmin ? 'true' : 'false'}</p>
            <p>Final IsAdmin: {isAdmin ? 'true' : 'false'}</p>
          </div>
          <Button 
            onClick={() => window.history.back()} 
            variant="outline"
            className={styles.backButton}
          >
            Go Back
          </Button>
        </div>
      </>
    );
  }

  // Calculate key metrics for stats cards using real data
  const currentMonth = subscriptionMetrics[subscriptionMetrics.length - 1];
  const previousMonth = subscriptionMetrics[subscriptionMetrics.length - 2];
  const subscriptionGrowth = currentMonth && previousMonth 
    ? ((currentMonth.activeSubscriptions - previousMonth.activeSubscriptions) / previousMonth.activeSubscriptions * 100).toFixed(1)
    : '0.0';
  const churnRate = currentMonth 
    ? (currentMonth.churnedSubscriptions / (currentMonth.activeSubscriptions + currentMonth.churnedSubscriptions) * 100).toFixed(1)
    : '0.0';
  
  const currentRevenue = revenueData[revenueData.length - 1];
  const previousRevenue = revenueData[revenueData.length - 2];
  const revenueGrowth = currentRevenue && previousRevenue 
    ? ((currentRevenue.revenue - previousRevenue.revenue) / previousRevenue.revenue * 100).toFixed(1)
    : '0.0';

  const totalSubscriptionRevenue = revenueData.reduce((sum, month) => sum + month.subscriptions, 0);

  // Render admin dashboard for verified admin users
  return (
    <>
      <Head>
        <title>Admin Dashboard - Tip</title>
        <meta name="description" content="Admin dashboard for Tip platform management." />
      </Head>
      <div>
        <header className={styles.headerContent}>
          <Shield size={32} className={styles.headerIcon} />
          <h1 className={styles.title}>Admin Dashboard</h1>
        </header>
        <p className={styles.subtitle}>Platform overview and subscription analytics.</p>
        <main className={styles.mainContent}>
          <div className={styles.statsGrid}>
                      <AdminStatsCard
            title="Total Revenue"
            value={stats ? formatDisplayCurrency(stats.totalRevenue) : formatDisplayCurrency(0)}
            change={stats ? `+${stats.revenueGrowth}%` : '+0%'}
            icon={<Banknote />}
          />
            <AdminStatsCard
              title="Active Subscriptions"
              value={stats ? stats.activeSubscriptions.toLocaleString() : '0'}
              change={stats ? `+${stats.subscriptionGrowth}%` : '+0%'}
              icon={<UserCheck />}
            />
            <AdminStatsCard
              title="Monthly Churn Rate"
              value={stats ? `${stats.churnRate}%` : '0%'}
              change={stats ? (stats.churnRate > 3 ? 'Above Target' : 'Within Target') : 'Within Target'}
              icon={<TrendingUp />}
              changeType={stats && stats.churnRate > 3 ? 'destructive' : 'default'}
            />
            <AdminStatsCard
              title="Verified Creators"
              value={stats ? stats.totalCreators.toString() : '0'}
              change={stats ? `${((stats.totalCreators / stats.totalUsers) * 100).toFixed(1)}% of total` : '0% of total'}
              icon={<Crown />}
            />
          </div>

          <Tabs defaultValue="analytics" className={styles.tabsContainer}>
            <TabsList>
              <TabsTrigger value="analytics"><BarChart className={styles.tabIcon} /> Subscription Analytics</TabsTrigger>
              <TabsTrigger value="creators"><Crown className={styles.tabIcon} /> Creator Management</TabsTrigger>
              <TabsTrigger value="subscriptions"><CreditCard className={styles.tabIcon} /> Subscriptions</TabsTrigger>
              <TabsTrigger value="banners"><Image className={styles.tabIcon} /> Banner Management</TabsTrigger>
              <TabsTrigger value="avatars"><UserCheck className={styles.tabIcon} /> Avatar Management</TabsTrigger>
              <TabsTrigger value="verification"><UserCheck className={styles.tabIcon} /> Verification Requests</TabsTrigger>
              <TabsTrigger value="safety"><AlertCircle className={styles.tabIcon} /> Safety Net</TabsTrigger>
              <TabsTrigger value="media"><Shield className={styles.tabIcon} /> Media Moderation</TabsTrigger>
              <TabsTrigger value="users"><Users className={styles.tabIcon} /> User Management</TabsTrigger>
              <TabsTrigger value="coins"><Coins className={styles.tabIcon} /> Coin Management</TabsTrigger>
              <TabsTrigger value="quests"><Gem className={styles.tabIcon} /> Quest Management</TabsTrigger>
              <TabsTrigger value="raffles"><Gift className={styles.tabIcon} /> Raffle Management</TabsTrigger>
              <TabsTrigger value="ratemyfit"><Trophy className={styles.tabIcon} /> Rate My Fit</TabsTrigger>
              <TabsTrigger value="payments"><DollarSign className={styles.tabIcon} /> Payments</TabsTrigger>
              <TabsTrigger value="refunds"><DollarSign className={styles.tabIcon} /> Refunds</TabsTrigger>
              <TabsTrigger value="transactions"><Activity className={styles.tabIcon} /> Transaction Log</TabsTrigger>
              <TabsTrigger value="moderation"><FileWarning className={styles.tabIcon} /> Content Moderation</TabsTrigger>
              <TabsTrigger value="messages"><MessageSquare className={styles.tabIcon} /> Admin Messages</TabsTrigger>
              <TabsTrigger value="settings"><Settings className={styles.tabIcon} /> System Settings</TabsTrigger>
            </TabsList>

            <TabsContent value="analytics" className={styles.tabContent}>
                <div className={styles.analyticsContainer}>
                    <div className={styles.chartsGrid}>
                        <div className={styles.chartSection}>
                            <h3 className={styles.sectionTitle}>Revenue Overview</h3>
                            <div className={styles.chartWrapper}>
                                <ChartContainer config={revenueChartConfig}>
                                    <RechartsBarChart data={revenueData} margin={{ top: 20, right: 20, left: 0, bottom: 5 }}>
                                        <CartesianGrid vertical={false} strokeDasharray="3 3" />
                                        <XAxis dataKey="month" tickLine={false} axisLine={false} />
                                        <YAxis tickLine={false} axisLine={false} tickFormatter={(value: number) => `$${value / 1000}k`} />
                                        <ChartTooltip
                                            cursor={false}
                                            content={<ChartTooltipContent indicator="dot" />}
                                        />
                                        <Bar dataKey="subscriptions" fill="var(--color-subscriptions)" radius={[0, 0, 0, 0]} />
                                        <Bar dataKey="tips" fill="var(--color-tips)" radius={[4, 4, 0, 0]} />
                                    </RechartsBarChart>
                                </ChartContainer>
                            </div>
                        </div>

                        <div className={styles.chartSection}>
                            <h3 className={styles.sectionTitle}>Subscription Growth</h3>
                            <div className={styles.chartWrapper}>
                                <ChartContainer config={subscriptionChartConfig}>
                                    <LineChart data={subscriptionMetrics} margin={{ top: 20, right: 20, left: 0, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="month" tickLine={false} axisLine={false} />
                                        <YAxis tickLine={false} axisLine={false} />
                                        <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
                                        <Line
                                            type="monotone"
                                            dataKey="activeSubscriptions"
                                            stroke="var(--color-activeSubscriptions)"
                                            strokeWidth={3}
                                            dot={{ fill: "var(--color-activeSubscriptions)", strokeWidth: 2, r: 4 }}
                                        />
                                        <Line
                                            type="monotone"
                                            dataKey="newSubscriptions"
                                            stroke="var(--color-newSubscriptions)"
                                            strokeWidth={2}
                                            dot={{ fill: "var(--color-newSubscriptions)", strokeWidth: 2, r: 3 }}
                                        />
                                        <Line
                                            type="monotone"
                                            dataKey="churnedSubscriptions"
                                            stroke="var(--color-churnedSubscriptions)"
                                            strokeWidth={2}
                                            strokeDasharray="5 5"
                                            dot={{ fill: "var(--color-churnedSubscriptions)", strokeWidth: 2, r: 3 }}
                                        />
                                    </LineChart>
                                </ChartContainer>
                            </div>
                        </div>
                    </div>

                    <div className={styles.chartsGrid}>
                        <div className={styles.chartSection}>
                            <h3 className={styles.sectionTitle}>Creator Growth</h3>
                            <div className={styles.chartWrapper}>
                                <ChartContainer config={creatorChartConfig}>
                                    <RechartsBarChart data={creatorMetrics} margin={{ top: 20, right: 20, left: 0, bottom: 5 }}>
                                        <CartesianGrid vertical={false} strokeDasharray="3 3" />
                                        <XAxis dataKey="month" tickLine={false} axisLine={false} />
                                        <YAxis tickLine={false} axisLine={false} />
                                        <ChartTooltip content={<ChartTooltipContent indicator="dot" />} />
                                        <Bar dataKey="totalCreators" fill="var(--color-totalCreators)" radius={[4, 4, 0, 0]} />
                                        <Bar dataKey="verifiedCreators" fill="var(--color-verifiedCreators)" radius={[4, 4, 0, 0]} />
                                    </RechartsBarChart>
                                </ChartContainer>
                            </div>
                        </div>

                        <div className={styles.chartSection}>
                            <h3 className={styles.sectionTitle}>User Distribution</h3>
                            <div className={styles.newPieChartWrapper}>
                                {distributionLoading ? (
                                    <div className={styles.chartLoading}>
                                        <Skeleton style={{ width: '100%', height: '300px' }} />
                                    </div>
                                ) : (
                                    <div className={styles.pieChartContainer}>
                                        <ResponsiveContainer width="100%" height={300}>
                                            <PieChart margin={{ top: 20, right: 20, bottom: 20, left: 60 }}>
                                                <Pie
                                                    data={subscriptionDistribution}
                                                    cx="60%"
                                                    cy="50%"
                                                    outerRadius={80}
                                                    fill="#8884d8"
                                                    dataKey="value"
                                                    label={false}
                                                >
                                                    {subscriptionDistribution.map((entry, index) => (
                                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                                    ))}
                                                </Pie>
                                                <ChartTooltip 
                                                    content={({ active, payload }) => {
                                                        if (active && payload && payload.length) {
                                                            const data = payload[0];
                                                            const percentage = data.payload?.percentage || 0;
                                                            return (
                                                                <div className={styles.pieTooltip}>
                                                                    <p><strong>{data.name}</strong></p>
                                                                    <p>{data.value?.toLocaleString()} users ({percentage}%)</p>
                                                                </div>
                                                            );
                                                        }
                                                        return null;
                                                    }}
                                                />
                                            </PieChart>
                                        </ResponsiveContainer>
                                        <div className={styles.pieChartLegend}>
                                            {subscriptionDistribution.map((entry, index) => (
                                                <div key={index} className={styles.legendItem}>
                                                    <div 
                                                        className={styles.legendColor} 
                                                        style={{ backgroundColor: entry.color }}
                                                    />
                                                    <span className={styles.legendLabel}>
                                                        {entry.name}: {entry.percentage}%
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className={styles.conversionSection}>
                        <h3 className={styles.sectionTitle}>Conversion Funnel</h3>
                        <div className={styles.conversionFunnel}>
                            {funnelLoading ? (
                                <div className={styles.funnelLoading}>
                                    <Skeleton style={{ width: '100%', height: '200px' }} />
                                </div>
                            ) : (
                                conversionFunnelData.map((stage, index) => (
                                    <div key={stage.stage} className={styles.funnelStage}>
                                        <div className={styles.funnelBar} style={{ width: `${Math.max(stage.percentage, 5)}%` }}>
                                            <div className={styles.funnelContent}>
                                                <span className={styles.funnelLabel}>{stage.stage}</span>
                                                <div className={styles.funnelValue}>
                                                    <span className={styles.funnelNumber}>{stage.count.toLocaleString()}</span>
                                                    <span className={styles.funnelPercentage}>({stage.percentage}%)</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </TabsContent>

            <TabsContent value="creators" className={styles.tabContent}>
              <AdminCreatorTable />
            </TabsContent>

            <TabsContent value="subscriptions" className={styles.tabContent}>
              <AdminSubscriptionManagement />
            </TabsContent>

            <TabsContent value="banners" className={styles.tabContent}>
              <AdminBannerManagement />
            </TabsContent>

            <TabsContent value="avatars" className={styles.tabContent}>
              <AdminAvatarManagement />
            </TabsContent>

            <TabsContent value="verification" className={styles.tabContent}>
              <AdminVerificationRequests />
            </TabsContent>

            <TabsContent value="safety" className={styles.tabContent}>
              <SafetyNetReviews />
            </TabsContent>

            <TabsContent value="media" className={styles.tabContent}>
              <MediaModeration />
            </TabsContent>

            <TabsContent value="users" className={styles.tabContent}>
              <AdminUserTable />
            </TabsContent>

            <TabsContent value="coins" className={styles.tabContent}>
              <AdminCoinManagement />
            </TabsContent>

            <TabsContent value="quests" className={styles.tabContent}>
              <AdminQuestManagement />
            </TabsContent>

            <TabsContent value="raffles" className={styles.tabContent}>
              <AdminRaffles />
            </TabsContent>

            <TabsContent value="ratemyfit" className={styles.tabContent}>
              <AdminRateMyFit />
            </TabsContent>

            <TabsContent value="payments" className={styles.tabContent}>
              <AdminPurchasesView />
            </TabsContent>

            <TabsContent value="refunds" className={styles.tabContent}>
              <AdminRefundTool />
            </TabsContent>

            <TabsContent value="transactions" className={styles.tabContent}>
              <AdminTransactionLog />
            </TabsContent>

            <TabsContent value="moderation" className={styles.tabContent}>
                <ContentModeration />
            </TabsContent>

            <TabsContent value="messages" className={styles.tabContent}>
                <AdminMessages />
            </TabsContent>

            <TabsContent value="settings" className={styles.tabContent}>
                <SystemSettings />
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </>
  );
};

export default AdminPage;