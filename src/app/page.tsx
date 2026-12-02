"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarClock,
  Landmark,
  Shield,
  TrendingUp,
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
import { licService } from "@/services/lic.service";
import { loanService } from "@/services/loan.service";
import { rentService } from "@/services/rent.service";
import { LicPolicy, LicSummary } from "@/types/lic";
import { LoanEmi, LoanSummary } from "@/types/loan";
import { RentProperty, RentSummary } from "@/types/rent";

interface UpcomingItem {
  id: string;
  title: string;
  category: "LIC" | "Rent" | "Loan / EMI";
  href: string;
  amount: number;
  dueDate: Date;
  isIncome: boolean;
}

function formatCurrency(value: number): string {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getDueBadge(dueDate: Date): {
  label: string;
  variant: "destructive" | "secondary" | "outline";
} {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dueStart = new Date(
    dueDate.getFullYear(),
    dueDate.getMonth(),
    dueDate.getDate(),
  );
  const diffDays = Math.round(
    (dueStart.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (diffDays < 0) {
    return { label: `${Math.abs(diffDays)}d overdue`, variant: "destructive" };
  }
  if (diffDays === 0) {
    return { label: "Due today", variant: "destructive" };
  }
  if (diffDays <= 7) {
    return { label: `In ${diffDays}d`, variant: "secondary" };
  }
  return { label: `In ${diffDays}d`, variant: "outline" };
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);

  const [policies, setPolicies] = useState<LicPolicy[]>([]);
  const [licSummary, setLicSummary] = useState<LicSummary>({
    total_policies: 0,
    active_policies: 0,
    total_policy_amount: 0,
    total_paid_all_policies: 0,
  });

  const [properties, setProperties] = useState<RentProperty[]>([]);
  const [rentSummary, setRentSummary] = useState<RentSummary>({
    total_properties: 0,
    active_properties: 0,
    monthly_expected_rent: 0,
    total_deposit_collected: 0,
    total_received_all_properties: 0,
  });

  const [loans, setLoans] = useState<LoanEmi[]>([]);
  const [loanSummary, setLoanSummary] = useState<LoanSummary>({
    total_loans: 0,
    active_loans: 0,
    total_final_amount: 0,
    total_paid_all_loans: 0,
    total_remaining_amount: 0,
    monthly_emi_total: 0,
  });

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      licService.getPolicies(),
      rentService.getProperties(),
      loanService.getLoans(),
    ])
      .then(([licRes, rentRes, loanRes]) => {
        if (!active) return;
        if (licRes.status === "fulfilled") {
          setPolicies(licRes.value.policies);
          setLicSummary(licRes.value.summary);
        }
        if (rentRes.status === "fulfilled") {
          setProperties(rentRes.value.properties);
          setRentSummary(rentRes.value.summary);
        }
        if (loanRes.status === "fulfilled") {
          setLoans(loanRes.value.loans);
          setLoanSummary(loanRes.value.summary);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const netMonthlyCashflow =
    rentSummary.monthly_expected_rent - loanSummary.monthly_emi_total;

  const upcomingDues = useMemo<UpcomingItem[]>(() => {
    const thirtyDaysLater = Date.now() + 30 * 24 * 60 * 60 * 1000;
    const items: UpcomingItem[] = [];

    for (const p of policies) {
      if (p.status !== "active") continue;
      const d = new Date(p.next_due_date);
      if (d.getTime() <= thirtyDaysLater) {
        items.push({
          id: `lic-${p.lic_id}`,
          title: p.policy_name,
          category: "LIC",
          href: "/lic",
          amount: p.amount,
          dueDate: d,
          isIncome: false,
        });
      }
    }

    for (const prop of properties) {
      if (prop.status !== "active") continue;
      const d = new Date(prop.next_due_date);
      if (d.getTime() <= thirtyDaysLater) {
        items.push({
          id: `rent-${prop.property_id}`,
          title: prop.property_name,
          category: "Rent",
          href: "/rent",
          amount: prop.rent_amount,
          dueDate: d,
          isIncome: true,
        });
      }
    }

    for (const l of loans) {
      if (l.status !== "active") continue;
      const d = new Date(l.next_due_date);
      if (d.getTime() <= thirtyDaysLater) {
        items.push({
          id: `loan-${l.loan_id}`,
          title: l.loan_name,
          category: "Loan / EMI",
          href: "/loans",
          amount: l.emi_amount,
          dueDate: d,
          isIncome: false,
        });
      }
    }

    return items.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
  }, [policies, properties, loans]);

  const loanPaidPct =
    loanSummary.total_final_amount > 0
      ? Math.min(
          100,
          Math.round(
            (loanSummary.total_paid_all_loans /
              loanSummary.total_final_amount) *
              100,
          ),
        )
      : 0;

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              DhanFlow Overview
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Welcome back, {user?.name}. Live summary across LIC, Rent, and
              Loans.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:flex">
            <Link
              href="/lic"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "min-h-[40px]",
              )}
            >
              LIC
            </Link>
            <Link
              href="/rent"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "min-h-[40px]",
              )}
            >
              Rent
            </Link>
            <Link
              href="/loans"
              className={cn(buttonVariants({ size: "sm" }), "min-h-[40px]")}
            >
              Loans
            </Link>
          </div>
        </div>

        {/* 4 Live KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Monthly Rent Income
              </CardTitle>
              <Building2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(rentSummary.monthly_expected_rent)}
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                {rentSummary.active_properties} active • Total received{" "}
                {formatCurrency(rentSummary.total_received_all_properties)}
              </p>
            </CardContent>
          </Card>

          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Monthly EMI Outflow
              </CardTitle>
              <Landmark className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold tabular-nums">
                  {formatCurrency(loanSummary.monthly_emi_total)}
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                {loanSummary.active_loans} active • Remaining{" "}
                {formatCurrency(loanSummary.total_remaining_amount)}
              </p>
            </CardContent>
          </Card>

          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                LIC Policy Cover
              </CardTitle>
              <Shield className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold tabular-nums">
                  {formatCurrency(licSummary.total_policy_amount)}
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                {licSummary.active_policies} active • Paid{" "}
                {formatCurrency(licSummary.total_paid_all_policies)}
              </p>
            </CardContent>
          </Card>

          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Net Monthly Cashflow
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div
                  className={cn(
                    "flex items-center gap-1 text-2xl font-bold tabular-nums",
                    netMonthlyCashflow >= 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-amber-600 dark:text-amber-400",
                  )}
                >
                  {netMonthlyCashflow >= 0 ? (
                    <ArrowUpRight className="h-5 w-5 shrink-0" />
                  ) : (
                    <ArrowDownRight className="h-5 w-5 shrink-0" />
                  )}
                  <span>{formatCurrency(Math.abs(netMonthlyCashflow))}</span>
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Rent income minus monthly EMIs
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Upcoming Dues & Portfolio Progress */}
        <div className="grid gap-4 lg:grid-cols-7">
          <Card className="lg:col-span-4">
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <CalendarClock className="h-4 w-4" />
                  Upcoming Dues (Next 30 Days)
                </CardTitle>
                <CardDescription>
                  Scheduled LIC premiums, loan EMIs, and rent collections
                </CardDescription>
              </div>
              <Badge variant="secondary" className="tabular-nums">
                {upcomingDues.length}
              </Badge>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  <Skeleton className="h-14 w-full rounded-lg" />
                  <Skeleton className="h-14 w-full rounded-lg" />
                  <Skeleton className="h-14 w-full rounded-lg" />
                </div>
              ) : upcomingDues.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No upcoming dues in the next 30 days. Add items in LIC, Rent,
                  or Loans to see them here.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {upcomingDues.slice(0, 6).map((item) => {
                    const badge = getDueBadge(item.dueDate);
                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        className="flex items-center justify-between gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-medium">
                              {item.title}
                            </p>
                            <Badge variant="outline" className="text-[11px]">
                              {item.category}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Due {formatDate(item.dueDate)}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span
                            className={cn(
                              "text-sm font-semibold tabular-nums",
                              item.isIncome
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "",
                            )}
                          >
                            {item.isIncome ? "+" : "-"}
                            {formatCurrency(item.amount)}
                          </span>
                          <Badge variant={badge.variant} className="text-[11px]">
                            {badge.label}
                          </Badge>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle>Portfolio Summary</CardTitle>
              <CardDescription>
                Live totals across all three modules
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Loan Payoff Progress */}
              <div className="space-y-2 rounded-lg border p-3.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">Loans &amp; EMI Payoff</span>
                  <span className="font-semibold tabular-nums">
                    {loanPaidPct}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${loanPaidPct}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
                  <span>
                    Paid: {formatCurrency(loanSummary.total_paid_all_loans)}
                  </span>
                  <span>
                    Total: {formatCurrency(loanSummary.total_final_amount)}
                  </span>
                </div>
              </div>

              {/* Rent Summary */}
              <div className="flex items-center justify-between rounded-lg border p-3.5">
                <div>
                  <p className="text-sm font-medium">Rent &amp; Deposits</p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Deposit held:{" "}
                    {formatCurrency(rentSummary.total_deposit_collected)}
                  </p>
                </div>
                <Link
                  href="/rent"
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "sm" }),
                    "gap-1",
                  )}
                >
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* LIC Summary */}
              <div className="flex items-center justify-between rounded-lg border p-3.5">
                <div>
                  <p className="text-sm font-medium">LIC &amp; Insurance</p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Total paid:{" "}
                    {formatCurrency(licSummary.total_paid_all_policies)}
                  </p>
                </div>
                <Link
                  href="/lic"
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "sm" }),
                    "gap-1",
                  )}
                >
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
