"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  History,
  IndianRupee,
  Loader2,
  MoreVertical,
  Pencil,
  PiggyBank,
  Plus,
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
import { investmentService } from "@/services/investment.service";
import {
  InvestmentStatus,
  InvestmentSummary,
  MiscInvestment,
  MiscInvestmentPayment,
} from "@/types/investment";

interface InvestmentFormState {
  investment_name: string;
  monthly_amount: string;
  total_amount: string;
  start_date: string;
  due_day: string;
  status: InvestmentStatus;
}

const todayDateInput = () => new Date().toISOString().slice(0, 10);

const EMPTY_FORM: InvestmentFormState = {
  investment_name: "",
  monthly_amount: "",
  total_amount: "0",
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

export default function InvestmentsPage() {
  const [investments, setInvestments] = useState<MiscInvestment[]>([]);
  const [summary, setSummary] = useState<InvestmentSummary>({
    total_investments: 0,
    active_investments: 0,
    total_invested_amount: 0,
    monthly_investment_total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Add / Edit dialog
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MiscInvestment | null>(null);
  const [form, setForm] = useState<InvestmentFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Pay dialog
  const [payingItem, setPayingItem] = useState<MiscInvestment | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(todayDateInput());
  const [paying, setPaying] = useState(false);

  // History dialog
  const [historyItem, setHistoryItem] = useState<MiscInvestment | null>(null);
  const [payments, setPayments] = useState<MiscInvestmentPayment[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Delete confirmation
  const [deletingItem, setDeletingItem] = useState<MiscInvestment | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadInvestments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await investmentService.getInvestments();
      setInvestments(res.investments);
      setSummary(res.summary);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to load investments."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInvestments();
  }, [loadInvestments]);

  const filteredInvestments = useMemo(() => {
    if (statusFilter === "all") return investments;
    return investments.filter((inv) => inv.status === statusFilter);
  }, [investments, statusFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      start_date: todayDateInput(),
      due_day: String(new Date().getDate()),
    });
    setFormOpen(true);
  };

  const openEdit = (inv: MiscInvestment) => {
    setEditing(inv);
    setForm({
      investment_name: inv.investment_name,
      monthly_amount: String(inv.monthly_amount),
      total_amount: String(inv.total_amount),
      start_date: inv.start_date.slice(0, 10),
      due_day: String(inv.due_day),
      status: inv.status,
    });
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        investment_name: form.investment_name.trim(),
        monthly_amount: Number(form.monthly_amount),
        total_amount: Number(form.total_amount || 0),
        start_date: form.start_date,
        due_day: Number(form.due_day),
        status: form.status,
      };

      if (editing) {
        await investmentService.updateInvestment(
          editing.investment_id,
          payload,
        );
        toast.success("Investment updated.");
      } else {
        await investmentService.addInvestment(payload);
        toast.success("Investment added.");
      }
      setFormOpen(false);
      await loadInvestments();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to save investment."));
    } finally {
      setSaving(false);
    }
  };

  const openPay = (inv: MiscInvestment) => {
    setPayingItem(inv);
    setPayAmount(String(inv.monthly_amount));
    setPayDate(todayDateInput());
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingItem) return;
    setPaying(true);
    try {
      await investmentService.payInvestment(payingItem.investment_id, {
        amount_paid: Number(payAmount),
        paid_date: payDate,
      });
      toast.success("Investment payment recorded and added to total amount.");
      setPayingItem(null);
      await loadInvestments();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to record payment."));
    } finally {
      setPaying(false);
    }
  };

  const openHistory = async (inv: MiscInvestment) => {
    setHistoryItem(inv);
    setLoadingHistory(true);
    try {
      const res = await investmentService.getInvestmentById(inv.investment_id);
      setPayments(res.payments);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to load payment history."));
      setPayments([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingItem) return;
    setDeleting(true);
    try {
      await investmentService.deleteInvestment(deletingItem.investment_id);
      toast.success("Investment deleted.");
      setDeletingItem(null);
      await loadInvestments();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to delete investment."));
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
              Miscellaneous Investments
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Track SIPs, PPF, Gold, RD, and monthly investments in one place.
            </p>
          </div>
          <Button onClick={openAdd} className="min-h-[44px] w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            Add Investment
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Investments
              </CardTitle>
              <PiggyBank className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold tabular-nums">
                  {summary.total_investments}
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                {summary.active_investments} active
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Payment Per Month
              </CardTitle>
              <IndianRupee className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold tabular-nums">
                  {formatCurrency(summary.monthly_investment_total)}
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Active monthly commitment
              </p>
            </CardContent>
          </Card>

          <Card className="sm:col-span-2 lg:col-span-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Amount Invested
              </CardTitle>
              <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(summary.total_invested_amount)}
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Cumulative invested total
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Status Filter Tabs */}
        <Tabs value={statusFilter} onValueChange={setStatusFilter}>
          <TabsList className="flex !h-auto w-full flex-wrap justify-start gap-1 p-1 sm:w-fit">
            <TabsTrigger value="all" className="h-9 flex-none px-3">
              All
            </TabsTrigger>
            <TabsTrigger value="active" className="h-9 flex-none px-3">
              Active
            </TabsTrigger>
            <TabsTrigger value="paused" className="h-9 flex-none px-3">
              Paused
            </TabsTrigger>
            <TabsTrigger value="closed" className="h-9 flex-none px-3">
              Closed
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Investments List */}
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
        ) : filteredInvestments.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <PiggyBank className="mb-3 h-10 w-10 text-muted-foreground/60" />
              <p className="text-sm font-medium">No investments found</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Add your first miscellaneous investment to start tracking.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Mobile Cards (< md) */}
            <div className="grid gap-3 md:hidden">
              {filteredInvestments.map((inv) => (
                <Card key={inv.investment_id}>
                  <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base">
                        {inv.investment_name}
                      </CardTitle>
                      <CardDescription className="mt-1 flex items-center gap-1.5">
                        <Badge
                          variant={
                            inv.status === "active" ? "outline" : "secondary"
                          }
                          className="capitalize"
                        >
                          {inv.status}
                        </Badge>
                      </CardDescription>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-10 w-10 shrink-0"
                            aria-label={`Actions for ${inv.investment_name}`}
                          />
                        }
                      >
                        <MoreVertical className="h-4 w-4" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuGroup>
                          <DropdownMenuItem
                            onClick={() => openHistory(inv)}
                            className="min-h-[40px] cursor-pointer"
                          >
                            <History className="mr-2 h-4 w-4" />
                            Payment History
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => openEdit(inv)}
                            className="min-h-[40px] cursor-pointer"
                          >
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setDeletingItem(inv)}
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
                          Per Month
                        </p>
                        <p className="font-semibold tabular-nums">
                          {formatCurrency(inv.monthly_amount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Total Amount
                        </p>
                        <p className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(inv.total_amount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Started On
                        </p>
                        <p className="font-medium">
                          {formatDate(inv.start_date)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Next Due
                        </p>
                        <p className="font-medium">
                          {formatDate(inv.next_due_date)}
                        </p>
                      </div>
                    </div>
                    <Button
                      onClick={() => openPay(inv)}
                      className="min-h-[44px] w-full"
                    >
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      Pay {formatCurrency(inv.monthly_amount)}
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
                    <TableHead>Name</TableHead>
                    <TableHead>Payment Per Month</TableHead>
                    <TableHead>Total Amount</TableHead>
                    <TableHead>Start Date</TableHead>
                    <TableHead>Next Due</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInvestments.map((inv) => (
                    <TableRow key={inv.investment_id}>
                      <TableCell className="font-medium">
                        {inv.investment_name}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {formatCurrency(inv.monthly_amount)}
                      </TableCell>
                      <TableCell className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(inv.total_amount)}
                      </TableCell>
                      <TableCell>{formatDate(inv.start_date)}</TableCell>
                      <TableCell>{formatDate(inv.next_due_date)}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            inv.status === "active" ? "outline" : "secondary"
                          }
                          className="capitalize"
                        >
                          {inv.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            size="sm"
                            onClick={() => openPay(inv)}
                            className="mr-1"
                          >
                            Pay
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openHistory(inv)}
                            aria-label="Payment history"
                          >
                            <History className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEdit(inv)}
                            aria-label="Edit investment"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeletingItem(inv)}
                            aria-label="Delete investment"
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

      {/* Add / Edit Investment Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw-2rem)] max-w-md overflow-y-auto rounded-xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Investment" : "Add Investment"}
            </DialogTitle>
            <DialogDescription>
              Enter investment name, total amount, and payment per month.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="inv-name">Name</Label>
              <Input
                id="inv-name"
                required
                value={form.investment_name}
                onChange={(e) =>
                  setForm({ ...form, investment_name: e.target.value })
                }
                placeholder="e.g. SIP Mutual Fund, PPF, Gold"
                className="h-11 text-base"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="inv-monthly">Payment Per Month</Label>
                <Input
                  id="inv-monthly"
                  type="number"
                  min="1"
                  required
                  value={form.monthly_amount}
                  onChange={(e) =>
                    setForm({ ...form, monthly_amount: e.target.value })
                  }
                  placeholder="5000"
                  className="h-11 text-base"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="inv-total">Total Amount</Label>
                <Input
                  id="inv-total"
                  type="number"
                  min="0"
                  required
                  value={form.total_amount}
                  onChange={(e) =>
                    setForm({ ...form, total_amount: e.target.value })
                  }
                  placeholder="0"
                  className="h-11 text-base"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="inv-start">Start Date</Label>
                <Input
                  id="inv-start"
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
                <Label htmlFor="inv-due-day">Due Day (1–31)</Label>
                <Input
                  id="inv-due-day"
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
                <Label htmlFor="inv-status">Status</Label>
                <select
                  id="inv-status"
                  value={form.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value as InvestmentStatus,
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
                  "Add Investment"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Pay Monthly Investment Dialog */}
      <Dialog
        open={Boolean(payingItem)}
        onOpenChange={(open) => !open && setPayingItem(null)}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-w-md rounded-xl">
          <DialogHeader>
            <DialogTitle>Record Investment Payment</DialogTitle>
            <DialogDescription>
              Recording payment for{" "}
              <span className="font-medium text-foreground">
                {payingItem?.investment_name}
              </span>
              . This amount will be added to your Total Amount.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handlePay} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="pay-inv-amount">Amount Paid</Label>
              <Input
                id="pay-inv-amount"
                type="number"
                min="1"
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="h-11 text-base"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="pay-inv-date">Paid Date</Label>
              <Input
                id="pay-inv-date"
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
                onClick={() => setPayingItem(null)}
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
        open={Boolean(historyItem)}
        onOpenChange={(open) => !open && setHistoryItem(null)}
      >
        <DialogContent className="max-h-[85dvh] w-[calc(100vw-2rem)] max-w-md overflow-y-auto rounded-xl">
          <DialogHeader>
            <DialogTitle>Investment History</DialogTitle>
            <DialogDescription>
              {historyItem?.investment_name} — Total Amount:{" "}
              {formatCurrency(historyItem?.total_amount || 0)}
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
                    <p className="font-medium tabular-nums">
                      {formatCurrency(pay.amount_paid)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Paid on {formatDate(pay.paid_date)}
                    </p>
                  </div>
                  <Badge variant="outline">Invested</Badge>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={Boolean(deletingItem)}
        onOpenChange={(open) => !open && setDeletingItem(null)}
      >
        <AlertDialogContent className="w-[calc(100vw-2rem)] max-w-md rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete investment?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete{" "}
              <span className="font-medium text-foreground">
                {deletingItem?.investment_name}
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
