"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  CheckCircle2,
  History,
  IndianRupee,
  Loader2,
  MoreVertical,
  Pencil,
  Phone,
  Plus,
  Trash2,
  User,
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
import { rentService } from "@/services/rent.service";
import {
  RentPayment,
  RentProperty,
  RentPropertyStatus,
  RentSummary,
} from "@/types/rent";

interface RentFormState {
  property_name: string;
  tenant_name: string;
  tenant_phone: string;
  rent_amount: string;
  deposit_collected: string;
  agreement_months: string;
  start_date: string;
  due_day: string;
  status: RentPropertyStatus;
}

const todayDateInput = () => new Date().toISOString().slice(0, 10);

const EMPTY_FORM: RentFormState = {
  property_name: "",
  tenant_name: "",
  tenant_phone: "",
  rent_amount: "",
  deposit_collected: "0",
  agreement_months: "11",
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

export default function RentPage() {
  const [properties, setProperties] = useState<RentProperty[]>([]);
  const [summary, setSummary] = useState<RentSummary>({
    total_properties: 0,
    active_properties: 0,
    monthly_expected_rent: 0,
    total_deposit_collected: 0,
    total_received_all_properties: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Add / Edit dialog
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RentProperty | null>(null);
  const [form, setForm] = useState<RentFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Collect Rent dialog
  const [collectingProp, setCollectingProp] = useState<RentProperty | null>(
    null,
  );
  const [collectAmount, setCollectAmount] = useState("");
  const [collectDate, setCollectDate] = useState(todayDateInput());
  const [collecting, setCollecting] = useState(false);

  // History dialog
  const [historyProp, setHistoryProp] = useState<RentProperty | null>(null);
  const [payments, setPayments] = useState<RentPayment[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Delete confirmation
  const [deletingProp, setDeletingProp] = useState<RentProperty | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadProperties = useCallback(async () => {
    setLoading(true);
    try {
      const res = await rentService.getProperties();
      setProperties(res.properties);
      setSummary(res.summary);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to load rental properties."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProperties();
  }, [loadProperties]);

  const filteredProperties = useMemo(() => {
    if (statusFilter === "all") return properties;
    return properties.filter((p) => p.status === statusFilter);
  }, [properties, statusFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      start_date: todayDateInput(),
      due_day: String(new Date().getDate()),
    });
    setFormOpen(true);
  };

  const openEdit = (p: RentProperty) => {
    setEditing(p);
    setForm({
      property_name: p.property_name,
      tenant_name: p.tenant_name,
      tenant_phone: p.tenant_phone,
      rent_amount: String(p.rent_amount),
      deposit_collected: String(p.deposit_collected),
      agreement_months: String(p.agreement_months),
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
        property_name: form.property_name.trim(),
        tenant_name: form.tenant_name.trim(),
        tenant_phone: form.tenant_phone.trim(),
        rent_amount: Number(form.rent_amount),
        deposit_collected: Number(form.deposit_collected || 0),
        agreement_months: Number(form.agreement_months),
        start_date: form.start_date,
        due_day: Number(form.due_day),
        status: form.status,
      };

      if (editing) {
        await rentService.updateProperty(editing.property_id, payload);
        toast.success("Rental property updated.");
      } else {
        await rentService.addProperty(payload);
        toast.success("Rental property added.");
      }
      setFormOpen(false);
      await loadProperties();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to save rental property."));
    } finally {
      setSaving(false);
    }
  };

  const openCollect = (p: RentProperty) => {
    setCollectingProp(p);
    setCollectAmount(String(p.rent_amount));
    setCollectDate(todayDateInput());
  };

  const handleCollect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectingProp) return;
    setCollecting(true);
    try {
      await rentService.collectRent(collectingProp.property_id, {
        amount_received: Number(collectAmount),
        received_date: collectDate,
      });
      toast.success("Rent recorded and added to total received.");
      setCollectingProp(null);
      await loadProperties();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to record rent."));
    } finally {
      setCollecting(false);
    }
  };

  const openHistory = async (p: RentProperty) => {
    setHistoryProp(p);
    setLoadingHistory(true);
    try {
      const res = await rentService.getPropertyById(p.property_id);
      setPayments(res.payments);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to load rent history."));
      setPayments([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingProp) return;
    setDeleting(true);
    try {
      await rentService.deleteProperty(deletingProp.property_id);
      toast.success("Rental property deleted.");
      setDeletingProp(null);
      await loadProperties();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to delete rental property."));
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
              Property on Rent
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Track rented properties, tenants, deposits, agreements, and rent
              received.
            </p>
          </div>
          <Button onClick={openAdd} className="min-h-[44px] w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            Add Property
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Properties
              </CardTitle>
              <Building2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold tabular-nums">
                  {summary.total_properties}
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                {summary.active_properties} active
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Monthly Rent
              </CardTitle>
              <IndianRupee className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold tabular-nums">
                  {formatCurrency(summary.monthly_expected_rent)}
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Expected per month
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Deposit Collected
              </CardTitle>
              <Wallet className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold tabular-nums">
                  {formatCurrency(summary.total_deposit_collected)}
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Total security deposits
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Received
              </CardTitle>
              <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold tabular-nums">
                  {formatCurrency(summary.total_received_all_properties)}
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Cumulative rent collected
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
            <TabsTrigger value="vacant" className="h-9 flex-none px-3">
              Vacant
            </TabsTrigger>
            <TabsTrigger value="closed" className="h-9 flex-none px-3">
              Closed
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Properties List */}
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
        ) : filteredProperties.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Building2 className="mb-3 h-10 w-10 text-muted-foreground/60" />
              <p className="text-sm font-medium">No properties found</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Add your first rental property to start tracking rent.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Mobile Cards (< md) */}
            <div className="grid gap-3 md:hidden">
              {filteredProperties.map((p) => (
                <Card key={p.property_id}>
                  <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base">
                        {p.property_name}
                      </CardTitle>
                      <CardDescription className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {p.tenant_name}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {p.tenant_phone}
                        </span>
                      </CardDescription>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-10 w-10 shrink-0"
                            aria-label={`Actions for ${p.property_name}`}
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
                            Rent History
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => openEdit(p)}
                            className="min-h-[40px] cursor-pointer"
                          >
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setDeletingProp(p)}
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
                          Monthly Rent
                        </p>
                        <p className="font-semibold">
                          {formatCurrency(p.rent_amount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Deposit</p>
                        <p className="font-semibold">
                          {formatCurrency(p.deposit_collected)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Total Received
                        </p>
                        <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(p.total_received_amount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Agreement
                        </p>
                        <p className="font-medium">
                          {p.agreement_months} months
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
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Ends On
                        </p>
                        <p className="font-medium">
                          {formatDate(p.agreement_end_date)}
                        </p>
                      </div>
                    </div>
                    <Button
                      onClick={() => openCollect(p)}
                      className="min-h-[44px] w-full"
                    >
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      Collect {formatCurrency(p.rent_amount)}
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
                    <TableHead>Property</TableHead>
                    <TableHead>Tenant</TableHead>
                    <TableHead>Monthly Rent</TableHead>
                    <TableHead>Deposit</TableHead>
                    <TableHead>Agreement</TableHead>
                    <TableHead>Total Received</TableHead>
                    <TableHead>Next Due</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProperties.map((p) => (
                    <TableRow key={p.property_id}>
                      <TableCell className="font-medium">
                        {p.property_name}
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{p.tenant_name}</p>
                          <p className="text-xs text-muted-foreground">
                            {p.tenant_phone}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>{formatCurrency(p.rent_amount)}</TableCell>
                      <TableCell>
                        {formatCurrency(p.deposit_collected)}
                      </TableCell>
                      <TableCell>
                        <div>
                          <p>{p.agreement_months} months</p>
                          <p className="text-xs text-muted-foreground">
                            Ends {formatDate(p.agreement_end_date)}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(p.total_received_amount)}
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
                            onClick={() => openCollect(p)}
                            className="mr-1"
                          >
                            Collect
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openHistory(p)}
                            aria-label="Rent history"
                          >
                            <History className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEdit(p)}
                            aria-label="Edit property"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeletingProp(p)}
                            aria-label="Delete property"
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

      {/* Add / Edit Property Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw-2rem)] max-w-md overflow-y-auto rounded-xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Rental Property" : "Add Rental Property"}
            </DialogTitle>
            <DialogDescription>
              Enter property, tenant, deposit, and agreement details.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="rent-prop-name">Property Name</Label>
              <Input
                id="rent-prop-name"
                required
                value={form.property_name}
                onChange={(e) =>
                  setForm({ ...form, property_name: e.target.value })
                }
                placeholder="e.g. Flat 302, Green Residency"
                className="h-11 text-base"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="rent-tenant-name">Tenant Name</Label>
                <Input
                  id="rent-tenant-name"
                  required
                  value={form.tenant_name}
                  onChange={(e) =>
                    setForm({ ...form, tenant_name: e.target.value })
                  }
                  placeholder="Tenant full name"
                  className="h-11 text-base"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="rent-tenant-phone">Tenant Phone</Label>
                <Input
                  id="rent-tenant-phone"
                  type="tel"
                  inputMode="tel"
                  required
                  value={form.tenant_phone}
                  onChange={(e) =>
                    setForm({ ...form, tenant_phone: e.target.value })
                  }
                  placeholder="Phone number"
                  className="h-11 text-base"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="rent-amount">Monthly Rent</Label>
                <Input
                  id="rent-amount"
                  type="number"
                  min="1"
                  required
                  value={form.rent_amount}
                  onChange={(e) =>
                    setForm({ ...form, rent_amount: e.target.value })
                  }
                  placeholder="18000"
                  className="h-11 text-base"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="rent-deposit">Deposit Collected</Label>
                <Input
                  id="rent-deposit"
                  type="number"
                  min="0"
                  required
                  value={form.deposit_collected}
                  onChange={(e) =>
                    setForm({ ...form, deposit_collected: e.target.value })
                  }
                  placeholder="50000"
                  className="h-11 text-base"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="rent-agreement">Agreement (Months)</Label>
                <Input
                  id="rent-agreement"
                  type="number"
                  min="1"
                  required
                  value={form.agreement_months}
                  onChange={(e) =>
                    setForm({ ...form, agreement_months: e.target.value })
                  }
                  className="h-11 text-base"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="rent-start">Start Date</Label>
                <Input
                  id="rent-start"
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
                <Label htmlFor="rent-due-day">Due Day</Label>
                <Input
                  id="rent-due-day"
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
                <Label htmlFor="rent-status">Status</Label>
                <select
                  id="rent-status"
                  value={form.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value as RentPropertyStatus,
                    })
                  }
                  className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="active">Active</option>
                  <option value="vacant">Vacant</option>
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
                  "Add Property"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Collect Rent Dialog */}
      <Dialog
        open={Boolean(collectingProp)}
        onOpenChange={(open) => !open && setCollectingProp(null)}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-w-md rounded-xl">
          <DialogHeader>
            <DialogTitle>Collect Rent</DialogTitle>
            <DialogDescription>
              Recording rent for{" "}
              <span className="font-medium text-foreground">
                {collectingProp?.property_name}
              </span>
              . This amount will be added to Total Received.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCollect} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="collect-amount">Amount Received</Label>
              <Input
                id="collect-amount"
                type="number"
                min="1"
                required
                value={collectAmount}
                onChange={(e) => setCollectAmount(e.target.value)}
                className="h-11 text-base"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="collect-date">Received Date</Label>
              <Input
                id="collect-date"
                type="date"
                required
                value={collectDate}
                onChange={(e) => setCollectDate(e.target.value)}
                className="h-11 text-base"
              />
            </div>

            <DialogFooter className="flex-col-reverse gap-2 pt-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCollectingProp(null)}
                className="min-h-[44px] w-full sm:w-auto"
                disabled={collecting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="min-h-[44px] w-full sm:w-auto"
                disabled={collecting}
              >
                {collecting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Recording...
                  </>
                ) : (
                  "Confirm Rent Received"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Rent History Dialog */}
      <Dialog
        open={Boolean(historyProp)}
        onOpenChange={(open) => !open && setHistoryProp(null)}
      >
        <DialogContent className="max-h-[85dvh] w-[calc(100vw-2rem)] max-w-md overflow-y-auto rounded-xl">
          <DialogHeader>
            <DialogTitle>Rent History</DialogTitle>
            <DialogDescription>
              {historyProp?.property_name} — Total Received:{" "}
              {formatCurrency(historyProp?.total_received_amount || 0)}
            </DialogDescription>
          </DialogHeader>

          {loadingHistory ? (
            <div className="space-y-2 py-4">
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>
          ) : payments.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No rent payments recorded yet.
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
                      {formatCurrency(pay.amount_received)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Received on {formatDate(pay.received_date)}
                    </p>
                  </div>
                  <Badge variant="outline">Received</Badge>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={Boolean(deletingProp)}
        onOpenChange={(open) => !open && setDeletingProp(null)}
      >
        <AlertDialogContent className="w-[calc(100vw-2rem)] max-w-md rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete rental property?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete{" "}
              <span className="font-medium text-foreground">
                {deletingProp?.property_name}
              </span>{" "}
              and its rent history.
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
