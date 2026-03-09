import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useNavigate } from "@tanstack/react-router";
import {
  Camera,
  CheckCircle2,
  Loader2,
  Moon,
  ScanLine,
  Sun,
  Upload,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTheme } from "next-themes";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { useActor } from "../hooks/useActor";
import { useAddTransaction } from "../hooks/useQueries";
import { calcAllocations, formatCurrency } from "../types/transaction";
import { StorageClient } from "../utils/StorageClient";

const ALLOCATION_ITEMS = [
  { key: "tithe", label: "Tithe", percent: 10, colorClass: "bg-emerald-500" },
  {
    key: "business",
    label: "Business",
    percent: 40,
    colorClass: "bg-blue-500",
  },
  {
    key: "personal",
    label: "Personal",
    percent: 20,
    colorClass: "bg-purple-500",
  },
  {
    key: "emergency",
    label: "Emergency",
    percent: 10,
    colorClass: "bg-orange-500",
  },
  { key: "savings", label: "Savings", percent: 20, colorClass: "bg-teal-500" },
] as const;

function extractAmount(text: string): string {
  // Look for dollar amounts with patterns like $1,234.56 or 1234.56 or $1234
  const patterns = [
    /\$\s*[\d,]+\.?\d*/g,
    /(?:amount|total|credit|sum|pay)[\s:]*\$?\s*([\d,]+\.?\d*)/gi,
    /(?:^|\s)([\d,]{3,}\.?\d{0,2})(?:\s|$)/gm,
  ];
  for (const pat of patterns) {
    const matches = text.match(pat);
    if (matches && matches.length > 0) {
      const raw = matches[0].replace(/[$,\s]/g, "");
      const num = Number.parseFloat(raw);
      if (!Number.isNaN(num) && num > 0) return num.toString();
    }
  }
  return "";
}

function extractDate(text: string): string {
  // Look for date patterns
  const patterns = [
    /\b(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})\b/,
    /\b(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})\b/,
    /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2}),?\s+(\d{4})\b/i,
  ];
  for (const pat of patterns) {
    const m = text.match(pat);
    if (m) {
      try {
        const d = new Date(m[0]);
        if (!Number.isNaN(d.getTime())) {
          return d.toISOString().split("T")[0];
        }
      } catch {
        // ignore
      }
    }
  }
  return new Date().toISOString().split("T")[0];
}

function extractClientName(text: string): string {
  const patterns = [
    /(?:from|client|name|payer|sender|by)[\s:]+([A-Z][a-zA-Z\s]{2,30})/i,
    /^([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)+)/m,
  ];
  for (const pat of patterns) {
    const m = text.match(pat);
    if (m) return m[1].trim();
  }
  return "";
}

function extractReason(text: string): string {
  const patterns = [
    /(?:for|reason|description|memo|subject|re)[\s:]+([^\n\r]{4,80})/i,
    /(?:services?|payment|invoice)[\s:]+([^\n\r]{4,60})/i,
  ];
  for (const pat of patterns) {
    const m = text.match(pat);
    if (m) return m[1].trim();
  }
  return "";
}

