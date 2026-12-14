import type { Metadata } from "next";
import { PolicyPage } from "@/components/pages/policy-page";
import { policies } from "@/data/pages";

export const metadata: Metadata = {
  title: policies.privacy.title,
  description: policies.privacy.description,
};

export default function PrivacyPolicyPage() {
  return <PolicyPage content={policies.privacy} currentHref="/privacy" />;
}
