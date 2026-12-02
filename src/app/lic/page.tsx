"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  History,
  IndianRupee,
  Loader2,
  MoreVertical,
  Pencil,
  Plus,
  Shield,
  Trash2,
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
import { licService } from "@/services/lic.service";
import {
  LicPayment,
  LicPaymentCycle,
  LicPolicy,
  LicStatus,
  LicSummary,
} from "@/types/lic";

const CYCLE_LABELS: Record<LicPaymentCycle, string> = {
  "1_month": "1 Month",
  "3_months": "3 Months",
  "6_months": "6 Months",
  "12_months": "12 Months",
};

interface LicFormState {
  policy_name: string;
  policy_number: string;
  policy_amount: string;
  amount: string;
  payment_cycle: LicPaymentCycle;
  start_date: string;
  due_day: string;
  status: LicStatus;
}

const todayDateInput = () => new Date().toISOString().slice(0, 10);

const EMPTY_FORM: LicFormState = {
  policy_name: "",
  policy_number: "",
  policy_amount: "",
  amount: "",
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

export default function LicPage() {
  const [policies, setPolicies] = useState<LicPolicy[]>([]);
  const [summary, setSummary] = useState<LicSummary>({
    total_policies: 0,
    active_policies: 0,
    total_policy_amount: 0,
    total_paid_all_policies: 0,
  });
  const [loading, setLoading] = useState(true);
  const [cycleFilter, setCycleFilter] = useState<string>("all");

  // Add / Edit dialog
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<LicPolicy | null>(null);
  const [form, setForm] = useState<LicFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Pay dialog
  const [payingPolicy, setPayingPolicy] = useState<LicPolicy | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(todayDateInput());
  const [paying, setPaying] = useState(false);

  // History dialog
  const [historyPolicy, setHistoryPolicy] = useState<LicPolicy | null>(null);
  const [payments, setPayments] = useState<LicPayment[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Delete confirmation
  const [deletingPolicy, setDeletingPolicy] = useState<LicPolicy | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadPolicies = useCallback(async () => {
    setLoading(true);
    try {
      const res = await licService.getPolicies();
      setPolicies(res.policies);
      setSummary(res.summary);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to load LIC policies."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPolicies();
  }, [loadPolicies]);

  const filteredPolicies = useMemo(() => {
    if (cycleFilter === "all") return policies;
    return policies.filter((p) => p.payment_cycle === cycleFilter);
  }, [policies, cycleFilter]);

  const dueSoonCount = useMemo(() => {
    const thirtyDaysFromNow = Date.now() + 30 * 24 * 60 * 60 * 1000;
    return policies.filter(
      (p) =>
        p.status === "active" &&
        new Date(p.next_due_date).getTime() <= thirtyDaysFromNow,
    ).length;
  }, [policies]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      start_date: todayDateInput(),
      due_day: String(new Date().getDate()),
    });
    setFormOpen(true);
  };

  const openEdit = (p: LicPolicy) => {
    setEditing(p);
    setForm({
      policy_name: p.policy_name,
      policy_number: p.policy_number || "",
      policy_amount: String(p.policy_amount),
      amount: String(p.amount),
      payment_cycle: p.payment_cycle,
      start_date: p.start_date.slice(0, 10),
      due_day: String(p.due_day),
      status: p.status,
    });
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        policy_name: form.policy_name.trim(),
        policy_number: form.policy_number.trim() || undefined,
        policy_amount: Number(form.policy_amount),
        amount: Number(form.amount),
        payment_cycle: form.payment_cycle,
        start_date: form.start_date,
        due_day: Number(form.due_day),
        status: form.status,
      };

      if (editing) {
        await licService.updatePolicy(editing.lic_id, payload);
        toast.success("LIC policy updated.");
      } else {
        await licService.addPolicy(payload);
        toast.success("LIC policy added.");
      }
      setFormOpen(false);
      await loadPolicies();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to save LIC policy."));
    } finally {
      setSaving(false);
    }
  };

  const openPay = (p: LicPolicy) => {
    setPayingPolicy(p);
    setPayAmount(String(p.amount));
    setPayDate(todayDateInput());
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingPolicy) return;
    setPaying(true);
    try {
      await licService.payPolicy(payingPolicy.lic_id, {
        amount_paid: Number(payAmount),
        paid_date: payDate,
      });
      toast.success("Payment recorded and added to total paid.");
      setPayingPolicy(null);
      await loadPolicies();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to record payment."));
    } finally {
      setPaying(false);
    }
  };

  const openHistory = async (p: LicPolicy) => {
    setHistoryPolicy(p);
    setLoadingHistory(true);
    try {
      const res = await licService.getPolicyById(p.lic_id);
      setPayments(res.payments);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to load payment history."));
      setPayments([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingPolicy) return;
    setDeleting(true);
    try {
      await licService.deletePolicy(deletingPolicy.lic_id);
      toast.success("LIC policy deleted.");
      setDeletingPolicy(null);
      await loadPolicies();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to delete LIC policy."));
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
              LIC &amp; Insurance
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Track policies, installment amounts, and total paid across 1, 3, 6,
              and 12 month cycles.
            </p>
          </div>
          <Button onClick={openAdd} className="min-h-[44px] w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            Add LIC Policy
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Policies
              </CardTitle>
              <Shield className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold tabular-nums">
                  {summary.total_policies}
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                {summary.active_policies} active
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Policy Amount
              </CardTitle>
              <IndianRupee className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold tabular-nums">
                  {formatCurrency(summary.total_policy_amount)}
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Combined sum assured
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
                <div className="text-2xl font-bold tabular-nums">
                  {formatCurrency(summary.total_paid_all_policies)}
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Cumulative premiums paid
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Due in 30 Days
              </CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold tabular-nums">
                  {dueSoonCount}
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Upcoming or overdue
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Cycle Filter Tabs */}
        <Tabs value={cycleFilter} onValueChange={setCycleFilter}>
          <TabsList className="flex !h-auto w-full flex-wrap justify-start gap-1 p-1 sm:w-fit">
            <TabsTrigger value="all" className="h-9 flex-none px-3">
              All
            </TabsTrigger>
            <TabsTrigger value="1_month" className="h-9 flex-none px-3">
              1 Month
            </TabsTrigger>
            <TabsTrigger value="3_months" className="h-9 flex-none px-3">
              3 Months
            </TabsTrigger>
            <TabsTrigger value="6_months" className="h-9 flex-none px-3">
              6 Months
            </TabsTrigger>
            <TabsTrigger value="12_months" className="h-9 flex-none px-3">
              12 Months
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Policies List */}
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
        ) : filteredPolicies.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Shield className="mb-3 h-10 w-10 text-muted-foreground/60" />
              <p className="text-sm font-medium">No LIC policies found</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Add your first LIC or insurance policy to start tracking.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Mobile Cards (< md) */}
            <div className="grid gap-3 md:hidden">
              {filteredPolicies.map((p) => (
                <Card key={p.lic_id}>
                  <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base">
                        {p.policy_name}
                      </CardTitle>
                      <CardDescription className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge variant="secondary">
                          {CYCLE_LABELS[p.payment_cycle]}
                        </Badge>
                        {p.policy_number && (
                          <span className="text-xs">#{p.policy_number}</span>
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
                            aria-label={`Actions for ${p.policy_name}`}
                          />
                        }
                      >
                        <MoreVertical className="h-4 w-4" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuGroup>
                          <DropdownMenuItem
                            onClick={() => openHistory(p)}
                            className="min-h-[40px] cursor-pointer"
                          >
                            <History className="mr-2 h-4 w-4" />
                            Payment History
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => openEdit(p)}
                            className="min-h-[40px] cursor-pointer"
                          >
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setDeletingPolicy(p)}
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
                          Policy Amount
                        </p>
                        <p className="font-semibold">
                          {formatCurrency(p.policy_amount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Installment
                        </p>
                        <p className="font-semibold">
                          {formatCurrency(p.amount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Total Paid
                        </p>
                        <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(p.total_paid_amount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Next Due
                        </p>
                        <p className="font-medium">
                          {formatDate(p.next_due_date)}
                        </p>
                      </div>
                    </div>
                    <Button
                      onClick={() => openPay(p)}
                      className="min-h-[44px] w-full"
                    >
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      Pay {formatCurrency(p.amount)}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Desktop Table (>= md) */}
            <Card className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Policy Name</TableHead>
                    <TableHead>Policy Amount</TableHead>
                    <TableHead>Installment</TableHead>
                    <TableHead>Total Paid</TableHead>
                    <TableHead>Cycle</TableHead>
                    <TableHead>Next Due</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPolicies.map((p) => (
                    <TableRow key={p.lic_id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{p.policy_name}</p>
                          {p.policy_number && (
                            <p className="text-xs text-muted-foreground">
                              #{p.policy_number}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">
                        {formatCurrency(p.policy_amount)}
                      </TableCell>
                      <TableCell>{formatCurrency(p.amount)}</TableCell>
                      <TableCell className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(p.total_paid_amount)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">
                          {CYCLE_LABELS[p.payment_cycle]}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatDate(p.next_due_date)}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            p.status === "active" ? "outline" : "secondary"
                          }
                          className="capitalize"
                        >
                          {p.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            size="sm"
                            onClick={() => openPay(p)}
                            className="mr-1"
                          >
                            Pay
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openHistory(p)}
                            aria-label="Payment history"
                          >
                            <History className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEdit(p)}
                            aria-label="Edit policy"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeletingPolicy(p)}
                            aria-label="Delete policy"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </>
        )}
      </div>

      {/* Add / Edit Policy Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw-2rem)] max-w-md overflow-y-auto rounded-xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit LIC Policy" : "Add LIC Policy"}
            </DialogTitle>
            <DialogDescription>
              Enter simple policy details. You can edit the installment amount
              anytime.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="lic-name">Policy Name</Label>
              <Input
                id="lic-name"
                required
                value={form.policy_name}
                onChange={(e) =>
                  setForm({ ...form, policy_name: e.target.value })
                }
                placeholder="e.g. LIC Jeevan Anand"
                className="h-11 text-base"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lic-number">Policy Number (Optional)</Label>
              <Input
                id="lic-number"
                value={form.policy_number}
                onChange={(e) =>
                  setForm({ ...form, policy_number: e.target.value })
                }
                placeholder="e.g. 987654321"
                className="h-11 text-base"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="lic-policy-amount">Policy Amount (Sum)</Label>
                <Input
                  id="lic-policy-amount"
                  type="number"
                  min="1"
                  required
                  value={form.policy_amount}
                  onChange={(e) =>
                    setForm({ ...form, policy_amount: e.target.value })
                  }
                  placeholder="500000"
                  className="h-11 text-base"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="lic-amount">Installment Amount</Label>
                <Input
                  id="lic-amount"
                  type="number"
                  min="1"
                  required
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  placeholder="12000"
                  className="h-11 text-base"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="lic-cycle">Payment Cycle</Label>
              <select
                id="lic-cycle"
                value={form.payment_cycle}
                onChange={(e) =>
                  setForm({
                    ...form,
                    payment_cycle: e.target.value as LicPaymentCycle,
                  })
                }
                className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="1_month">Every 1 Month</option>
                <option value="3_months">Every 3 Months</option>
                <option value="6_months">Every 6 Months</option>
                <option value="12_months">Every 12 Months</option>
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="lic-start">Start Date</Label>
                <Input
                  id="lic-start"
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
                <Label htmlFor="lic-due-day">Due Day (1–31)</Label>
                <Input
                  id="lic-due-day"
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
                <Label htmlFor="lic-status">Status</Label>
                <select
                  id="lic-status"
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as LicStatus })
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
                  "Add Policy"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Pay Premium Dialog */}
      <Dialog
        open={Boolean(payingPolicy)}
        onOpenChange={(open) => !open && setPayingPolicy(null)}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-w-md rounded-xl">
          <DialogHeader>
            <DialogTitle>Pay Premium</DialogTitle>
            <DialogDescription>
              Recording payment for{" "}
              <span className="font-medium text-foreground">
                {payingPolicy?.policy_name}
              </span>
              . This amount will be added to your Total Paid.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handlePay} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="pay-amount">Amount Paid</Label>
              <Input
                id="pay-amount"
                type="number"
                min="1"
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="h-11 text-base"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="pay-date">Paid Date</Label>
              <Input
                id="pay-date"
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
                onClick={() => setPayingPolicy(null)}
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
        open={Boolean(historyPolicy)}
        onOpenChange={(open) => !open && setHistoryPolicy(null)}
      >
        <DialogContent className="max-h-[85dvh] w-[calc(100vw-2rem)] max-w-md overflow-y-auto rounded-xl">
          <DialogHeader>
            <DialogTitle>Payment History</DialogTitle>
            <DialogDescription>
              {historyPolicy?.policy_name} — Total Paid:{" "}
              {formatCurrency(historyPolicy?.total_paid_amount || 0)}
            </DialogDescription>
          </DialogHeader>

          {loadingHistory ? (
            <div className="space-y-2 py-4">
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>
          ) : payments.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No payments recorded yet.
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
        open={Boolean(deletingPolicy)}
        onOpenChange={(open) => !open && setDeletingPolicy(null)}
      >
        <AlertDialogContent className="w-[calc(100vw-2rem)] max-w-md rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete LIC policy?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete{" "}
              <span className="font-medium text-foreground">
                {deletingPolicy?.policy_name}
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
