import { createFileRoute } from "@tanstack/react-router";

import { useMemo, useState } from "react";
import { FileText, MoreHorizontal, Pencil, Plus, Search, Send, Trash2 } from "lucide-react";

import { PageHeader } from "@turnpike/shared/components/premium/page-header";
import { GlassCard } from "@turnpike/shared/components/premium/glass-card";
import { CardSkeleton, EmptyState, ErrorState } from "@turnpike/shared/components/premium/states";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@turnpike/shared/components/ui/table";
import { Button } from "@turnpike/shared/components/ui/button";
import { Input } from "@turnpike/shared/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@turnpike/shared/components/ui/dropdown-menu";
import { useUsers, useDeleteUser } from "@turnpike/shared/hooks/use-api";
import { describeError } from "@turnpike/shared/hooks/use-auth";
import type { UserResponse } from "@turnpike/shared/types/api";
import { UserFormDialog } from "@/features/users/user-form-dialog";
import { SendOfferLetterDialog } from "@/features/users/send-offer-letter-dialog";

export const Route = createFileRoute("/admin/users")({
  head: () => ({
    meta: [
      { title: "User Management — Turnpike Analyst Console" },
      { name: "description", content: "Administer platform users and roles." },
    ],
  }),
  component: UsersPage,
});

function UsersPage() {
  const query = useUsers();
  const deleteUser = useDeleteUser();
  const [selectedUser, setSelectedUser] = useState<UserResponse | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [offerDialogOpen, setOfferDialogOpen] = useState(false);
  const [offerTargetUser, setOfferTargetUser] = useState<UserResponse | null>(null);
  const [search, setSearch] = useState("");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = query.data ?? [];
    if (!q) return list;
    return list.filter(
      (u) =>
        (u.full_name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q),
    );
  }, [query.data, search]);

  return (
    <>
      <PageHeader
        title="User Management"
        description="Roles, access, account lifecycle, and manual internship offer letter dispatch."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setOfferTargetUser(null);
                setOfferDialogOpen(true);
              }}
            >
              <Send className="mr-2 size-4" /> Send Offer Letter
            </Button>
            <Button
              onClick={() => {
                setSelectedUser(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="mr-2 size-4" /> Add User
            </Button>
          </div>
        }
      />

      {!query.isLoading && !query.error && (query.data?.length ?? 0) > 0 ? (
        <div className="mb-4 flex items-center gap-3">
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users by name or email..."
              className="pl-9"
            />
          </div>
        </div>
      ) : null}

      {query.isLoading ? (
        <CardSkeleton />
      ) : query.error ? (
        <GlassCard interactive={false}>
          <ErrorState message={describeError(query.error)} onRetry={() => void query.refetch()} />
        </GlassCard>
      ) : !filteredUsers.length ? (
        <GlassCard interactive={false}>
          <EmptyState title={search ? "No matching users found" : "No users found"} />
        </GlassCard>
      ) : (
        <GlassCard interactive={false} className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Offer Letter</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user) => (
                <TableRow key={user._id}>
                  <TableCell className="font-medium">{user.full_name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <span className="rounded-full bg-primary/10 px-2 py-1 text-xs text-primary">
                      {user.role}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(user.created_at as string).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-primary hover:text-primary"
                      onClick={() => {
                        setOfferTargetUser(user);
                        setOfferDialogOpen(true);
                      }}
                    >
                      <FileText className="mr-1.5 size-3.5" />
                      Send Offer
                    </Button>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="size-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => {
                            setOfferTargetUser(user);
                            setOfferDialogOpen(true);
                          }}
                        >
                          <Send className="mr-2 size-4" /> Send Offer Letter
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedUser(user);
                            setDialogOpen(true);
                          }}
                        >
                          <Pencil className="mr-2 size-4" /> Edit User
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive focus:bg-destructive focus:text-destructive-foreground"
                          onClick={() => setDeleteConfirmId(user._id as string)}
                        >
                          <Trash2 className="mr-2 size-4" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </GlassCard>
      )}

      <UserFormDialog
        open={dialogOpen}
        user={selectedUser}
        onOpenChange={setDialogOpen}
      />

      <SendOfferLetterDialog
        open={offerDialogOpen}
        onOpenChange={setOfferDialogOpen}
        users={query.data ?? []}
        initialUser={offerTargetUser}
      />

      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full shadow-xl">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Delete User</h3>
            <p className="text-sm text-slate-500 mb-6">Are you sure you want to delete this user? This action cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 text-sm font-medium border rounded-md hover:bg-slate-50 transition-colors"
                disabled={deleteUser.isPending}
              >
                Cancel
              </button>
              <button 
                onClick={() => {
                  deleteUser.mutate(deleteConfirmId, {
                    onSuccess: () => setDeleteConfirmId(null)
                  });
                }}
                disabled={deleteUser.isPending}
                className="px-4 py-2 text-sm font-medium bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {deleteUser.isPending ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