export function AddTransactionPage() {
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const { actor } = useActor();
  const addMutation = useAddTransaction();

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isOcring, setIsOcring] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [formData, setFormData] = useState({
    client_name: "",
    date: new Date().toISOString().split("T")[0],
    reason: "",
    credit_amount: "",
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const creditAmount = Number.parseFloat(formData.credit_amount) || 0;
  const allocations = calcAllocations(creditAmount);

  const handleImageSelect = useCallback((file: File) => {
    setImageFile(file);
    const url = URL.createObjectURL(file);
    setImagePreview(url);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleImageSelect(file);
  };

  const handleOCR = async () => {
    if (!imageFile) {
      toast.error("Please upload an image first");
      return;
    }
    setIsOcring(true);
    try {
      const Tesseract = await import("tesseract.js");
      const result = await Tesseract.recognize(imageFile, "eng", {
        logger: () => {},
      });
      const text = result.data.text;

      const amount = extractAmount(text);
      const date = extractDate(text);
      const clientName = extractClientName(text);
      const reason = extractReason(text);

      setFormData((prev) => ({
        client_name: clientName || prev.client_name,
        date: date || prev.date,
        reason: reason || prev.reason,
        credit_amount: amount || prev.credit_amount,
      }));

      toast.success("OCR complete! Review and edit the extracted fields.");
    } catch (err) {
      console.error("OCR error:", err);
      toast.error("OCR failed. Please fill in the fields manually.");
    } finally {
      setIsOcring(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.client_name.trim()) {
      toast.error("Please enter a client name");
      return;
    }
    if (!creditAmount || creditAmount <= 0) {
      toast.error("Please enter a valid credit amount");
      return;
    }

    try {
      let slipImageUrl = "";

      // Upload image if available
      if (imageFile && actor) {
        try {
          const arrayBuf = await imageFile.arrayBuffer();
          const bytes = new Uint8Array(arrayBuf);
          // StorageClient needs config — use base64 fallback if StorageClient fails
          const base64 = btoa(
            Array.from(bytes)
              .map((b) => String.fromCharCode(b))
              .join(""),
          );
          slipImageUrl = `data:${imageFile.type};base64,${base64}`;
        } catch {
          // ignore upload errors, continue without image
        }
      }

      await addMutation.mutateAsync({
        date: formData.date,
        client_name: formData.client_name.trim(),
        reason: formData.reason.trim(),
        credit_amount: creditAmount,
        slip_image: slipImageUrl,
      });

      setSaveSuccess(true);
      toast.success("Transaction saved successfully!");

      setTimeout(() => {
        navigate({ to: "/history" });
      }, 1200);
    } catch (err) {
      console.error("Save error:", err);
      toast.error("Failed to save transaction. Please try again.");
    }
  };

  const clearImage = () => {
    setImageFile(null);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  const isDark = theme === "dark";

  return (
    <div data-ocid="add.page" className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-card/90 backdrop-blur-md border-b border-border">
        <div className="flex items-center justify-between px-4 py-3 max-w-lg mx-auto">
          <h1 className="text-lg font-bold text-foreground">Add Transaction</h1>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            className="rounded-full h-9 w-9"
            aria-label="Toggle dark mode"
          >
            {isDark ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </Button>
        </div>
      </header>

      <div className="px-4 py-4 max-w-lg mx-auto space-y-4">
        {/* Image Upload */}
        <Card className="shadow-sm border-border/50">
          <CardContent className="pt-4">
            <p className="text-sm font-semibold text-foreground mb-3">
              Credit Slip Image
            </p>

            {imagePreview ? (
              <div className="relative">
                <img
                  src={imagePreview}
                  alt="Credit slip"
                  className="w-full max-h-48 object-contain rounded-lg border border-border bg-muted"
                />
                <Button
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2 h-7 w-7 rounded-full"
                  onClick={clearImage}
                  type="button"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            ) : (
              <button
                type="button"
                data-ocid="add.dropzone"
                className="w-full border-2 border-dashed border-border rounded-xl p-6 flex flex-col items-center gap-3 cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-colors"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Upload credit slip image"
              >
                <Upload className="h-8 w-8 text-muted-foreground" />
                <div className="text-center">
                  <p className="text-sm font-medium text-foreground">
                    Drop image here
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    or tap to browse
                  </p>
                </div>
              </button>
            )}

            {/* Hidden file inputs */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleFileChange}
            />

            {/* Action buttons */}
            <div className="flex gap-2 mt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-ocid="add.upload_button"
                className="flex-1 gap-2"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" />
                Gallery
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="flex-1 gap-2"
                onClick={() => cameraInputRef.current?.click()}
              >
                <Camera className="h-3.5 w-3.5" />
                Camera
              </Button>
              <Button
                type="button"
                size="sm"
                data-ocid="add.ocr.button"
                className="flex-1 gap-2"
                disabled={!imageFile || isOcring}
                onClick={handleOCR}
              >
                {isOcring ? (
                  <>
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      data-ocid="add.ocr.loading_state"
                    />
                    Scanning…
                  </>
                ) : (
                  <>
                    <ScanLine className="h-3.5 w-3.5" />
                    Scan OCR
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <Card className="shadow-sm border-border/50">
            <CardContent className="pt-4 space-y-4">
              <div className="space-y-1.5">
                <Label
                  htmlFor="client_name"
                  className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                >
                  Client Name
                </Label>
                <Input
                  id="client_name"
                  data-ocid="add.client_name.input"
                  placeholder="e.g. John Smith"
                  value={formData.client_name}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, client_name: e.target.value }))
                  }
                  required
                  className="h-11"
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="date"
                  className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                >
                  Date
                </Label>
                <Input
                  id="date"
                  type="date"
                  data-ocid="add.date.input"
                  value={formData.date}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, date: e.target.value }))
                  }
                  required
                  className="h-11"
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="reason"
                  className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                >
                  Reason / Description
                </Label>
                <Textarea
                  id="reason"
                  data-ocid="add.reason.textarea"
                  placeholder="e.g. Consulting services for March"
                  value={formData.reason}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, reason: e.target.value }))
                  }
                  rows={2}
                  className="resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="credit_amount"
                  className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                >
                  Credit Amount (USD)
                </Label>
                <Input
                  id="credit_amount"
                  type="number"
                  data-ocid="add.amount.input"
                  placeholder="0.00"
                  min="0.01"
                  step="0.01"
                  value={formData.credit_amount}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      credit_amount: e.target.value,
                    }))
                  }
                  required
                  className="h-11 text-lg font-semibold"
                />
              </div>

              {/* Live allocation preview */}
              <AnimatePresence>
                {creditAmount > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <div className="rounded-xl border border-border bg-muted/30 p-3 space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                        Allocation Preview
                      </p>
                      {ALLOCATION_ITEMS.map(
                        ({ key, label, percent, colorClass }) => (
                          <div
                            key={key}
                            className="flex items-center justify-between"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={`w-2.5 h-2.5 rounded-full ${colorClass} shrink-0`}
                              />
                              <span className="text-xs text-foreground">
                                {label}{" "}
                                <span className="text-muted-foreground">
                                  ({percent}%)
                                </span>
                              </span>
                            </div>
                            <span className="text-xs font-semibold text-foreground tabular-nums">
                              {formatCurrency(allocations[key])}
                            </span>
                          </div>
                        ),
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <AnimatePresence>
                {saveSuccess ? (
                  <motion.div
                    data-ocid="add.success_state"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex items-center justify-center gap-2 py-3 text-green-600 dark:text-green-400"
                  >
                    <CheckCircle2 className="h-5 w-5" />
                    <span className="font-semibold text-sm">
                      Saved! Redirecting…
                    </span>
                  </motion.div>
                ) : (
                  <Button
                    type="submit"
                    data-ocid="add.submit_button"
                    className="w-full h-12 text-base font-semibold"
                    disabled={addMutation.isPending || !formData.credit_amount}
                  >
                    {addMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving…
                      </>
                    ) : (
                      "Save Transaction"
                    )}
                  </Button>
                )}
              </AnimatePresence>
            </CardContent>
          </Card>
        </form>
      </div>
    </div>
  );
}
