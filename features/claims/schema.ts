import { z } from "zod";

export const claimTypeSchema = z.enum([
  "fareChange",
  "routeStatus",
  "stopChange",
  "delayEstimate",
  "crowdLevel",
  "roadIssue",
]);

export const claimStatusSchema = z.enum(["pending", "accepted", "rejected"]);
export const verificationChoiceSchema = z.enum(["confirm", "challenge"]);

export const claimFormSchema = z
  .object({
    routeId: z.string().min(1, "Choose a route."),
    claimType: claimTypeSchema,
    value: z.string().trim().min(1, "Enter the claim value.").max(160),
    stopAction: z.enum(["added", "missing"]).optional(),
    note: z.string().trim().max(280, "Keep the note under 280 characters."),
  })
  .superRefine((input, context) => {
    if (input.claimType === "fareChange") {
      const fare = Number(input.value);
      if (!Number.isInteger(fare) || fare < 1 || fare > 100_000) {
        context.addIssue({
          code: "custom",
          path: ["value"],
          message: "Enter a whole fare from NPR 1 to NPR 100,000.",
        });
      }
    }

    if (input.claimType === "delayEstimate") {
      const minutes = Number(input.value);
      if (!Number.isInteger(minutes) || minutes < 0 || minutes > 1_440) {
        context.addIssue({
          code: "custom",
          path: ["value"],
          message: "Enter a whole delay from 0 to 1,440 minutes.",
        });
      }
    }

    if (
      input.claimType === "routeStatus" &&
      !["active", "inactive", "delayed"].includes(input.value)
    ) {
      context.addIssue({
        code: "custom",
        path: ["value"],
        message: "Choose active, inactive, or delayed.",
      });
    }

    if (
      input.claimType === "crowdLevel" &&
      !["low", "moderate", "high"].includes(input.value)
    ) {
      context.addIssue({
        code: "custom",
        path: ["value"],
        message: "Choose a crowd level.",
      });
    }

    if (input.claimType === "stopChange" && !input.stopAction) {
      context.addIssue({
        code: "custom",
        path: ["stopAction"],
        message: "Choose whether the stop was added or is missing.",
      });
    }
  });

export type ClaimFormInput = z.input<typeof claimFormSchema>;
export type ValidClaimForm = z.output<typeof claimFormSchema>;
export type ClaimType = z.infer<typeof claimTypeSchema>;
export type ClaimStatus = z.infer<typeof claimStatusSchema>;
export type VerificationChoice = z.infer<typeof verificationChoiceSchema>;
