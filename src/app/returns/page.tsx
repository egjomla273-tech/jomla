import type { Metadata } from "next";
import { PolicyPage } from "@/components/pages/policy-page";
import { policies } from "@/data/pages";

export const metadata: Metadata = {
  title: policies.returns.title,
  description: policies.returns.description,
};

export default function ReturnsPolicyPage() {
  return <PolicyPage content={policies.returns} currentHref="/returns" />;
}
