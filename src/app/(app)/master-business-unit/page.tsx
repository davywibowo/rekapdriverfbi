import { MasterPage } from "@/components/MasterPage";
import type { SP } from "@/lib/period";

export default function Page({ searchParams }: { searchParams: SP }) {
  return <MasterPage kind="bu" searchParams={searchParams} basePath="/master-business-unit" />;
}
