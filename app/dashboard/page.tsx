'use client';

import { useState, useEffect } from 'react';
import { Plus, Camera, FileText, TrendingUp, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { formatCurrency, formatDate } from '@/lib/utils';

interface DashboardStats {
  totalProjects: number;
  totalQuotes: number;
  totalRevenue: number;
  activeProjects: number;
}

interface RecentProject {
  id: string;
  customerName: string;
  jobSiteAddress: string;
  dateCreated: string;
  status: string;
  quotesCount: number;
}

interface RecentQuote {
  id: string;
  projectId: string;
  customerName: string;
  total: number;
  status: string;
  createdAt: string;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalProjects: 0,
    totalQuotes: 0,
    totalRevenue: 0,
    activeProjects: 0,
  });
  const [recentProjects, setRecentProjects] = useState<RecentProject[]>([]);
  const [recentQuotes, setRecentQuotes] = useState<RecentQuote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch dashboard stats
      const statsResponse = await fetch('/api/dashboard/stats');
      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        setStats(statsData);
      }

      // Fetch recent projects
      const projectsResponse = await fetch('/api/projects?limit=5');
      if (projectsResponse.ok) {
        const projectsData = await projectsResponse.json();
        setRecentProjects(projectsData.projects || []);
      }

      // Fetch recent quotes
      const quotesResponse = await fetch('/api/quotes?limit=5');
      if (quotesResponse.ok) {
        const quotesData = await quotesResponse.json();
        setRecentQuotes(quotesData.quotes || []);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-muted rounded w-64 mb-8"></div>
            <div className="grid md:grid-cols-4 gap-6 mb-8">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-32 bg-muted rounded-lg"></div>
              ))}
            </div>
            <div className="grid md:grid-cols-2 gap-8">
              <div className="h-96 bg-muted rounded-lg"></div>
              <div className="h-96 bg-muted rounded-lg"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b">
        <div className="container py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Dashboard</h1>
              <p className="text-muted-foreground">
                Welcome back! Here's an overview of your PhotoQuote activity.
              </p>
            </div>
            <Link href="/project/new">
              <Button size="lg">
                <Plus className="mr-2 h-4 w-4" />
                New Project
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="container py-8">
        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Projects</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalProjects}</div>
              <p className="text-xs text-muted-foreground">
                {stats.activeProjects} active
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Quotes</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalQuotes}</div>
              <p className="text-xs text-muted-foreground">
                Generated this month
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(stats.totalRevenue)}</div>
              <p className="text-xs text-muted-foreground">
                From accepted quotes
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">AI Analysis</CardTitle>
              <Camera className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">98%</div>
              <p className="text-xs text-muted-foreground">
                Accuracy rate
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <div className="grid md:grid-cols-2 gap-8">
          {/* Recent Projects */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Projects</CardTitle>
              <CardDescription>
                Your latest project activity
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentProjects.length === 0 ? (
                  <div className="text-center py-8">
                    <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No projects yet</p>
                    <Link href="/project/new">
                      <Button className="mt-4">Create Your First Project</Button>
                    </Link>
                  </div>
                ) : (
                  recentProjects.map((project) => (
                    <div key={project.id} className="flex items-center justify-between">
                      <div className="flex-1">
                        <Link 
                          href={`/project/${project.id}`}
                          className="font-medium hover:underline"
                        >
                          {project.customerName}
                        </Link>
                        <p className="text-sm text-muted-foreground truncate">
                          {project.jobSiteAddress}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(project.dateCreated)}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium">
                          {project.quotesCount} quotes
                        </div>
                        <div className={`text-xs px-2 py-1 rounded-full ${
                          project.status === 'active' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {project.status}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              {recentProjects.length > 0 && (
                <div className="mt-4 pt-4 border-t">
                  <Link href="/projects">
                    <Button variant="outline" className="w-full">
                      View All Projects
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Quotes */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Quotes</CardTitle>
              <CardDescription>
                Your latest quote activity
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentQuotes.length === 0 ? (
                  <div className="text-center py-8">
                    <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No quotes yet</p>
                    <Link href="/project/new">
                      <Button className="mt-4">Generate Your First Quote</Button>
                    </Link>
                  </div>
                ) : (
                  recentQuotes.map((quote) => (
                    <div key={quote.id} className="flex items-center justify-between">
                      <div className="flex-1">
                        <Link 
                          href={`/quote/${quote.id}`}
                          className="font-medium hover:underline"
                        >
                          {quote.customerName}
                        </Link>
                        <p className="text-sm text-muted-foreground">
                          {formatDate(quote.createdAt)}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium">
                          {formatCurrency(quote.total)}
                        </div>
                        <div className={`text-xs px-2 py-1 rounded-full ${
                          quote.status === 'sent' 
                            ? 'bg-blue-100 text-blue-800'
                            : quote.status === 'accepted'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {quote.status}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              {recentQuotes.length > 0 && (
                <div className="mt-4 pt-4 border-t">
                  <Link href="/quotes">
                    <Button variant="outline" className="w-full">
                      View All Quotes
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>
              Common tasks to get you started
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              <Link href="/project/new">
                <Button variant="outline" className="w-full h-20 flex-col">
                  <Plus className="h-6 w-6 mb-2" />
                  New Project
                </Button>
              </Link>
              <Link href="/dashboard/settings">
                <Button variant="outline" className="w-full h-20 flex-col">
                  <Users className="h-6 w-6 mb-2" />
                  Company Settings
                </Button>
              </Link>
              <Link href="/dashboard/billing">
                <Button variant="outline" className="w-full h-20 flex-col">
                  <TrendingUp className="h-6 w-6 mb-2" />
                  Billing & Plans
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
