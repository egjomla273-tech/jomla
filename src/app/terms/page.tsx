import type { Metadata } from "next";
import { PolicyPage } from "@/components/pages/policy-page";
import { policies } from "@/data/pages";

export const metadata: Metadata = {
  title: policies.terms.title,
  description: policies.terms.description,
};

export default function TermsPage() {
  return <PolicyPage content={policies.terms} currentHref="/terms" />;
}
