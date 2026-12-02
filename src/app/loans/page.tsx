"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  History,
  IndianRupee,
  Landmark,
  Loader2,
  MoreVertical,
  Pencil,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getErrorMessage } from "@/lib/api-client";
import { loanService } from "@/services/loan.service";
import {
  LoanEmi,
  LoanPayment,
  LoanPaymentCycle,
  LoanStatus,
  LoanSummary,
  LoanType,
} from "@/types/loan";

const TYPE_LABELS: Record<LoanType, string> = {
  home_loan: "Home Loan",
  emi: "EMI",
};

const CYCLE_LABELS: Record<LoanPaymentCycle, string> = {
  "1_month": "1 Month",
  "3_months": "3 Months",
  "6_months": "6 Months",
  "12_months": "12 Months",
};

interface LoanFormState {
  loan_name: string;
  loan_type: LoanType;
  lender_name: string;
  final_amount: string;
  emi_amount: string;
  payment_cycle: LoanPaymentCycle;
  start_date: string;
  due_day: string;
  status: LoanStatus;
}

const todayDateInput = () => new Date().toISOString().slice(0, 10);

const EMPTY_FORM: LoanFormState = {
  loan_name: "",
  loan_type: "home_loan",
  lender_name: "",
  final_amount: "",
  emi_amount: "",
  payment_cycle: "1_month",
  start_date: todayDateInput(),
  due_day: String(new Date().getDate()),
  status: "active",
};

