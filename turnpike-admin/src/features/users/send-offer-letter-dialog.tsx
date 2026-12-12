import { CheckCircle2, FileText, Loader2, Search, Send, UserCheck, X } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@turnpike/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@turnpike/shared/components/ui/dialog";
import { Input } from "@turnpike/shared/components/ui/input";
import { Label } from "@turnpike/shared/components/ui/label";
import { API_BASE_URL } from "@turnpike/shared/constants/config";
import { describeError } from "@turnpike/shared/hooks/use-auth";
import { useAdminSendOfferLetter } from "@turnpike/shared/hooks/use-internship";
import type { UserResponse } from "@turnpike/shared/types/api";

const PRESET_ROLES = [
  "Full Stack Web Development",
  "Frontend Engineering",
  "Backend Engineering",
  "Software Engineering",
  "AI & Machine Learning",
];

function calcDurationMonths(startStr: string, endStr: string): number {
  const s = new Date(startStr);
  const e = new Date(endStr);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e <= s) return 1;
  const days = (e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24);
  return Math.max(1, Math.round(days / 30));
}

function formatReadableDate(iso: string): string {
  if (!iso) return "—";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
}

export function SendOfferLetterDialog({
  open,
  onOpenChange,
  users,
  initialUser,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  users: UserResponse[];
  initialUser?: UserResponse | null;
}) {
  const sendOfferLetter = useAdminSendOfferLetter();

  const [searchQuery, setSearchQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const [recipientName, setRecipientName] = useState("");
  const [email, setEmail] = useState("");
  const [collegeName, setCollegeName] = useState("Haldia Institute of Technology");
  const [projectTitle, setProjectTitle] = useState("Full Stack Web Development");
  const [startDate, setStartDate] = useState("2026-08-05");
  const [endDate, setEndDate] = useState("2026-10-05");
  const [issueDate, setIssueDate] = useState("2026-08-05");
  const [syncIssueWithStart, setSyncIssueWithStart] = useState(true);
  const [durationMonths, setDurationMonths] = useState(2);
  const [technologiesText, setTechnologiesText] = useState("");
  const [lastResult, setLastResult] = useState<{
    enrollment_id: string;
    consignment_no: string;
    verify_id: string;
    email: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setLastResult(null);
    if (initialUser) {
      setSelectedUserId(initialUser._id as string);
      setRecipientName(initialUser.full_name || "");
      setEmail(initialUser.email || "");
      setCollegeName(initialUser.company || "Haldia Institute of Technology");
      setSearchQuery("");
      setDropdownOpen(false);
    } else {
      setSelectedUserId(null);
      setRecipientName("");
      setEmail("");
      setCollegeName("Haldia Institute of Technology");
      setSearchQuery("");
      setDropdownOpen(false);
    }
  }, [open, initialUser]);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = users.filter((u) => {
      if (!q) return true;
      return (
        (u.full_name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q)
      );
    });
    return list.slice(0, 8);
  }, [users, searchQuery]);

  const handleSelectUser = (user: UserResponse) => {
    setSelectedUserId(user._id as string);
    setRecipientName(user.full_name || "");
    setEmail(user.email || "");
    if (user.company) setCollegeName(user.company);
    setSearchQuery("");
    setDropdownOpen(false);
  };

  const handleStartChange = (val: string) => {
    setStartDate(val);
    if (syncIssueWithStart) setIssueDate(val);
    if (val && endDate) setDurationMonths(calcDurationMonths(val, endDate));
  };

  const handleEndChange = (val: string) => {
    setEndDate(val);
    if (startDate && val) setDurationMonths(calcDurationMonths(startDate, val));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!recipientName.trim() || !email.trim() || !projectTitle.trim() || !startDate || !endDate) {
      toast.error("Please fill in recipient name, email, project/role, and dates.");
      return;
    }
    try {
      const techs = technologiesText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await sendOfferLetter.mutateAsync({
        user_id: selectedUserId,
        recipient_name: recipientName.trim(),
        email: email.trim(),
        project_title: projectTitle.trim(),
        college_name: collegeName.trim() || "Haldia Institute of Technology",
        start_date: startDate,
        end_date: endDate,
        issue_date: issueDate || startDate,
        duration_months: durationMonths,
        technologies: techs,
      });
      setLastResult({
        enrollment_id: res.enrollment_id,
        consignment_no: res.consignment_no,
        verify_id: res.verify_id,
        email: res.email,
      });
      if (res.sent) {
        toast.success(`Offer Letter emailed to ${res.email} (${res.consignment_no})`);
      } else {
        toast.warning("Record saved, but email dispatch reported an issue.");
      }
    } catch (err) {
      toast.error(describeError(err));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[580px]">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="size-5 text-primary" />
              Send Official Internship Offer Letter
            </DialogTitle>
            <DialogDescription>
              Search a registered student or enter details manually, pick the internship start &amp;
              end dates, and send the bordered QR-verified Offer Letter PDF directly to their email.
            </DialogDescription>
          </DialogHeader>

          {/* Search Registered Users Autocomplete */}
          <div className="space-y-1.5 rounded-xl border border-border/70 bg-muted/30 p-3">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Quick Find Registered User (Optional)
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setDropdownOpen(true);
                }}
                placeholder="Type student name or email for suggestions..."
                className="pl-9 pr-8 bg-background"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              ) : null}

              {dropdownOpen && suggestions.length > 0 ? (
                <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-52 overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-lg">
                  {suggestions.map((u) => (
                    <button
                      key={u._id as string}
                      type="button"
                      onClick={() => handleSelectUser(u)}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{u.full_name}</p>
                        <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                      </div>
                      <span className="ml-2 shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                        {u.role}
                      </span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            {selectedUserId ? (
              <div className="mt-2 flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-700 dark:text-emerald-300">
                <span className="flex items-center gap-1.5 font-medium">
                  <UserCheck className="size-3.5" />
                  Linked to registered user account ({email})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedUserId(null);
                    setDropdownOpen(false);
                  }}
                  className="text-[11px] underline hover:no-underline"
                >
                  Unlink
                </button>
              </div>
            ) : null}
          </div>

          {/* Recipient Details */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ol-name">Student Full Name *</Label>
              <Input
                id="ol-name"
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="e.g. Shivam Kumar Gupta"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ol-email">Student Email Address *</Label>
              <Input
                id="ol-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@gmail.com"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ol-project">Internship Role / Project Track *</Label>
              <Input
                id="ol-project"
                required
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder="Full Stack Web Development"
              />
              <div className="flex flex-wrap gap-1 pt-0.5">
                {PRESET_ROLES.map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setProjectTitle(role)}
                    className="rounded-md border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ol-college">College / Institution</Label>
              <Input
                id="ol-college"
                value={collegeName}
                onChange={(e) => setCollegeName(e.target.value)}
                placeholder="Haldia Institute of Technology"
              />
            </div>
          </div>

          {/* Dates & Duration */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="ol-start">Start Date *</Label>
              <Input
                id="ol-start"
                type="date"
                required
                value={startDate}
                onChange={(e) => handleStartChange(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ol-end">End Date *</Label>
              <Input
                id="ol-end"
                type="date"
                required
                value={endDate}
                onChange={(e) => handleEndChange(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ol-months">Duration (Months)</Label>
              <Input
                id="ol-months"
                type="number"
                min={1}
                max={24}
                value={durationMonths}
                onChange={(e) => setDurationMonths(Math.max(1, Number(e.target.value) || 1))}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="ol-issue">Letter Issue Date</Label>
                <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncIssueWithStart}
                    onChange={(e) => {
                      setSyncIssueWithStart(e.target.checked);
                      if (e.target.checked) setIssueDate(startDate);
                    }}
                  />
                  Match Start Date
                </label>
              </div>
              <Input
                id="ol-issue"
                type="date"
                value={issueDate}
                disabled={syncIssueWithStart}
                onChange={(e) => setIssueDate(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ol-tech">Technologies (Optional, comma-separated)</Label>
              <Input
                id="ol-tech"
                value={technologiesText}
                onChange={(e) => setTechnologiesText(e.target.value)}
                placeholder="React, TypeScript, Node.js, MongoDB"
              />
            </div>
          </div>

          {/* Summary Box */}
          <div className="rounded-xl border border-border/70 bg-muted/30 p-3 text-xs text-muted-foreground">
            <p className="font-semibold text-foreground">Offer Letter Preview Summary</p>
            <p className="mt-1">
              Student: <strong className="text-foreground">{recipientName || "—"}</strong> &middot;{" "}
              Period:{" "}
              <strong className="text-foreground">
                {formatReadableDate(startDate)} to {formatReadableDate(endDate)}
              </strong>{" "}
              ({durationMonths} {durationMonths === 1 ? "Month" : "Months"})
            </p>
            <p className="mt-0.5">
              Includes bordered A4 letterhead, scannable HOD/College QR verification seal, and PDF
              email attachment from <code className="font-mono">noreply@turnpikeanalyst.com</code>.
            </p>
          </div>

          {lastResult ? (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
              <p className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="size-4" />
                Offer Letter sent to {lastResult.email}
              </p>
              <div className="mt-2 flex flex-wrap gap-3">
                <a
                  href={`${API_BASE_URL}/api/v1/internship/enrollments/${lastResult.enrollment_id}/offer-letter?format=pdf`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold underline"
                >
                  Open Issued PDF ({lastResult.consignment_no})
                </a>
                <a
                  href={`https://www.turnpikeanalyst.com/verify/${lastResult.verify_id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold underline"
                >
                  Open Public Verify Page
                </a>
              </div>
            </div>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button type="submit" disabled={sendOfferLetter.isPending}>
              {sendOfferLetter.isPending ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Generating &amp; Sending...
                </>
              ) : (
                <>
                  <Send className="mr-2 size-4" />
                  Send Offer Letter Mail
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
