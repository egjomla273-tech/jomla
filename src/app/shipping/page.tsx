import type { Metadata } from "next";
import { PolicyPage } from "@/components/pages/policy-page";
import { policies } from "@/data/pages";

export const metadata: Metadata = {
  title: policies.shipping.title,
  description: policies.shipping.description,
};

export default function ShippingPolicyPage() {
  return (
    <PolicyPage content={policies.shipping} currentHref="/shipping" />
  );
}
