import { useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Check, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getLeadDetailProvider } from "@/modules/leads/leads.api";
import { useAppBack } from "@/modules/navigation";
import {
  LEAD_LIFECYCLE_STEPS,
  getLeadLifecycleStepId,
} from "@/modules/leads/lead-lifecycle";

export default function OrderLifecycle() {
  const { leadId } = useParams();
  const { goBack } = useAppBack(leadId ? `/leads/${leadId}` : "/leads");

  const { data: response, isLoading } = useQuery({
    queryKey: ["lead", "detail", leadId],
    queryFn: () => getLeadDetailProvider(leadId!),
    enabled: !!leadId,
  });

  if (isLoading) {
    return (
      <div className="flex-1 bg-[#f8fafc] min-h-screen p-6 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  const leadData = response?.data;
  const lead = leadData?.lead;
  const customer = leadData?.customer;

  const currentStatus =
    leadData?.lifecycle?.status || lead?.lifecycleStatus || "initial_contact";
  const currentStepNumber = getLeadLifecycleStepId(currentStatus);
  const totalSteps = LEAD_LIFECYCLE_STEPS.length;

  return (
    <div className="flex-1 bg-[#f8fafc] min-h-screen p-6">
      <div className="max-w-3xl mx-auto bg-white rounded-xl border shadow-sm mt-10 overflow-hidden">
        <div className="p-6 border-b">
          <h2 className="text-lg font-bold text-gray-900">Track Leads lifecycle - {customer?.firstName || lead?.name || 'Unknown'}</h2>
          <p className="text-sm text-gray-500 mt-1">{lead?.jobId || leadId}</p>
        </div>
        
        <div className="p-8">
          <h3 className="text-base font-semibold text-gray-900 mb-8">Progress Steps</h3>
          
          <div className="bg-gray-50/50 rounded-xl border border-gray-100 p-6 space-y-8">
            {LEAD_LIFECYCLE_STEPS.map((step) => {
              const isCompleted = step.id < currentStepNumber;
              const isCurrent = step.id === currentStepNumber;

              if (isCompleted) {
                return (
                  <div key={step.value} className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-6 h-6 rounded-full bg-green-600 flex items-center justify-center text-white">
                        <Check className="w-4 h-4" />
                      </div>
                      <span className="text-sm font-medium text-green-700">{step.fullLabel}</span>
                    </div>
                    <Check className="w-5 h-5 text-green-600" />
                  </div>
                );
              }

              if (isCurrent) {
                return (
                  <div key={step.value} className="flex items-center justify-between">
                    <div className="flex items-start gap-4">
                      <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-bold">
                        {step.id}
                      </div>
                      <div>
                        <span className="text-sm font-bold text-blue-500">{step.fullLabel}</span>
                        <p className="text-xs text-blue-400 mt-0.5">Current Step</p>
                      </div>
                    </div>
                  </div>
                );
              }

              // Pending step
              return (
                <div key={step.value} className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 text-xs font-bold">
                      {step.id}
                    </div>
                    <span className="text-sm text-gray-600">{step.fullLabel}</span>
                  </div>
                </div>
              );
            })}
          </div>
          
          <div className="mt-6 border-t pt-6">
            <p className="text-sm text-gray-600">Progress: Step {currentStepNumber} of {totalSteps}</p>
          </div>
        </div>

        <div className="p-6 pt-0 flex justify-end">
          <Button 
            className="w-24 bg-blue-600 hover:bg-blue-700 text-white"
            onClick={() => goBack()}
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
