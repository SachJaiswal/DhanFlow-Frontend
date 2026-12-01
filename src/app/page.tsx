"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  IndianRupee,
  PiggyBank,
  ShieldCheck,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";

import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";
import { userService } from "@/services/user.service";
import { User } from "@/types/user";

const MONTHLY_CASHFLOW = [
  { month: "Jul", income: 72000, expense: 41000 },
  { month: "Aug", income: 78000, expense: 46500 },
  { month: "Sep", income: 81000, expense: 44000 },
  { month: "Oct", income: 85000, expense: 49200 },
  { month: "Nov", income: 92000, expense: 51800 },
  { month: "Dec", income: 98500, expense: 52400 },
];

const EXPENSE_CATEGORIES = [
  { name: "Housing & Rent", amount: "₹22,000", percent: 42 },
  { name: "Food & Dining", amount: "₹11,500", percent: 22 },
  { name: "Transport & Fuel", amount: "₹7,800", percent: 15 },
  { name: "Utilities & Bills", amount: "₹6,300", percent: 12 },
  { name: "Investments & Misc", amount: "₹4,800", percent: 9 },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);

  useEffect(() => {
    let active = true;
    userService
      .getUsers()
      .then((list) => {
        if (active) setUsers(list);
      })
      .catch(() => {
        if (active) setUsers([]);
      })
      .finally(() => {
        if (active) setLoadingUsers(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const recentUsersCount = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return users.filter((u) => new Date(u.created_at).getTime() >= sevenDaysAgo)
      .length;
  }, [users]);

  const recentUsers = useMemo(() => users.slice(0, 5), [users]);

  const maxCashflow = Math.max(
    ...MONTHLY_CASHFLOW.map((m) => Math.max(m.income, m.expense)),
  );

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              DhanFlow Analytics
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Welcome back, {user?.name}. Here is your financial &amp; user
              overview.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link
              href="/profile"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "min-h-[44px] w-full sm:w-auto",
              )}
            >
              View Profile
            </Link>
            <Link
              href="/users"
              className={cn(buttonVariants(), "min-h-[44px] w-full sm:w-auto")}
            >
              Manage Users
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Top KPI Analytics Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Balance
              </CardTitle>
              <Wallet className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-1 text-2xl font-bold">
                <IndianRupee className="h-5 w-5" />
                <span>4,82,500</span>
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="inline-flex items-center font-medium text-emerald-600 dark:text-emerald-400">
                  <ArrowUpRight className="mr-0.5 h-3.5 w-3.5" />
                  +12.4%
                </span>
                <span>from last month</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Monthly Income
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-1 text-2xl font-bold">
                <IndianRupee className="h-5 w-5" />
                <span>98,500</span>
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="inline-flex items-center font-medium text-emerald-600 dark:text-emerald-400">
                  <ArrowUpRight className="mr-0.5 h-3.5 w-3.5" />
                  +7.1%
                </span>
                <span>vs. November</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Monthly Expenses
              </CardTitle>
              <PiggyBank className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-1 text-2xl font-bold">
                <IndianRupee className="h-5 w-5" />
                <span>52,400</span>
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="inline-flex items-center font-medium text-amber-600 dark:text-amber-400">
                  <ArrowDownRight className="mr-0.5 h-3.5 w-3.5" />
                  53.2%
                </span>
                <span>of monthly income</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loadingUsers ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold">{users.length}</div>
              )}
              <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <UserPlus className="h-3.5 w-3.5 text-primary" />
                <span>+{recentUsersCount} joined in last 7 days</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Cashflow & Category Analytics */}
        <div className="grid gap-4 lg:grid-cols-7">
          <Card className="lg:col-span-4">
            <CardHeader className="flex flex-row items-start justify-between gap-2">
              <div>
                <CardTitle>Income vs. Expenses</CardTitle>
                <CardDescription>
                  6-month cashflow trend across DhanFlow
                </CardDescription>
              </div>
              <Badge variant="secondary" className="shrink-0 text-xs">
                Sample Metrics
              </Badge>
            </CardHeader>
            <CardContent>
              <div className="flex h-52 items-end justify-between gap-2 pt-4 sm:gap-4">
                {MONTHLY_CASHFLOW.map((item) => {
                  const incomePct = Math.round(
                    (item.income / maxCashflow) * 100,
                  );
                  const expensePct = Math.round(
                    (item.expense / maxCashflow) * 100,
                  );
                  return (
                    <div
                      key={item.month}
                      className="flex flex-1 flex-col items-center gap-2"
                    >
                      <div className="flex h-40 w-full items-end justify-center gap-1 sm:gap-1.5">
                        <div
                          title={`Income: ₹${item.income.toLocaleString()}`}
                          style={{ height: `${incomePct}%` }}
                          className="w-3 rounded-t-md bg-primary sm:w-5"
                        />
                        <div
                          title={`Expense: ₹${item.expense.toLocaleString()}`}
                          style={{ height: `${expensePct}%` }}
                          className="w-3 rounded-t-md bg-muted-foreground/35 sm:w-5"
                        />
                      </div>
                      <span className="text-xs font-medium text-muted-foreground">
                        {item.month}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-4 border-t pt-3 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-primary" />
                  <span>Income</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-muted-foreground/35" />
                  <span>Expenses</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-3">
            <CardHeader className="flex flex-row items-start justify-between gap-2">
              <div>
                <CardTitle>Spending Breakdown</CardTitle>
                <CardDescription>Top categories this month</CardDescription>
              </div>
              <Badge variant="outline" className="shrink-0 text-xs">
                46.8% Saved
              </Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              {EXPENSE_CATEGORIES.map((cat) => (
                <div key={cat.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{cat.name}</span>
                    <span className="text-muted-foreground">
                      {cat.amount} ({cat.percent}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${cat.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Live Directory Activity & Session Security */}
        <div className="grid gap-4 lg:grid-cols-7">
          <Card className="lg:col-span-4">
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle>Recent Users</CardTitle>
                <CardDescription>
                  Live accounts from{" "}
                  <code className="text-xs">GET /get-users</code>
                </CardDescription>
              </div>
              <Link
                href="/users"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "shrink-0",
                )}
              >
                View all
              </Link>
            </CardHeader>
            <CardContent>
              {loadingUsers ? (
                <div className="space-y-3">
                  <Skeleton className="h-12 w-full rounded-lg" />
                  <Skeleton className="h-12 w-full rounded-lg" />
                  <Skeleton className="h-12 w-full rounded-lg" />
                </div>
              ) : recentUsers.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No users found yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {recentUsers.map((u) => (
                    <div
                      key={u.user_generated_id}
                      className="flex items-center justify-between gap-3 rounded-lg border p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{u.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {u.email}
                        </p>
                      </div>
                      <Badge variant="secondary" className="shrink-0 text-xs">
                        @{u.user_id}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle>Session &amp; Security</CardTitle>
              <CardDescription>
                Active JWT authentication status
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3 rounded-lg border p-3.5">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">30-Day JWT Active</p>
                    <Badge variant="secondary">Verified</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Your session remains active for 30 days unless you
                    explicitly log out.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/profile"
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "min-h-[44px] w-full",
                  )}
                >
                  My Profile
                </Link>
                <Link
                  href="/users"
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "min-h-[44px] w-full",
                  )}
                >
                  Directory
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
