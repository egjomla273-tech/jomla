import { Ghost } from "lucide-react";
import { socialLinks } from "@/data/site";
import { cn } from "@/lib/utils";

function SocialIcon({ label }: { label: string }) {
  if (label === "إنستغرام") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        className="size-4"
        aria-hidden="true"
      >
        <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5" />
        <circle cx="12" cy="12" r="4.1" />
        <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  if (label === "تيك توك") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4"
        aria-hidden="true"
      >
        <path d="M14 4v10.5a3.5 3.5 0 1 1-3-3.46" />
        <path d="M14 4c.4 2.7 2 4.3 4.7 4.6" />
      </svg>
    );
  }

  if (label === "واتساب") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4"
        aria-hidden="true"
      >
        <path d="M20.5 11.6a8.4 8.4 0 0 1-12.4 7.4L3.5 20.5l1.5-4.5a8.4 8.4 0 1 1 15.5-4.4Z" />
        <path d="M9 8.4c.3-.5.6-.5.9-.5h.5c.2 0 .4 0 .6.4l.7 1.6c.1.3 0 .5-.1.7l-.5.6c-.2.2-.2.4 0 .7.4.7 1.1 1.4 1.9 1.8.3.2.5.1.7-.1l.5-.6c.2-.2.4-.3.7-.2l1.5.7c.3.2.4.3.4.6 0 .2-.1.8-.3 1.1-.3.5-1 1-1.7 1-.6 0-1.4-.2-2.5-.7-1.9-.8-3.4-2.4-4.1-3.9-.5-1.1-.6-2-.4-2.6.1-.4.3-.6.4-.8Z" />
      </svg>
    );
  }

  return <Ghost className="size-4" strokeWidth={1.7} aria-hidden="true" />;
}

type SocialLinksProps = {
  variant?: "default" | "inverse";
  className?: string;
};

export function SocialLinks({ variant = "default", className }: SocialLinksProps) {
  return (
    <ul className={cn("flex items-center gap-2", className)}>
      {socialLinks.map((social) => (
        <li key={social.label}>
          <a
            href={social.href}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={social.label}
            className={cn(
              "grid size-9 place-items-center rounded-full border transition-colors",
              variant === "inverse"
                ? "border-cream/20 text-cream/75 hover:border-cream/40 hover:bg-cream hover:text-plum"
                : "border-line bg-white/60 text-plum hover:border-plum/25 hover:bg-white",
            )}
          >
            <SocialIcon label={social.label} />
          </a>
        </li>
      ))}
    </ul>
  );
}
