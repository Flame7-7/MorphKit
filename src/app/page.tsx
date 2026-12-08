import { LaunchMorphKit } from "@/components/launch-morphkit";
import { toolIds } from "@/lib/tools";

export default function Page() {
  return <LaunchMorphKit total={toolIds.length} />;
}
