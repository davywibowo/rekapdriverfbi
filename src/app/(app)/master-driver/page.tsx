import { MasterPage } from "@/components/MasterPage";
import type { SP } from "@/lib/period";

export default function Page({ searchParams }: { searchParams: SP }) {
  return <MasterPage kind="driver" searchParams={searchParams} basePath="/master-driver" />;
}
