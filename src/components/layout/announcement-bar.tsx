 import { Container } from "@/components/ui/container";
import { announcement } from "@/data/site";

export function AnnouncementBar() {
  return (
    <div className="bg-plum text-cream">
      <Container className="flex h-9 items-center justify-center gap-2 text-center text-[0.7rem] font-medium sm:text-[0.75rem]">
        <p className="truncate">{announcement.message}</p> 
      </Container>
    </div>
  );
}
