import React from 'react';
import { Helmet } from 'react-helmet';
import { Shield, Users, DollarSign, BarChart, Activity, Settings, FileWarning, AlertCircle, Crown, TrendingUp, UserCheck } from 'lucide-react';
import { useAuth, useAdminCheck } from '../helpers/useAuth';
import { Skeleton } from '../components/Skeleton';
import { AdminStatsCard } from '../components/AdminStatsCard';
import { AdminUserTable } from '../components/AdminUserTable';
import { AdminCreatorTable } from '../components/AdminCreatorTable';
import { AdminTransactionLog } from '../components/AdminTransactionLog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/Tabs';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '../components/Chart';
import { BarChart as RechartsBarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { Button } from '../components/Button';
import styles from './admin.module.css';

// Dummy data for charts and analytics
const revenueData = [
  { month: 'Jan', revenue: 4000, subscriptions: 2800, tips: 1200 },
  { month: 'Feb', revenue: 3000, subscriptions: 2100, tips: 900 },
  { month: 'Mar', revenue: 5000, subscriptions: 3500, tips: 1500 },
  { month: 'Apr', revenue: 4500, subscriptions: 3200, tips: 1300 },
  { month: 'May', revenue: 6000, subscriptions: 4200, tips: 1800 },
  { month: 'Jun', revenue: 7500, subscriptions: 5250, tips: 2250 },
];

const subscriptionMetrics = [
  { month: 'Jan', newSubscriptions: 120, churnedSubscriptions: 25, activeSubscriptions: 850 },
  { month: 'Feb', newSubscriptions: 95, churnedSubscriptions: 30, activeSubscriptions: 915 },
  { month: 'Mar', newSubscriptions: 140, churnedSubscriptions: 20, activeSubscriptions: 1035 },
  { month: 'Apr', newSubscriptions: 110, churnedSubscriptions: 35, activeSubscriptions: 1110 },
  { month: 'May', newSubscriptions: 165, churnedSubscriptions: 28, activeSubscriptions: 1247 },
  { month: 'Jun', newSubscriptions: 180, churnedSubscriptions: 22, activeSubscriptions: 1405 },
];

const creatorMetrics = [
  { month: 'Jan', totalCreators: 45, verifiedCreators: 28, activeCreators: 42 },
  { month: 'Feb', totalCreators: 48, verifiedCreators: 30, activeCreators: 45 },
  { month: 'Mar', totalCreators: 52, verifiedCreators: 34, activeCreators: 49 },
  { month: 'Apr', totalCreators: 56, verifiedCreators: 38, activeCreators: 53 },
  { month: 'May', totalCreators: 61, verifiedCreators: 42, activeCreators: 58 },
  { month: 'Jun', totalCreators: 67, verifiedCreators: 47, activeCreators: 63 },
];

const subscriptionDistribution = [
  { name: 'Free Users', value: 2156, color: 'var(--muted-foreground)' },
  { name: 'PRO Subscribers', value: 847, color: 'var(--info)' },
  { name: 'ELITE Subscribers', value: 423, color: 'var(--accent)' },
];

const conversionFunnelData = [
  { stage: 'Visitors', count: 10000, percentage: 100 },
  { stage: 'Registered', count: 3426, percentage: 34.3 },
  { stage: 'Subscribers', count: 1270, percentage: 12.7 },
  { stage: 'Active Subscribers', count: 1205, percentage: 12.1 },
];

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

const reportedContent = [
    { id: 'p101', user: 'troublemaker', reason: 'Inappropriate content', timestamp: '2 hours ago' },
    { id: 'p102', user: 'spam_user', reason: 'Spam', timestamp: '5 hours ago' },
    { id: 'p103', user: 'copycat', reason: 'Copyright infringement', timestamp: '1 day ago' },
];

const AdminPage = () => {
  const { isLoading } = useAuth();
  const { isAdmin } = useAdminCheck();

  // Show loading state while checking permissions
  if (isLoading) {
    return (
      <>
        <Helmet>
          <title>Admin Dashboard - Tip</title>
          <meta name="description" content="Admin dashboard for Tip platform management." />
        </Helmet>
        <div className={styles.adminPage}>
          <div className={styles.loadingContainer}>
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
        </div>
      </>
    );
  }

  // Show access denied for non-admin users
  if (!isAdmin) {
    return (
      <>
        <Helmet>
          <title>Access Denied - Tip</title>
          <meta name="description" content="Admin access required." />
        </Helmet>
        <div className={styles.adminPage}>
          <div className={styles.accessDeniedContainer}>
            <AlertCircle className={styles.accessDeniedIcon} />
            <h1 className={styles.accessDeniedTitle}>Access Denied</h1>
            <p className={styles.accessDeniedMessage}>
              You do not have administrator privileges to access this page. 
              Please contact your system administrator if you believe this is an error.
            </p>
            <Button 
              onClick={() => window.history.back()} 
              variant="outline"
              className={styles.backButton}
            >
              Go Back
            </Button>
          </div>
        </div>
      </>
    );
  }

  // Calculate key metrics for stats cards
  const currentMonth = subscriptionMetrics[subscriptionMetrics.length - 1];
  const previousMonth = subscriptionMetrics[subscriptionMetrics.length - 2];
  const subscriptionGrowth = ((currentMonth.activeSubscriptions - previousMonth.activeSubscriptions) / previousMonth.activeSubscriptions * 100).toFixed(1);
  const churnRate = (currentMonth.churnedSubscriptions / (currentMonth.activeSubscriptions + currentMonth.churnedSubscriptions) * 100).toFixed(1);
  
  const currentRevenue = revenueData[revenueData.length - 1];
  const previousRevenue = revenueData[revenueData.length - 2];
  const revenueGrowth = ((currentRevenue.revenue - previousRevenue.revenue) / previousRevenue.revenue * 100).toFixed(1);

  const totalSubscriptionRevenue = revenueData.reduce((sum, month) => sum + month.subscriptions, 0);

  // Render admin dashboard for verified admin users
  return (
    <>
      <Helmet>
        <title>Admin Dashboard - Tip</title>
        <meta name="description" content="Admin dashboard for Tip platform management." />
      </Helmet>
      <div className={styles.adminPage}>
        <header className={styles.header}>
          <div className={styles.headerContent}>
            <Shield size={32} className={styles.headerIcon} />
            <h1 className={styles.title}>Admin Dashboard</h1>
          </div>
          <p className={styles.subtitle}>Platform overview and subscription analytics.</p>
        </header>

        <main className={styles.mainContent}>
          <div className={styles.statsGrid}>
            <AdminStatsCard
              title="Total Revenue"
              value={`$${totalSubscriptionRevenue.toLocaleString()}`}
              change={`+${revenueGrowth}%`}
              icon={<DollarSign />}
            />
            <AdminStatsCard
              title="Active Subscriptions"
              value={currentMonth.activeSubscriptions.toLocaleString()}
              change={`+${subscriptionGrowth}%`}
              icon={<UserCheck />}
            />
            <AdminStatsCard
              title="Monthly Churn Rate"
              value={`${churnRate}%`}
              change={churnRate > '3' ? 'Above Target' : 'Within Target'}
              icon={<TrendingUp />}
              changeType={churnRate > '3' ? 'destructive' : 'default'}
            />
            <AdminStatsCard
              title="Verified Creators"
              value={creatorMetrics[creatorMetrics.length - 1].verifiedCreators.toString()}
              change={`${((creatorMetrics[creatorMetrics.length - 1].verifiedCreators / creatorMetrics[creatorMetrics.length - 1].totalCreators) * 100).toFixed(1)}% of total`}
              icon={<Crown />}
            />
          </div>

          <Tabs defaultValue="analytics" className={styles.tabsContainer}>
            <TabsList>
              <TabsTrigger value="analytics"><BarChart className={styles.tabIcon} /> Subscription Analytics</TabsTrigger>
              <TabsTrigger value="creators"><Crown className={styles.tabIcon} /> Creator Management</TabsTrigger>
              <TabsTrigger value="users"><Users className={styles.tabIcon} /> User Management</TabsTrigger>
              <TabsTrigger value="transactions"><Activity className={styles.tabIcon} /> Transaction Log</TabsTrigger>
              <TabsTrigger value="moderation"><FileWarning className={styles.tabIcon} /> Content Moderation</TabsTrigger>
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
                            <div className={styles.chartWrapper}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={subscriptionDistribution}
                                            cx="50%"
                                            cy="50%"
                                            outerRadius={80}
                                            fill="#8884d8"
                                            dataKey="value"
                                            label={({ name, percentage }) => `${name}: ${percentage}%`}
                                        >
                                            {subscriptionDistribution.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.color} />
                                            ))}
                                        </Pie>
                                        <ChartTooltip 
                                            content={({ active, payload }) => {
                                                if (active && payload && payload.length) {
                                                    const data = payload[0];
                                                    return (
                                                        <div className={styles.pieTooltip}>
                                                            <p>{data.name}: {data.value?.toLocaleString()} users</p>
                                                        </div>
                                                    );
                                                }
                                                return null;
                                            }}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    <div className={styles.conversionSection}>
                        <h3 className={styles.sectionTitle}>Conversion Funnel</h3>
                        <div className={styles.conversionFunnel}>
                            {conversionFunnelData.map((stage, index) => (
                                <div key={stage.stage} className={styles.funnelStage}>
                                    <div className={styles.funnelBar} style={{ width: `${stage.percentage}%` }}>
                                        <span className={styles.funnelLabel}>{stage.stage}</span>
                                        <span className={styles.funnelValue}>{stage.count.toLocaleString()} ({stage.percentage}%)</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </TabsContent>

            <TabsContent value="creators" className={styles.tabContent}>
              <AdminCreatorTable />
            </TabsContent>

            <TabsContent value="users" className={styles.tabContent}>
              <AdminUserTable />
            </TabsContent>

            <TabsContent value="transactions" className={styles.tabContent}>
              <AdminTransactionLog />
            </TabsContent>

            <TabsContent value="moderation" className={styles.tabContent}>
                <div className={styles.moderationContainer}>
                    <h3 className={styles.sectionTitle}>Content Moderation Queue</h3>
                    <ul className={styles.reportList}>
                        {reportedContent.map(report => (
                            <li key={report.id} className={styles.reportItem}>
                                <div className={styles.reportInfo}>
                                    <p><strong>Post ID:</strong> {report.id}</p>
                                    <p><strong>User:</strong> @{report.user}</p>
                                    <p><strong>Reason:</strong> {report.reason}</p>
                                </div>
                                <div className={styles.reportActions}>
                                    <span className={styles.reportTimestamp}>{report.timestamp}</span>
                                    <Button variant="outline" size="sm">Review</Button>
                                    <Button variant="ghost" size="sm">Dismiss</Button>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            </TabsContent>

            <TabsContent value="settings" className={styles.tabContent}>
                <div className={styles.settingsContainer}>
                    <h3 className={styles.sectionTitle}>System Settings</h3>
                    <p className={styles.placeholderText}>System configuration options will be available here. (e.g., feature flags, maintenance mode)</p>
                </div>
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </>
  );
};

export default AdminPage;