function formatCurrency(value: number): string {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

function formatDate(value?: string): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getProgressPercent(paid: number, finalAmount: number): number {
  if (!finalAmount || finalAmount <= 0) return 0;
  return Math.min(100, Math.round((paid / finalAmount) * 100));
}

export default function LoansPage() {
  const [loans, setLoans] = useState<LoanEmi[]>([]);
  const [summary, setSummary] = useState<LoanSummary>({
    total_loans: 0,
    active_loans: 0,
    total_final_amount: 0,
    total_paid_all_loans: 0,
    total_remaining_amount: 0,
    monthly_emi_total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<string>("all");

  // Add / Edit dialog
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<LoanEmi | null>(null);
  const [form, setForm] = useState<LoanFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Pay dialog
  const [payingLoan, setPayingLoan] = useState<LoanEmi | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(todayDateInput());
  const [paying, setPaying] = useState(false);

  // History dialog
  const [historyLoan, setHistoryLoan] = useState<LoanEmi | null>(null);
  const [payments, setPayments] = useState<LoanPayment[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Delete confirmation
  const [deletingLoan, setDeletingLoan] = useState<LoanEmi | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadLoans = useCallback(async () => {
    setLoading(true);
    try {
      const res = await loanService.getLoans();
      setLoans(res.loans);
      setSummary(res.summary);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to load loans."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLoans();
  }, [loadLoans]);

  const filteredLoans = useMemo(() => {
    if (typeFilter === "all") return loans;
    return loans.filter((l) => l.loan_type === typeFilter);
  }, [loans, typeFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      start_date: todayDateInput(),
      due_day: String(new Date().getDate()),
    });
    setFormOpen(true);
  };

  const openEdit = (l: LoanEmi) => {
    setEditing(l);
    setForm({
      loan_name: l.loan_name,
      loan_type: l.loan_type,
      lender_name: l.lender_name || "",
      final_amount: String(l.final_amount),
      emi_amount: String(l.emi_amount),
      payment_cycle: l.payment_cycle,
      start_date: l.start_date.slice(0, 10),
      due_day: String(l.due_day),
      status: l.status,
    });
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        loan_name: form.loan_name.trim(),
        loan_type: form.loan_type,
        lender_name: form.lender_name.trim() || undefined,
        final_amount: Number(form.final_amount),
        emi_amount: Number(form.emi_amount),
        payment_cycle: form.payment_cycle,
        start_date: form.start_date,
        due_day: Number(form.due_day),
        status: form.status,
      };

      if (editing) {
        await loanService.updateLoan(editing.loan_id, payload);
        toast.success("Loan / EMI updated.");
      } else {
        await loanService.addLoan(payload);
        toast.success("Loan / EMI added.");
      }
      setFormOpen(false);
      await loadLoans();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to save loan."));
    } finally {
      setSaving(false);
    }
  };

  const openPay = (l: LoanEmi) => {
    setPayingLoan(l);
    setPayAmount(String(l.emi_amount));
    setPayDate(todayDateInput());
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingLoan) return;
    setPaying(true);
    try {
      await loanService.payLoan(payingLoan.loan_id, {
        amount_paid: Number(payAmount),
        paid_date: payDate,
      });
      toast.success("EMI payment recorded and added to total paid.");
      setPayingLoan(null);
      await loadLoans();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to record EMI payment."));
    } finally {
      setPaying(false);
    }
  };

  const openHistory = async (l: LoanEmi) => {
    setHistoryLoan(l);
    setLoadingHistory(true);
    try {
      const res = await loanService.getLoanById(l.loan_id);
      setPayments(res.payments);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to load payment history."));
      setPayments([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingLoan) return;
    setDeleting(true);
    try {
      await loanService.deleteLoan(deletingLoan.loan_id);
      toast.success("Loan / EMI deleted.");
      setDeletingLoan(null);
      await loadLoans();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to delete loan."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Loans &amp; EMI
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Track Home Loans and EMIs with final amount, editable EMI, and
              remaining balance.
            </p>
          </div>
          <Button onClick={openAdd} className="min-h-[44px] w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            Add Loan / EMI
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Loans / EMIs
              </CardTitle>
              <Landmark className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold tabular-nums">
                  {summary.total_loans}
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                {summary.active_loans} active • Monthly{" "}
                {formatCurrency(summary.monthly_emi_total)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Final Amount
              </CardTitle>
              <IndianRupee className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold tabular-nums">
                  {formatCurrency(summary.total_final_amount)}
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Combined loan amount
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Amount Paid
              </CardTitle>
              <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(summary.total_paid_all_loans)}
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Cumulative EMIs paid
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Remaining Balance
              </CardTitle>
              <Wallet className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold tabular-nums">
                  {formatCurrency(summary.total_remaining_amount)}
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Left to pay off
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Type Filter Tabs */}
        <Tabs value={typeFilter} onValueChange={setTypeFilter}>
          <TabsList className="flex !h-auto w-full flex-wrap justify-start gap-1 p-1 sm:w-fit">
            <TabsTrigger value="all" className="h-9 flex-none px-3">
              All
            </TabsTrigger>
            <TabsTrigger value="home_loan" className="h-9 flex-none px-3">
              Home Loan
            </TabsTrigger>
            <TabsTrigger value="emi" className="h-9 flex-none px-3">
              EMI
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Loans List */}
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
        ) : filteredLoans.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Landmark className="mb-3 h-10 w-10 text-muted-foreground/60" />
              <p className="text-sm font-medium">No loans or EMIs found</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Add your first Home Loan or EMI to start tracking payments.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Mobile Cards (< md) */}
            <div className="grid gap-3 md:hidden">
              {filteredLoans.map((l) => {
                const remaining = Math.max(
                  0,
                  l.final_amount - l.total_paid_amount,
                );
                const progress = getProgressPercent(
                  l.total_paid_amount,
                  l.final_amount,
                );

                return (
                  <Card key={l.loan_id}>
                    <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                      <div className="min-w-0">
                        <CardTitle className="truncate text-base">
                          {l.loan_name}
                        </CardTitle>
                        <CardDescription className="mt-1 flex flex-wrap items-center gap-1.5">
                          <Badge variant="secondary">
                            {TYPE_LABELS[l.loan_type]}
                          </Badge>
                          <Badge variant="outline">
                            {CYCLE_LABELS[l.payment_cycle]}
                          </Badge>
                          {l.lender_name && (
                            <span className="text-xs">{l.lender_name}</span>
                          )}
                        </CardDescription>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-10 w-10 shrink-0"
                              aria-label={`Actions for ${l.loan_name}`}
                            />
                          }
                        >
                          <MoreVertical className="h-4 w-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuGroup>
                            <DropdownMenuItem
                              onClick={() => openHistory(l)}
                              className="min-h-[40px] cursor-pointer"
                            >
                              <History className="mr-2 h-4 w-4" />
                              Payment History
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => openEdit(l)}
                              className="min-h-[40px] cursor-pointer"
                            >
                              <Pencil className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setDeletingLoan(l)}
                              className="min-h-[40px] cursor-pointer text-destructive focus:text-destructive"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                      <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/40 p-2.5">
                        <div>
                          <p className="text-xs text-muted-foreground">
                            Final Amount
                          </p>
                          <p className="font-semibold">
                            {formatCurrency(l.final_amount)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">
                            EMI Amount
                          </p>
                          <p className="font-semibold">
                            {formatCurrency(l.emi_amount)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">
                            Total Paid
                          </p>
                          <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {formatCurrency(l.total_paid_amount)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">
                            Remaining
                          </p>
                          <p className="font-semibold">
                            {formatCurrency(remaining)}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>Paid {progress}%</span>
                          <span>Next due: {formatDate(l.next_due_date)}</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>

                      <Button
                        onClick={() => openPay(l)}
                        className="min-h-[44px] w-full"
                      >
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                        Pay EMI {formatCurrency(l.emi_amount)}
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Desktop Table (>= md) */}
            <Card className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Loan Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Final Amount</TableHead>
                    <TableHead>EMI</TableHead>
                    <TableHead>Total Paid</TableHead>
                    <TableHead>Remaining</TableHead>
                    <TableHead>Next Due</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLoans.map((l) => {
                    const remaining = Math.max(
                      0,
                      l.final_amount - l.total_paid_amount,
                    );
                    const progress = getProgressPercent(
                      l.total_paid_amount,
                      l.final_amount,
                    );

                    return (
                      <TableRow key={l.loan_id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{l.loan_name}</p>
                            {l.lender_name && (
                              <p className="text-xs text-muted-foreground">
                                {l.lender_name}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            {TYPE_LABELS[l.loan_type]}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium">
                          {formatCurrency(l.final_amount)}
                        </TableCell>
                        <TableCell>{formatCurrency(l.emi_amount)}</TableCell>
                        <TableCell>
                          <div>
                            <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                              {formatCurrency(l.total_paid_amount)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {progress}% paid
                            </p>
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">
                          {formatCurrency(remaining)}
                        </TableCell>
                        <TableCell>{formatDate(l.next_due_date)}</TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              l.status === "active" ? "outline" : "secondary"
                            }
                            className="capitalize"
                          >
                            {l.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              size="sm"
                              onClick={() => openPay(l)}
                              className="mr-1"
                            >
                              Pay
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openHistory(l)}
                              aria-label="Payment history"
                            >
                              <History className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEdit(l)}
                              aria-label="Edit loan"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-destructive hover:text-destructive"
                              onClick={() => setDeletingLoan(l)}
                              aria-label="Delete loan"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Card>
          </>
        )}
      </div>

      {/* Add / Edit Loan Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw-2rem)] max-w-md overflow-y-auto rounded-xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Loan / EMI" : "Add Loan / EMI"}
            </DialogTitle>
            <DialogDescription>
              Enter your loan final amount and EMI. You can edit the EMI amount
              anytime.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="loan-name">Loan / EMI Name</Label>
              <Input
                id="loan-name"
                required
                value={form.loan_name}
                onChange={(e) =>
                  setForm({ ...form, loan_name: e.target.value })
                }
                placeholder="e.g. HDFC Home Loan"
                className="h-11 text-base"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="loan-type">Type</Label>
                <select
                  id="loan-type"
                  value={form.loan_type}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      loan_type: e.target.value as LoanType,
                    })
                  }
                  className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="home_loan">Home Loan</option>
                  <option value="emi">EMI</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="loan-lender">Bank / Lender (Optional)</Label>
                <Input
                  id="loan-lender"
                  value={form.lender_name}
                  onChange={(e) =>
                    setForm({ ...form, lender_name: e.target.value })
                  }
                  placeholder="e.g. HDFC Bank"
                  className="h-11 text-base"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="loan-final">Final Amount</Label>
                <Input
                  id="loan-final"
                  type="number"
                  min="1"
                  required
                  value={form.final_amount}
                  onChange={(e) =>
                    setForm({ ...form, final_amount: e.target.value })
                  }
                  placeholder="3500000"
                  className="h-11 text-base"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="loan-emi">EMI Amount</Label>
                <Input
                  id="loan-emi"
                  type="number"
                  min="1"
                  required
                  value={form.emi_amount}
                  onChange={(e) =>
                    setForm({ ...form, emi_amount: e.target.value })
                  }
                  placeholder="32000"
                  className="h-11 text-base"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="loan-cycle">Cycle</Label>
                <select
                  id="loan-cycle"
                  value={form.payment_cycle}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      payment_cycle: e.target.value as LoanPaymentCycle,
                    })
                  }
                  className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="1_month">1 Month</option>
                  <option value="3_months">3 Months</option>
                  <option value="6_months">6 Months</option>
                  <option value="12_months">12 Months</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="loan-start">Start Date</Label>
                <Input
                  id="loan-start"
                  type="date"
                  required
                  value={form.start_date}
                  onChange={(e) =>
                    setForm({ ...form, start_date: e.target.value })
                  }
                  className="h-11 text-base"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="loan-due-day">Due Day</Label>
                <Input
                  id="loan-due-day"
                  type="number"
                  min="1"
                  max="31"
                  required
                  value={form.due_day}
                  onChange={(e) =>
                    setForm({ ...form, due_day: e.target.value })
                  }
                  className="h-11 text-base"
                />
              </div>
            </div>

            {editing && (
              <div className="space-y-2">
                <Label htmlFor="loan-status">Status</Label>
                <select
                  id="loan-status"
                  value={form.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value as LoanStatus,
                    })
                  }
                  className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            )}

            <DialogFooter className="flex-col-reverse gap-2 pt-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
                className="min-h-[44px] w-full sm:w-auto"
                disabled={saving}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="min-h-[44px] w-full sm:w-auto"
                disabled={saving}
              >
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : editing ? (
                  "Save Changes"
                ) : (
                  "Add Loan"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Pay EMI Dialog */}
      <Dialog
        open={Boolean(payingLoan)}
        onOpenChange={(open) => !open && setPayingLoan(null)}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-w-md rounded-xl">
          <DialogHeader>
            <DialogTitle>Pay EMI</DialogTitle>
            <DialogDescription>
              Recording payment for{" "}
              <span className="font-medium text-foreground">
                {payingLoan?.loan_name}
              </span>
              . This amount will be added to your Total Paid.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handlePay} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="pay-emi-amount">Amount Paid</Label>
              <Input
                id="pay-emi-amount"
                type="number"
                min="1"
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="h-11 text-base"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="pay-emi-date">Paid Date</Label>
              <Input
                id="pay-emi-date"
                type="date"
                required
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
                className="h-11 text-base"
              />
            </div>

            <DialogFooter className="flex-col-reverse gap-2 pt-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPayingLoan(null)}
                className="min-h-[44px] w-full sm:w-auto"
                disabled={paying}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="min-h-[44px] w-full sm:w-auto"
                disabled={paying}
              >
                {paying ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Recording...
                  </>
                ) : (
                  "Confirm Payment"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Payment History Dialog */}
      <Dialog
        open={Boolean(historyLoan)}
        onOpenChange={(open) => !open && setHistoryLoan(null)}
      >
        <DialogContent className="max-h-[85dvh] w-[calc(100vw-2rem)] max-w-md overflow-y-auto rounded-xl">
          <DialogHeader>
            <DialogTitle>EMI Payment History</DialogTitle>
            <DialogDescription>
              {historyLoan?.loan_name} — Total Paid:{" "}
              {formatCurrency(historyLoan?.total_paid_amount || 0)}
            </DialogDescription>
          </DialogHeader>

          {loadingHistory ? (
            <div className="space-y-2 py-4">
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>
          ) : payments.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No EMI payments recorded yet.
            </p>
          ) : (
            <div className="space-y-2">
              {payments.map((pay) => (
                <div
                  key={pay.payment_id}
                  className="flex items-center justify-between rounded-lg border p-3 text-sm"
                >
                  <div>
                    <p className="font-medium">
                      {formatCurrency(pay.amount_paid)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Paid on {formatDate(pay.paid_date)}
                    </p>
                  </div>
                  <Badge variant="outline">Paid</Badge>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={Boolean(deletingLoan)}
        onOpenChange={(open) => !open && setDeletingLoan(null)}
      >
        <AlertDialogContent className="w-[calc(100vw-2rem)] max-w-md rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete loan / EMI?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete{" "}
              <span className="font-medium text-foreground">
                {deletingLoan?.loan_name}
              </span>{" "}
              and its payment history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row">
            <AlertDialogCancel className="min-h-[44px]" disabled={deleting}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="min-h-[44px] bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
