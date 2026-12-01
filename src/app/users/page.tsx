"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Loader2,
  Mail,
  MoreVertical,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  User as UserIcon,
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
import { useAuth } from "@/context/auth-context";
import { getErrorMessage } from "@/lib/api-client";
import { userService } from "@/services/user.service";
import { User } from "@/types/user";

interface UserFormState {
  name: string;
  email: string;
  phone_number: string;
  user_id: string;
  password: string;
  created_by: string;
}

const EMPTY_FORM: UserFormState = {
  name: "",
  email: "",
  phone_number: "",
  user_id: "",
  password: "",
  created_by: "",
};

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Create / Edit Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form, setForm] = useState<UserFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Delete AlertDialog state
  const [deletingUser, setDeletingUser] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const list = await userService.getUsers();
      setUsers(list);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to load users."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.user_id.toLowerCase().includes(q) ||
        u.phone_number.toLowerCase().includes(q),
    );
  }, [users, search]);

  const openCreateDialog = () => {
    setEditingUser(null);
    setForm({
      ...EMPTY_FORM,
      created_by: currentUser?.user_id || currentUser?.name || "admin",
    });
    setDialogOpen(true);
  };

  const openEditDialog = (u: User) => {
    setEditingUser(u);
    setForm({
      name: u.name,
      email: u.email,
      phone_number: u.phone_number,
      user_id: u.user_id,
      password: "",
      created_by: u.created_by,
    });
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingUser) {
        const payload = {
          name: form.name.trim(),
          email: form.email.trim(),
          phone_number: form.phone_number.trim(),
          user_id: form.user_id.trim(),
          created_by: form.created_by.trim(),
          ...(form.password.trim() ? { password: form.password.trim() } : {}),
        };
        await userService.updateUser(editingUser.user_generated_id, payload);
        toast.success("User updated successfully.");
      } else {
        await userService.addUser({
          name: form.name.trim(),
          email: form.email.trim(),
          phone_number: form.phone_number.trim(),
          user_id: form.user_id.trim(),
          password: form.password,
          created_by: form.created_by.trim(),
        });
        toast.success("User created successfully.");
      }
      setDialogOpen(false);
      await loadUsers();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to save user."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingUser) return;
    setDeleting(true);
    try {
      await userService.deleteUser(deletingUser.user_generated_id);
      toast.success("User deleted successfully.");
      setDeletingUser(null);
      await loadUsers();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to delete user."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        {/* Header & Add Button */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Users</h1>
            <p className="text-sm text-muted-foreground">
              Create, update, and manage user accounts.
            </p>
          </div>
          <Button
            onClick={openCreateDialog}
            className="min-h-[44px] w-full sm:w-auto"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add User
          </Button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search by name, email, user ID, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-11 bg-background pl-9 text-base"
          />
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        ) : filteredUsers.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <UserIcon className="mb-3 h-10 w-10 text-muted-foreground/60" />
              <p className="text-sm font-medium">No users found</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {search
                  ? "Try adjusting your search query."
                  : "Add your first user to get started."}
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Mobile Card List (< md) */}
            <div className="grid gap-3 md:hidden">
              {filteredUsers.map((u) => (
                <Card key={u.user_generated_id} className="overflow-hidden">
                  <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base">
                        {u.name}
                      </CardTitle>
                      <CardDescription className="mt-1 flex items-center gap-1.5">
                        <Badge variant="secondary" className="text-xs">
                          @{u.user_id}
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
                            aria-label={`Actions for ${u.name}`}
                          />
                        }
                      >
                        <MoreVertical className="h-4 w-4" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => openEditDialog(u)}
                          className="min-h-[40px] cursor-pointer"
                        >
                          <Pencil className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => setDeletingUser(u)}
                          className="min-h-[40px] cursor-pointer text-destructive focus:text-destructive"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </CardHeader>
                  <CardContent className="space-y-1.5 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{u.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 shrink-0" />
                      <span>{u.phone_number}</span>
                    </div>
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
                    <TableHead>User ID</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Created By</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((u) => (
                    <TableRow key={u.user_generated_id}>
                      <TableCell className="font-medium">{u.name}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">@{u.user_id}</Badge>
                      </TableCell>
                      <TableCell>{u.email}</TableCell>
                      <TableCell>{u.phone_number}</TableCell>
                      <TableCell>{u.created_by}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditDialog(u)}
                            aria-label={`Edit ${u.name}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeletingUser(u)}
                            aria-label={`Delete ${u.name}`}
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

      {/* Add / Edit User Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw-2rem)] max-w-md overflow-y-auto rounded-xl">
          <DialogHeader>
            <DialogTitle>
              {editingUser ? "Edit User" : "Add New User"}
            </DialogTitle>
            <DialogDescription>
              {editingUser
                ? "Update user details. Leave password blank to keep it unchanged."
                : "Fill in all required fields to create a new user."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="user-name">Name</Label>
              <Input
                id="user-name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Enter full name"
                className="h-11 text-base"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="user-email">Email</Label>
              <Input
                id="user-email"
                type="email"
                inputMode="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@example.com"
                className="h-11 text-base"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="user-phone">Phone Number</Label>
                <Input
                  id="user-phone"
                  type="tel"
                  inputMode="tel"
                  required
                  value={form.phone_number}
                  onChange={(e) =>
                    setForm({ ...form, phone_number: e.target.value })
                  }
                  placeholder="Enter phone number"
                  className="h-11 text-base"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="user-id">User ID</Label>
                <Input
                  id="user-id"
                  required
                  value={form.user_id}
                  onChange={(e) =>
                    setForm({ ...form, user_id: e.target.value })
                  }
                  placeholder="Enter user ID"
                  className="h-11 text-base"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="user-password">
                Password {editingUser ? "(Optional)" : ""}
              </Label>
              <Input
                id="user-password"
                type="password"
                required={!editingUser}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={
                  editingUser
                    ? "Leave blank to keep current password"
                    : "Enter password"
                }
                className="h-11 text-base"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="user-created-by">Created By</Label>
              <Input
                id="user-created-by"
                required
                value={form.created_by}
                onChange={(e) =>
                  setForm({ ...form, created_by: e.target.value })
                }
                placeholder="admin"
                className="h-11 text-base"
              />
            </div>

            <DialogFooter className="flex-col-reverse gap-2 pt-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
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
                ) : editingUser ? (
                  "Save Changes"
                ) : (
                  "Create User"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation AlertDialog */}
      <AlertDialog
        open={Boolean(deletingUser)}
        onOpenChange={(open) => !open && setDeletingUser(null)}
      >
        <AlertDialogContent className="w-[calc(100vw-2rem)] max-w-md rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete user?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete{" "}
              <span className="font-medium text-foreground">
                {deletingUser?.name}
              </span>{" "}
              (@{deletingUser?.user_id}). This action cannot be undone.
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
