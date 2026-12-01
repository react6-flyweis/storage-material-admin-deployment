import * as React from "react";
import { Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UploadFileDialog } from "@/components/upload-file-dialog";
import SuccessDialog from "@/components/success-dialog";
import { getApiErrorMessage } from "@/lib/api-error";
import { uploadFileToS3 } from "@/lib/upload";
import { useUploadLeadAgreementMutation } from "@/modules/leads/leads.hooks";

type UploadAgreementDialogProps = {
  leadId: string;
};

/** Manual fallback when the customer signed outside DocuSign. */
export default function UploadAgreementDialog({
  leadId,
}: UploadAgreementDialogProps) {
  const mutation = useUploadLeadAgreementMutation();
  const [open, setOpen] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);

  const handleUpload = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setIsUploading(true);
    try {
      const url = await uploadFileToS3(file, "contracts");
      await mutation.mutateAsync({ leadId, url, name: file.name });
      setOpen(false);
      setDone(true);
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Agreement upload failed. Please try again."),
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <UploadFileDialog
        title="Upload signed agreement"
        description="Attach the signed agreement for this project."
        supportText="PDF, DOC or DOCX"
        accept=".pdf,.doc,.docx"
        maxFiles={1}
        open={open}
        onOpenChange={setOpen}
        onUpload={handleUpload}
      >
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          disabled={isUploading}
        >
          {isUploading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Upload className="h-4 w-4" />
          )}
          Upload signed copy
        </Button>
      </UploadFileDialog>

      {error && <p className="text-xs font-medium text-red-600">{error}</p>}

      <SuccessDialog
        open={done}
        onClose={() => setDone(false)}
        title="Agreement uploaded"
      />
    </div>
  );
}
